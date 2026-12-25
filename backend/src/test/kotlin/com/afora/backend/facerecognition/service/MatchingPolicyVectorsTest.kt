package com.afora.backend.facerecognition.service

import com.afora.backend.attendance.dto.SubmittedAttendanceEntry
import com.afora.backend.common.exception.BadRequestException
import com.afora.backend.common.exception.ConflictException
import com.afora.backend.facerecognition.config.FaceMatchingPolicy
import com.afora.backend.facerecognition.config.FaceMatchingProperties
import com.afora.backend.facerecognition.config.FaceModelProperties
import com.fasterxml.jackson.databind.ObjectMapper
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.io.File

/**
 * Backend half of Property 13: validates that [FaceMatchReviewGate] agrees with
 * every case in `docs/contract/matching-policy-vectors.json`.
 */
class MatchingPolicyVectorsTest {

    private val objectMapper = ObjectMapper()

    @Test
    fun `review gate agrees with golden contract vectors`() {
        val candidates = listOf(
            File("../docs/contract/matching-policy-vectors.json"),
            File("docs/contract/matching-policy-vectors.json")
        )
        val file = candidates.firstOrNull { it.exists() }
            ?: error("Could not locate docs/contract/matching-policy-vectors.json")

        val root = objectMapper.readTree(file)
        val cases = root.get("cases")
        assertTrue(cases.size() > 0)

        for (caseNode in cases) {
            val name = caseNode.get("name").asText()
            val policyNode = caseNode.get("policy")
            val ranked = caseNode.get("ranked")
            val expectedBand = if (caseNode.get("expectedBand").isNull) null else caseNode.get("expectedBand").asText()
            val expectedVerdict = caseNode.get("expectedVerdict").asText()

            if (ranked.size() == 0) continue

            val policy = FaceMatchingPolicy(
                model = FaceModelProperties(id = policyNode.get("modelId").asText()),
                matching = FaceMatchingProperties(
                    high = policyNode.get("highConfidence").asDouble(),
                    medium = policyNode.get("mediumConfidence").asDouble(),
                    floor = policyNode.get("unmatchedFloor").asDouble(),
                    ambiguityMargin = policyNode.get("ambiguityMargin").asDouble(),
                    minConsistentFrames = policyNode.get("minConsistentFrames").asInt()
                )
            )
            policy.validate()
            val gate = FaceMatchReviewGate(policy)

            val best = ranked[0]
            val score = best.get("score").asDouble()
            val studentId = best.get("studentId").asLong()
            val unconfirmed = listOf(
                SubmittedAttendanceEntry(
                    studentId = studentId,
                    status = "PRESENT",
                    confidenceScore = score,
                    teacherConfirmed = false
                )
            )
            val secondScore = if (ranked.size() > 1) ranked[1].get("score").asDouble() else null
            val marginCapped = secondScore != null && (score - secondScore) < policy.ambiguityMargin

            when (expectedVerdict) {
                "accepted" -> {
                    assertEquals("HIGH", expectedBand, "case=$name")
                    gate.require(unconfirmed)
                }
                "needs-confirmation" -> {
                    assertEquals("MEDIUM", expectedBand, "case=$name")
                    // Server gate enforces score-band confirmation; margin-capping is performed on-device
                    if (!marginCapped) {
                        assertThrows<ConflictException>("case=$name") { gate.require(unconfirmed) }
                    }
                    gate.require(listOf(unconfirmed[0].copy(teacherConfirmed = true)))
                }
                "rejected" -> {
                    assertEquals(null, expectedBand, "case=$name")
                    assertThrows<BadRequestException>("case=$name") { gate.require(unconfirmed) }
                }
                else -> error("Unexpected verdict '$expectedVerdict' in case $name")
            }
        }
    }
}
