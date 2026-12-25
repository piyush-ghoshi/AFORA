package com.afora.shared.face

/**
 * Initial, uncalibrated quality limits for biometric registration capture.
 * Callers may pass custom limits; these defaults are documented as starting values only.
 */
data class QualityLimits(
    val minFaceHeightRatio: Float = 0.30f,
    val maxAbsPitchDegrees: Float = 15f,
    val maxAbsRollDegrees: Float = 20f,
    val maxAbsYawDegrees: Float = 35f,
    val minMeanLuma: Float = 60f,
    val maxMeanLuma: Float = 200f,
    val minSharpness: Float = 50f
)

data class FaceObservation(
    val faceCount: Int,
    val faceHeightRatio: Float,
    val pitchDegrees: Float,
    val rollDegrees: Float,
    val yawDegrees: Float,
    val meanLuma: Float,
    val sharpness: Float
)

enum class GateRejection {
    NO_FACE,
    MULTIPLE_FACES,
    FACE_TOO_SMALL,
    PITCH_OUT_OF_RANGE,
    ROLL_OUT_OF_RANGE,
    YAW_OUT_OF_RANGE,
    TOO_DARK,
    TOO_BRIGHT,
    TOO_BLURRY
}

sealed interface GateResult {
    data object Accept : GateResult
    data class Reject(val reasons: List<GateRejection>) : GateResult
}

/**
 * Evaluates a single upright camera frame before allowing a registration shot to be captured.
 * Reports every failing predicate simultaneously.
 */
object CaptureQualityGate {
    fun evaluate(observation: FaceObservation, limits: QualityLimits = QualityLimits()): GateResult {
        val reasons = mutableListOf<GateRejection>()
        when {
            observation.faceCount == 0 -> reasons += GateRejection.NO_FACE
            observation.faceCount > 1 -> reasons += GateRejection.MULTIPLE_FACES
        }
        if (observation.faceHeightRatio < limits.minFaceHeightRatio) {
            reasons += GateRejection.FACE_TOO_SMALL
        }
        if (kotlin.math.abs(observation.pitchDegrees) > limits.maxAbsPitchDegrees) {
            reasons += GateRejection.PITCH_OUT_OF_RANGE
        }
        if (kotlin.math.abs(observation.rollDegrees) > limits.maxAbsRollDegrees) {
            reasons += GateRejection.ROLL_OUT_OF_RANGE
        }
        if (kotlin.math.abs(observation.yawDegrees) > limits.maxAbsYawDegrees) {
            reasons += GateRejection.YAW_OUT_OF_RANGE
        }
        if (observation.meanLuma < limits.minMeanLuma) {
            reasons += GateRejection.TOO_DARK
        }
        if (observation.meanLuma > limits.maxMeanLuma) {
            reasons += GateRejection.TOO_BRIGHT
        }
        if (observation.sharpness < limits.minSharpness) {
            reasons += GateRejection.TOO_BLURRY
        }
        return if (reasons.isEmpty()) GateResult.Accept else GateResult.Reject(reasons)
    }
}

enum class YawBin { LEFT, CENTER, RIGHT }

data class ShotPose(val yawDegrees: Float) {
    fun bin(sideThresholdDegrees: Float = 10f): YawBin = when {
        yawDegrees <= -sideThresholdDegrees -> YawBin.LEFT
        yawDegrees >= sideThresholdDegrees -> YawBin.RIGHT
        else -> YawBin.CENTER
    }
}

data class CoverageSpec(
    val minShots: Int = 5,
    val sideThresholdDegrees: Float = 10f,
    val requiredBins: Set<YawBin> = setOf(YawBin.LEFT, YawBin.CENTER, YawBin.RIGHT)
)

object PoseCoverage {
    fun satisfied(shots: List<ShotPose>, required: CoverageSpec = CoverageSpec()): Boolean {
        if (shots.size < required.minShots) return false
        val presentBins = shots.map { it.bin(required.sideThresholdDegrees) }.toSet()
        return required.requiredBins.all { it in presentBins }
    }
}

/**
 * Checks shot consistency on-device (the backend never compares embeddings).
 * Flags every shot whose cosine similarity to the component-wise median embedding falls
 * below [threshold].
 */
object ShotConsistency {
    fun medianEmbedding(embeddings: List<FloatArray>): FloatArray {
        require(embeddings.isNotEmpty()) { "embeddings must not be empty" }
        val dims = embeddings[0].size
        require(embeddings.all { it.size == dims }) { "All embeddings must have the same dimension" }
        val median = FloatArray(dims)
        val column = FloatArray(embeddings.size)
        for (d in 0 until dims) {
            for (i in embeddings.indices) {
                column[i] = embeddings[i][d]
            }
            column.sort()
            val mid = column.size / 2
            median[d] = if (column.size % 2 == 1) {
                column[mid]
            } else {
                ((column[mid - 1].toDouble() + column[mid].toDouble()) / 2.0).toFloat()
            }
        }
        return median
    }

    fun outliers(embeddings: List<FloatArray>, threshold: Double): Set<Int> {
        if (embeddings.isEmpty()) return emptySet()
        val median = medianEmbedding(embeddings)
        val result = mutableSetOf<Int>()
        for (i in embeddings.indices) {
            if (EmbeddingMath.cosine(embeddings[i], median) < threshold) {
                result += i
            }
        }
        return result
    }
}
