package com.afora.android.face

import android.graphics.Bitmap
import com.afora.android.ui.attendance.camera.ConfidenceBand
import com.afora.android.ui.attendance.camera.EnrolledEmbedding
import com.afora.android.ui.attendance.camera.FaceMatchCandidate
import com.afora.android.ui.attendance.camera.OnDeviceFaceMatcher
import com.afora.shared.face.EnrolledVectors
import com.afora.shared.face.FaceMatcher
import com.afora.shared.face.FaceModelContract
import com.afora.shared.face.MatchBand
import com.afora.shared.face.MatchingPolicy
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face

/**
 * Production [OnDeviceFaceMatcher] backed by the Hilt-singleton [FaceEmbedder] and
 * shared pure [FaceMatcher]. Contains zero hardcoded threshold literals: [updatePolicy]
 * supplies the server-delivered [MatchingPolicy] before matching produces candidates.
 */
class HiltOnDeviceFaceMatcher(
    private val embedder: FaceEmbedder,
    private val contract: FaceModelContract
) : OnDeviceFaceMatcher {

    @Volatile
    private var activePolicy: MatchingPolicy? = null

    fun updatePolicy(policy: MatchingPolicy) {
        activePolicy = policy
    }

    fun embedBitmap(faceBitmap: Bitmap): FloatArray {
        val scaled = if (faceBitmap.width == contract.inputSize && faceBitmap.height == contract.inputSize) {
            faceBitmap
        } else {
            Bitmap.createScaledBitmap(faceBitmap, contract.inputSize, contract.inputSize, true)
        }
        val pixels = IntArray(contract.inputSize * contract.inputSize)
        scaled.getPixels(pixels, 0, contract.inputSize, 0, 0, contract.inputSize, contract.inputSize)
        return embedder.embed(AlignedFaceCrop(pixels = pixels, size = contract.inputSize))
    }

    override fun generateEmbedding(face: Face, frame: InputImage): FloatArray {
        val bitmap = frame.bitmapInternal
            ?: throw EmbedderUnavailableException("Camera frame bitmap unavailable for face embedding")
        val bounds = face.boundingBox
        val left = bounds.left.coerceIn(0, bitmap.width - 1)
        val top = bounds.top.coerceIn(0, bitmap.height - 1)
        val width = bounds.width().coerceIn(1, bitmap.width - left)
        val height = bounds.height().coerceIn(1, bitmap.height - top)
        val crop = Bitmap.createBitmap(bitmap, left, top, width, height)
        return embedBitmap(crop)
    }

    override fun match(
        embedding: FloatArray,
        enrolledSet: List<EnrolledEmbedding>
    ): FaceMatchCandidate? {
        val policy = activePolicy ?: return null
        if (embedding.isEmpty() || enrolledSet.isEmpty()) return null

        val vectors = enrolledSet.map { EnrolledVectors(it.studentId, it.vectors) }
        val ranked = FaceMatcher.rank(embedding, vectors)
        val frameMatch = FaceMatcher.classify(ranked, policy) ?: return null
        val matched = enrolledSet.firstOrNull { it.studentId == frameMatch.studentId } ?: return null

        return FaceMatchCandidate(
            studentId = matched.studentId,
            rollNumber = matched.rollNumber,
            fullName = matched.fullName,
            matchConfidence = frameMatch.score,
            confidenceBand = when (frameMatch.band) {
                MatchBand.HIGH -> ConfidenceBand.HIGH
                MatchBand.MEDIUM -> ConfidenceBand.MEDIUM
            },
            trackingId = null
        )
    }
}
