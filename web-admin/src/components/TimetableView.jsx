import React, { useState } from 'react';
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  User,
  X,
  AlertTriangle,
  Filter,
  CheckCircle,
  Sparkles,
  Layers,
  BookOpen
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { id: 1, name: 'Monday', short: 'Mon' },
  { id: 2, name: 'Tuesday', short: 'Tue' },
  { id: 3, name: 'Wednesday', short: 'Wed' },
  { id: 4, name: 'Thursday', short: 'Thu' },
  { id: 5, name: 'Friday', short: 'Fri' },
  { id: 6, name: 'Saturday', short: 'Sat' },
];

export default function TimetableView({
  timetableSlots,
  classSections,
  teachers,
  onCreateSlot,
  onOpenGenerateModal
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Multi-dimensional filters
  const [selectedSectionFilter, setSelectedSectionFilter] = useState('');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [clashWarning, setClashWarning] = useState(null);

  const [formData, setFormData] = useState({
    classSectionId: classSections[0]?.id || '',
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '10:30',
    roomNumber: ''
  });

  // Extract unique rooms
  const rooms = [...new Set(timetableSlots.map(s => s.roomNumber).filter(Boolean))];

  // Multi-dimensional filtering
  const filteredSlots = timetableSlots.filter(s => {
    const secMatch = selectedSectionFilter ? s.classSectionId === parseInt(selectedSectionFilter, 10) : true;
    const teacherMatch = selectedTeacherFilter ? s.teacherName === selectedTeacherFilter : true;
    const roomMatch = selectedRoomFilter ? s.roomNumber === selectedRoomFilter : true;
    return secMatch && teacherMatch && roomMatch;
  });

  // Clash Detection Logic
  const checkClashes = (secId, day, start, end, room) => {
    const targetSec = classSections.find(c => c.id === parseInt(secId, 10));
    const teacherId = targetSec?.teacherId;
    const teacherName = targetSec?.teacherName;
    const effectiveRoom = room || targetSec?.roomNumber;

    const conflicts = timetableSlots.filter(slot => {
      if (slot.dayOfWeek !== parseInt(day, 10)) return false;
      // Time overlap check: max(start1, start2) < min(end1, end2)
      const overlap = (start < slot.endTime) && (end > slot.startTime);
      if (!overlap) return false;

      // Conflict 1: Same Teacher booked at same time
      const teacherClash = slot.teacherName === teacherName;
      // Conflict 2: Same Room booked at same time
      const roomClash = effectiveRoom && slot.roomNumber === effectiveRoom;

      return teacherClash || roomClash;
    });

    if (conflicts.length > 0) {
      const c = conflicts[0];
      setClashWarning(
        `Scheduling Conflict Detected! Slot overlaps with "${c.classSectionName}" (${c.startTime}-${c.endTime}) taught by ${c.teacherName} in Room ${c.roomNumber || 'A-101'}.`
      );
    } else {
      setClashWarning(null);
    }
  };

  const handleFormChange = (field, value) => {
    const next = { ...formData, [field]: value };
    setFormData(next);
    checkClashes(next.classSectionId, next.dayOfWeek, next.startTime, next.endTime, next.roomNumber);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.classSectionId) {
      setError('Please select a class section');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onCreateSlot({
        classSectionId: parseInt(formData.classSectionId, 10),
        dayOfWeek: parseInt(formData.dayOfWeek, 10),
        startTime: formData.startTime,
        endTime: formData.endTime,
        roomNumber: formData.roomNumber || null
      });
      setIsModalOpen(false);
      setFormData({
        classSectionId: classSections[0]?.id || '',
        dayOfWeek: 1,
        startTime: '09:00',
        endTime: '10:30',
        roomNumber: ''
      });
      setClashWarning(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Multi-Dimensional Filter Toolbar */}
      <div
        className="card"
        style={{
          padding: '20px 24px',
          background: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Filter size={16} />
            <span style={{ fontWeight: 600 }}>Multi-Dimensional Filters:</span>
          </div>

          {/* Dimension 1: Section */}
          <select
            className="form-control"
            style={{ width: '220px' }}
            value={selectedSectionFilter}
            onChange={(e) => setSelectedSectionFilter(e.target.value)}
          >
            <option value="">All Class Sections</option>
            {classSections.map(cs => (
              <option key={cs.id} value={cs.id}>{cs.name} ({cs.subjectCode})</option>
            ))}
          </select>

          {/* Dimension 2: Teacher */}
          <select
            className="form-control"
            style={{ width: '200px' }}
            value={selectedTeacherFilter}
            onChange={(e) => setSelectedTeacherFilter(e.target.value)}
          >
            <option value="">All Faculty Teachers</option>
            {teachers.map(t => (
              <option key={t.id} value={t.fullName}>{t.fullName}</option>
            ))}
          </select>

          {/* Dimension 3: Room */}
          <select
            className="form-control"
            style={{ width: '160px' }}
            value={selectedRoomFilter}
            onChange={(e) => setSelectedRoomFilter(e.target.value)}
          >
            <option value="">All Rooms / Venues</option>
            {rooms.map((r, i) => (
              <option key={i} value={r}>Room {r}</option>
            ))}
          </select>

          {(selectedSectionFilter || selectedTeacherFilter || selectedRoomFilter) && (
            <button
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => {
                setSelectedSectionFilter('');
                setSelectedTeacherFilter('');
                setSelectedRoomFilter('');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={onOpenGenerateModal}>
            <Sparkles size={16} />
            <span>Generate Sessions</span>
          </button>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={16} />
            <span>Add Recurring Slot</span>
          </button>
        </div>
      </div>

      {/* Multi-Dimensional Matrix Grid */}
      <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Weekly Academic Schedule Matrix</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Showing {filteredSlots.length} weekly recurring lecture periods across weekdays.
            </p>
          </div>
          <span className="badge badge-primary">{filteredSlots.length} Active Slots</span>
        </div>

        {/* 6-Day Schedule Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
          {DAYS_OF_WEEK.map(day => {
            const daySlots = filteredSlots
              .filter(s => s.dayOfWeek === day.id)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <div
                key={day.id}
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px',
                  minHeight: '260px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                {/* Day Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--border-subtle)',
                    paddingBottom: '8px'
                  }}
                >
                  <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--primary-500)', textTransform: 'uppercase' }}>
                    {day.name}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {daySlots.length} Slots
                  </span>
                </div>

                {/* Day Slot Cards */}
                {daySlots.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '40px' }}>
                    No lectures scheduled
                  </div>
                ) : (
                  daySlots.map(slot => (
                    <div
                      key={slot.id}
                      style={{
                        padding: '10px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(99, 102, 241, 0.12)',
                        border: '1px solid rgba(99, 102, 241, 0.28)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                          {slot.subjectCode || 'CS101'}
                        </strong>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                          {slot.startTime} - {slot.endTime}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {slot.classSectionName}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <User size={12} />
                          <span>{slot.teacherName?.split(' ').slice(-1)[0] || 'Teacher'}</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={12} />
                          <span>{slot.roomNumber || 'A-101'}</span>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Recurring Slot Modal with Conflict Detection */}
      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '580px' }}>
            <div className="modal-header">
              <h2>Add Multi-Dimensional Timetable Slot</h2>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Class Section *</label>
                <select
                  className="form-control"
                  required
                  value={formData.classSectionId}
                  onChange={(e) => handleFormChange('classSectionId', e.target.value)}
                >
                  <option value="">-- Choose Class Section --</option>
                  {classSections.map(cs => (
                    <option key={cs.id} value={cs.id}>
                      {cs.name} ({cs.subjectCode}) - Teacher: {cs.teacherName} (Default Room: {cs.roomNumber || 'A-101'})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Day of Week *</label>
                  <select
                    className="form-control"
                    value={formData.dayOfWeek}
                    onChange={(e) => handleFormChange('dayOfWeek', e.target.value)}
                  >
                    {DAYS_OF_WEEK.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Room / Venue (Override)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Leave empty to use section default"
                    value={formData.roomNumber}
                    onChange={(e) => handleFormChange('roomNumber', e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Start Time (HH:mm) *</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={formData.startTime}
                    onChange={(e) => handleFormChange('startTime', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time (HH:mm) *</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={formData.endTime}
                    onChange={(e) => handleFormChange('endTime', e.target.value)}
                  />
                </div>
              </div>

              {/* Conflict / Clash Detection Alert */}
              {clashWarning && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--danger-bg)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <AlertTriangle size={18} />
                  <span>{clashWarning}</span>
                </div>
              )}

              {error && (
                <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: 'var(--danger)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <span>{loading ? 'Adding Slot...' : 'Add Slot to Timetable'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
