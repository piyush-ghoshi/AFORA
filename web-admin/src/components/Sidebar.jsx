import React from 'react';
import {
  LayoutDashboard,
  Layers,
  GraduationCap,
  Users,
  BookOpen,
  Calendar,
  FileText,
  Bell,
  CalendarPlus,
  ExternalLink,
  ShieldCheck,
  LogOut,
  X
} from 'lucide-react';

export default function Sidebar({
  currentTab,
  setCurrentTab,
  isConnected,
  onOpenGenerateModal,
  onSignOut,
  isOpen = false,
  onClose = () => {}
}) {
  const navSections = [
    {
      group: 'Academic Operations',
      items: [
        { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
        { id: 'hierarchy', label: 'Academic Topology', icon: Layers },
        { id: 'classes', label: 'Class Sections', icon: BookOpen },
        { id: 'timetable', label: 'Weekly Timetable', icon: Calendar },
      ]
    },
    {
      group: 'Master Registries',
      items: [
        { id: 'teachers', label: 'Faculty & Workload', icon: GraduationCap },
        { id: 'students', label: 'Students & Biometrics', icon: Users },
      ]
    },
    {
      group: 'Examinations & Notices',
      items: [
        { id: 'exams', label: 'Exam Timetable', icon: FileText },
        { id: 'notifications', label: 'Notice Board', icon: Bell },
      ]
    }
  ];

  const handleSelectTab = (tabId) => {
    setCurrentTab(tabId);
    onClose();
  };

  return (
    <>
      <div className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-group">
            <div className="brand-badge">AF</div>
            <div>
              <div className="brand-title">AFORA Registrar</div>
              <div className="brand-subtitle">Academic ERP Portal</div>
            </div>
          </div>
          <button className="sidebar-close-btn" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} style={{ marginBottom: '12px' }}>
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  letterSpacing: '0.07em',
                  padding: '6px 10px 4px',
                }}
              >
                {section.group}
              </div>

              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectTab(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}

          <div style={{ margin: '10px 0', borderTop: '1px solid var(--border-subtle)' }} />

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '0.84rem' }}
            onClick={() => {
              onClose();
              onOpenGenerateModal();
            }}
          >
            <CalendarPlus size={16} />
            <span>Generate Sessions</span>
          </button>

          <a
            href="/api/swagger-ui/index.html"
            target="_blank"
            rel="noreferrer"
            className="nav-item"
            style={{ marginTop: '8px', textDecoration: 'none' }}
          >
            <ExternalLink size={16} />
            <span>API Reference</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="system-status">
            <div
              className="status-dot"
              style={{
                backgroundColor: isConnected ? 'var(--success)' : 'var(--danger)',
              }}
            />
            <span>{isConnected ? 'API Connected' : 'Reconnecting...'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={16} color="var(--primary-500)" title="Admin Authenticated" />
            {onSignOut && (
              <button
                onClick={onSignOut}
                title="Sign out"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 6px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <LogOut size={14} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
