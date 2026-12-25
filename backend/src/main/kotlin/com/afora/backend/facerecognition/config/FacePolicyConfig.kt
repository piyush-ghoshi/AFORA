package com.afora.backend.facerecognition.config

import com.afora.backend.common.exception.BadRequestException
import com.afora.backend.facerecognition.entity.FaceProfile
import jakarta.annotation.PostConstruct
import org.slf4j.LoggerFactory
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Configuration
import org.springframework.stereotype.Component
import kotlin.math.sqrt

@ConfigurationProperties("afora.face.model")
data class FaceModelProperties(
    var id: String = DEFAULT_MODEL_ID,
    var dimensions: Int = DEFAULT_DIMENSIONS,
    var minSamples: Int = DEFAULT_MIN_SAMPLES,
    var maxSamples: Int = DEFAULT_MAX_SAMPLES
) {
    companion object {
        const val DEFAULT_MODEL_ID = "mobilefacenet-112-192-v1"
        const val DEFAULT_DIMENSIONS = 192
        const val DEFAULT_MIN_SAMPLES = 3
        const val DEFAULT_MAX_SAMPLES = 8
    }
}

@ConfigurationProperties("afora.face.matching")
data class FaceMatchingProperties(
    var high: Double = 0.80,
    var medium: Double = 0.60,
    var floor: Double = 0.60,
    var ambiguityMargin: Double = 0.05,
    var minConsistentFrames: Int = 3
)

@ConfigurationProperties("afora.face.distribution")
data class FaceDistributionProperties(
    var enabled: Boolean = true
)

@Configuration
@EnableConfigurationProperties(
    FaceModelProperties::class,
    FaceMatchingProperties::class,
    FaceDistributionProperties::class
)
class FacePropertiesConfiguration

/**
 * Validated, server-owned matching policy. Fails application startup if any
 * invariant is violated and logs the active model ID and policy once at startup.
 */
@Component
class FaceMatchingPolicy(
    val model: FaceModelProperties = FaceModelProperties(),
    val matching: FaceMatchingProperties = FaceMatchingProperties()
) {
    private val logger = LoggerFactory.getLogger(FaceMatchingPolicy::class.java)

    val modelId: String get() = model.id
    val highConfidence: Double get() = matching.high
    val mediumConfidence: Double get() = matching.medium
    val unmatchedFloor: Double get() = matching.floor
    val ambiguityMargin: Double get() = matching.ambiguityMargin
    val minConsistentFrames: Int get() = matching.minConsistentFrames

    @PostConstruct
    fun validate() {
        require(model.id.isNotBlank()) { "afora.face.model.id must not be blank" }
        require(model.dimensions > 0) { "afora.face.model.dimensions must be > 0" }
        require(model.minSamples >= 1) { "afora.face.model.min-samples must be >= 1" }
        require(model.maxSamples >= model.minSamples) {
            "afora.face.model.max-samples (${model.maxSamples}) must be >= min-samples (${model.minSamples})"
        }
        validateThresholds(
            high = matching.high,
            medium = matching.medium,
            floor = matching.floor,
            ambiguityMargin = matching.ambiguityMargin,
            minConsistentFrames = matching.minConsistentFrames
        )
        logger.info(
            "Active face policy: modelId={}, dims={}, high={}, medium={}, floor={}, margin={}, minConsistentFrames={}",
            model.id, model.dimensions, matching.high, matching.medium,
            matching.floor, matching.ambiguityMargin, matching.minConsistentFrames
        )
    }

    companion object {
        fun validateThresholds(
            high: Double,
            medium: Double,
            floor: Double,
            ambiguityMargin: Double,
            minConsistentFrames: Int
        ) {
            require(floor > 0.0 && floor <= 1.0) {
                "afora.face.matching.floor must be in (0, 1], was $floor"
            }
            require(medium > 0.0 && medium <= 1.0) {
                "afora.face.matching.medium must be in (0, 1], was $medium"
            }
            require(high > 0.0 && high <= 1.0) {
                "afora.face.matching.high must be in (0, 1], was $high"
            }
            require(floor <= medium) {
                "afora.face.matching.floor ($floor) must be <= medium ($medium)"
            }
            require(medium < high) {
                "afora.face.matching.medium ($medium) must be < high ($high)"
            }
            require(ambiguityMargin in 0.0..0.5) {
                "afora.face.matching.ambiguity-margin must be in [0, 0.5], was $ambiguityMargin"
            }
            require(minConsistentFrames in 1..10) {
                "afora.face.matching.min-consistent-frames must be in [1, 10], was $minConsistentFrames"
            }
        }
    }
}

/**
 * Validates registration payloads against the active [FaceModelProperties].
 * Rejects missing/mismatched model IDs, wrong dimensions, non-finite components,
 * non-unit (including zero) vectors, and out-of-range sample counts.
 */
@Component
class RegistrationValidator(
    private val model: FaceModelProperties = FaceModelProperties()
) {
    fun validate(
        modelId: String?,
        embeddings: List<List<Double>>,
        storedProfile: FaceProfile? = null
    ) {
        if (modelId.isNullOrBlank()) {
            throw BadRequestException("modelId is required and must match active model '${model.id}'")
        }
        if (modelId != model.id) {
            throw BadRequestException("Unsupported modelId '$modelId'; active model is '${model.id}'")
        }
        if (embeddings.size < model.minSamples || embeddings.size > model.maxSamples) {
            throw BadRequestException(
                "Sample count ${embeddings.size} must be between ${model.minSamples} and ${model.maxSamples}"
            )
        }
        for ((idx, vec) in embeddings.withIndex()) {
            if (vec.size != model.dimensions) {
                throw BadRequestException(
                    "Embedding #$idx has dimension ${vec.size}; expected ${model.dimensions}"
                )
            }
            var sumSquares = 0.0
            for (v in vec) {
                if (!v.isFinite()) {
                    throw BadRequestException("Embedding #$idx contains non-finite value")
                }
                sumSquares += v * v
            }
            val norm = sqrt(sumSquares)
            if (norm < MIN_NORM || norm > MAX_NORM) {
                throw BadRequestException(
                    "Embedding #$idx L2 norm ($norm) is outside allowed range [$MIN_NORM, $MAX_NORM]"
                )
            }
        }
        if (storedProfile != null &&
            storedProfile.modelId == modelId &&
            storedProfile.dimensions != model.dimensions
        ) {
            throw BadRequestException(
                "Stored profile dimension ${storedProfile.dimensions} conflicts with expected ${model.dimensions}"
            )
        }
    }

    companion object {
        const val MIN_NORM = 0.98
        const val MAX_NORM = 1.02
    }
}

/** Exact text serialization helper for `face_embeddings.embedding_vector`. */
internal object EmbeddingText {
    fun toText(vector: List<Double>): String = vector.joinToString(",")
    fun fromText(text: String): List<Double> = text.split(",").map { it.toDouble() }
}
