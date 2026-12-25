package com.afora.backend.common.security

import com.afora.backend.user.entity.User
import com.afora.backend.user.entity.UserRole
import com.afora.backend.user.repository.UserRepository
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.security.authentication.AnonymousAuthenticationToken
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.web.access.intercept.RequestAuthorizationContext
import java.util.Optional
import java.util.function.Supplier

class AdminAuthorizationManagerTest {

    private val userRepository = mockk<UserRepository>()
    private val manager = AdminAuthorizationManager(userRepository)
    private val context = RequestAuthorizationContext(MockHttpServletRequest())

    private fun userWith(role: UserRole, active: Boolean) = User(
        id = 1L,
        firebaseUid = "uid-1",
        email = "user@afora.edu",
        firstName = "Test",
        lastName = "User",
        role = role,
        active = active
    )

    @Test
    fun `active admin is granted`() {
        every { userRepository.findByFirebaseUid("uid-1") } returns Optional.of(userWith(UserRole.ADMIN, true))
        val auth = UsernamePasswordAuthenticationToken("uid-1", null, listOf(SimpleGrantedAuthority("ROLE_USER")))

        assertTrue(manager.check(Supplier { auth }, context).isGranted)
    }

    @Test
    fun `inactive admin is denied`() {
        every { userRepository.findByFirebaseUid("uid-1") } returns Optional.of(userWith(UserRole.ADMIN, false))
        val auth = UsernamePasswordAuthenticationToken("uid-1", null, listOf(SimpleGrantedAuthority("ADMIN")))

        assertFalse(manager.check(Supplier { auth }, context).isGranted)
    }

    @Test
    fun `student claiming ADMIN authority in token is denied`() {
        every { userRepository.findByFirebaseUid("uid-1") } returns Optional.of(userWith(UserRole.STUDENT, true))
        val auth = UsernamePasswordAuthenticationToken("uid-1", null, listOf(SimpleGrantedAuthority("ADMIN")))

        assertFalse(manager.check(Supplier { auth }, context).isGranted)
    }

    @Test
    fun `teacher is denied`() {
        every { userRepository.findByFirebaseUid("uid-1") } returns Optional.of(userWith(UserRole.TEACHER, true))
        val auth = UsernamePasswordAuthenticationToken("uid-1", null, listOf(SimpleGrantedAuthority("TEACHER")))

        assertFalse(manager.check(Supplier { auth }, context).isGranted)
    }

    @Test
    fun `anonymous caller is denied`() {
        val auth = AnonymousAuthenticationToken("key", "anonymousUser", listOf(SimpleGrantedAuthority("ROLE_ANONYMOUS")))

        assertFalse(manager.check(Supplier { auth }, context).isGranted)
    }

    @Test
    fun `unknown firebase uid is denied`() {
        every { userRepository.findByFirebaseUid("uid-missing") } returns Optional.empty()
        val auth = UsernamePasswordAuthenticationToken("uid-missing", null, emptyList())

        assertFalse(manager.check(Supplier { auth }, context).isGranted)
    }
}
