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
  Sparkles,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({
  currentTab,
  setCurrentTab,
  isConnected,
  onOpenGenerateModal
}) {
  const navSections = [
    {
      group: 'Academic Administration',
      items: [
        { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
        { id: 'hierarchy', label: 'Academic Topology', icon: Layers },
        { id: 'classes', label: 'Class Sections Studio', icon: BookOpen },
        { id: 'timetable', label: 'Multi-Dim Timetable', icon: Calendar },
      ]
    },
    {
      group: 'Master Registries',
      items: [
        { id: 'teachers', label: 'Faculty & Workload', icon: GraduationCap },
        { id: 'students', label: 'Students Master & Face', icon: Users },
      ]
    },
    {
      group: 'Examinations & Alerts',
      items: [
        { id: 'exams', label: 'Examination Timetable', icon: FileText },
        { id: 'notifications', label: 'Notice Board & Alerts', icon: Bell },
      ]
    }
  ];

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="brand-badge">AF</div>
        <div>
          <div className="brand-title">AFORA Admin</div>
          <div className="brand-subtitle">Academic Operating System</div>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="sidebar-nav" style={{ overflowY: 'auto' }}>
        {navSections.map((section, sIdx) => (
          <div key={sIdx} style={{ marginBottom: '16px' }}>
            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
                padding: '4px 12px 6px',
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
                  onClick={() => setCurrentTab(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}

        <div style={{ margin: '14px 0', borderTop: '1px solid var(--border-subtle)' }} />

        {/* Quick Action Button in Sidebar */}
        <button
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem' }}
          onClick={onOpenGenerateModal}
        >
          <Sparkles size={16} />
          <span>Generate Sessions</span>
        </button>

        {/* Swagger REST Docs */}
        <a
          href="/api/swagger-ui/index.html"
          target="_blank"
          rel="noreferrer"
          className="nav-item"
          style={{ marginTop: '14px', textDecoration: 'none' }}
        >
          <ExternalLink size={16} />
          <span>REST API Documentation</span>
        </a>
      </nav>

      {/* System Status Footer */}
      <div className="sidebar-footer">
        <div className="system-status">
          <div
            className="status-dot"
            style={{
              backgroundColor: isConnected ? 'var(--success)' : 'var(--danger)',
              boxShadow: isConnected ? '0 0 8px var(--success)' : '0 0 8px var(--danger)',
            }}
          />
          <span>{isConnected ? 'Backend Live' : 'Connecting to API...'}</span>
        </div>
        <ShieldCheck size={18} color="var(--primary-500)" />
      </div>
    </aside>
  );
}
