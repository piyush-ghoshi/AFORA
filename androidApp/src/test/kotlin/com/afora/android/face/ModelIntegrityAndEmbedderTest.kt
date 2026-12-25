package com.afora.android.face

import com.afora.shared.face.FaceModelContract
import org.junit.Assert.assertThrows
import org.junit.Test

class ModelIntegrityAndEmbedderTest {

    private val contract = FaceModelContract(
        modelId = "test-model-v1",
        dimensions = 4,
        inputSize = 2,
        sha256 = ModelIntegrity.sha256Hex(byteArrayOf(1, 2, 3, 4))
    )

    @Test
    fun `verify accepts matching hash and rejects corrupted or empty bytes`() {
        ModelIntegrity.verify(byteArrayOf(1, 2, 3, 4), contract)
        assertThrows(EmbedderUnavailableException::class.java) {
            ModelIntegrity.verify(byteArrayOf(), contract)
        }
        assertThrows(EmbedderUnavailableException::class.java) {
            ModelIntegrity.verify(byteArrayOf(9, 9, 9, 9), contract)
        }
    }

    @Test
    fun `embedder throws EmbedderUnavailableException on missing or corrupted model instead of zero vector`() {
        val corrupted = TfliteFaceEmbedder(
            modelBytesProvider = { byteArrayOf(0, 0, 0, 0) },
            contract = contract
        )
        val crop = AlignedFaceCrop(IntArray(4) { 0x00808080 }, size = 2)
        assertThrows(EmbedderUnavailableException::class.java) {
            corrupted.embed(crop)
        }

        val missing = TfliteFaceEmbedder(
            modelBytesProvider = { throw RuntimeException("asset not found") },
            contract = contract
        )
        assertThrows(EmbedderUnavailableException::class.java) {
            missing.embed(crop)
        }
    }
}
