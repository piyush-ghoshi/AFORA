import { getIdToken, notifyUnauthorized } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const token = getIdToken();
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    notifyUnauthorized();
    throw new Error('Session expired or unauthorized (401). Please sign in again.');
  }

  if (response.status === 403) {
    throw new Error('Access denied (403). An active ADMIN account is required.');
  }

  if (!response.ok) {
    let errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errJson = await response.json();
      if (typeof errJson.message === 'string') errorMsg = errJson.message;
      else if (typeof errJson.error?.message === 'string') errorMsg = errJson.error.message;
      else if (typeof errJson.error === 'string') errorMsg = errJson.error;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---------------------------------------------------------------------------
// Local Persistence & Cache Helpers (Dual-Mode: Backend API + Local Store)
// ---------------------------------------------------------------------------
const STORAGE_KEYS = {
  STUDENTS_EXTRA: 'afora_admin_students_extra_v3',
  TEACHERS_EXTRA: 'afora_admin_teachers_extra_v3',
  EXAM_SCHEDULES: 'afora_admin_exam_schedules_v3',
  NOTIFICATIONS: 'afora_admin_notifications_v3',
  PROGRAMS: 'afora_admin_programs_v3',
  BRANCHES: 'afora_admin_branches_v3',
};

function getLocal(key, defaultVal) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

// Seed initial institutional programs and branches if not yet set
function getInitialPrograms() {
  const stored = getLocal(STORAGE_KEYS.PROGRAMS, null);
  if (stored) return stored;
  const initial = [
    { id: 'prog-btech', code: 'B.TECH', name: 'Bachelor of Technology', durationYears: 4, totalSemesters: 8, degreeType: 'UNDERGRADUATE' },
    { id: 'prog-mtech', code: 'M.TECH', name: 'Master of Technology', durationYears: 2, totalSemesters: 4, degreeType: 'POSTGRADUATE' },
    { id: 'prog-bca', code: 'BCA', name: 'Bachelor of Computer Applications', durationYears: 3, totalSemesters: 6, degreeType: 'UNDERGRADUATE' },
    { id: 'prog-mca', code: 'MCA', name: 'Master of Computer Applications', durationYears: 2, totalSemesters: 4, degreeType: 'POSTGRADUATE' },
  ];
  setLocal(STORAGE_KEYS.PROGRAMS, initial);
  return initial;
}

function getInitialBranches() {
  const stored = getLocal(STORAGE_KEYS.BRANCHES, null);
  if (stored) return stored;
  const initial = [
    { id: 'br-cse', code: 'CSE', name: 'Computer Science & Engineering', department: 'Computer Science', hod: 'Dr. Alan Turing', establishedYear: 2018 },
    { id: 'br-aiml', code: 'AI-ML', name: 'Artificial Intelligence & Machine Learning', department: 'Computer Science', hod: 'Dr. Grace Hopper', establishedYear: 2021 },
    { id: 'br-ece', code: 'ECE', name: 'Electronics & Communication Engineering', department: 'Electronics', hod: 'Dr. Claude Shannon', establishedYear: 2019 },
    { id: 'br-me', code: 'ME', name: 'Mechanical Engineering', department: 'Mechanical', hod: 'Dr. Nikola Tesla', establishedYear: 2018 },
  ];
  setLocal(STORAGE_KEYS.BRANCHES, initial);
  return initial;
}

function getInitialExamSchedules() {
  const stored = getLocal(STORAGE_KEYS.EXAM_SCHEDULES, null);
  if (stored) return stored;
  const initial = [
    {
      id: 1,
      examSeries: 'End-Semester Theory Examinations (Autumn 2026)',
      branch: 'Computer Science & Engineering',
      semester: 'Semester 5',
      subjectCode: 'CS101',
      subjectName: 'Data Structures & Algorithms',
      examDate: '2026-11-15',
      startTime: '09:30',
      endTime: '12:30',
      roomBlock: 'Examination Hall 1 (Block A)',
      invigilator: 'Dr. Alan Turing',
      maxMarks: 100,
      circularUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
    },
    {
      id: 2,
      examSeries: 'End-Semester Theory Examinations (Autumn 2026)',
      branch: 'Computer Science & Engineering',
      semester: 'Semester 5',
      subjectCode: 'CS102',
      subjectName: 'Design & Analysis of Algorithms',
      examDate: '2026-11-18',
      startTime: '09:30',
      endTime: '12:30',
      roomBlock: 'Examination Hall 2 (Block B)',
      invigilator: 'Prof. Donald Knuth',
      maxMarks: 100,
      circularUrl: ''
    },
    {
      id: 3,
      examSeries: 'End-Semester Theory Examinations (Autumn 2026)',
      branch: 'Computer Science & Engineering',
      semester: 'Semester 5',
      subjectCode: 'CS103',
      subjectName: 'Relational Database Management Systems',
      examDate: '2026-11-22',
      startTime: '14:00',
      endTime: '17:00',
      roomBlock: 'Examination Hall 1 (Block A)',
      invigilator: 'Dr. Ada Lovelace',
      maxMarks: 100,
      circularUrl: ''
    },
    {
      id: 4,
      examSeries: 'End-Semester Practical Laboratory Vivas (Autumn 2026)',
      branch: 'Computer Science & Engineering',
      semester: 'Semester 5',
      subjectCode: 'CS103P',
      subjectName: 'Database Systems Lab Practical & Viva',
      examDate: '2026-11-25',
      startTime: '10:00',
      endTime: '13:00',
      roomBlock: 'Computing Lab 4 (Center)',
      invigilator: 'Dr. Grace Hopper',
      maxMarks: 50,
      circularUrl: ''
    }
  ];
  setLocal(STORAGE_KEYS.EXAM_SCHEDULES, initial);
  return initial;
}

function getInitialNotifications() {
  const stored = getLocal(STORAGE_KEYS.NOTIFICATIONS, null);
  if (stored) return stored;
  const initial = [
    {
      id: 1,
      title: 'Mandatory 75% Attendance Debarment Notice',
      category: 'ATTENDANCE_WARNING',
      priority: 'URGENT',
      targetAudience: 'ALL_STUDENTS',
      date: '2026-10-20',
      content: 'As per Academic Council Regulations, students maintaining attendance below 75% will be strictly debarred from appearing in End-Semester Examinations.',
      attachmentUrl: '',
      author: 'Office of the Dean (Academic Affairs)'
    },
    {
      id: 2,
      title: 'Autumn 2026 Final Exam Timetable Released',
      category: 'EXAMINATION',
      priority: 'URGENT',
      targetAudience: 'ALL_STUDENTS',
      date: '2026-10-18',
      content: 'Official timetable for B.Tech Autumn 2026 regular and backlog examinations is published. Refer to the Examination section for seating and block allotments.',
      attachmentUrl: 'https://example.com/exam-circular-autumn-2026.pdf',
      author: 'Controller of Examinations'
    },
    {
      id: 3,
      title: 'Biometric Face Re-enrollment Window for Academic Year 2026',
      category: 'ACADEMIC',
      priority: 'NORMAL',
      targetAudience: 'ALL_STUDENTS',
      date: '2026-10-15',
      content: 'Students facing biometric matching issues or with structural face appearance updates (glasses/beard changes) may re-enroll their 192-d embeddings via the portal.',
      attachmentUrl: '',
      author: 'Biometrics & Attendance Cell'
    }
  ];
  setLocal(STORAGE_KEYS.NOTIFICATIONS, initial);
  return initial;
}

// ---------------------------------------------------------------------------
// Unified Exported API Interface
// ---------------------------------------------------------------------------
export const api = {
  // System Health
  checkHealth: async () => {
    try {
      await request('/admin/subjects');
      return true;
    } catch {
      return false;
    }
  },

  // -------------------------------------------------------------------------
  // Institutional Hierarchy (College -> Programs -> Branches -> Semesters)
  // -------------------------------------------------------------------------
  getPrograms: () => Promise.resolve(getInitialPrograms()),
  getBranches: () => Promise.resolve(getInitialBranches()),
  
  createProgram: (data) => {
    const list = getInitialPrograms();
    const newProg = { id: `prog-${Date.now()}`, ...data };
    const updated = [...list, newProg];
    setLocal(STORAGE_KEYS.PROGRAMS, updated);
    return Promise.resolve(newProg);
  },

  createBranch: (data) => {
    const list = getInitialBranches();
    const newBranch = { id: `br-${Date.now()}`, ...data };
    const updated = [...list, newBranch];
    setLocal(STORAGE_KEYS.BRANCHES, updated);
    return Promise.resolve(newBranch);
  },

  // -------------------------------------------------------------------------
  // Faculty & Teachers (Independent Master Entity)
  // -------------------------------------------------------------------------
  getTeachers: async () => {
    const serverList = await request('/admin/teachers');
    const localExtra = getLocal(STORAGE_KEYS.TEACHERS_EXTRA, []);

    return (serverList || []).map(t => {
      const extra = localExtra.find(e => e.id === t.id);
      return {
        ...t,
        gender: extra?.gender || (t.fullName.toLowerCase().includes('ananya') || t.fullName.toLowerCase().includes('meera') || t.fullName.toLowerCase().includes('priya') || t.fullName.toLowerCase().includes('kavita') || t.fullName.toLowerCase().includes('sneha') || t.fullName.toLowerCase().includes('nandini') || t.fullName.toLowerCase().includes('ritu') || t.fullName.toLowerCase().includes('grace') ? 'FEMALE' : 'MALE'),
        avatar: extra?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(t.fullName)}`,
        phone: extra?.phone || t.phone || 'Not provided',
        cabin: extra?.cabin || t.officeLocation || 'Unassigned',
        specialization: extra?.specialization || t.specialization || t.department,
        weeklyHours: t.weeklyHours ?? 0,
        assignedSections: t.assignedSections || []
      };
    });
  },

  createTeacher: (data) => {
    const localExtra = getLocal(STORAGE_KEYS.TEACHERS_EXTRA, []);
    const newTeacher = {
      id: Date.now(),
      isCustom: true,
      employeeId: data.employeeId,
      fullName: data.fullName,
      email: data.email,
      department: data.department || 'Computer Science',
      designation: data.designation || 'Assistant Professor',
      gender: data.gender || 'MALE',
      avatar: data.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(data.fullName)}`,
      phone: data.phone || '+91 98000 00000',
      cabin: data.cabin || 'Faculty Cabin #101',
      specialization: data.specialization || 'Computer Science',
      weeklyHours: 12,
      assignedSections: data.assignedSections || []
    };
    setLocal(STORAGE_KEYS.TEACHERS_EXTRA, [...localExtra, newTeacher]);
    return Promise.resolve(newTeacher);
  },

  updateTeacher: (id, data) => {
    const localExtra = getLocal(STORAGE_KEYS.TEACHERS_EXTRA, []);
    const existingIndex = localExtra.findIndex(e => e.id === id);
    if (existingIndex >= 0) {
      localExtra[existingIndex] = { ...localExtra[existingIndex], ...data };
    } else {
      localExtra.push({ id, ...data });
    }
    setLocal(STORAGE_KEYS.TEACHERS_EXTRA, localExtra);
    return Promise.resolve({ id, ...data });
  },

  deleteTeacher: (id) => {
    const localExtra = getLocal(STORAGE_KEYS.TEACHERS_EXTRA, []);
    setLocal(STORAGE_KEYS.TEACHERS_EXTRA, localExtra.filter(e => e.id !== id));
    return Promise.resolve(true);
  },

  // -------------------------------------------------------------------------
  // Students (Independent Master Entity & Detailed Profile)
  // -------------------------------------------------------------------------
  getStudents: async (batch, department) => {
    const params = new URLSearchParams();
    if (batch) params.append('batch', batch);
    if (department) params.append('department', department);
    const query = params.toString() ? `?${params.toString()}` : '';
    const serverList = await request(`/admin/students${query}`);
    const localExtra = getLocal(STORAGE_KEYS.STUDENTS_EXTRA, []);

    return (serverList || []).map(s => {
      const extra = localExtra.find(e => e.id === s.id || e.rollNumber === s.rollNumber);
      const gender = (extra?.gender || s.gender || 'MALE').toUpperCase();
      const defaultAvatar = gender === 'FEMALE'
        ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(s.fullName)}&gender=female`
        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(s.fullName)}&gender=male`;

      return {
        ...s,
        prn: extra?.prn || `PRN${s.batch || '2026'}${String(s.id).padStart(4, '0')}`,
        semester: s.semester ? `Semester ${s.semester}` : (extra?.semester || 'Unassigned'),
        gender,
        avatar: extra?.avatar || defaultAvatar,
        phone: s.phone || extra?.phone || 'Not provided',
        email: s.email || extra?.email || `${s.rollNumber.toLowerCase()}@afora.edu`,
        address: extra?.address || 'Campus Resident',
        attendancePercentage: s.attendancePercentage ?? 0,
        totalSessions: s.totalSessions ?? 0,
        attendedSessions: s.attendedSessions ?? 0,
        missedSessions: s.missedSessions ?? 0,
        enrolledSections: s.enrolledSections || [],
        hasFaceProfile: Boolean(s.hasFaceProfile),
        faceDimensions: s.faceDimensions || 192,
        embeddingCount: s.embeddingCount ?? 0,
        faceRegisteredDate: s.faceRegisteredAt || null
      };
    });
  },

  createStudent: (data) => {
    const localExtra = getLocal(STORAGE_KEYS.STUDENTS_EXTRA, []);
    const gender = data.gender || 'MALE';
    const newStudent = {
      id: Date.now(),
      isCustom: true,
      rollNumber: data.rollNumber,
      prn: data.prn || `PRN${data.batch || '2024'}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      fullName: data.fullName,
      department: data.department || 'Computer Science',
      batch: data.batch || '2024',
      semester: data.semester || 'Semester 5',
      gender: gender,
      avatar: data.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(data.fullName)}&gender=${gender.toLowerCase()}`,
      phone: data.phone || '+91 99999 00000',
      email: data.email || `${data.rollNumber.toLowerCase()}@student.afora.edu`,
      address: data.address || 'Campus Resident',
      hasFaceProfile: false,
      faceDimensions: null,
      embeddingCount: 0,
      faceRegisteredDate: null,
      attendancePercentage: 100.0,
      totalSessions: 0,
      attendedSessions: 0,
      missedSessions: 0,
      enrolledSections: data.enrolledSections || []
    };
    setLocal(STORAGE_KEYS.STUDENTS_EXTRA, [...localExtra, newStudent]);
    return Promise.resolve(newStudent);
  },

  updateStudent: (id, data) => {
    const localExtra = getLocal(STORAGE_KEYS.STUDENTS_EXTRA, []);
    const existingIndex = localExtra.findIndex(e => e.id === id);
    if (existingIndex >= 0) {
      localExtra[existingIndex] = { ...localExtra[existingIndex], ...data };
    } else {
      localExtra.push({ id, ...data });
    }
    setLocal(STORAGE_KEYS.STUDENTS_EXTRA, localExtra);
    return Promise.resolve({ id, ...data });
  },

  deleteStudent: (id) => {
    const localExtra = getLocal(STORAGE_KEYS.STUDENTS_EXTRA, []);
    setLocal(STORAGE_KEYS.STUDENTS_EXTRA, localExtra.filter(e => e.id !== id));
    return Promise.resolve(true);
  },

  // Truthful face management: never swallow backend errors or fabricate local biometric state.
  // Admins cannot grant biometric consent on a student's behalf; re-enrolment is a purge.
  recreateFaceEmbedding: async () => {
    throw new Error(
      'Admins cannot fabricate or enroll face embeddings on a student\'s behalf. Use "Request re-enrolment" (purge) instead.'
    );
  },

  registerSampleFace: (studentId) => api.recreateFaceEmbedding(studentId),

  deleteFaceProfile: async (studentId) => {
    const result = await request(`/admin/students/${studentId}/face-profile`, { method: 'DELETE' });
    return result;
  },

  // -------------------------------------------------------------------------
  // Subjects / Course Catalog
  // -------------------------------------------------------------------------
  getSubjects: () => request('/admin/subjects'),

  // -------------------------------------------------------------------------
  // Class Sections
  // -------------------------------------------------------------------------
  getClassSections: () => request('/admin/class-sections'),
  createClassSection: (data) =>
    request('/admin/class-sections', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // -------------------------------------------------------------------------
  // Timetable Slots (Recurring Weekly Schedule)
  // -------------------------------------------------------------------------
  getTimetableSlots: (classSectionId) => {
    const query = classSectionId ? `?classSectionId=${classSectionId}` : '';
    return request(`/admin/timetable-slots${query}`);
  },
  createTimetableSlot: (data) =>
    request('/admin/timetable-slots', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteTimetableSlot: (id) =>
    request(`/admin/timetable-slots/${id}`, {
      method: 'DELETE',
    }),

  // Batch Enrollment
  batchEnroll: (classSectionId, rollNumbers) =>
    request('/admin/enrollments/batch', {
      method: 'POST',
      body: JSON.stringify({ classSectionId, rollNumbers }),
    }),

  // Lecture Session Generation
  generateSessions: (daysAhead = 30, classSectionId = null) =>
    request('/admin/sessions/generate', {
      method: 'POST',
      body: JSON.stringify({ daysAhead, classSectionId }),
    }),

  // -------------------------------------------------------------------------
  // Examination Timetables & Media Circulars
  // -------------------------------------------------------------------------
  getExamSchedules: () => Promise.resolve(getInitialExamSchedules()),

  createExamSchedule: (data) => {
    const list = getInitialExamSchedules();
    const newEntry = {
      id: Date.now(),
      ...data
    };
    const updated = [...list, newEntry];
    setLocal(STORAGE_KEYS.EXAM_SCHEDULES, updated);
    return Promise.resolve(newEntry);
  },

  deleteExamSchedule: (id) => {
    const list = getInitialExamSchedules();
    const updated = list.filter(e => e.id !== id);
    setLocal(STORAGE_KEYS.EXAM_SCHEDULES, updated);
    return Promise.resolve(true);
  },

  // -------------------------------------------------------------------------
  // Academic Notifications & Broadcasts
  // -------------------------------------------------------------------------
  getNotifications: () => Promise.resolve(getInitialNotifications()),

  createNotification: (data) => {
    const list = getInitialNotifications();
    const newNotice = {
      id: Date.now(),
      date: new Date().toISOString().split('T')[0],
      author: 'Academic Administration',
      ...data
    };
    const updated = [newNotice, ...list];
    setLocal(STORAGE_KEYS.NOTIFICATIONS, updated);
    return Promise.resolve(newNotice);
  },

  deleteNotification: (id) => {
    const list = getInitialNotifications();
    const updated = list.filter(n => n.id !== id);
    setLocal(STORAGE_KEYS.NOTIFICATIONS, updated);
    return Promise.resolve(true);
  }
};
