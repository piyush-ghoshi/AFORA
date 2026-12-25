package com.afora.android.face

import android.content.res.AssetManager
import com.afora.shared.face.EmbeddingMath
import com.afora.shared.face.FaceModelContract
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest

/**
 * Upright, margin-expanded, roll-cancelled face crop resized to the model's input size.
 * Decouples pure geometry/pipeline code from ML Kit's internal APIs.
 */
class AlignedFaceCrop(
    val pixels: IntArray,
    val size: Int
) {
    init {
        require(size > 0) { "size must be positive" }
        require(pixels.size == size * size) { "pixels.size must equal size*size" }
    }
}

class EmbedderUnavailableException(message: String, cause: Throwable? = null) :
    RuntimeException(message, cause)

interface FaceEmbedder {
    /**
     * Produces a finite unit-norm embedding vector for [crop].
     * Throws [EmbedderUnavailableException] if the model is missing, corrupted, or fails.
     * Never returns an all-zero or placeholder vector.
     */
    fun embed(crop: AlignedFaceCrop): FloatArray
    fun close() {}
}

object ModelIntegrity {
    fun sha256Hex(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        return digest.joinToString("") { "%02X".format(it) }
    }

    fun verify(bytes: ByteArray, contract: FaceModelContract) {
        if (bytes.isEmpty()) {
            throw EmbedderUnavailableException("Face model asset is empty for ${contract.modelId}")
        }
        val actual = sha256Hex(bytes)
        if (!actual.equals(contract.sha256, ignoreCase = true)) {
            throw EmbedderUnavailableException(
                "Face model integrity check failed for ${contract.modelId}: hash mismatch"
            )
        }
    }
}

/**
 * Thread-safe singleton TFLite face embedder.
 * Checks model SHA-256 once on load and serializes `Interpreter.run` behind a lock.
 */
class TfliteFaceEmbedder(
    private val modelBytesProvider: () -> ByteArray,
    private val contract: FaceModelContract,
    private val interpreterFactory: (ByteBuffer) -> Interpreter = { buffer ->
        Interpreter(buffer, Interpreter.Options().apply { setNumThreads(4) })
    }
) : FaceEmbedder {

    constructor(
        assets: AssetManager,
        assetName: String,
        contract: FaceModelContract
    ) : this(
        modelBytesProvider = { assets.open(assetName).use { it.readBytes() } },
        contract = contract
    )

    private val lock = Any()
    private var interpreter: Interpreter? = null
    private var initError: EmbedderUnavailableException? = null
    private var initialized = false

    private fun ensureInterpreter(): Interpreter {
        if (initialized) {
            interpreter?.let { return it }
            throw initError ?: EmbedderUnavailableException("Face embedder unavailable")
        }
        initialized = true
        return try {
            val bytes = modelBytesProvider()
            ModelIntegrity.verify(bytes, contract)
            val buffer = ByteBuffer.allocateDirect(bytes.size).apply {
                order(ByteOrder.nativeOrder())
                put(bytes)
                rewind()
            }
            interpreterFactory(buffer).also { interpreter = it }
        } catch (e: EmbedderUnavailableException) {
            initError = e
            throw e
        } catch (e: Exception) {
            val wrapped = EmbedderUnavailableException("Failed to initialize face embedder", e)
            initError = wrapped
            throw wrapped
        }
    }

    override fun embed(crop: AlignedFaceCrop): FloatArray {
        if (crop.size != contract.inputSize) {
            throw EmbedderUnavailableException(
                "Expected crop size ${contract.inputSize}, got ${crop.size}"
            )
        }

        val inputBuffer = ByteBuffer.allocateDirect(1 * crop.size * crop.size * 3 * 4).apply {
            order(ByteOrder.nativeOrder())
        }
        for (pixel in crop.pixels) {
            inputBuffer.putFloat(((pixel shr 16 and 0xFF) - 127.5f) / 128.0f)
            inputBuffer.putFloat(((pixel shr 8 and 0xFF) - 127.5f) / 128.0f)
            inputBuffer.putFloat(((pixel and 0xFF) - 127.5f) / 128.0f)
        }

        val outputArray = Array(1) { FloatArray(contract.dimensions) }
        synchronized(lock) {
            val interp = ensureInterpreter()
            try {
                interp.run(inputBuffer, outputArray)
            } catch (e: Exception) {
                throw EmbedderUnavailableException("Face embedding inference failed", e)
            }
        }

        return EmbeddingMath.finalize(outputArray[0])
            ?: throw EmbedderUnavailableException("Model produced invalid zero or non-finite embedding")
    }

    override fun close() {
        synchronized(lock) {
            interpreter?.close()
            interpreter = null
        }
    }
}
