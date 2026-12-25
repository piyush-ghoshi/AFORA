import React, { useState } from 'react';
import {
  Search,
  UserPlus,
  Calendar,
  Mail,
  Phone,
  MapPin,
  BookOpen,
  Award,
  Clock,
  Edit2,
  Trash2,
  Users
} from 'lucide-react';
import TeacherProfileModal from './TeacherProfileModal';

export default function TeachersView({
  teachers,
  timetableSlots,
  classSections,
  onCreateTeacher,
  onUpdateTeacher,
  onDeleteTeacher
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [activeTeacherModal, setActiveTeacherModal] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Teacher Form State
  const [formData, setFormData] = useState({
    fullName: '',
    employeeId: '',
    department: 'Computer Science',
    designation: 'Assistant Professor',
    email: '',
    phone: '',
    cabin: 'Block C, Faculty Wing #101',
    specialization: 'Computer Science & AI',
    gender: 'MALE',
  });
  const [submitting, setSubmitting] = useState(false);

  const departments = [...new Set(teachers.map(t => t.department).filter(Boolean))];

  const filteredTeachers = teachers.filter(t => {
    const matchesSearch =
      t.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.department && t.department.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesDept = selectedDept ? t.department === selectedDept : true;
    return matchesSearch && matchesDept;
  });

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.employeeId) return;
    setSubmitting(true);
    try {
      await onCreateTeacher(formData);
      setIsAddModalOpen(false);
      setFormData({
        fullName: '',
        employeeId: '',
        department: 'Computer Science',
        designation: 'Assistant Professor',
        email: '',
        phone: '',
        cabin: 'Block C, Faculty Wing #101',
        specialization: 'Computer Science & AI',
        gender: 'MALE',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Action Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '320px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '40px' }}
              placeholder="Search faculty by name, employee ID, specialization..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: '220px' }}
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((dept, i) => (
              <option key={i} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <UserPlus size={18} />
          <span>Add New Faculty</span>
        </button>
      </div>

      {/* Faculty Statistics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Faculty Staff</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
            {teachers.length} Instructors
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Independent Master Records</div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Academic Departments</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary-500)', marginTop: '4px' }}>
            {departments.length} Departments
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Institutional Units</div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Avg. Teaching Workload</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>
            {teachers.length > 0
              ? (teachers.reduce((sum, t) => sum + (t.weeklyHours || 0), 0) / teachers.length).toFixed(1)
              : '0.0'} Hrs / Wk
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Computed from active timetable</div>
        </div>

        <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active Timetables</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#f59e0b', marginTop: '4px' }}>
            {timetableSlots.length} Slots
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Assigned Across Weekdays</div>
        </div>
      </div>

      {/* Teachers Directory Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '18px' }}>
        {filteredTeachers.map((t) => {
          // Count assigned slots for this teacher
          const slotsCount = (timetableSlots || []).filter(s => s.teacherId === t.id || s.teacherName === t.fullName).length;

          return (
            <div
              key={t.id}
              className="card"
              style={{
                padding: '20px',
                background: 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
                transition: 'var(--transition-fast)'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <img
                    src={t.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(t.fullName)}`}
                    alt={t.fullName}
                    style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--bg-surface-elevated)',
                      border: '2px solid var(--primary-500)',
                      objectFit: 'cover'
                    }}
                  />
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{t.fullName}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--primary-500)', fontWeight: 600 }}>
                      {t.designation || 'Assistant Professor'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ID: {t.employeeId} • {t.department}
                    </div>
                  </div>
                </div>

                <div style={{ margin: '14px 0', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Mail size={14} color="var(--text-muted)" />
                    <span>{t.email || `${t.employeeId.toLowerCase()}@afora.edu`}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Phone size={14} color="var(--text-muted)" />
                    <span>{t.phone || '+91 98765 43210'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={14} color="var(--text-muted)" />
                    <span>{t.cabin || 'Faculty Wing #204'}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Quick Actions */}
              <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
                <button
                  className="btn btn-secondary"
                  style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}
                  onClick={() => setActiveTeacherModal(t)}
                >
                  <Edit2 size={14} />
                  <span>Edit Faculty Profile</span>
                </button>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '8px 10px', color: 'var(--danger)' }}
                  onClick={() => onDeleteTeacher(t.id)}
                  title="Remove Faculty"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add New Teacher Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2>Add New Faculty Member</h2>
              <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. Dr. Alan Turing"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee ID *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. EMP005"
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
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
                  <label className="form-label">Designation</label>
                  <select
                    className="form-control"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  >
                    <option value="Professor & Head">Professor & Head</option>
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Official Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@afora.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98765 00000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Specialization / Domain</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Artificial Intelligence & Algorithms"
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? 'Creating Faculty...' : 'Create Faculty Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Active Teacher Profile Modal */}
      {activeTeacherModal && (
        <TeacherProfileModal
          teacher={activeTeacherModal}
          isOpen={Boolean(activeTeacherModal)}
          onClose={() => setActiveTeacherModal(null)}
          timetableSlots={timetableSlots}
          classSections={classSections}
          onUpdateTeacher={onUpdateTeacher}
        />
      )}
    </div>
  );
}
