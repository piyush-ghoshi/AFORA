import React, { useState, useEffect } from 'react';
import { api } from './api';
import { getSession, setUnauthorizedHandler, signOutAdmin } from './auth';
import LoginGate from './components/LoginGate';
import Sidebar from './components/Sidebar';
import Overview from './components/Overview';
import AcademicHierarchyView from './components/AcademicHierarchyView';
import TeachersView from './components/TeachersView';
import StudentsFaceView from './components/StudentsFaceView';
import ClassSectionsView from './components/ClassSectionsView';
import TimetableView from './components/TimetableView';
import ExamTimetableView from './components/ExamTimetableView';
import NotificationsView from './components/NotificationsView';
import GenerateSessionsModal from './components/GenerateSessionsModal';
import { RefreshCw, CheckCircle, AlertTriangle, Sun, Moon, Menu } from 'lucide-react';

export default function App() {
  const [authSession, setAuthSession] = useState(() => getSession());
  const [currentTab, setCurrentTab] = useState('overview');
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('afora_admin_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('afora_admin_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  // Core Institutional & Master Data
  const [programs, setPrograms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [classSections, setClassSections] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [examSchedules, setExamSchedules] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Modals & UI States
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [initialBatchEnrollSectionId, setInitialBatchEnrollSectionId] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const loadAllData = async () => {
    try {
      const results = await Promise.allSettled([
        api.getPrograms(),
        api.getBranches(),
        api.getTeachers(),
        api.getSubjects(),
        api.getStudents(),
        api.getClassSections(),
        api.getTimetableSlots(),
        api.getExamSchedules(),
        api.getNotifications()
      ]);

      const [progRes, brRes, tRes, subRes, stRes, secRes, slotRes, examRes, noticeRes] = results;

      if (progRes.status === 'fulfilled') setPrograms(progRes.value || []);
      if (brRes.status === 'fulfilled') setBranches(brRes.value || []);
      if (tRes.status === 'fulfilled') setTeachers(tRes.value || []);
      if (subRes.status === 'fulfilled') setSubjects(subRes.value || []);
      if (stRes.status === 'fulfilled') setStudents(stRes.value || []);
      if (secRes.status === 'fulfilled') setClassSections(secRes.value || []);
      if (slotRes.status === 'fulfilled') setTimetableSlots(slotRes.value || []);
      if (examRes.status === 'fulfilled') setExamSchedules(examRes.value || []);
      if (noticeRes.status === 'fulfilled') setNotifications(noticeRes.value || []);

      const failures = results.filter(r => r.status === 'rejected');
      if (failures.length === results.length) {
        setIsConnected(false);
        showNotification(`Connection error: ${failures[0].reason?.message || 'Unable to reach backend'}`, 'error');
      } else if (failures.length > 0) {
        setIsConnected(true);
        showNotification(`Partial sync warning: ${failures[0].reason?.message || 'Some data failed to load'}`, 'error');
      } else {
        setIsConnected(true);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      setIsConnected(false);
      showNotification(`Connection error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthSession(null);
      setIsConnected(false);
    });
  }, []);

  useEffect(() => {
    if (!authSession) {
      setLoading(false);
      return;
    }
    loadAllData();
    // Heartbeat every 25 seconds
    const interval = setInterval(() => {
      api.checkHealth().then(ok => setIsConnected(ok));
    }, 25000);
    return () => clearInterval(interval);
  }, [authSession]);

  if (!authSession) {
    return (
      <LoginGate
        onSignedIn={(session) => {
          setLoading(true);
          setAuthSession(session);
        }}
      />
    );
  }

  const handleRefresh = () => {
    setRefreshing(true);
    loadAllData();
  };

  // -------------------------------------------------------------------------
  // Handlers for Academic Topology
  // -------------------------------------------------------------------------
  const handleCreateProgram = async (data) => {
    const created = await api.createProgram(data);
    showNotification(`Academic Program "${created.name}" created!`);
    await loadAllData();
  };

  const handleCreateBranch = async (data) => {
    const created = await api.createBranch(data);
    showNotification(`Department Branch "${created.name}" created!`);
    await loadAllData();
  };

  // -------------------------------------------------------------------------
  // Handlers for Faculty / Teachers
  // -------------------------------------------------------------------------
  const handleCreateTeacher = async (data) => {
    const created = await api.createTeacher(data);
    showNotification(`Faculty "${created.fullName}" registered successfully!`);
    await loadAllData();
  };

  const handleUpdateTeacher = async (id, data) => {
    await api.updateTeacher(id, data);
    showNotification('Faculty details updated successfully!');
    await loadAllData();
  };

  const handleDeleteTeacher = async (id) => {
    await api.deleteTeacher(id);
    showNotification('Faculty record removed');
    await loadAllData();
  };

  // -------------------------------------------------------------------------
  // Handlers for Students & Biometrics
  // -------------------------------------------------------------------------
  const handleCreateStudent = async (data) => {
    const created = await api.createStudent(data);
    showNotification(`Student "${created.fullName}" (${created.rollNumber}) registered!`);
    await loadAllData();
  };

  const handleUpdateStudent = async (id, data) => {
    await api.updateStudent(id, data);
    showNotification('Student profile updated successfully!');
    await loadAllData();
  };

  const handleDeleteStudent = async (id) => {
    await api.deleteStudent(id);
    showNotification('Student record removed');
    await loadAllData();
  };

  const handleEnrollSampleFace = async (studentId) => {
    const updated = await api.recreateFaceEmbedding(studentId);
    showNotification(`192-d MobileFaceNet profile generated/re-created in-place!`);
    setStudents(prev => prev.map(s => s.id === studentId ? { ...s, ...updated } : s));
  };

  const handleDeleteFaceProfile = async (studentId) => {
    await api.deleteFaceProfile(studentId);
    showNotification(`Biometric profile purged for student #${studentId}`);
    setStudents(prev => prev.map(s => s.id === studentId ? { ...s, hasFaceProfile: false, embeddingCount: 0 } : s));
  };

  // -------------------------------------------------------------------------
  // Handlers for Classes & Timetable
  // -------------------------------------------------------------------------
  const handleCreateSection = async (data) => {
    const created = await api.createClassSection(data);
    showNotification(`Class Section "${created.name}" created successfully!`);
    await loadAllData();
  };

  const handleCreateSlot = async (data) => {
    const created = await api.createTimetableSlot(data);
    showNotification(`Recurring weekly slot added on ${created.dayOfWeekName || 'scheduled day'} (${created.startTime}-${created.endTime})!`);
    await loadAllData();
  };

  const handleBatchEnroll = async (classSectionId, rollNumbers) => {
    const res = await api.batchEnroll(classSectionId, rollNumbers);
    showNotification(`Batch enrolled ${res.enrolledCount} students into ${res.classSectionName}!`);
    await loadAllData();
    return res;
  };

  const handleGenerateSessions = async (daysAhead, classSectionId) => {
    const res = await api.generateSessions(daysAhead, classSectionId);
    showNotification(`Generated ${res.generatedCount} lecture sessions for the next ${daysAhead} days!`);
    await loadAllData();
    return res;
  };

  const handleOpenBatchEnroll = (sectionId) => {
    setInitialBatchEnrollSectionId(sectionId);
    setCurrentTab('students');
  };

  // -------------------------------------------------------------------------
  // Handlers for Exams & Notifications
  // -------------------------------------------------------------------------
  const handleCreateExamSchedule = async (data) => {
    await api.createExamSchedule(data);
    showNotification(`Scheduled examination paper for ${data.subjectCode} on ${data.examDate}!`);
    await loadAllData();
  };

  const handleDeleteExamSchedule = async (id) => {
    await api.deleteExamSchedule(id);
    showNotification('Examination slot removed');
    await loadAllData();
  };

  const handleCreateNotification = async (data) => {
    await api.createNotification(data);
    showNotification('Announcement broadcasted across campus!');
    await loadAllData();
  };

  const handleDeleteNotification = async (id) => {
    await api.deleteNotification(id);
    showNotification('Notice dismissed');
    await loadAllData();
  };

  const getPageTitle = () => {
    switch (currentTab) {
      case 'hierarchy': return { title: 'Institutional Academic Topology', subtitle: 'Degrees, Programs, Branches, Semesters, and Course Catalog' };
      case 'teachers': return { title: 'Faculty & Teachers Registry', subtitle: 'Independent instructor master records, department assignments, and teaching workloads' };
      case 'students': return { title: 'Independent Students & Biometrics', subtitle: 'Master student registry, gender avatars, 192-d MobileFaceNet biometrics, and attendance' };
      case 'classes': return { title: 'Class Sections Studio', subtitle: 'Course offerings, room assignments, and faculty instructor bindings' };
      case 'timetable': return { title: 'Multi-Dimensional Timetable Matrix', subtitle: 'Recurring lecture schedule matrix across weekdays with clash avoidance' };
      case 'exams': return { title: 'Institutional Examination Timetable', subtitle: 'Examination schedule matrix, seating blocks, and uploadable media circulars' };
      case 'notifications': return { title: 'Notice Board & Alerts System', subtitle: 'Campus broadcasts, statutory attendance debarment warnings, and circular announcements' };
      default: return { title: 'Executive Overview', subtitle: 'Institutional academic operations and biometric system monitoring' };
    }
  };

  const pageInfo = getPageTitle();

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: notification.type === 'error' ? 'var(--danger-bg)' : 'var(--bg-surface-elevated)',
            border: `1px solid ${notification.type === 'error' ? 'var(--danger)' : 'var(--success)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '14px 20px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            zIndex: 100,
            maxWidth: '420px',
            animation: 'modalFadeIn 200ms ease-out',
          }}
        >
          {notification.type === 'error' ? (
            <AlertTriangle size={20} color="var(--danger)" />
          ) : (
            <CheckCircle size={20} color="var(--success)" />
          )}
          <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{notification.msg}</span>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setInitialBatchEnrollSectionId(null);
          setCurrentTab(tab);
        }}
        isConnected={isConnected}
        onOpenGenerateModal={() => setIsGenerateModalOpen(true)}
        onSignOut={() => {
          signOutAdmin();
          setAuthSession(null);
        }}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <main className="main-content">
        {/* Header Bar */}
        <header className="content-header">
          <div className="header-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="header-title">{pageInfo.title}</h1>
              <p className="header-subtitle">{pageInfo.subtitle}</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              className="btn btn-secondary btn-icon"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              className="btn btn-secondary"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
              <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
            </button>
          </div>
        </header>

        {/* Tab Content Display */}
        <div className="content-body">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
              <RefreshCw size={36} className="spin" style={{ margin: '0 auto 16px', color: 'var(--primary-500)' }} />
              <p style={{ fontSize: '1.1rem' }}>Loading Institutional Academic Suite...</p>
            </div>
          ) : (
            <>
              {currentTab === 'overview' && (
                <Overview
                  classSections={classSections}
                  teachers={teachers}
                  students={students}
                  timetableSlots={timetableSlots}
                  examSchedules={examSchedules}
                  notifications={notifications}
                  onOpenGenerateModal={() => setIsGenerateModalOpen(true)}
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                />
              )}

              {currentTab === 'hierarchy' && (
                <AcademicHierarchyView
                  programs={programs}
                  branches={branches}
                  subjects={subjects}
                  classSections={classSections}
                  onCreateProgram={handleCreateProgram}
                  onCreateBranch={handleCreateBranch}
                />
              )}

              {currentTab === 'teachers' && (
                <TeachersView
                  teachers={teachers}
                  timetableSlots={timetableSlots}
                  classSections={classSections}
                  onCreateTeacher={handleCreateTeacher}
                  onUpdateTeacher={handleUpdateTeacher}
                  onDeleteTeacher={handleDeleteTeacher}
                />
              )}

              {currentTab === 'students' && (
                <StudentsFaceView
                  students={students}
                  classSections={classSections}
                  onEnrollSampleFace={handleEnrollSampleFace}
                  onDeleteFaceProfile={handleDeleteFaceProfile}
                  onBatchEnroll={handleBatchEnroll}
                  onCreateStudent={handleCreateStudent}
                  onUpdateStudent={handleUpdateStudent}
                  onDeleteStudent={handleDeleteStudent}
                  initialSectionId={initialBatchEnrollSectionId}
                />
              )}

              {currentTab === 'classes' && (
                <ClassSectionsView
                  classSections={classSections}
                  subjects={subjects}
                  teachers={teachers}
                  onCreateSection={handleCreateSection}
                  onOpenBatchEnroll={handleOpenBatchEnroll}
                />
              )}

              {currentTab === 'timetable' && (
                <TimetableView
                  timetableSlots={timetableSlots}
                  classSections={classSections}
                  teachers={teachers}
                  onCreateSlot={handleCreateSlot}
                  onOpenGenerateModal={() => setIsGenerateModalOpen(true)}
                />
              )}

              {currentTab === 'exams' && (
                <ExamTimetableView
                  examSchedules={examSchedules}
                  subjects={subjects}
                  onCreateExamSchedule={handleCreateExamSchedule}
                  onDeleteExamSchedule={handleDeleteExamSchedule}
                />
              )}

              {currentTab === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  onCreateNotification={handleCreateNotification}
                  onDeleteNotification={handleDeleteNotification}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Generate Sessions Modal */}
      {isGenerateModalOpen && (
        <GenerateSessionsModal
          isOpen={isGenerateModalOpen}
          onClose={() => setIsGenerateModalOpen(false)}
          classSections={classSections}
          onGenerate={handleGenerateSessions}
        />
      )}
    </div>
  );
}
