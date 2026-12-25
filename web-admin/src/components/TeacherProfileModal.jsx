import React, { useState } from 'react';
import {
  X,
  User,
  Calendar,
  Clock,
  BookOpen,
  MapPin,
  Phone,
  Mail,
  Edit3,
  Save,
  Award,
  Layers
} from 'lucide-react';

export default function TeacherProfileModal({
  teacher,
  isOpen,
  onClose,
  timetableSlots,
  classSections,
  onUpdateTeacher
}) {
  if (!isOpen || !teacher) return null;

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: teacher.fullName || '',
    employeeId: teacher.employeeId || '',
    department: teacher.department || 'Computer Science',
    designation: teacher.designation || 'Assistant Professor',
    email: teacher.email || '',
    phone: teacher.phone || '+91 98765 43210',
    cabin: teacher.cabin || 'Block C, Room 204',
    specialization: teacher.specialization || 'Distributed Computing & AI',
    gender: teacher.gender || 'MALE',
    avatar: teacher.avatar || ''
  });
  const [saving, setSaving] = useState(false);

  // Find all slots where this teacher is assigned (either by teacherId matching or teacherName)
  const teacherSlots = (timetableSlots || []).filter(slot => {
    // Check if slot's section belongs to this teacher
    const sec = classSections.find(cs => cs.id === slot.classSectionId);
    return (
      slot.teacherId === teacher.id ||
      slot.teacherName === teacher.fullName ||
      (sec && (sec.teacherId === teacher.id || sec.teacherName === teacher.fullName))
    );
  });

  const daysMap = {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday'
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateTeacher(teacher.id, formData);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '840px', maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.25) 0%, rgba(147, 51, 234, 0.15) 100%)',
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
            <img
              src={formData.avatar || teacher.avatar}
              alt={teacher.fullName}
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '3px solid var(--primary-500)',
                boxShadow: '0 0 16px var(--primary-glow)',
                objectFit: 'cover'
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{teacher.fullName}</h2>
                <span className="badge badge-primary">{formData.designation}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span>ID: <strong style={{ color: 'var(--text-primary)' }}>{teacher.employeeId}</strong></span>
                <span>•</span>
                <span>Dept: {teacher.department}</span>
                <span>•</span>
                <span>{formData.specialization}</span>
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
              <span>{isEditing ? 'Cancel Edit' : 'Edit Faculty'}</span>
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

        {/* Modal Body */}
        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {isEditing ? (
            /* Editing Form */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
                  <label className="form-label">Employee ID</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Designation</label>
                  <select
                    className="form-control"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  >
                    <option value="Professor & Head (HOD)">Professor & Head (HOD)</option>
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Adjunct Faculty">Adjunct Faculty</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Office / Cabin</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.cabin}
                    onChange={(e) => setFormData({ ...formData, cabin: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Specialization & Research Interests</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => setIsEditing(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Faculty Details'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* View Mode */
            <>
              {/* Teaching Workload Summary */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Weekly Teaching Workload</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-500)', marginTop: '4px' }}>
                    {teacherSlots.length * 1.5} Hours / Week
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {teacherSlots.length} Scheduled Periods
                  </div>
                </div>

                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned Class Sections</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                    {(teacher.assignedSections || []).length || (teacherSlots.length > 0 ? 2 : 0)} Sections
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Department Instructor
                  </div>
                </div>

                <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Faculty Cabin Coordinates</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                    {formData.cabin}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Official Faculty Quarters
                  </div>
                </div>
              </div>

              {/* Administrative Course & Section Assignments */}
              <div className="card" style={{ padding: '22px', background: 'var(--bg-surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BookOpen size={18} color="var(--primary-500)" />
                    <span>Administrative Course & Section Allocations</span>
                  </h3>
                  <span className="badge badge-primary">{teacherSlots.length} Timetable Allocations</span>
                </div>

                {teacherSlots.length === 0 ? (
                  <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Layers size={32} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <p>No class sections or timetable slots currently allocated to this faculty member.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {teacherSlots.map(slot => (
                      <div
                        key={slot.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          background: 'var(--bg-surface-elevated)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <div
                            style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '8px',
                              background: 'rgba(99, 102, 241, 0.15)',
                              border: '1px solid rgba(99, 102, 241, 0.3)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              color: 'var(--primary-500)',
                              fontSize: '0.85rem'
                            }}
                          >
                            {daysMap[slot.dayOfWeek]?.slice(0, 3).toUpperCase() || 'MON'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                              {slot.subjectCode} • {slot.subjectName || 'Course Lecture'}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                              Time: {slot.startTime} - {slot.endTime} • Section ID: #{slot.classSectionId}
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <span className="badge badge-secondary" style={{ fontSize: '0.75rem' }}>
                            {slot.roomNumber || 'Room A-101'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
