import React from 'react';
import {
  BookOpen,
  Users,
  Calendar,
  Sparkles,
  Award,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  FileText,
  Bell,
  Layers,
  AlertTriangle,
  UserPlus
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
  const enrolledFaces = students.filter(s => s.hasFaceProfile).length;
  const studentsWithRecords = students.filter(s => (s.totalSessions ?? 0) > 0);
  const compliantCount = studentsWithRecords.filter(s => (s.attendancePercentage ?? 0) >= 75).length;
  const debarredCount = studentsWithRecords.length - compliantCount;
  const facePct = Math.round((enrolledFaces / (totalStudents || 1)) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Top Welcome Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(139, 92, 246, 0.15) 50%, rgba(236, 72, 153, 0.1) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.35)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="badge badge-primary">Academic Year 2026-2027</span>
            <span className="badge badge-success">Autumn Semester</span>
          </div>
          <h2 style={{ fontSize: '1.65rem', margin: '8px 0 4px', fontWeight: 800 }}>
            AFORA Academic & Smart Attendance Command Center
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '700px', fontSize: '0.92rem' }}>
            Multi-dimensional institutional operations: College topology, faculty workloads, independent student biometrics (192-d MobileFaceNet), recurring lecture matrices, and examination timetables.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => onNavigateTab('students')}>
            <Users size={16} />
            <span>Manage Students</span>
          </button>
          <button className="btn btn-primary" onClick={onOpenGenerateModal}>
            <Sparkles size={16} />
            <span>Generate Sessions</span>
          </button>
        </div>
      </div>

      {/* 6-Card High-Level KPI Matrix */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
        {/* KPI 1: Students & Biometrics */}
        <div
          className="card clickable"
          onClick={() => onNavigateTab('students')}
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Independent Students
            </div>
            <Users size={20} color="var(--primary-500)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>
            {totalStudents}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
            <div style={{ flex: 1, background: 'var(--bg-surface-elevated)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ width: `${facePct}%`, background: 'var(--success)', height: '100%' }} />
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 600 }}>{facePct}% Enrolled</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            {enrolledFaces} active 192-d biometric face vectors
          </div>
        </div>

        {/* KPI 2: Faculty Instructors */}
        <div
          className="card clickable"
          onClick={() => onNavigateTab('teachers')}
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Faculty Members
            </div>
            <GraduationCap size={20} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>
            {totalTeachers}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
            With departmental assignments & workload metrics
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            Departments: Computer Science, Mathematics, Physics
          </div>
        </div>

        {/* KPI 3: Statutory Attendance Health */}
        <div
          className="card"
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Statutory Attendance (&gt;= 75%)
            </div>
            <CheckCircle2 size={20} color={debarredCount > 0 ? 'var(--warning)' : 'var(--success)'} />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--success)' }}>
            {compliantCount} <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500 }}>/ {totalStudents} Eligible</span>
          </div>
          <div style={{ fontSize: '0.85rem', color: debarredCount > 0 ? 'var(--danger)' : 'var(--success)', marginTop: '6px', fontWeight: 600 }}>
            {debarredCount > 0 ? `${debarredCount} Students Under Debarment Risk` : '100% Statutory Compliance'}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Minimum 75% requirement for End-Semester hall tickets
          </div>
        </div>

        {/* KPI 4: Class Sections */}
        <div
          className="card clickable"
          onClick={() => onNavigateTab('classes')}
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Active Class Sections
            </div>
            <BookOpen size={20} color="var(--primary-500)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>
            {totalClasses}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Cohort classes binding subjects & faculty
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            CS101, CS102, CS103 Section Offerings
          </div>
        </div>

        {/* KPI 5: Weekly Timetable Slots */}
        <div
          className="card clickable"
          onClick={() => onNavigateTab('timetable')}
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Weekly Timetable Matrix
            </div>
            <Calendar size={20} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>
            {totalSlots}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Multi-dimensional recurring lecture slots
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            With automated faculty & room clash detection
          </div>
        </div>

        {/* KPI 6: Examination Schedules */}
        <div
          className="card clickable"
          onClick={() => onNavigateTab('exams')}
          style={{ padding: '22px', background: 'var(--bg-surface)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Examination Papers
            </div>
            <FileText size={20} color="var(--danger)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'var(--text-primary)' }}>
            {totalExams}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Scheduled Autumn 2026 Papers
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            With official downloadable circular media
          </div>
        </div>
      </div>

      {/* Two Column Section: Quick Operations & Recent Notices */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Quick Academic Navigation Actions */}
        <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px' }}>
            Academic Head Management Quick Launch
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => onNavigateTab('students')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <UserPlus size={18} color="var(--primary-500)" />
                <span style={{ fontWeight: 600 }}>Register & Manage Independent Students</span>
              </div>
              <ArrowRight size={16} />
            </button>

            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => onNavigateTab('teachers')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <GraduationCap size={18} color="#8b5cf6" />
                <span style={{ fontWeight: 600 }}>Faculty Directory & Weekly Timetables</span>
              </div>
              <ArrowRight size={16} />
            </button>

            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => onNavigateTab('timetable')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={18} color="#f59e0b" />
                <span style={{ fontWeight: 600 }}>Build Multi-Dimensional Timetable Matrix</span>
              </div>
              <ArrowRight size={16} />
            </button>

            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => onNavigateTab('exams')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileText size={18} color="var(--danger)" />
                <span style={{ fontWeight: 600 }}>Schedule Exam Papers & Upload Circular Media</span>
              </div>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* Live Institutional Broadcasts Feed */}
        <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={18} color="var(--primary-500)" />
              <span>Campus Notice Board</span>
            </h3>
            <button
              className="btn btn-secondary"
              style={{ fontSize: '0.75rem', padding: '4px 10px' }}
              onClick={() => onNavigateTab('notifications')}
            >
              View All Notices
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(notifications || []).slice(0, 3).map(n => (
              <div
                key={n.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-elevated)',
                  border: n.priority === 'URGENT' ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {n.priority === 'URGENT' && <span className="badge badge-danger">URGENT</span>}
                    <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{n.title}</strong>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{n.date}</span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {n.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
