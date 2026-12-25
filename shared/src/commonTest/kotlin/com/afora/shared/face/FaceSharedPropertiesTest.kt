package com.afora.shared.face

import io.kotest.property.Arb
import io.kotest.property.PropTestConfig
import io.kotest.property.arbitrary.boolean
import io.kotest.property.arbitrary.double
import io.kotest.property.arbitrary.element
import io.kotest.property.arbitrary.float
import io.kotest.property.arbitrary.int
import io.kotest.property.arbitrary.list
import io.kotest.property.arbitrary.long
import io.kotest.property.checkAll
import kotlinx.coroutines.test.runTest
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class FaceSharedPropertiesTest {

    private val defaultPolicy = MatchingPolicy(
        highConfidence = 0.80,
        mediumConfidence = 0.60,
        unmatchedFloor = 0.60,
        ambiguityMargin = 0.05,
        minConsistentFrames = 3,
        modelId = FaceModelContract.MOBILEFACENET_112_192_V1.modelId
    )

    // Feature: face-recognition-production-readiness, Property 1: Pixel rotation round-trips
    @Test
    fun `property 1 pixel rotation round-trips`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.int(1..16),
            Arb.int(1..16),
            Arb.element(listOf(0, 90, 180, 270))
        ) { w, h, deg ->
            val pixels = IntArray(w * h) { it * 31 + 7 }
            val rotatedZero = PixelRotation.rotate(pixels, w, h, 0)
            assertEquals(w, rotatedZero.width)
            assertEquals(h, rotatedZero.height)
            assertContentEquals(pixels, rotatedZero.pixels)

            val once = PixelRotation.rotate(pixels, w, h, deg)
            val back = PixelRotation.rotate(once.pixels, once.width, once.height, 360 - deg)
            assertEquals(w, back.width)
            assertEquals(h, back.height)
            assertContentEquals(pixels, back.pixels)

            var cur = RotatedPixels(pixels, w, h)
            repeat(4) { cur = PixelRotation.rotate(cur.pixels, cur.width, cur.height, 90) }
            assertEquals(w, cur.width)
            assertEquals(h, cur.height)
            assertContentEquals(pixels, cur.pixels)
        }
    }

    // Feature: face-recognition-production-readiness, Property 2: Crop geometry stays inside frame and mapping round-trips
    @Test
    fun `property 2 crop geometry bounds and rotation mapping round-trip`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.int(10..200),
            Arb.int(10..200),
            Arb.element(listOf(0, 90, 180, 270)),
            Arb.float(min = -45f, max = 45f),
            Arb.float(min = 0f, max = 0.5f)
        ) { w, h, deg, roll, margin ->
            val left = (w * 0.2f).toInt()
            val top = (h * 0.2f).toInt()
            val right = (left + 1).coerceAtMost(w).coerceAtLeast((w * 0.7f).toInt())
            val bottom = (top + 1).coerceAtMost(h).coerceAtLeast((h * 0.7f).toInt())
            val box = IntRect(left, top, right, bottom)

            val crop = CropGeometry.alignedCrop(w, h, box, roll, margin)
            assertTrue(crop.rect.left >= 0)
            assertTrue(crop.rect.top >= 0)
            assertTrue(crop.rect.right <= w)
            assertTrue(crop.rect.bottom <= h)
            assertTrue(crop.rect.width > 0)
            assertTrue(crop.rect.height > 0)

            val raw = PixelRotation.mapUprightToRaw(box, w, h, deg)
            val uprightAgain = PixelRotation.mapRawToUpright(raw, w, h, deg)
            assertEquals(box, uprightAgain)
        }
    }

    // Feature: face-recognition-production-readiness, Property 3: Embedding finalisation yields unit-norm finite vectors or fails
    @Test
    fun `property 3 embedding finalization`() = runTest {
        assertNull(EmbeddingMath.finalize(FloatArray(0)))
        assertNull(EmbeddingMath.finalize(FloatArray(8)))
        assertNull(EmbeddingMath.finalize(floatArrayOf(1f, Float.NaN, 0f)))
        assertNull(EmbeddingMath.finalize(floatArrayOf(Float.POSITIVE_INFINITY, 1f)))

        checkAll(
            PropTestConfig(iterations = 100),
            Arb.list(Arb.float(min = -100f, max = 100f), 1..32)
        ) { values ->
            val arr = values.toFloatArray()
            val result = EmbeddingMath.finalize(arr)
            val allZero = arr.all { it == 0f }
            val allFinite = arr.all { it.isFinite() }
            if (!allFinite || allZero) {
                assertNull(result)
            } else {
                val out = assertNotNull(result)
                assertTrue(out.all { it.isFinite() })
                val norm = EmbeddingMath.l2Norm(out)
                assertTrue(abs(norm - 1.0) <= 1e-3, "Expected unit norm, got $norm")
            }
        }
    }

    // Feature: face-recognition-production-readiness, Property 4: Matching selects best distinct student and ignores wrong-sized vectors
    @Test
    fun `property 4 rank distinct descending ignores wrong size`() = runTest {
        val probe = EmbeddingMath.finalize(floatArrayOf(1f, 0f, 0f, 0f))!!
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.list(Arb.long(1L..5L), 1..10),
            Arb.list(Arb.double(-1.0, 1.0), 1..10)
        ) { ids, cosHints ->
            val enrolled = ids.zip(cosHints).map { (id, hint) ->
                val valid = floatArrayOf(hint.toFloat(), kotlin.math.sqrt((1.0 - hint * hint).coerceAtLeast(0.0)).toFloat(), 0f, 0f)
                val wrongSize = floatArrayOf(1f, 1f, 1f)
                EnrolledVectors(id, listOf(valid, wrongSize))
            }
            val ranked = FaceMatcher.rank(probe, enrolled)
            assertEquals(ranked.size, ranked.map { it.studentId }.toSet().size)
            for (i in 0 until ranked.size - 1) {
                assertTrue(ranked[i].score >= ranked[i + 1].score)
            }
            val maxExpected = enrolled.flatMap { it.vectors }
                .filter { it.size == probe.size }
                .maxOf { EmbeddingMath.cosine(probe, it) }
            assertEquals(maxExpected, ranked.first().score, 1e-9)
        }
    }

    // Feature: face-recognition-production-readiness, Property 5: Band classification follows policy and margin
    @Test
    fun `property 5 classify obeys floor high and margin`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.double(0.0, 1.0),
            Arb.double(0.0, 1.0)
        ) { s1, s2 ->
            val best = maxOf(s1, s2)
            val second = minOf(s1, s2)
            val ranked = listOf(ScoredStudent(1L, best), ScoredStudent(2L, second))
            val result = FaceMatcher.classify(ranked, defaultPolicy)
            when {
                best < defaultPolicy.unmatchedFloor -> assertNull(result)
                best >= defaultPolicy.highConfidence && (best - second) >= defaultPolicy.ambiguityMargin -> {
                    assertEquals(MatchBand.HIGH, result?.band)
                }
                else -> assertEquals(MatchBand.MEDIUM, result?.band)
            }
        }
    }

    // Feature: face-recognition-production-readiness, Property 6: Track aggregation grants HIGH after K consistent frames and reports mean
    @Test
    fun `property 6 track aggregator requires K consecutive agreeing HIGH frames`() = runTest {
        val agg = TrackAggregator(defaultPolicy)
        val m1 = agg.observe(1, FrameMatch(10L, 0.85, MatchBand.HIGH))
        val m2 = agg.observe(1, FrameMatch(10L, 0.87, MatchBand.HIGH))
        assertEquals(MatchBand.MEDIUM, m1?.band)
        assertEquals(MatchBand.MEDIUM, m2?.band)

        val m3 = agg.observe(1, FrameMatch(10L, 0.90, MatchBand.HIGH))
        assertEquals(MatchBand.HIGH, m3?.band)
        assertEquals((0.85 + 0.87 + 0.90) / 3.0, m3!!.score, 1e-9)

        agg.forget(1)
        val afterForget = agg.observe(1, FrameMatch(10L, 0.95, MatchBand.HIGH))
        assertEquals(MatchBand.MEDIUM, afterForget?.band)
    }

    // Feature: face-recognition-production-readiness, Property 7: Duplicate claims are capped
    @Test
    fun `property 7 duplicate claims capped to MEDIUM`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.long(1L..4L),
            Arb.long(1L..4L),
            Arb.long(1L..4L)
        ) { s1, s2, s3 ->
            val input = mapOf(
                100 to FrameMatch(s1, 0.9, MatchBand.HIGH),
                101 to FrameMatch(s2, 0.9, MatchBand.HIGH),
                102 to FrameMatch(s3, 0.9, MatchBand.HIGH)
            )
            val resolved = FrameResolver.resolve(input)
            val highStudents = resolved.values.filter { it.band == MatchBand.HIGH }.map { it.studentId }
            assertEquals(highStudents.size, highStudents.toSet().size)
        }
    }

    // Feature: face-recognition-production-readiness, Property 8: Scheduler respects budget and priority
    @Test
    fun `property 8 scheduler budget and unresolved priority`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.int(0..6),
            Arb.list(Arb.boolean(), 1..12)
        ) { budget, highFlags ->
            val tracks = highFlags.mapIndexed { idx, isHigh ->
                TrackState(trackId = idx, isHighConfidence = isHigh, framesSinceLastEmbed = idx)
            }
            val selected = EmbeddingScheduler(budget).select(tracks)
            assertTrue(selected.size <= budget)
            assertEquals(selected.size, selected.toSet().size)

            val selectedSet = selected.toSet()
            val selectedAnyHigh = tracks.any { it.trackId in selectedSet && it.isHighConfidence }
            val leftOutUnresolved = tracks.any { it.trackId !in selectedSet && !it.isHighConfidence }
            assertFalse(selectedAnyHigh && leftOutUnresolved)
        }
    }

    // Feature: face-recognition-production-readiness, Property 9: Capture gate and pose coverage match spec
    @Test
    fun `property 9 capture gate and pose coverage`() = runTest {
        val good = FaceObservation(
            faceCount = 1,
            faceHeightRatio = 0.40f,
            pitchDegrees = 0f,
            rollDegrees = 0f,
            yawDegrees = 0f,
            meanLuma = 120f,
            sharpness = 80f
        )
        assertEquals(GateResult.Accept, CaptureQualityGate.evaluate(good))

        val bad = good.copy(faceCount = 2, meanLuma = 20f, sharpness = 10f)
        val rejected = CaptureQualityGate.evaluate(bad) as GateResult.Reject
        assertTrue(GateRejection.MULTIPLE_FACES in rejected.reasons)
        assertTrue(GateRejection.TOO_DARK in rejected.reasons)
        assertTrue(GateRejection.TOO_BLURRY in rejected.reasons)

        assertFalse(PoseCoverage.satisfied(listOf(ShotPose(0f), ShotPose(0f), ShotPose(0f), ShotPose(0f), ShotPose(0f))))
        assertTrue(
            PoseCoverage.satisfied(
                listOf(ShotPose(-15f), ShotPose(0f), ShotPose(0f), ShotPose(15f), ShotPose(20f))
            )
        )
    }

    // Feature: face-recognition-production-readiness, Property 10: Inconsistent shots are exactly those below threshold
    @Test
    fun `property 10 shot consistency outliers`() = runTest {
        val consistent = listOf(
            floatArrayOf(1f, 0f, 0f),
            floatArrayOf(0.99f, 0.1f, 0f),
            floatArrayOf(0.99f, -0.1f, 0f)
        ).map { EmbeddingMath.finalize(it)!! }
        assertTrue(ShotConsistency.outliers(consistent, 0.80).isEmpty())

        val withOutlier = consistent + listOf(EmbeddingMath.finalize(floatArrayOf(0f, 0f, 1f))!!)
        assertEquals(setOf(3), ShotConsistency.outliers(withOutlier, 0.50))
    }

    // Feature: face-recognition-production-readiness, Property 15: Embedding serialisation round-trips exactly (device half)
    @Test
    fun `property 15 embedding wire round-trip bit-exact`() = runTest {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.list(Arb.float(min = -10f, max = 10f), 1..192)
        ) { floats ->
            val finite = floats.filter { it.isFinite() }.toFloatArray()
            if (finite.isNotEmpty()) {
                val wire = EmbeddingWire.toWire(finite)
                val back = EmbeddingWire.fromWire(wire)
                assertEquals(finite.size, back.size)
                for (i in finite.indices) {
                    assertEquals(finite[i].toRawBits(), back[i].toRawBits())
                }
            }
        }
    }
}
