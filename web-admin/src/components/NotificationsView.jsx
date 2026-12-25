import React, { useState } from 'react';
import {
  Bell,
  AlertTriangle,
  FileText,
  Calendar,
  Send,
  Trash2,
  Plus,
  X,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Users
} from 'lucide-react';

export default function NotificationsView({
  notifications,
  onCreateNotification,
  onDeleteNotification
}) {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: 'ACADEMIC',
    priority: 'NORMAL',
    targetAudience: 'ALL_STUDENTS',
    content: '',
    attachmentUrl: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const categories = [
    { id: 'ALL', label: 'All Notices' },
    { id: 'ATTENDANCE_WARNING', label: 'Attendance Warnings' },
    { id: 'EXAMINATION', label: 'Examinations' },
    { id: 'ACADEMIC', label: 'Academic Announcements' },
    { id: 'CIRCULAR', label: 'Official Circulars' },
  ];

  const filteredNotices = notifications.filter(n => {
    return selectedCategory === 'ALL' ? true : n.category === selectedCategory;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return;
    setSubmitting(true);
    try {
      await onCreateNotification(formData);
      setIsAddModalOpen(false);
      setFormData({
        title: '',
        category: 'ACADEMIC',
        priority: 'NORMAL',
        targetAudience: 'ALL_STUDENTS',
        content: '',
        attachmentUrl: ''
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'ATTENDANCE_WARNING':
        return <span className="badge badge-danger">Attendance Debarment</span>;
      case 'EXAMINATION':
        return <span className="badge badge-primary">Examination Notice</span>;
      case 'CIRCULAR':
        return <span className="badge badge-secondary">Administrative Circular</span>;
      default:
        return <span className="badge badge-success">Academic Council</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(236, 72, 153, 0.08) 100%)',
          padding: '24px 28px',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Bell size={24} color="var(--primary-500)" />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Institutional Notice Board & Broadcast System</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
              Official administrative notices, statutory attendance warnings (&lt;75% debarment alerts), and circular announcements.
            </p>
          </div>

          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} />
            <span>Broadcast New Notice</span>
          </button>
        </div>
      </div>

      {/* Filter Category Pills */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`btn ${selectedCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.82rem', padding: '6px 16px' }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Notifications Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {filteredNotices.length === 0 ? (
          <div className="card" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Bell size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
            <p>No notices found under this category.</p>
          </div>
        ) : (
          filteredNotices.map(notice => (
            <div
              key={notice.id}
              className="card"
              style={{
                padding: '20px 24px',
                background: 'var(--bg-surface)',
                border: notice.priority === 'URGENT' ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-subtle)',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {notice.priority === 'URGENT' && (
                    <span
                      className="badge"
                      style={{
                        backgroundColor: 'var(--danger-bg)',
                        color: 'var(--danger)',
                        border: '1px solid var(--danger)',
                        fontWeight: 700
                      }}
                    >
                      URGENT
                    </span>
                  )}
                  {getCategoryBadge(notice.category)}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Target: {notice.targetAudience.replace('_', ' ')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{notice.date}</span>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '4px 8px', color: 'var(--danger)' }}
                    onClick={() => onDeleteNotification(notice.id)}
                    title="Delete Notice"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {notice.title}
              </h3>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {notice.content}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span>Issued by: <strong>{notice.author || 'Dean of Academic Affairs'}</strong></span>
                {notice.attachmentUrl && (
                  <a
                    href={notice.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary-500)', textDecoration: 'none', fontWeight: 600 }}
                  >
                    <ExternalLink size={14} />
                    <span>View Official Attached Document</span>
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Broadcast Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Broadcast Institutional Notice</h2>
              <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Notice Title *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. End-Semester Exam Attendance Shortage Debarment List"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="ATTENDANCE_WARNING">Attendance Debarment</option>
                    <option value="EXAMINATION">Examination Notice</option>
                    <option value="ACADEMIC">Academic Announcement</option>
                    <option value="CIRCULAR">Administrative Circular</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-control"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="NORMAL">Normal Priority</option>
                    <option value="URGENT">Urgent (Red Banner)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Target Audience</label>
                  <select
                    className="form-control"
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                  >
                    <option value="ALL_STUDENTS">All Students</option>
                    <option value="FACULTY">Faculty Members</option>
                    <option value="CSE_DEPT">CSE Department</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notice Body & Details *</label>
                <textarea
                  className="form-control"
                  rows={4}
                  required
                  placeholder="Provide clear instructions, circular guidelines or statutory clauses..."
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attachment URL (PDF / Circular Flyer URL)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://.../notice.pdf"
                  value={formData.attachmentUrl}
                  onChange={(e) => setFormData({ ...formData, attachmentUrl: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={15} />
                  <span>{submitting ? 'Publishing...' : 'Publish Announcement'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
