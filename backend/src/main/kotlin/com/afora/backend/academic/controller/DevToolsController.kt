package com.afora.backend.academic.controller

import com.afora.backend.academic.dto.StudentSummaryResponse
import com.afora.backend.academic.service.AdminAcademicService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/**
 * Development-only admin utilities (fake face enrollment & Firebase test-user provisioning).
 * Never registered in production: requires both the `dev` profile and `afora.dev-tools.enabled=true`.
 */
@Tag(name = "Dev Tools (dev profile only)")
@RestController
@RequestMapping("/admin/dev-tools")
@Profile("dev")
@ConditionalOnProperty(name = ["afora.dev-tools.enabled"], havingValue = "true")
class DevToolsController(
    private val adminAcademicService: AdminAcademicService
) {

    @Operation(summary = "Register Sample Face Profile (dev only)")
    @PostMapping("/students/{studentId}/sample-face-profile")
    fun registerSampleFace(
        @PathVariable studentId: Long
    ): ResponseEntity<StudentSummaryResponse> {
        return ResponseEntity.ok(adminAcademicService.registerSampleFace(studentId))
    }

    @Operation(summary = "Provision Test Users in Firebase Auth (dev only)")
    @PostMapping("/test-users/provision")
    fun provisionTestUsers(): ResponseEntity<List<Map<String, String>>> {
        return ResponseEntity.ok(adminAcademicService.provisionDefaultTestUsers())
    }
}
