package com.afora.backend.common.security

import com.afora.backend.user.entity.UserRole
import com.afora.backend.user.repository.UserRepository
import org.springframework.security.authorization.AuthorizationDecision
import org.springframework.security.authorization.AuthorizationManager
import org.springframework.security.core.Authentication
import org.springframework.security.web.access.intercept.RequestAuthorizationContext
import org.springframework.stereotype.Component
import java.util.function.Supplier

/**
 * Authorization manager for `/admin/` routes.
 *
 * Always resolves the verified Firebase UID against the database (`users.role` and
 * `users.active`) rather than trusting token custom claims. Anonymous or unauthenticated
 * callers are rejected with 401 by the configured authentication entry point; authenticated
 * non-admin or inactive-admin callers receive 403.
 */
@Component
class AdminAuthorizationManager(
    private val userRepository: UserRepository
) : AuthorizationManager<RequestAuthorizationContext> {

    override fun check(
        authenticationSupplier: Supplier<Authentication>,
        context: RequestAuthorizationContext
    ): AuthorizationDecision {
        val authentication = authenticationSupplier.get()
        if (authentication == null || !authentication.isAuthenticated) {
            return AuthorizationDecision(false)
        }

        val firebaseUid = authentication.principal as? String
            ?: return AuthorizationDecision(false)

        if (firebaseUid.isBlank() || firebaseUid == "anonymousUser") {
            return AuthorizationDecision(false)
        }

        val user = userRepository.findByFirebaseUid(firebaseUid).orElse(null)
            ?: return AuthorizationDecision(false)

        return AuthorizationDecision(user.active && user.role == UserRole.ADMIN)
    }
}
