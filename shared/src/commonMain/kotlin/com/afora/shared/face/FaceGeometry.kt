package com.afora.shared.face

import kotlin.math.ceil
import kotlin.math.floor

data class IntRect(
    val left: Int,
    val top: Int,
    val right: Int,
    val bottom: Int
) {
    val width: Int get() = right - left
    val height: Int get() = bottom - top
}

class RotatedPixels(
    val pixels: IntArray,
    val width: Int,
    val height: Int
)

data class CropSpec(
    val rect: IntRect,
    val rollCorrectionDegrees: Float
)

/**
 * Pure ARGB pixel rotation and upright/raw coordinate mapping for 90-degree increments.
 */
object PixelRotation {

    fun normalizeDegrees(degrees: Int): Int {
        val mod = degrees % 360
        return if (mod < 0) mod + 360 else mod
    }

    /**
     * Rotates an ARGB pixel grid clockwise by [degrees] (must be a multiple of 90).
     */
    fun rotate(pixels: IntArray, width: Int, height: Int, degrees: Int): RotatedPixels {
        require(width > 0 && height > 0) { "width and height must be positive" }
        require(pixels.size == width * height) {
            "pixels.size (${pixels.size}) must equal width*height (${width * height})"
        }
        val norm = normalizeDegrees(degrees)
        require(norm == 0 || norm == 90 || norm == 180 || norm == 270) {
            "degrees must be a multiple of 90, was $degrees"
        }

        return when (norm) {
            0 -> RotatedPixels(pixels.copyOf(), width, height)
            90 -> {
                val outW = height
                val outH = width
                val out = IntArray(pixels.size)
                for (y in 0 until height) {
                    for (x in 0 until width) {
                        val dstX = height - 1 - y
                        val dstY = x
                        out[dstY * outW + dstX] = pixels[y * width + x]
                    }
                }
                RotatedPixels(out, outW, outH)
            }
            180 -> {
                val out = IntArray(pixels.size)
                for (y in 0 until height) {
                    for (x in 0 until width) {
                        val dstX = width - 1 - x
                        val dstY = height - 1 - y
                        out[dstY * width + dstX] = pixels[y * width + x]
                    }
                }
                RotatedPixels(out, width, height)
            }
            270 -> {
                val outW = height
                val outH = width
                val out = IntArray(pixels.size)
                for (y in 0 until height) {
                    for (x in 0 until width) {
                        val dstX = y
                        val dstY = width - 1 - x
                        out[dstY * outW + dstX] = pixels[y * width + x]
                    }
                }
                RotatedPixels(out, outW, outH)
            }
            else -> error("Unreachable rotation: $norm")
        }
    }

    /**
     * Maps a rectangle from upright space (obtained by rotating raw image clockwise by
     * [rotationDegrees]) back into raw image coordinates.
     */
    fun mapUprightToRaw(
        uprightRect: IntRect,
        rawWidth: Int,
        rawHeight: Int,
        rotationDegrees: Int
    ): IntRect {
        val norm = normalizeDegrees(rotationDegrees)
        return when (norm) {
            0 -> uprightRect
            90 -> IntRect(
                left = uprightRect.top,
                top = rawHeight - uprightRect.right,
                right = uprightRect.bottom,
                bottom = rawHeight - uprightRect.left
            )
            180 -> IntRect(
                left = rawWidth - uprightRect.right,
                top = rawHeight - uprightRect.bottom,
                right = rawWidth - uprightRect.left,
                bottom = rawHeight - uprightRect.top
            )
            270 -> IntRect(
                left = rawWidth - uprightRect.bottom,
                top = uprightRect.left,
                right = rawWidth - uprightRect.top,
                bottom = uprightRect.right
            )
            else -> throw IllegalArgumentException("rotationDegrees must be a multiple of 90, was $rotationDegrees")
        }
    }

    /**
     * Inverse of [mapUprightToRaw]: maps a rectangle from raw image coordinates into
     * upright space produced by rotating clockwise by [rotationDegrees].
     */
    fun mapRawToUpright(
        rawRect: IntRect,
        rawWidth: Int,
        rawHeight: Int,
        rotationDegrees: Int
    ): IntRect {
        val norm = normalizeDegrees(rotationDegrees)
        return when (norm) {
            0 -> rawRect
            90 -> IntRect(
                left = rawHeight - rawRect.bottom,
                top = rawRect.left,
                right = rawHeight - rawRect.top,
                bottom = rawRect.right
            )
            180 -> IntRect(
                left = rawWidth - rawRect.right,
                top = rawHeight - rawRect.bottom,
                right = rawWidth - rawRect.left,
                bottom = rawHeight - rawRect.top
            )
            270 -> IntRect(
                left = rawRect.top,
                top = rawWidth - rawRect.right,
                right = rawRect.bottom,
                bottom = rawWidth - rawRect.left
            )
            else -> throw IllegalArgumentException("rotationDegrees must be a multiple of 90, was $rotationDegrees")
        }
    }
}

/**
 * Computes margin-expanded crop rectangles guaranteed to lie strictly within frame bounds
 * with positive width and height.
 */
object CropGeometry {
    fun alignedCrop(
        frameW: Int,
        frameH: Int,
        box: IntRect,
        rollDegrees: Float,
        margin: Float
    ): CropSpec {
        require(frameW > 0 && frameH > 0) { "Frame dimensions must be positive" }
        require(margin >= 0f && margin.isFinite()) { "margin must be finite and >= 0" }

        val boxW = (box.right - box.left).coerceAtLeast(1)
        val boxH = (box.bottom - box.top).coerceAtLeast(1)
        val padX = ceil(boxW * margin).toInt()
        val padY = floor(boxH * margin).toInt()

        var left = (box.left - padX).coerceIn(0, frameW - 1)
        var top = (box.top - padY).coerceIn(0, frameH - 1)
        var right = (box.right + padX).coerceIn(1, frameW)
        var bottom = (box.bottom + padY).coerceIn(1, frameH)

        if (right <= left) {
            if (left < frameW - 1) {
                right = left + 1
            } else {
                left = (frameW - 1).coerceAtLeast(0)
                right = frameW
            }
        }
        if (bottom <= top) {
            if (top < frameH - 1) {
                bottom = top + 1
            } else {
                top = (frameH - 1).coerceAtLeast(0)
                bottom = frameH
            }
        }

        return CropSpec(
            rect = IntRect(left = left, top = top, right = right, bottom = bottom),
            rollCorrectionDegrees = -rollDegrees
        )
    }
}
