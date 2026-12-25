package com.afora.backend.common.config

import jakarta.annotation.PostConstruct
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Component

/**
 * Fails startup in production if `CORS_ORIGINS` is unset, contains a wildcard,
 * or still points at a placeholder domain.
 */
@Component
@Profile("prod")
class CorsOriginsValidator(
    @Value("\${cors.allowed-origins:}") private val allowedOrigins: String
) {
    @PostConstruct
    fun validate() {
        val origins = allowedOrigins.split(",").map { it.trim() }.filter { it.isNotEmpty() }
        require(origins.isNotEmpty()) {
            "CORS_ORIGINS must be set in the prod profile (no empty default allowed)."
        }
        for (origin in origins) {
            require(!origin.contains("*")) {
                "CORS_ORIGINS must not contain wildcard '*' in prod: '$origin'."
            }
            val lower = origin.lowercase()
            require(!lower.contains("your-") && !lower.contains("example")) {
                "CORS_ORIGINS must not contain a placeholder host in prod: '$origin'."
            }
        }
    }
}
