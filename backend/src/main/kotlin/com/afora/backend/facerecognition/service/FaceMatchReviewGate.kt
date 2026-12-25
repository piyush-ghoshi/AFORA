package com.afora.backend.facerecognition.service

import com.afora.backend.attendance.dto.SubmittedAttendanceEntry
import com.afora.backend.common.exception.BadRequestException
import com.afora.backend.common.exception.ConflictException
import com.afora.backend.facerecognition.config.FaceMatchingPolicy
import org.springframework.stereotype.Component

/**
 * Server-side enforcement of the Review_Queue gate driven by the configured
 * [FaceMatchingPolicy] bean.
 *
 * Gated on `confidenceScore` being present, not on `request.method`, so a client
 * cannot bypass the gate by mislabeling the method. Entries with a null
 * `confidenceScore` (manual marks) are skipped entirely.
 */
@Component
class FaceMatchReviewGate(
    private val policy: FaceMatchingPolicy = FaceMatchingPolicy()
) {

    /**
     * Recomputes each entry's Confidence_Band server-side from its `confidenceScore` and
     * enforces the Review_Queue gate:
     * - `score >= policy.highConfidence` passes untouched.
     * - `score >= policy.mediumConfidence` and `!teacherConfirmed` collects into `unresolved`.
     * - A present score below `policy.unmatchedFloor` (or `policy.mediumConfidence`) collects into `invalid`.
     * - A null `confidenceScore` is skipped entirely.
     */
    fun require(entries: List<SubmittedAttendanceEntry>) {
        val unresolved = mutableListOf<Long>()
        val invalid = mutableListOf<Long>()
        for (entry in entries) {
            val score = entry.confidenceScore ?: continue
            when {
                score >= policy.highConfidence -> Unit
                score >= policy.mediumConfidence ->
                    if (!entry.teacherConfirmed) unresolved += entry.studentId
                else -> invalid += entry.studentId
            }
        }
        if (invalid.isNotEmpty()) throw BadRequestException(
            "Entries carry a confidenceScore below the matching floor with no corresponding " +
                "Face_Match_Candidate: ${invalid.sorted()}"
        )
        if (unresolved.isNotEmpty()) throw ConflictException(
            "Camera confirmation blocked: ${unresolved.size} medium-confidence match(es) require " +
                "teacher confirmation before this session can finalize: ${unresolved.sorted()}"
        )
    }
}
