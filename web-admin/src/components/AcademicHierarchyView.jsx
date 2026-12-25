import React, { useState } from 'react';
import {
  Layers,
  GraduationCap,
  Building2,
  Calendar,
  BookOpen,
  Plus,
  X,
  ChevronRight,
  Sparkles,
  Users,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';

export default function AcademicHierarchyView({
  programs,
  branches,
  subjects,
  classSections,
  onCreateProgram,
  onCreateBranch
}) {
  const [selectedProgram, setSelectedProgram] = useState(programs[0]?.id || 'prog-btech');
  const [selectedBranch, setSelectedBranch] = useState(branches[0]?.code || 'CSE');
  const [isAddProgramOpen, setIsAddProgramOpen] = useState(false);
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);

  // Form states
  const [progForm, setProgForm] = useState({ code: '', name: '', durationYears: 4, totalSemesters: 8, degreeType: 'UNDERGRADUATE' });
  const [branchForm, setBranchForm] = useState({ code: '', name: '', department: 'Computer Science', hod: 'Dr. Alan Turing' });

  const activeProg = programs.find(p => p.id === selectedProgram) || programs[0];
  const activeBranchObj = branches.find(b => b.code === selectedBranch) || branches[0];

  const handleCreateProgram = async (e) => {
    e.preventDefault();
    if (!progForm.code || !progForm.name) return;
    await onCreateProgram(progForm);
    setIsAddProgramOpen(false);
    setProgForm({ code: '', name: '', durationYears: 4, totalSemesters: 8, degreeType: 'UNDERGRADUATE' });
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    if (!branchForm.code || !branchForm.name) return;
    await onCreateBranch(branchForm);
    setIsAddBranchOpen(false);
    setBranchForm({ code: '', name: '', department: 'Computer Science', hod: 'Dr. Alan Turing' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Institutional Header Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.08) 100%)',
          padding: '24px 28px',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Building2 size={24} color="var(--primary-500)" />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Afora Institute of Technology & Sciences</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
              Institutional Academic Domain Architecture: Autonomous hierarchy from Degrees to Programs, Branches, Semesters, Course Offerings, and Student Cohorts.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={() => setIsAddProgramOpen(true)}>
              <Plus size={16} />
              <span>Add Degree Program</span>
            </button>
            <button className="btn btn-primary" onClick={() => setIsAddBranchOpen(true)}>
              <Plus size={16} />
              <span>Add Branch / Department</span>
            </button>
          </div>
        </div>

        {/* Hierarchy Cascade Breadcrumb */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.82rem',
            color: 'var(--text-muted)'
          }}
        >
          <span style={{ color: 'var(--primary-500)', fontWeight: 700 }}>College Level</span>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{activeProg?.name || 'B.Tech'}</span>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{activeBranchObj?.name || 'Computer Science'}</span>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-secondary)' }}>Semesters 1 - {activeProg?.totalSemesters || 8}</span>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-secondary)' }}>Course Catalog & Cohort Sections</span>
        </div>
      </div>

      {/* Program & Branch Navigation Panels */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px' }}>
        {/* Left: Programs & Branches Navigator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Programs Selector */}
          <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Academic Programs
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {programs.map(prog => (
                <button
                  key={prog.id}
                  onClick={() => setSelectedProgram(prog.id)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: selectedProgram === prog.id ? 'var(--primary-500)' : 'transparent',
                    background: selectedProgram === prog.id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: selectedProgram === prog.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                    textAlign: 'left',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.85rem'
                  }}
                >
                  <span>{prog.name} ({prog.code})</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{prog.totalSemesters} Sem</span>
                </button>
              ))}
            </div>
          </div>

          {/* Branches Selector */}
          <div className="card" style={{ padding: '16px', background: 'var(--bg-surface)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Departments & Branches
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {branches.map(br => (
                <button
                  key={br.id}
                  onClick={() => setSelectedBranch(br.code)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: selectedBranch === br.code ? 'var(--primary-500)' : 'transparent',
                    background: selectedBranch === br.code ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: selectedBranch === br.code ? 'var(--text-primary)' : 'var(--text-secondary)',
                    textAlign: 'left',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.85rem'
                  }}
                >
                  <div>
                    <div>{br.name}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>HOD: {br.hod}</div>
                  </div>
                  <span className="badge badge-primary">{br.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Academic Topology Drilldown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Active Branch Overview */}
          <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                  {activeBranchObj?.name} ({activeBranchObj?.code})
                </h3>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Under: {activeProg?.name} • Head of Department: <strong>{activeBranchObj?.hod}</strong>
                </div>
              </div>
              <span className="badge badge-success">Accredited & Active</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginTop: '18px' }}>
              <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Degree Duration</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary-500)', marginTop: '2px' }}>
                  {activeProg?.durationYears || 4} Academic Years
                </div>
              </div>
              <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Total Semesters</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {activeProg?.totalSemesters || 8} Semesters
                </div>
              </div>
              <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active Sections</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--success)', marginTop: '2px' }}>
                  {classSections.length} Cohort Classes
                </div>
              </div>
              <div style={{ padding: '12px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Course Offerings</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f59e0b', marginTop: '2px' }}>
                  {subjects.length} Subjects
                </div>
              </div>
            </div>
          </div>

          {/* Academic Semesters & Cohorts Matrix */}
          <div className="card" style={{ padding: '22px', background: 'var(--bg-surface)' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={18} color="var(--primary-500)" />
              <span>Semesters & Associated Cohort Sections</span>
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              {Array.from({ length: activeProg?.totalSemesters || 8 }, (_, i) => i + 1).map(semNum => {
                const semSections = classSections.filter(cs => cs.semesterName?.includes(String(semNum)) || cs.name?.includes(`Sem ${semNum}`));
                return (
                  <div
                    key={semNum}
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: '130px'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--primary-500)' }}>
                          Semester {semNum}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {semNum % 2 === 1 ? 'Autumn Term' : 'Spring Term'}
                        </span>
                      </div>

                      <div style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <div>{semNum <= 2 ? 'Foundation & Basic Sciences' : semNum <= 6 ? 'Core Engineering & Labs' : 'Specialization & Capstone'}</div>
                      </div>
                    </div>

                    <div style={{ marginTop: '12px', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Sections: {semNum === 5 ? 'Sec A, Sec B (Active)' : 'Sec A'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Course & Subject Catalog */}
          <div className="card" style={{ padding: '22px', background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={18} color="var(--primary-500)" />
                <span>Active Course & Syllabus Offerings ({subjects.length})</span>
              </h4>
            </div>

            <table className="table" style={{ width: '100%', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th>Credits</th>
                  <th>Type</th>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map(s => (
                  <tr key={s.id}>
                    <td><strong>{s.code}</strong></td>
                    <td>{s.name}</td>
                    <td>{s.credits} Credits</td>
                    <td>
                      <span className={`badge ${s.code.includes('P') ? 'badge-primary' : 'badge-secondary'}`}>
                        {s.code.includes('P') ? 'Lab Practical' : 'Core Theory'}
                      </span>
                    </td>
                    <td>{s.department}</td>
                    <td><span className="badge badge-success">Approved</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Program Modal */}
      {isAddProgramOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Add Academic Program</h2>
              <button onClick={() => setIsAddProgramOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateProgram} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Program Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. Master of Technology"
                  value={progForm.name}
                  onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Program Code *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. M.TECH"
                  value={progForm.code}
                  onChange={(e) => setProgForm({ ...progForm, code: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Duration (Years)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={progForm.durationYears}
                    onChange={(e) => setProgForm({ ...progForm, durationYears: parseInt(e.target.value, 10) || 4 })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Semesters</label>
                  <input
                    type="number"
                    className="form-control"
                    value={progForm.totalSemesters}
                    onChange={(e) => setProgForm({ ...progForm, totalSemesters: parseInt(e.target.value, 10) || 8 })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddProgramOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Program</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {isAddBranchOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Add Department / Branch</h2>
              <button onClick={() => setIsAddBranchOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateBranch} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Branch Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. Artificial Intelligence & Data Science"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Branch Code *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. AI-DS"
                  value={branchForm.code}
                  onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department Head (HOD)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Dr. John von Neumann"
                  value={branchForm.hod}
                  onChange={(e) => setBranchForm({ ...branchForm, hod: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddBranchOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Branch</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
