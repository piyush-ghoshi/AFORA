import React from 'react';
import {
  BookOpen,
  Users,
  Calendar,
  CalendarPlus,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  FileText,
  Bell,
  Building2,
  UserCheck,
  Layers
} from 'lucide-react';

export default function Overview({
  classSections,
  teachers,
  students,
  timetableSlots,
  examSchedules,
  notifications,
  onOpenGenerateModal,
  onNavigateTab
}) {
  const totalClasses = classSections.length;
  const totalTeachers = teachers.length;
  const totalStudents = students.length;
  const totalSlots = timetableSlots.length;
  const totalExams = (examSchedules || []).length;
  const totalNotices = (notifications || []).length;
  const enrolledFaces = students.filter(s => s.hasFaceProfile).length;
  const studentsWithRecords = students.filter(s => (s.totalSessions ?? 0) > 0);
  const compliantCount = studentsWithRecords.filter(s => (s.attendancePercentage ?? 0) >= 75).length;
  const debarredCount = studentsWithRecords.length - compliantCount;
  const facePct = Math.round((enrolledFaces / (totalStudents || 1)) * 100);

  // Compute live departmental summary from real teachers, students, and sections
  const deptNames = Array.from(
    new Set([
      ...teachers.map(t => t.department).filter(Boolean),
      ...students.map(s => s.department).filter(Boolean)
    ])
  ).sort();

  const deptRows = deptNames.map(dept => {
    const deptTeachers = teachers.filter(t => t.department === dept);
    const deptStudents = students.filter(s => s.department === dept);
    const deptFaces = deptStudents.filter(s => s.hasFaceProfile).length;
    const deptSections = classSections.filter(cs =>
      deptTeachers.some(t => t.id === cs.teacherId)
    );
    return {
      dept,
      facultyCount: deptTeachers.length,
      studentCount: deptStudents.length,
      sectionCount: deptSections.length,
      faceCount: deptFaces
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Institutional Header Strip */}
      <div
        className="card"
        style={{
          borderLeft: '4px solid var(--primary-500)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-primary">Academic Year 2026–2027</span>
            <span className="badge badge-success">Autumn 2026 Term</span>
            <span className="badge badge-secondary">Registrar Office</span>
          </div>
          <h2 style={{ fontSize: '1.3rem', marginTop: '8px', fontWeight: 700 }}>
            Office of Academic Affairs & Attendance Registry
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: '2px', maxWidth: '680px' }}>
            Centralized administration for faculty workload, class sections, weekly timetables, student enrollment, and verified biometric records.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => onNavigateTab('classes')}>
            <BookOpen size={15} />
            <span>Class Sections</span>
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigateTab('timetable')}>
            <Calendar size={15} />
            <span>Timetable</span>
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigateTab('students')}>
            <UserCheck size={15} />
            <span>Batch Enroll</span>
          </button>
          <button className="btn btn-primary" onClick={onOpenGenerateModal}>
            <CalendarPlus size={15} />
            <span>Generate Sessions</span>
          </button>
        </div>
      </div>

      {/* 6-Card Operational KPI Matrix */}
      <div className="grid-kpi-3">
        <div className="card clickable" onClick={() => onNavigateTab('students')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Enrolled Students
            </span>
            <Users size={18} color="var(--primary-500)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{totalStudents}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
            <div style={{ flex: 1, background: 'var(--bg-surface-hover)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ width: `${facePct}%`, background: 'var(--success)', height: '100%' }} />
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {enrolledFaces} / {totalStudents} Biometric ({facePct}%)
            </span>
          </div>
        </div>

        <div className="card clickable" onClick={() => onNavigateTab('teachers')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Faculty Registry
            </span>
            <GraduationCap size={18} color="var(--primary-500)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{totalTeachers}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Assigned across {deptNames.length} academic departments
          </div>
        </div>

        <div className="card clickable" onClick={() => onNavigateTab('students')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Attendance Standing (&ge;75%)
            </span>
            <ShieldCheck size={18} color="var(--success)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>
            {studentsWithRecords.length > 0 ? `${compliantCount} / ${studentsWithRecords.length}` : 'No records yet'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            {studentsWithRecords.length > 0
              ? `${debarredCount} below 75% threshold`
              : 'Attendance figures update as sessions are marked'}
          </div>
        </div>

        <div className="card clickable" onClick={() => onNavigateTab('classes')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Active Class Sections
            </span>
            <BookOpen size={18} color="var(--primary-500)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{totalClasses}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>Manage sections &amp; enrollments</span>
            <ArrowRight size={13} />
          </div>
        </div>

        <div className="card clickable" onClick={() => onNavigateTab('timetable')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Weekly Timetable Slots
            </span>
            <Calendar size={18} color="var(--info)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{totalSlots}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>Monday – Saturday conflict-free grid</span>
            <ArrowRight size={13} />
          </div>
        </div>

        <div className="card clickable" onClick={() => onNavigateTab('exams')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Exams &amp; Notice Board
            </span>
            <FileText size={18} color="var(--warning)" />
          </div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{totalExams}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            {totalNotices} active institutional notices
          </div>
        </div>
      </div>

      {/* Departmental Breakdown Table + Quick Navigation */}
      <div className="grid-kpi-2">
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={18} color="var(--primary-500)" />
              <h3 className="card-title">Departmental Summary</h3>
            </div>
            <button className="btn btn-secondary" onClick={() => onNavigateTab('hierarchy')}>
              <Layers size={14} />
              <span>Topology</span>
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Faculty</th>
                  <th>Students</th>
                  <th>Sections</th>
                  <th>Biometrics</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map(row => (
                  <tr key={row.dept}>
                    <td style={{ fontWeight: 600 }}>{row.dept}</td>
                    <td>{row.facultyCount}</td>
                    <td>{row.studentCount}</td>
                    <td>{row.sectionCount}</td>
                    <td>
                      <span className="badge badge-secondary">
                        {row.faceCount} / {row.studentCount}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={18} color="var(--primary-500)" />
              <h3 className="card-title">Administrative Operations</h3>
            </div>
            <span className="badge badge-secondary">Quick Workflows</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 14px' }}
              onClick={() => onNavigateTab('classes')}
            >
              <span>1. Create Class Section &amp; Assign Instructor</span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 14px' }}
              onClick={() => onNavigateTab('timetable')}
            >
              <span>2. Schedule Weekly Timetable Slots</span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 14px' }}
              onClick={() => onNavigateTab('students')}
            >
              <span>3. Batch Enroll Students &amp; Audit Face Profiles</span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn btn-primary"
              style={{ justifyContent: 'space-between', padding: '12px 14px' }}
              onClick={onOpenGenerateModal}
            >
              <span>4. Generate Dated Lecture Sessions</span>
              <CalendarPlus size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
