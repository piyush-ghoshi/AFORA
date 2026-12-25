import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  RefreshCw,
  Trash2,
  Users,
  CheckCircle2,
  X,
  AlertCircle,
  UserPlus,
  Eye,
  Sparkles,
  Award,
  Filter
} from 'lucide-react';
import StudentProfileModal from './StudentProfileModal';

export default function StudentsFaceView({
  students,
  classSections,
  onEnrollSampleFace,
  onDeleteFaceProfile,
  onBatchEnroll,
  onCreateStudent,
  onUpdateStudent,
  onDeleteStudent,
  initialSectionId
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedFaceStatus, setSelectedFaceStatus] = useState('ALL');
  
  // Modals
  const [activeProfileModal, setActiveProfileModal] = useState(null);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState(initialSectionId || '');
  const [selectedRolls, setSelectedRolls] = useState([]);
  const [actionLoading, setActionLoading] = useState({});
  const [enrollResult, setEnrollResult] = useState(null);
  const [enrollError, setEnrollError] = useState(null);

  // New Student Form
  const [newStudentData, setNewStudentData] = useState({
    fullName: '',
    rollNumber: '',
    prn: '',
    department: 'Computer Science',
    batch: '2024',
    semester: 'Semester 5',
    gender: 'MALE',
    email: '',
    phone: '',
    address: 'Campus Hostel Block B'
  });
  const [submittingStudent, setSubmittingStudent] = useState(false);

  // Filter students
  const filteredStudents = students.filter(s => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.prn && s.prn.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (s.department && s.department.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesBatch = selectedBatch ? s.batch === selectedBatch : true;
    const matchesDept = selectedDept ? s.department === selectedDept : true;
    const matchesFace =
      selectedFaceStatus === 'ALL'
        ? true
        : selectedFaceStatus === 'ENROLLED'
        ? s.hasFaceProfile
        : !s.hasFaceProfile;

    return matchesSearch && matchesBatch && matchesDept && matchesFace;
  });

  const batches = [...new Set(students.map(s => s.batch).filter(Boolean))];
  const departments = [...new Set(students.map(s => s.department).filter(Boolean))];

  const handleEnrollFace = async (studentId) => {
    setActionLoading(prev => ({ ...prev, [studentId]: 'enroll' }));
    try {
      await onEnrollSampleFace(studentId);
    } finally {
      setActionLoading(prev => ({ ...prev, [studentId]: null }));
    }
  };

  const handleDeleteFace = async (studentId) => {
    if (!window.confirm("Are you sure you want to purge this student's face biometric embeddings?")) {
      return;
    }
    setActionLoading(prev => ({ ...prev, [studentId]: 'delete' }));
    try {
      await onDeleteFaceProfile(studentId);
    } finally {
      setActionLoading(prev => ({ ...prev, [studentId]: null }));
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedRolls.length === filteredStudents.length) {
      setSelectedRolls([]);
    } else {
      setSelectedRolls(filteredStudents.map(s => s.rollNumber));
    }
  };

  const handleToggleStudent = (roll) => {
    setSelectedRolls(prev =>
      prev.includes(roll) ? prev.filter(r => r !== roll) : [...prev, roll]
    );
  };

  const handleExecuteBatchEnroll = async () => {
    if (!selectedSectionId) {
      setEnrollError('Please choose a target Class Section');
      return;
    }
    if (selectedRolls.length === 0) {
      setEnrollError('Please select at least one student to enroll');
      return;
    }
    setEnrollError(null);
    try {
      const res = await onBatchEnroll(parseInt(selectedSectionId, 10), selectedRolls);
      setEnrollResult(res);
      setSelectedRolls([]);
    } catch (err) {
      setEnrollError(err.message);
    }
  };

  const handleCreateStudentSubmit = async (e) => {
    e.preventDefault();
    if (!newStudentData.fullName || !newStudentData.rollNumber) return;
    setSubmittingStudent(true);
    try {
      await onCreateStudent(newStudentData);
      setIsAddStudentOpen(false);
      setNewStudentData({
        fullName: '',
        rollNumber: '',
        prn: '',
        department: 'Computer Science',
        batch: '2024',
        semester: 'Semester 5',
        gender: 'MALE',
        email: '',
        phone: '',
        address: 'Campus Hostel Block B'
      });
    } finally {
      setSubmittingStudent(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner & Action Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '320px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '40px' }}
              placeholder="Search students by name, roll number, PRN, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: '160px' }}
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
          >
            <option value="">All Batches</option>
            {batches.map((b, i) => (
              <option key={i} value={b}>{b}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: '180px' }}
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d, i) => (
              <option key={i} value={d}>{d}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: '170px' }}
            value={selectedFaceStatus}
            onChange={(e) => setSelectedFaceStatus(e.target.value)}
          >
            <option value="ALL">All Biometrics</option>
            <option value="ENROLLED">Face Enrolled</option>
            <option value="MISSING">Face Missing</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={() => setIsEnrollModalOpen(true)}>
            <Users size={16} />
            <span>Batch Enroll ({selectedRolls.length})</span>
          </button>
          <button className="btn btn-primary" onClick={() => setIsAddStudentOpen(true)}>
            <UserPlus size={16} />
            <span>Register Independent Student</span>
          </button>
        </div>
      </div>

      {/* Statistics Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Registered Students</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
            {students.length} Students
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Independent Master Directory</div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Face Enrolled Ratio</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>
            {students.filter(s => s.hasFaceProfile).length} / {students.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {Math.round((students.filter(s => s.hasFaceProfile).length / (students.length || 1)) * 100)}% 192-d Coverage
          </div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Attendance Compliance</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary-500)', marginTop: '4px' }}>
            {students.filter(s => (s.attendancePercentage || 85) >= 75).length} Eligible
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Meeting &gt;= 75% Requirement</div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Attendance Warning</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--danger)', marginTop: '4px' }}>
            {students.filter(s => (s.attendancePercentage || 85) < 75).length} Debarred
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Below 75% Threshold</div>
        </div>
      </div>

      {/* Main Student Directory Table */}
      <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} color="var(--primary-500)" />
            <span>Master Student Roster ({filteredStudents.length})</span>
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Select checkboxes to batch enroll students into class sections
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ width: '100%', fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <input
                    type="checkbox"
                    checked={selectedRolls.length === filteredStudents.length && filteredStudents.length > 0}
                    onChange={handleToggleSelectAll}
                  />
                </th>
                <th>Student Profile & Avatar</th>
                <th>Roll Number & PRN</th>
                <th>Department & Batch</th>
                <th>Attendance %</th>
                <th>Biometric Face (192-d)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => {
                const isSelected = selectedRolls.includes(student.rollNumber);
                const isCompliant = (student.attendancePercentage || 85) >= 75;

                return (
                  <tr key={student.id} style={{ background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'transparent' }}>
                    <td>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleStudent(student.rollNumber)}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={student.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(student.fullName)}`}
                          alt={student.fullName}
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--bg-surface-elevated)',
                            border: '2px solid var(--border-subtle)',
                            objectFit: 'cover'
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{student.fullName}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {student.gender || 'MALE'} • {student.semester || 'Sem 5'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{student.rollNumber}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{student.prn || 'PRN2024001'}</div>
                    </td>
                    <td>
                      <div>{student.department}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Batch of {student.batch}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, color: isCompliant ? 'var(--success)' : 'var(--danger)' }}>
                          {student.attendancePercentage || 85.0}%
                        </span>
                        <span className={`badge ${isCompliant ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.7rem' }}>
                          {isCompliant ? 'Eligible' : 'Debarred'}
                        </span>
                      </div>
                    </td>
                    <td>
                      {student.hasFaceProfile ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <ShieldCheck size={16} color="var(--success)" />
                          <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600 }}>
                            Enrolled ({student.faceDimensions || 192}-d)
                          </span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <ShieldAlert size={16} color="var(--warning)" />
                          <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>Not Enrolled</span>
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          onClick={() => setActiveProfileModal(student)}
                          title="View Full Profile & Attendance Breakdown"
                        >
                          <Eye size={14} />
                          <span>Profile</span>
                        </button>

                        <button
                          className="btn btn-primary"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          onClick={() => handleEnrollFace(student.id)}
                          disabled={actionLoading[student.id] === 'enroll'}
                          title="Recreate/Enroll 192-d MobileFaceNet Embeddings"
                        >
                          <RefreshCw size={13} className={actionLoading[student.id] === 'enroll' ? 'spin' : ''} />
                          <span>{student.hasFaceProfile ? 'Recreate Face' : 'Enroll Face'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Independent Student Modal */}
      {isAddStudentOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2>Register Independent Student</h2>
              <button onClick={() => setIsAddStudentOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateStudentSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={newStudentData.fullName}
                    onChange={(e) => setNewStudentData({ ...newStudentData, fullName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Roll Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. 2024CS005"
                    value={newStudentData.rollNumber}
                    onChange={(e) => setNewStudentData({ ...newStudentData, rollNumber: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Registration No (PRN)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. PRN2024005"
                    value={newStudentData.prn}
                    onChange={(e) => setNewStudentData({ ...newStudentData, prn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender (Male / Female)</label>
                  <select
                    className="form-control"
                    value={newStudentData.gender}
                    onChange={(e) => setNewStudentData({ ...newStudentData, gender: e.target.value })}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newStudentData.semester}
                    onChange={(e) => setNewStudentData({ ...newStudentData, semester: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Department / Branch</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newStudentData.department}
                    onChange={(e) => setNewStudentData({ ...newStudentData, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Admission Batch Year</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newStudentData.batch}
                    onChange={(e) => setNewStudentData({ ...newStudentData, batch: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="student@afora.edu"
                    value={newStudentData.email}
                    onChange={(e) => setNewStudentData({ ...newStudentData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98765 00000"
                    value={newStudentData.phone}
                    onChange={(e) => setNewStudentData({ ...newStudentData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddStudentOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submittingStudent}>
                  <span>{submittingStudent ? 'Registering...' : 'Register Student'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Enrollment Modal */}
      {isEnrollModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '540px' }}>
            <div className="modal-header">
              <h2>Batch Enroll Students into Class Section</h2>
              <button onClick={() => setIsEnrollModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Target Class Section *</label>
                <select
                  className="form-control"
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                >
                  <option value="">-- Choose Class Section --</option>
                  {classSections.map(cs => (
                    <option key={cs.id} value={cs.id}>
                      {cs.name} ({cs.subjectCode}) - Teacher: {cs.teacherName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Selected Student Roll Numbers ({selectedRolls.length})</label>
                <textarea
                  className="form-control"
                  rows={3}
                  readOnly
                  value={selectedRolls.join(', ') || 'No students selected from table. Check boxes in the table above.'}
                />
              </div>

              {enrollError && (
                <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: 'var(--danger)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                  {enrollError}
                </div>
              )}

              {enrollResult && (
                <div style={{ padding: '10px 14px', background: 'var(--success-bg)', color: 'var(--success)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                  Successfully enrolled {enrollResult.enrolledCount} students into {enrollResult.classSectionName}!
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => setIsEnrollModalOpen(false)}>Close</button>
                <button
                  className="btn btn-primary"
                  onClick={handleExecuteBatchEnroll}
                  disabled={selectedRolls.length === 0 || !selectedSectionId}
                >
                  Execute Batch Enrollment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Student Detailed Profile Modal */}
      {activeProfileModal && (
        <StudentProfileModal
          student={activeProfileModal}
          isOpen={Boolean(activeProfileModal)}
          onClose={() => setActiveProfileModal(null)}
          onRecreateFace={onEnrollSampleFace}
          onDeleteFace={onDeleteFaceProfile}
          onUpdateStudent={async (id, data) => {
            await onUpdateStudent(id, data);
            setActiveProfileModal(prev => ({ ...prev, ...data }));
          }}
        />
      )}
    </div>
  );
}
