package com.afora.shared.face

/**
 * Pure matching, margin classification, temporal aggregation, duplicate-claim resolution,
 * and compute-budget scheduling. No hardcoded threshold literals live here.
 */
object FaceMatcher {

    /**
     * Returns at most one [ScoredStudent] per distinct studentId, using that student's
     * highest cosine similarity across vectors whose length matches [embedding].
     * Sorted descending by score (ties broken deterministically by studentId ascending).
     */
    fun rank(embedding: FloatArray, enrolled: List<EnrolledVectors>): List<ScoredStudent> {
        if (embedding.isEmpty() || enrolled.isEmpty()) return emptyList()

        val bestByStudent = LinkedHashMap<Long, Double>()
        for (entry in enrolled) {
            var studentBest: Double? = bestByStudent[entry.studentId]
            for (vec in entry.vectors) {
                if (vec.size != embedding.size) continue
                val sim = EmbeddingMath.cosine(embedding, vec)
                if (studentBest == null || sim > studentBest) {
                    studentBest = sim
                }
            }
            if (studentBest != null) {
                bestByStudent[entry.studentId] = studentBest
            }
        }

        return bestByStudent.entries
            .map { (id, score) -> ScoredStudent(id, score) }
            .sortedWith(compareByDescending<ScoredStudent> { it.score }.thenBy { it.studentId })
    }

    /**
     * Classifies the best distinct student in [ranked] under [policy].
     * Returns `null` when [ranked] is empty or below `policy.unmatchedFloor`.
     * Grants `HIGH` only when the best score >= `highConfidence` AND lead over the
     * second-best distinct student >= `ambiguityMargin`.
     */
    fun classify(ranked: List<ScoredStudent>, policy: MatchingPolicy): FrameMatch? {
        if (ranked.isEmpty()) return null
        val best = ranked[0]
        if (best.score < policy.unmatchedFloor) return null

        val secondScore = ranked.getOrNull(1)?.score
        val hasMargin = secondScore == null || (best.score - secondScore) >= policy.ambiguityMargin
        val band = if (best.score >= policy.highConfidence && hasMargin) {
            MatchBand.HIGH
        } else {
            MatchBand.MEDIUM
        }

        return FrameMatch(
            studentId = best.studentId,
            score = best.score,
            band = band
        )
    }
}

/**
 * Temporal consistency filter: a tracked face earns [MatchBand.HIGH] only when the same
 * student is matched at HIGH eligibility for `policy.minConsistentFrames` consecutive
 * observations. Reported score is the mean of those agreeing frames (never the max).
 */
class TrackAggregator(private val policy: MatchingPolicy) {

    private val history = mutableMapOf<Int, ArrayDeque<FrameMatch>>()

    fun observe(trackId: Int, match: FrameMatch?): FrameMatch? {
        if (match == null) {
            history.remove(trackId)
            return null
        }

        val queue = history.getOrPut(trackId) { ArrayDeque() }
        queue.addLast(match)
        while (queue.size > policy.minConsistentFrames) {
            queue.removeFirst()
        }

        val allAgreeHigh = queue.size == policy.minConsistentFrames &&
            queue.all { it.studentId == match.studentId && it.band == MatchBand.HIGH }

        return if (allAgreeHigh) {
            val meanScore = queue.sumOf { it.score } / queue.size
            FrameMatch(
                studentId = match.studentId,
                score = meanScore,
                band = MatchBand.HIGH
            )
        } else {
            val matching = queue.filter { it.studentId == match.studentId }
            val meanScore = matching.sumOf { it.score } / matching.size
            FrameMatch(
                studentId = match.studentId,
                score = meanScore,
                band = MatchBand.MEDIUM
            )
        }
    }

    fun forget(trackId: Int) {
        history.remove(trackId)
    }
}

/**
 * Duplicate-claim cap: if two or more distinct tracked faces in one frame resolve to the
 * same student, every face claiming that student is capped at [MatchBand.MEDIUM].
 */
object FrameResolver {
    fun resolve(perFace: Map<Int, FrameMatch>): Map<Int, FrameMatch> {
        val countsByStudent = mutableMapOf<Long, Int>()
        for (match in perFace.values) {
            countsByStudent[match.studentId] = (countsByStudent[match.studentId] ?: 0) + 1
        }
        return perFace.mapValues { (_, match) ->
            if ((countsByStudent[match.studentId] ?: 0) > 1) {
                match.copy(band = MatchBand.MEDIUM)
            } else {
                match
            }
        }
    }
}

data class TrackState(
    val trackId: Int,
    val isHighConfidence: Boolean,
    val framesSinceLastEmbed: Int
)

/**
 * Compute-budget scheduler: selects at most [maxPerFrame] distinct tracks per sampled frame,
 * prioritizing unresolved tracks before re-verifying already-HIGH tracks.
 */
class EmbeddingScheduler(private val maxPerFrame: Int) {
    init {
        require(maxPerFrame >= 0) { "maxPerFrame must be >= 0" }
    }

    fun select(tracks: List<TrackState>): List<Int> {
        if (maxPerFrame == 0 || tracks.isEmpty()) return emptyList()
        return tracks
            .distinctBy { it.trackId }
            .sortedWith(
                compareBy<TrackState> { it.isHighConfidence }
                    .thenByDescending { it.framesSinceLastEmbed }
                    .thenBy { it.trackId }
            )
            .take(maxPerFrame)
            .map { it.trackId }
    }
}
