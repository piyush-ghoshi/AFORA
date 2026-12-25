package com.afora.backend.facerecognition.config

import com.afora.backend.common.exception.BadRequestException
import com.afora.backend.facerecognition.entity.FaceProfile
import io.kotest.property.Arb
import io.kotest.property.PropTestConfig
import io.kotest.property.arbitrary.float
import io.kotest.property.arbitrary.list
import io.kotest.property.checkAll
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import kotlin.math.sqrt

class FacePolicyAndValidationTest {

    private fun unitVec(dims: Int = 192, seed: Int = 0): List<Double> {
        val raw = MutableList(dims) { if (it == seed % dims) 1.0 else 0.01 }
        val norm = sqrt(raw.sumOf { it * it })
        return raw.map { it / norm }
    }

    // Feature: face-recognition-production-readiness, Property 11: Registration validator accepts valid requests
    @Test
    fun `registration validator enforces modelId, count, dims, finiteness, and unit norm`() {
        val validator = RegistrationValidator(FaceModelProperties(id = "m1", dimensions = 4, minSamples = 2, maxSamples = 4))
        val good = listOf(
            listOf(1.0, 0.0, 0.0, 0.0),
            listOf(0.0, 1.0, 0.0, 0.0)
        )
        validator.validate("m1", good)

        assertThrows(BadRequestException::class.java) { validator.validate(null, good) }
        assertThrows(BadRequestException::class.java) { validator.validate("wrong-model", good) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", good.take(1)) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", good + good + listOf(good[0])) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", listOf(listOf(1.0, 0.0), listOf(0.0, 1.0))) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", listOf(listOf(0.0, 0.0, 0.0, 0.0), good[1])) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", listOf(listOf(Double.NaN, 0.0, 0.0, 0.0), good[1])) }
        assertThrows(BadRequestException::class.java) { validator.validate("m1", listOf(listOf(2.0, 0.0, 0.0, 0.0), good[1])) }

        // Legacy profile with different dimension is allowed to migrate
        val legacy = FaceProfile(studentId = 1L, dimensions = 128, modelId = "legacy")
        validator.validate("m1", good, legacy)
    }

    // Feature: face-recognition-production-readiness, Property 12: Policy validation matches its invariants
    @Test
    fun `policy validation enforces ordering and bounds`() {
        FaceMatchingPolicy.validateThresholds(0.80, 0.60, 0.60, 0.05, 3)

        assertThrows(IllegalArgumentException::class.java) {
            FaceMatchingPolicy.validateThresholds(0.60, 0.60, 0.60, 0.05, 3)
        }
        assertThrows(IllegalArgumentException::class.java) {
            FaceMatchingPolicy.validateThresholds(0.80, 0.60, 0.65, 0.05, 3)
        }
        assertThrows(IllegalArgumentException::class.java) {
            FaceMatchingPolicy.validateThresholds(1.2, 0.60, 0.60, 0.05, 3)
        }
        assertThrows(IllegalArgumentException::class.java) {
            FaceMatchingPolicy.validateThresholds(0.80, 0.60, 0.60, 0.6, 3)
        }
        assertThrows(IllegalArgumentException::class.java) {
            FaceMatchingPolicy.validateThresholds(0.80, 0.60, 0.60, 0.05, 0)
        }
    }

    // Feature: face-recognition-production-readiness, Property 15: Embedding serialisation round-trips exactly (storage half)
    @Test
    fun `embedding text round-trips finite float vectors bit-exactly`() = runBlocking {
        checkAll(
            PropTestConfig(iterations = 100),
            Arb.list(Arb.float(min = -10f, max = 10f), 1..192)
        ) { floats ->
            val finite = floats.filter { it.isFinite() }
            if (finite.isNotEmpty()) {
                val text = EmbeddingText.toText(finite.map { it.toDouble() })
                val parsed = EmbeddingText.fromText(text).map { it.toFloat() }
                assertEquals(finite.size, parsed.size)
                for (i in finite.indices) {
                    assertEquals(finite[i].toRawBits(), parsed[i].toRawBits())
                }
            }
        }
    }

    @Test
    fun `unit vector helper produces valid default-dimension embedding`() {
        val validator = RegistrationValidator(FaceModelProperties())
        validator.validate(
            FaceModelProperties.DEFAULT_MODEL_ID,
            listOf(unitVec(seed = 1), unitVec(seed = 2), unitVec(seed = 3))
        )
    }
}
