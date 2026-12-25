package com.afora.android.ui.dashboard.profile

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.ui.text.style.TextOverflow
import com.afora.android.ui.theme.CardBorder
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EventAvailable
import androidx.compose.material.icons.filled.Face
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.RateReview
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.afora.android.ui.auth.components.NameTextField
import com.afora.android.ui.components.AforaBottomBar
import com.afora.android.ui.components.AforaCard
import com.afora.android.ui.components.BottomBarItem
import com.afora.android.ui.components.ErrorBox
import com.afora.android.ui.components.InfoBanner
import com.afora.android.ui.components.InitialsAvatar
import com.afora.android.ui.components.LoadingBox
import com.afora.android.ui.components.MonoTextStyle
import com.afora.android.ui.components.StatusChip
import com.afora.android.ui.dashboard.ExamScheduleUiItem
import com.afora.android.ui.dashboard.ProfileUiState
import com.afora.android.ui.theme.StatusAbsent
import com.afora.android.ui.theme.StatusPresent
import com.afora.android.ui.theme.StatusPresentContainer
import com.afora.shared.domain.model.TimetableSlot
import com.afora.shared.domain.model.User

/**
 * Enhanced Profile Screen in Android Mobile App.
 *
 * Full institutional credentials, attendance health, avatar gender selection,
 * 192-d biometric face status with in-place re-creation, examination schedules,
 * and teacher personal timetables.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    uiState: ProfileUiState,
    onFirstNameChange: (String) -> Unit,
    onLastNameChange: (String) -> Unit,
    onSave: () -> Unit,
    onBackClick: () -> Unit,
    onLogout: () -> Unit,
    onRetry: () -> Unit = {},
    onNavigateHome: () -> Unit = {},
    onNavigateToLeave: () -> Unit = {},
    onNavigateToLeaveReview: () -> Unit = {},
    onNavigateToFaceRegistration: () -> Unit = {},
    onNavigateToAttendance: () -> Unit = {},
    onAvatarGenderChange: ((String) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val role = (uiState as? ProfileUiState.Ready)?.user?.role

    Scaffold(
        modifier = modifier,
        topBar = {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, CardBorder)
            ) {
                Row(
                    modifier = Modifier
                        .statusBarsPadding()
                        .padding(horizontal = 4.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = onBackClick) {
                        Icon(Icons.Filled.ArrowBack, contentDescription = "Back")
                    }
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = "Profile & Academic Identity",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        },
        bottomBar = {
            if (role != null) {
                val second = if (role.equals("TEACHER", ignoreCase = true)) {
                    BottomBarItem("Leave Review", Icons.Filled.RateReview, false, onNavigateToLeaveReview)
                } else {
                    BottomBarItem("Leave", Icons.Filled.EventAvailable, false, onNavigateToLeave)
                }
                AforaBottomBar(
                    items = listOf(
                        BottomBarItem("Home", Icons.Filled.Home, false, onNavigateHome),
                        second,
                        BottomBarItem("Profile", Icons.Filled.Person, true) {}
                    )
                )
            }
        }
    ) { padding ->
        when (uiState) {
            is ProfileUiState.Loading -> LoadingBox(Modifier.padding(padding))
            is ProfileUiState.Error -> ErrorBox(uiState.message, onRetry, Modifier.padding(padding))
            is ProfileUiState.Ready -> ReadyContent(
                uiState = uiState,
                onFirstNameChange = onFirstNameChange,
                onLastNameChange = onLastNameChange,
                onSave = onSave,
                onLogout = onLogout,
                onNavigateToFaceRegistration = onNavigateToFaceRegistration,
                onNavigateToAttendance = onNavigateToAttendance,
                onAvatarGenderChange = onAvatarGenderChange,
                modifier = Modifier.padding(padding)
            )
        }
    }
}

@Composable
private fun ReadyContent(
    uiState: ProfileUiState.Ready,
    onFirstNameChange: (String) -> Unit,
    onLastNameChange: (String) -> Unit,
    onSave: () -> Unit,
    onLogout: () -> Unit,
    onNavigateToFaceRegistration: () -> Unit,
    onNavigateToAttendance: () -> Unit,
    onAvatarGenderChange: ((String) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val user = uiState.user
    val isTeacher = user.role.equals("TEACHER", ignoreCase = true)
    val isEligible = uiState.attendancePercentage >= 75.0

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // ── 1. Hero Identity & Avatar Customizer Card ────────────────────────
        AforaCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Box(contentAlignment = Alignment.BottomEnd) {
                    InitialsAvatar(name = user.fullName, size = 88.dp)
                    Box(
                        modifier = Modifier
                            .size(24.dp)
                            .clip(CircleShape)
                            .background(if (uiState.hasFaceProfile) Color(0xFF10B981) else Color(0xFFF59E0B))
                            .border(2.dp, MaterialTheme.colorScheme.surface, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = if (uiState.hasFaceProfile) Icons.Filled.CheckCircle else Icons.Filled.Warning,
                            contentDescription = null,
                            tint = Color.White,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }

                Spacer(Modifier.height(10.dp))
                Text(user.fullName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(4.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatusChip(
                        text = if (isTeacher) "Faculty Instructor" else "Student",
                        containerColor = MaterialTheme.colorScheme.primaryContainer,
                        contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                    StatusChip(
                        text = uiState.avatarGender,
                        containerColor = MaterialTheme.colorScheme.secondaryContainer,
                        contentColor = MaterialTheme.colorScheme.onSecondaryContainer
                    )
                }

                Spacer(Modifier.height(6.dp))
                Text(
                    text = user.email,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                // Avatar Gender Selector for Students
                if (!isTeacher && onAvatarGenderChange != null) {
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(4.dp))
                            .border(BorderStroke(1.dp, CardBorder), RoundedCornerShape(4.dp))
                            .padding(3.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = if (uiState.avatarGender == "MALE") MaterialTheme.colorScheme.primary else Color.Transparent,
                            modifier = Modifier
                                .weight(1f)
                                .clickable { onAvatarGenderChange("MALE") }
                        ) {
                            Row(
                                modifier = Modifier.padding(vertical = 8.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "MALE AVATAR",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (uiState.avatarGender == "MALE") MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = if (uiState.avatarGender == "FEMALE") MaterialTheme.colorScheme.primary else Color.Transparent,
                            modifier = Modifier
                                .weight(1f)
                                .clickable { onAvatarGenderChange("FEMALE") }
                        ) {
                            Row(
                                modifier = Modifier.padding(vertical = 8.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "FEMALE AVATAR",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (uiState.avatarGender == "FEMALE") MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }
        }

        // ── 2. Academic & Enrollment Credentials ──────────────────────────────
        AforaCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = if (isTeacher) "FACULTY CREDENTIALS" else "FULL ENROLLMENT RECORD",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontWeight = FontWeight.Bold
                )

                if (isTeacher) {
                    DetailRow("Employee ID", user.employeeId ?: "EMP001", mono = true)
                    DetailRow("Department", user.department ?: "Computer Science & Engineering")
                    DetailRow("Designation", "Professor & Department Faculty")
                    DetailRow("Office Cabin", "Block C, Faculty Wing #204")
                } else {
                    DetailRow("Roll Number", user.rollNumber ?: "2024CS001", mono = true)
                    DetailRow("Permanent Reg. (PRN)", uiState.prn, mono = true)
                    DetailRow("Department / Branch", user.department ?: "Computer Science & Engineering")
                    DetailRow("Admission Batch", "${user.batch ?: "2024"} (2024 - 2028)")
                    DetailRow("Current Term", user.semester ?: "Semester 5 (Autumn)")
                }
            }
        }

        // ── 3. Statutory Attendance & Compliance Meter (Students Only) ────────
        if (!isTeacher) {
            AforaCard(modifier = Modifier.fillMaxWidth().clickable(onClick = onNavigateToAttendance)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Statutory Attendance Status",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = if (isEligible) "Cleared for End-Semester Examinations" else "Debarment Warning (< 75% Requirement)",
                                style = MaterialTheme.typography.bodySmall,
                                color = if (isEligible) Color(0xFF10B981) else Color(0xFFEF4444),
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        Text(
                            text = "${uiState.attendancePercentage}%",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (isEligible) Color(0xFF10B981) else Color(0xFFEF4444)
                        )
                    }

                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "${uiState.presentCount} of ${uiState.totalCount} lecture sessions attended",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "View Course Breakdown & History",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.width(4.dp))
                        Icon(
                            imageVector = Icons.Filled.ArrowForward,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }
            }
        }

        // ── 4. Smart Biometrics with In-Place Re-creation Action (Students) ────
        if (!isTeacher) {
            AforaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.CameraAlt,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(24.dp)
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "MobileFaceNet Biometrics",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = when (uiState.faceStatus) {
                                        "ACTIVE" -> "Profile active & verified"
                                        "LEGACY" -> "Legacy profile — re-enrolment required"
                                        else -> "Biometrics not enrolled yet"
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                        Spacer(Modifier.width(8.dp))
                        StatusChip(
                            text = when (uiState.faceStatus) {
                                "ACTIVE" -> "Enrolled"
                                "LEGACY" -> "Re-enrol"
                                else -> "Pending"
                            },
                            containerColor = if (uiState.hasFaceProfile) StatusPresentContainer else MaterialTheme.colorScheme.errorContainer,
                            contentColor = if (uiState.hasFaceProfile) StatusPresent else MaterialTheme.colorScheme.onErrorContainer
                        )
                    }

                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "If your facial appearance has changed (spectacles, facial hair, or styling) or camera attendance recognition has dropped, you can re-create your face embedding vector in place.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        lineHeight = 18.sp
                    )

                    Spacer(Modifier.height(14.dp))
                    Button(
                        onClick = onNavigateToFaceRegistration,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(4.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Refresh,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = if (uiState.hasFaceProfile) "Update Biometrics / Face Embedding" else "Enroll Face Biometrics Now",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }

        // ── 5. Upcoming Examination Timetable (Students) ──────────────────────
        if (!isTeacher && uiState.examSchedules.isNotEmpty()) {
            AforaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Filled.CalendarToday, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                            Text(
                                text = "Examination Timetable (Autumn 2026)",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    uiState.examSchedules.forEach { exam ->
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                            border = BorderStroke(1.dp, CardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "${exam.subjectCode} - ${exam.subjectName}",
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.weight(1f),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = "${exam.maxMarks} Marks",
                                        style = MonoTextStyle,
                                        color = MaterialTheme.colorScheme.primary,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "Date: ${exam.examDate} • ${exam.timeSlot}",
                                    style = MonoTextStyle,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = "Venue: ${exam.roomBlock}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
        }

        // ── 6. Teacher Weekly Timetable Schedule (Teachers Only) ──────────────
        if (isTeacher && uiState.weeklyTimetable.isNotEmpty()) {
            AforaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "MY WEEKLY TEACHING SCHEDULE",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontWeight = FontWeight.Bold
                    )

                    val days = mapOf(1 to "Mon", 2 to "Tue", 3 to "Wed", 4 to "Thu", 5 to "Fri")
                    uiState.weeklyTimetable.forEach { slot ->
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                            border = BorderStroke(1.dp, CardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(4.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            text = days[slot.dayOfWeek] ?: "Day",
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = MaterialTheme.colorScheme.onPrimaryContainer
                                        )
                                    }
                                }

                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${slot.subjectCode} - ${slot.subjectName}",
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "${slot.startTime} - ${slot.endTime} • ${slot.roomNumber ?: "Room A-101"}",
                                        style = MonoTextStyle,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // ── 7. Edit Personal Details ──────────────────────────────────────────
        AforaCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Edit Personal Name Details",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(Modifier.height(12.dp))

                NameTextField(
                    label = "First Name",
                    value = uiState.firstName,
                    onValueChange = onFirstNameChange
                )
                Spacer(Modifier.height(8.dp))
                NameTextField(
                    label = "Last Name",
                    value = uiState.lastName,
                    onValueChange = onLastNameChange
                )

                uiState.errorMessage?.let { errorMsg ->
                    Spacer(Modifier.height(8.dp))
                    Text(text = errorMsg, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }

                if (uiState.saveSuccess) {
                    Spacer(Modifier.height(8.dp))
                    Text(text = "Profile updated successfully!", color = StatusPresent, style = MaterialTheme.typography.bodySmall)
                }

                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = onSave,
                    enabled = !uiState.isSaving,
                    shape = RoundedCornerShape(4.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp)
                ) {
                    if (uiState.isSaving) {
                        CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                    } else {
                        Text("Save Changes", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // ── 8. Sign Out ───────────────────────────────────────────────────────
        OutlinedButton(
            onClick = onLogout,
            shape = RoundedCornerShape(4.dp),
            modifier = Modifier.fillMaxWidth().height(48.dp)
        ) {
            Icon(Icons.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text("Sign Out", fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun DetailRow(label: String, value: String?, mono: Boolean = false) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 3.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Top
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
        Spacer(Modifier.width(10.dp))
        Text(
            text = value ?: "Not assigned yet",
            style = if (mono && value != null) MonoTextStyle else MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1.3f)
        )
    }
}