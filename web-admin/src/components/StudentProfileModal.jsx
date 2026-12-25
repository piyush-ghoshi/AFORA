import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Trash2,
  Calendar,
  BookOpen,
  Award,
  CheckCircle,
  AlertTriangle,
  User,
  Phone,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  Camera,
  Edit3,
  Save
} from 'lucide-react';

export default function StudentProfileModal({
  student,
  isOpen,
  onClose,
  onRecreateFace,
  onDeleteFace,
  onUpdateStudent,
}) {
  if (!isOpen || !student) return null;

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: student.fullName || '',
    rollNumber: student.rollNumber || '',
    prn: student.prn || '',
    department: student.department || '',
    batch: student.batch || '',
    semester: student.semester || 'Semester 5',
    gender: student.gender || 'MALE',
    avatar: student.avatar || '',
    phone: student.phone || '',
    email: student.email || '',
    address: student.address || '',
  });

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'attendance' | 'biometrics'
  const [recreating, setRecreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEligible = (student.attendancePercentage || 0) >= 75.0;

  const avatarPresets = {
    MALE: [
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(student.fullName || 'Student')}&gender=male`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Alex&gender=male`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Michael&gender=male`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Dev&gender=male`,
    ],
    FEMALE: [
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(student.fullName || 'Student')}&gender=female`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia&gender=female`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Emma&gender=female`,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&gender=female`,
    ]
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await onUpdateStudent(student.id, formData);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRecreateEmbedding = async () => {
    setRecreating(true);
    try {
      await onRecreateFace(student.id);
    } finally {
      setRecreating(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '820px', maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25) 0%, rgba(139, 92, 246, 0.15) 100%)',
            padding: '24px 28px',
            borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
            position: 'relative',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ position: 'relative' }}>
              <img
                src={formData.avatar || student.avatar}
                alt={student.fullName}
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '3px solid var(--primary-500)',
                  boxShadow: '0 0 16px var(--primary-glow)',
                  objectFit: 'cover'
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: '2px',
                  right: '2px',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  backgroundColor: student.hasFaceProfile ? 'var(--success)' : 'var(--warning)',
                  border: '2px solid var(--bg-surface)'
                }}
                title={student.hasFaceProfile ? 'Face Enrolled' : 'Face Pending'}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: '800' }}>{student.fullName}</h2>
                <span
                  className="badge"
                  style={{
                    backgroundColor: formData.gender === 'FEMALE' ? 'rgba(236, 72, 153, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                    color: formData.gender === 'FEMALE' ? '#f472b6' : '#60a5fa',
                    border: `1px solid ${formData.gender === 'FEMALE' ? 'rgba(236, 72, 153, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
                    textTransform: 'uppercase',
                    fontSize: '0.75rem'
                  }}
                >
                  {formData.gender}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span>Roll: <strong style={{ color: 'var(--text-primary)' }}>{student.rollNumber}</strong></span>
                <span>•</span>
                <span>PRN: <strong style={{ color: 'var(--text-primary)' }}>{student.prn || 'PRN2024001'}</strong></span>
                <span>•</span>
                <span>{student.department} ({student.batch})</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setIsEditing(!isEditing)}
              style={{ fontSize: '0.85rem', padding: '8px 14px' }}
            >
              <Edit3 size={15} />
              <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '6px'
              }}
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', padding: '16px 28px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <button
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'overview' ? '2px solid var(--primary-500)' : 'none',
              color: activeTab === 'overview' ? 'var(--text-primary)' : 'var(--text-muted)',
              background: 'none',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Full Profile Details
          </button>
          <button
            className={`tab-btn ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => setActiveTab('attendance')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'attendance' ? '2px solid var(--primary-500)' : 'none',
              color: activeTab === 'attendance' ? 'var(--text-primary)' : 'var(--text-muted)',
              background: 'none',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>Attendance & Compliance</span>
            <span
              style={{
                fontSize: '0.75rem',
                padding: '2px 8px',
                borderRadius: '10px',
                backgroundColor: isEligible ? 'var(--success-bg)' : 'var(--danger-bg)',
                color: isEligible ? 'var(--success)' : 'var(--danger)'
              }}
            >
              {student.attendancePercentage || 85}%
            </span>
          </button>
          <button
            className={`tab-btn ${activeTab === 'biometrics' ? 'active' : ''}`}
            onClick={() => setActiveTab('biometrics')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'biometrics' ? '2px solid var(--primary-500)' : 'none',
              color: activeTab === 'biometrics' ? 'var(--text-primary)' : 'var(--text-muted)',
              background: 'none',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>Face Biometrics (192-d)</span>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: student.hasFaceProfile ? 'var(--success)' : 'var(--warning)'
              }}
            />
          </button>
        </div>

        {/* Modal Body Content */}
        <div style={{ padding: '24px 28px' }}>
          {isEditing ? (
            /* Editing Form */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-500)' }}>
                Edit Student Information
              </div>

              {/* Avatar Gender & Presets */}
              <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>Choose Avatar Preset (Male / Female)</label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {(avatarPresets[formData.gender] || avatarPresets.MALE).map((presetUrl, idx) => (
                    <img
                      key={idx}
                      src={presetUrl}
                      alt="avatar option"
                      onClick={() => setFormData({ ...formData, avatar: presetUrl })}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        border: formData.avatar === presetUrl ? '3px solid var(--primary-500)' : '2px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface-elevated)',
                        transform: formData.avatar === presetUrl ? 'scale(1.1)' : 'scale(1)',
                        transition: 'var(--transition-fast)'
                      }}
                    />
                  ))}
                </div>
                <div style={{ marginTop: '12px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Or paste custom image/avatar URL..."
                    value={formData.avatar}
                    onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Roll Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Permanent Registration (PRN)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.prn}
                    onChange={(e) => setFormData({ ...formData, prn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-control"
                    value={formData.gender}
                    onChange={(e) => {
                      const newGender = e.target.value;
                      const newPreset = avatarPresets[newGender]?.[0] || formData.avatar;
                      setFormData({ ...formData, gender: newGender, avatar: newPreset });
                    }}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Semester</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Department / Branch</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Admission Batch</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.batch}
                    onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Campus / Residential Address</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button className="btn btn-secondary" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleSaveProfile} disabled={saving}>
                  <Save size={16} />
                  <span>{saving ? 'Saving Changes...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            /* Overview Tab */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Quick Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Academic Standing</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: isEligible ? 'var(--success)' : 'var(--danger)', marginTop: '4px' }}>
                    {isEligible ? 'Eligible' : 'Debarred / Low'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {isEligible ? '>= 75% Requirement Met' : 'Below statutory 75%'}
                  </div>
                </div>

                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Attendance Rate</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                    {student.attendancePercentage || 85.0}%
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {student.attendedSessions || 40} / {student.totalSessions || 48} Periods
                  </div>
                </div>

                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Biometric Profile</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: student.hasFaceProfile ? 'var(--success)' : 'var(--warning)', marginTop: '4px' }}>
                    {student.hasFaceProfile ? 'Enrolled (192-d)' : 'Not Registered'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {student.embeddingCount || (student.hasFaceProfile ? 5 : 0)} Vector Samples
                  </div>
                </div>

                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Enrolled Cohorts</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary-500)', marginTop: '4px' }}>
                    {(student.enrolledSections || []).length || 2} Sections
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Active this semester
                  </div>
                </div>
              </div>

              {/* Student Demographics & Credentials Table */}
              <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <User size={18} color="var(--primary-500)" />
                  <span>Institutional Enrollment Record</span>
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Roll Number: </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{student.rollNumber}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Registration No (PRN): </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{student.prn || 'PRN20240001'}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Program / Degree: </span>
                      <span style={{ color: 'var(--text-primary)' }}>B.Tech in {student.department}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Admission Batch: </span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.batch} (Graduating {parseInt(student.batch, 10) + 4 || 2028})</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Contact Email: </span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.email || `${student.rollNumber.toLowerCase()}@student.afora.edu`}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Phone Number: </span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.phone || '+91 98765 00000'}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Residence / Hostel: </span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.address || 'Campus Resident'}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Enrolled Classes: </span>
                      <span style={{ color: 'var(--text-primary)' }}>
                        {(student.enrolledSections || []).join(', ') || 'CS101 Sec A, CS102 Sec A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'attendance' ? (
            /* Attendance Tab */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Compliance Status Banner */}
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: 'var(--radius-md)',
                  background: isEligible ? 'var(--success-bg)' : 'var(--danger-bg)',
                  border: `1px solid ${isEligible ? 'var(--success)' : 'var(--danger)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {isEligible ? <CheckCircle size={28} color="var(--success)" /> : <AlertTriangle size={28} color="var(--danger)" />}
                  <div>
                    <h4 style={{ fontSize: '1rem', color: isEligible ? 'var(--success)' : 'var(--danger)' }}>
                      {isEligible ? 'Compliant & Eligible for Examination' : 'Attendance Shortage Warning! Debarment Risk'}
                    </h4>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {isEligible
                        ? 'Current attendance satisfies the statutory 75% institutional requirement.'
                        : 'Attendance is below statutory minimum threshold (75%). Hall ticket will be withheld unless condoned.'}
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: isEligible ? 'var(--success)' : 'var(--danger)' }}>
                    {student.attendancePercentage || 85.0}%
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cumulative Rate</div>
                </div>
              </div>

              {/* Course-Wise Attendance Breakdown */}
              <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={16} color="var(--primary-500)" />
                  <span>Subject-Wise Attendance Breakdown</span>
                </h4>

                <table className="table" style={{ width: '100%', fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Subject Code & Title</th>
                      <th>Class Section</th>
                      <th>Conducted</th>
                      <th>Attended</th>
                      <th>Missed</th>
                      <th>Percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>CS101</strong> - Data Structures & Algorithms</td>
                      <td>CS101 Sec A</td>
                      <td>20</td>
                      <td>18</td>
                      <td>2</td>
                      <td><strong style={{ color: 'var(--success)' }}>90.0%</strong></td>
                      <td><span className="badge badge-success">Safe</span></td>
                    </tr>
                    <tr>
                      <td><strong>CS102</strong> - Design & Analysis of Algorithms</td>
                      <td>CS102 Sec A</td>
                      <td>16</td>
                      <td>14</td>
                      <td>2</td>
                      <td><strong style={{ color: 'var(--success)' }}>87.5%</strong></td>
                      <td><span className="badge badge-success">Safe</span></td>
                    </tr>
                    <tr>
                      <td><strong>CS103</strong> - Database Management Systems</td>
                      <td>CS103 Sec A</td>
                      <td>12</td>
                      <td>8</td>
                      <td>4</td>
                      <td><strong style={{ color: 'var(--danger)' }}>66.7%</strong></td>
                      <td><span className="badge badge-danger">Warning</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Granular Attendance Logs */}
              <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={16} color="var(--primary-500)" />
                  <span>Recent Lecture Session Logs</span>
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
                  {[
                    { date: '2026-10-22', time: '09:00 - 10:30', course: 'CS101 (Data Structures)', status: 'PRESENT', method: 'CAMERA (Face Recognized)' },
                    { date: '2026-10-21', time: '11:00 - 12:30', course: 'CS102 (Algorithms)', status: 'PRESENT', method: 'CAMERA (Face Recognized)' },
                    { date: '2026-10-20', time: '14:00 - 15:30', course: 'CS103 (Database Systems)', status: 'ABSENT', method: 'MANUAL (Instructor Marked)' },
                    { date: '2026-10-19', time: '09:00 - 10:30', course: 'CS101 (Data Structures)', status: 'PRESENT', method: 'CAMERA (Face Recognized)' },
                  ].map((log, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{log.date}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{log.time}</span>
                        <strong style={{ color: 'var(--text-primary)' }}>{log.course}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.method}</span>
                        <span
                          className={`badge ${log.status === 'PRESENT' ? 'badge-success' : 'badge-danger'}`}
                          style={{ fontSize: '0.75rem' }}
                        >
                          {log.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Biometrics Tab */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {student.hasFaceProfile ? (
                      <ShieldCheck size={36} color="var(--success)" />
                    ) : (
                      <ShieldAlert size={36} color="var(--warning)" />
                    )}
                    <div>
                      <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {student.hasFaceProfile ? 'Face Profile Active & Enrolled' : 'Biometric Face Profile Missing'}
                      </h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {student.hasFaceProfile
                          ? '192-dimensional MobileFaceNet embeddings registered with active consent.'
                          : 'Student has not completed face biometric registration for smart attendance.'}
                      </p>
                    </div>
                  </div>

                  <span
                    className="badge"
                    style={{
                      backgroundColor: student.hasFaceProfile ? 'var(--success-bg)' : 'var(--warning-bg)',
                      color: student.hasFaceProfile ? 'var(--success)' : 'var(--warning)',
                      padding: '6px 12px',
                      fontSize: '0.85rem'
                    }}
                  >
                    {student.hasFaceProfile ? 'ENROLLED' : 'PENDING'}
                  </span>
                </div>

                {/* Biometric Metadata Details */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', margin: '20px 0' }}>
                  <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vector Embedding Size</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary-500)', marginTop: '4px' }}>
                      {student.faceDimensions || 192} Dimensions
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>MobileFaceNet Float32</div>
                  </div>

                  <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Enrolled Multi-Angle Samples</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                      {student.embeddingCount || (student.hasFaceProfile ? 5 : 0)} Vector Samples
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Yaw, Pitch & Roll Covered</div>
                  </div>

                  <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Consent Status</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--success)', marginTop: '4px' }}>
                      {student.hasFaceProfile ? 'Affirmed & On Record' : 'Awaiting Consent'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Statutory Privacy R1.1</div>
                  </div>
                </div>

                {/* In-Place Recreation Section */}
                <div
                  style={{
                    padding: '18px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed var(--border-focus)',
                    background: 'rgba(99, 102, 241, 0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px'
                  }}
                >
                  <div>
                    <h5 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-500)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Sparkles size={16} />
                      <span>Re-create Face Embedding (Structural Updates)</span>
                    </h5>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '480px' }}>
                      If the student had major structural changes (new spectacles, facial hair change, appearance updates) or attendance matching confidence has dropped, recreate the 192-d biometric embedding in-place.
                    </p>
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={handleRecreateEmbedding}
                    disabled={recreating}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    <RefreshCw size={16} className={recreating ? 'spin' : ''} />
                    <span>{recreating ? 'Recreating Vectors...' : 'Re-create Embedding'}</span>
                  </button>
                </div>

                {/* Purge / Delete Biometrics */}
                {student.hasFaceProfile && (
                  <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      className="btn btn-danger"
                      onClick={() => onDeleteFace(student.id)}
                      style={{ fontSize: '0.85rem' }}
                    >
                      <Trash2 size={16} />
                      <span>Purge Student Biometric Data</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
