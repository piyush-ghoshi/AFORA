package com.afora.android.ui.dashboard

import com.afora.shared.domain.model.LectureSession
import com.afora.shared.domain.model.TimetableSlot
import com.afora.shared.domain.model.User

// ── Exam Schedule Model for Mobile App ───────────────────────────────────────

data class ExamScheduleUiItem(
    val id: Long,
    val subjectCode: String,
    val subjectName: String,
    val examDate: String,
    val timeSlot: String,
    val roomBlock: String,
    val maxMarks: Int = 100,
    val circularUrl: String? = null
)

// ── Teacher ───────────────────────────────────────────────────────────────────

/**
 * UI state for the teacher dashboard.
 */
sealed class TeacherDashboardUiState {
    object Loading : TeacherDashboardUiState()
    data class Success(val data: TeacherDashboardData) : TeacherDashboardUiState()
    data class Error(val message: String) : TeacherDashboardUiState()
}

data class TeacherDashboardData(
    val user: User,
    val todaySchedule: List<LectureSession> = emptyList(),
    val weeklyTimetable: List<TimetableSlot> = emptyList(),
    val pendingLeaveRequests: Int = 0,
    val pendingQueries: Int = 0
)

// ── Student ───────────────────────────────────────────────────────────────────

/**
 * UI state for the student dashboard.
 */
sealed class StudentDashboardUiState {
    object Loading : StudentDashboardUiState()
    data class Success(val data: StudentDashboardData) : StudentDashboardUiState()
    data class Error(val message: String) : StudentDashboardUiState()
}

data class StudentDashboardData(
    val user: User,
    val attendancePercentage: Double = 0.0,
    val presentCount: Int = 0,
    val totalCount: Int = 0,
    val upcomingClasses: List<TimetableSlot> = emptyList(),
    val pendingLeaveRequests: Int = 0,
    val examSchedules: List<ExamScheduleUiItem> = emptyList()
)

// ── Profile ───────────────────────────────────────────────────────────────────

sealed class ProfileUiState {
    object Loading : ProfileUiState()
    data class Ready(
        val user: User,
        val firstName: String,
        val lastName: String,
        val isSaving: Boolean = false,
        val saveSuccess: Boolean = false,
        val errorMessage: String? = null,
        val prn: String = "PRN20240001",
        val avatarGender: String = "MALE",
        val attendancePercentage: Double = 0.0,
        val presentCount: Int = 0,
        val totalCount: Int = 0,
        val hasFaceProfile: Boolean = false,
        val faceStatus: String = "NONE",
        val faceDimensions: Int = 192,
        val examSchedules: List<ExamScheduleUiItem> = emptyList(),
        val weeklyTimetable: List<TimetableSlot> = emptyList()
    ) : ProfileUiState()
    data class Error(val message: String) : ProfileUiState()
}
