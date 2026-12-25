package com.afora.shared.face

import kotlin.math.sqrt

/**
 * Immutable specification for an on-device face embedding model.
 * Any change to preprocessing, model weights, or vector dimensionality requires a new [modelId].
 */
data class FaceModelContract(
    val modelId: String,
    val dimensions: Int,
    val inputSize: Int,
    val sha256: String
) {
    init {
        require(modelId.isNotBlank()) { "modelId must not be blank" }
        require(dimensions > 0) { "dimensions must be positive" }
        require(inputSize > 0) { "inputSize must be positive" }
        require(sha256.length == 64) { "sha256 must be a 64-character hex string" }
    }

    companion object {
        val MOBILEFACENET_112_192_V1 = FaceModelContract(
            modelId = "mobilefacenet-112-192-v1",
            dimensions = 192,
            inputSize = 112,
            sha256 = "BE4BC7CFC53F7BC336D0F28B1AB92535F618C913A422B683210750F6B5354854"
        )
    }
}

/**
 * Server-owned matching policy delivered with the enrolled embedding set.
 * No threshold literal is declared in `shared` or Android production code.
 */
data class MatchingPolicy(
    val highConfidence: Double,
    val mediumConfidence: Double,
    val unmatchedFloor: Double,
    val ambiguityMargin: Double,
    val minConsistentFrames: Int,
    val modelId: String
) {
    init {
        require(unmatchedFloor in 0.0..1.0 && unmatchedFloor > 0.0) {
            "unmatchedFloor must be in (0, 1], was $unmatchedFloor"
        }
        require(mediumConfidence in 0.0..1.0 && mediumConfidence > 0.0) {
            "mediumConfidence must be in (0, 1], was $mediumConfidence"
        }
        require(highConfidence in 0.0..1.0 && highConfidence > 0.0) {
            "highConfidence must be in (0, 1], was $highConfidence"
        }
        require(unmatchedFloor <= mediumConfidence) {
            "unmatchedFloor ($unmatchedFloor) must be <= mediumConfidence ($mediumConfidence)"
        }
        require(mediumConfidence < highConfidence) {
            "mediumConfidence ($mediumConfidence) must be < highConfidence ($highConfidence)"
        }
        require(ambiguityMargin in 0.0..0.5) {
            "ambiguityMargin must be in [0, 0.5], was $ambiguityMargin"
        }
        require(minConsistentFrames in 1..10) {
            "minConsistentFrames must be in [1, 10], was $minConsistentFrames"
        }
        require(modelId.isNotBlank()) { "modelId must not be blank" }
    }
}

enum class MatchBand { HIGH, MEDIUM }

class EnrolledVectors(
    val studentId: Long,
    val vectors: List<FloatArray>
)

data class ScoredStudent(
    val studentId: Long,
    val score: Double
)

data class FrameMatch(
    val studentId: Long,
    val score: Double,
    val band: MatchBand
)

/**
 * Pure embedding math helpers. All operations are deterministic and platform-independent.
 */
object EmbeddingMath {

    /**
     * L2-normalizes [raw]. Returns `null` if [raw] is empty, contains any NaN/Infinite
     * value, or has zero norm. Never returns an all-zero vector.
     */
    fun finalize(raw: FloatArray): FloatArray? {
        if (raw.isEmpty()) return null
        var sumSquares = 0.0
        for (value in raw) {
            if (!value.isFinite()) return null
            val d = value.toDouble()
            sumSquares += d * d
        }
        if (sumSquares == 0.0 || !sumSquares.isFinite()) return null
        val norm = sqrt(sumSquares)
        if (norm == 0.0 || !norm.isFinite()) return null
        val result = FloatArray(raw.size)
        for (i in raw.indices) {
            val normalized = (raw[i].toDouble() / norm).toFloat()
            if (!normalized.isFinite()) return null
            result[i] = normalized
        }
        return result
    }

    /** Computes the L2 norm of [vector] in double precision. */
    fun l2Norm(vector: FloatArray): Double {
        var sumSquares = 0.0
        for (value in vector) {
            val d = value.toDouble()
            sumSquares += d * d
        }
        return sqrt(sumSquares)
    }

    /**
     * Cosine similarity between two equal-length vectors.
     * Uses full norms so callers passing slightly unnormalized vectors still get exact cosine.
     */
    fun cosine(a: FloatArray, b: FloatArray): Double {
        require(a.size == b.size) { "Vector lengths must match: ${a.size} vs ${b.size}" }
        if (a.isEmpty()) return 0.0
        var dot = 0.0
        var normA = 0.0
        var normB = 0.0
        for (i in a.indices) {
            val da = a[i].toDouble()
            val db = b[i].toDouble()
            dot += da * db
            normA += da * da
            normB += db * db
        }
        val denom = sqrt(normA) * sqrt(normB)
        if (denom == 0.0 || !denom.isFinite()) return 0.0
        return (dot / denom).coerceIn(-1.0, 1.0)
    }
}

/**
 * Exact Float <-> Double wire conversion so Float vectors survive JSON/text storage bit-for-bit.
 */
object EmbeddingWire {
    fun toWire(vector: FloatArray): List<Double> = List(vector.size) { i -> vector[i].toDouble() }
    fun fromWire(vector: List<Double>): FloatArray = FloatArray(vector.size) { i -> vector[i].toFloat() }
}
