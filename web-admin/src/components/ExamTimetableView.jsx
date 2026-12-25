import React, { useState } from 'react';
import {
  Calendar,
  FileText,
  Upload,
  Plus,
  Trash2,
  Printer,
  Download,
  Clock,
  MapPin,
  Award,
  AlertCircle,
  X,
  ExternalLink,
  BookOpen
} from 'lucide-react';

export default function ExamTimetableView({
  examSchedules,
  subjects,
  onCreateExamSchedule,
  onDeleteExamSchedule
}) {
  const [selectedSeries, setSelectedSeries] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadCircularOpen, setIsUploadCircularOpen] = useState(false);
  const [circularMediaUrl, setCircularMediaUrl] = useState(
    'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80'
  );
  const [circularTitle, setCircularTitle] = useState('Official Autumn 2026 Examination Notice & Schedule Guidelines');

  // New Exam Paper form state
  const [formData, setFormData] = useState({
    examSeries: 'End-Semester Theory Examinations (Autumn 2026)',
    branch: 'Computer Science & Engineering',
    semester: 'Semester 5',
    subjectCode: 'CS101',
    subjectName: 'Data Structures & Algorithms',
    examDate: '2026-11-20',
    startTime: '09:30',
    endTime: '12:30',
    roomBlock: 'Examination Hall 1 (Block A)',
    invigilator: 'Dr. Alan Turing',
    maxMarks: 100,
    circularUrl: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const seriesList = ['All', ...new Set(examSchedules.map(e => e.examSeries))];

  const filteredExams = examSchedules.filter(e => {
    return selectedSeries === 'All' ? true : e.examSeries === selectedSeries;
  });

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateExamSchedule(formData);
      setIsAddModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner & Control Bar */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(245, 158, 11, 0.08) 100%)',
          padding: '24px 28px',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FileText size={24} color="var(--danger)" />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Institutional Examination Timetable & Circulars</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
              Statutory examination schedule matrix, hall allocations, and official uploadable media circulars.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={() => setIsUploadCircularOpen(true)}>
              <Upload size={16} />
              <span>Upload / Link Media Circular</span>
            </button>
            <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
              <Plus size={16} />
              <span>Add Exam Schedule Paper</span>
            </button>
            <button className="btn btn-secondary" onClick={handlePrint} title="Print Examination Schedule">
              <Printer size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Official Media Circular Announcement Banner */}
      {circularMediaUrl && (
        <div
          className="card"
          style={{
            padding: '20px 24px',
            background: 'var(--bg-surface)',
            border: '1px solid rgba(99, 102, 241, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <img
              src={circularMediaUrl}
              alt="Circular Flyer"
              style={{
                width: '120px',
                height: '70px',
                borderRadius: 'var(--radius-sm)',
                objectFit: 'cover',
                border: '1px solid var(--border-subtle)'
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-primary">Official Circular</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Controller of Examinations</span>
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '4px' }}>{circularTitle}</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Seating block charts, hall ticket guidelines, and reporting timings are attached with this release.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <a
              href={circularMediaUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ textDecoration: 'none', fontSize: '0.85rem' }}
            >
              <ExternalLink size={14} />
              <span>View Circular</span>
            </a>
            <button className="btn btn-secondary" onClick={() => setIsUploadCircularOpen(true)}>
              Update Circular Media
            </button>
          </div>
        </div>
      )}

      {/* Filter Series Tabs */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Filter Exam Series:</span>
        {seriesList.map(series => (
          <button
            key={series}
            onClick={() => setSelectedSeries(series)}
            className={`btn ${selectedSeries === series ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.8rem', padding: '6px 14px' }}
          >
            {series}
          </button>
        ))}
      </div>

      {/* Examination Schedule Table */}
      <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} color="var(--primary-500)" />
            <span>Scheduled Papers ({filteredExams.length})</span>
          </h3>
          <span className="badge badge-success">Academic Council Approved</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ width: '100%', fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Date & Day</th>
                <th>Time Session</th>
                <th>Course / Subject</th>
                <th>Branch & Term</th>
                <th>Exam Hall / Seating Block</th>
                <th>Chief Invigilator</th>
                <th>Max Marks</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.map(exam => (
                <tr key={exam.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{exam.examDate}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(exam.examDate).toLocaleDateString('en-US', { weekday: 'long' })}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={14} color="var(--primary-500)" />
                      <span>{exam.startTime} - {exam.endTime}</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {exam.startTime < '12:00' ? 'Morning Shift' : 'Afternoon Shift'}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{exam.subjectCode}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{exam.subjectName}</div>
                  </td>
                  <td>
                    <div>{exam.branch}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{exam.semester}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={14} color="var(--success)" />
                      <strong>{exam.roomBlock}</strong>
                    </div>
                  </td>
                  <td>{exam.invigilator || 'Senior Faculty'}</td>
                  <td>
                    <span className="badge badge-primary">{exam.maxMarks || 100} Marks</span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', color: 'var(--danger)' }}
                      onClick={() => onDeleteExamSchedule(exam.id)}
                      title="Delete Exam Slot"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Exam Paper Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2>Schedule Examination Paper</h2>
              <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Exam Series Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={formData.examSeries}
                  onChange={(e) => setFormData({ ...formData, examSeries: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <select
                    className="form-control"
                    value={formData.subjectCode}
                    onChange={(e) => {
                      const found = subjects.find(s => s.code === e.target.value);
                      setFormData({
                        ...formData,
                        subjectCode: e.target.value,
                        subjectName: found ? found.name : formData.subjectName
                      });
                    }}
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.code}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Examination Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={formData.examDate}
                    onChange={(e) => setFormData({ ...formData, examDate: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Start Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Marks</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.maxMarks}
                    onChange={(e) => setFormData({ ...formData, maxMarks: parseInt(e.target.value, 10) || 100 })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Hall / Seating Block *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. Exam Hall 1 (Block A)"
                    value={formData.roomBlock}
                    onChange={(e) => setFormData({ ...formData, roomBlock: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Invigilator</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dr. Alan Turing"
                    value={formData.invigilator}
                    onChange={(e) => setFormData({ ...formData, invigilator: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? 'Scheduling...' : 'Schedule Paper'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Media Circular Modal */}
      {isUploadCircularOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '540px' }}>
            <div className="modal-header">
              <h2>Upload / Attach Official Circular Media</h2>
              <button onClick={() => setIsUploadCircularOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Circular Title / Header</label>
                <input
                  type="text"
                  className="form-control"
                  value={circularTitle}
                  onChange={(e) => setCircularTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Circular Media Document / Image Flyer URL</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://.../exam-notice.pdf or image URL"
                  value={circularMediaUrl}
                  onChange={(e) => setCircularMediaUrl(e.target.value)}
                />
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px dashed var(--border-subtle)',
                  background: 'var(--bg-surface-elevated)',
                  textAlign: 'center'
                }}
              >
                <Upload size={24} style={{ margin: '0 auto 8px', color: 'var(--primary-500)' }} />
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Easily attachable official media banner</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Supports PDF notifications, university circular flyers, and image schedules.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => setIsUploadCircularOpen(false)}>Done</button>
                <button
                  className="btn btn-primary"
                  onClick={() => setIsUploadCircularOpen(false)}
                >
                  Save Circular Attachment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
