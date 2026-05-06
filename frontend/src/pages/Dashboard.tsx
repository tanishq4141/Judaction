import React, { useState, useEffect } from 'react';
import '../index.css';
import RoleSelector from '../components/RoleSelector';
import Sidebar from '../components/Sidebar';
import { uploadJudgment, fetchTasks, fetchJudgments, updateTaskStatus } from '../services/api';

type Role = 'Judge' | 'Police' | 'Healthcare' | 'Gov';
type Tab = 'dashboard' | 'upload' | 'cases' | 'analytics' | 'settings';

interface Task {
  id: number;
  judgment_id: number;
  case_id: string;
  department: string;
  description: string;
  deadline: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'UNDER_PROGRESS' | 'REVIEW' | 'COMPLETED';
}

interface Judgment {
  id: number;
  case_number: string;
  case_title: string;
  court: string;
  bench: string;
  status: string;
  created_at: string;
}

const Dashboard: React.FC = () => {
  const [role, setRole] = useState<Role>('Judge');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cases, setCases] = useState<Judgment[]>([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [caseNumber, setCaseNumber] = useState('');
  const [caseTitle, setCaseTitle] = useState('');
  const [court, setCourt] = useState('Supreme Court');
  const [bench, setBench] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const loadTasks = async () => {
    try {
      const data = await fetchTasks(role);
      setTasks(data);
    } catch (error) {
      console.error("Failed to load tasks", error);
    }
  };

  const loadCases = async () => {
    try {
      const data = await fetchJudgments();
      setCases(data);
    } catch (error) {
      console.error("Failed to load cases", error);
    }
  };

  useEffect(() => {
    loadTasks();
    loadCases();
    // If role changes from Judge to something else, kick them out of the upload tab
    if (role !== 'Judge' && activeTab === 'upload') {
      setActiveTab('dashboard');
    }
  }, [role]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a PDF file.");
      return;
    }

    setLoading(true);
    try {
      await uploadJudgment(file, caseNumber, caseTitle, court, bench);
      alert('Judgment uploaded! AI is processing the document in the background...');
      
      // Reset form
      setCaseNumber('');
      setCaseTitle('');
      setBench('');
      setFile(null);
      
      // Go to dashboard and poll
      setActiveTab('dashboard');
      let attempts = 0;
      const interval = setInterval(async () => {
        await loadTasks();
        await loadCases();
        attempts++;
        if (attempts >= 5) {
          clearInterval(interval);
          setLoading(false);
        }
      }, 3000);
      
    } catch (error) {
      console.error(error);
      alert('Failed to upload judgment.');
      setLoading(false);
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: string) => {
    try {
      await updateTaskStatus(taskId, newStatus);
      loadTasks();
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  const renderStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      'PENDING': '#f59e0b',
      'ACCEPTED': '#3b82f6',
      'REJECTED': '#ef4444',
      'UNDER_PROGRESS': '#8b5cf6',
      'REVIEW': '#ec4899',
      'COMPLETED': '#10b981'
    };
    return (
      <span style={{ 
        backgroundColor: colors[status] || '#6b7280', 
        color: 'white', 
        padding: '0.25rem 0.5rem', 
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: 600
      }}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getNextActions = (task: Task) => {
    if (role === 'Judge') return null;
    
    switch (task.status) {
      case 'PENDING':
        return (
          <>
            <button className="btn" style={{ background: '#3b82f6', color: 'white', marginRight: '0.5rem', padding: '0.25rem 0.5rem' }} onClick={() => handleStatusChange(task.id, 'ACCEPTED')}>Accept</button>
            <button className="btn" style={{ background: '#ef4444', color: 'white', padding: '0.25rem 0.5rem' }} onClick={() => handleStatusChange(task.id, 'REJECTED')}>Reject</button>
          </>
        );
      case 'ACCEPTED':
        return <button className="btn" style={{ background: '#8b5cf6', color: 'white', padding: '0.25rem 0.5rem' }} onClick={() => handleStatusChange(task.id, 'UNDER_PROGRESS')}>Start Progress</button>;
      case 'UNDER_PROGRESS':
        return <button className="btn" style={{ background: '#ec4899', color: 'white', padding: '0.25rem 0.5rem' }} onClick={() => handleStatusChange(task.id, 'REVIEW')}>Send for Review</button>;
      case 'REVIEW':
        return <button className="btn" style={{ background: '#10b981', color: 'white', padding: '0.25rem 0.5rem' }} onClick={() => handleStatusChange(task.id, 'COMPLETED')}>Complete</button>;
      default:
        return null;
    }
  };

  // Views
  const renderDashboard = () => (
    <div className="card">
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
        {role === 'Judge' ? 'Master Task Overview' : `${role} Department Tasks`}
      </h2>
      {tasks.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No tasks found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Case ID</th>
                {role === 'Judge' && <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Department</th>}
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Description</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Deadline</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Status</th>
                {role !== 'Judge' && <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '1rem 0.5rem', fontWeight: 500 }}>{task.case_id}</td>
                  {role === 'Judge' && <td style={{ padding: '1rem 0.5rem' }}>{task.department}</td>}
                  <td style={{ padding: '1rem 0.5rem' }}>{task.description}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{new Date(task.deadline).toLocaleDateString()}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{renderStatusBadge(task.status)}</td>
                  {role !== 'Judge' && <td style={{ padding: '1rem 0.5rem' }}>{getNextActions(task)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderUploadForm = () => (
    <div className="card" style={{ maxWidth: '600px' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Upload New Judgment</h2>
      <form onSubmit={handleFileUpload}>
        <div className="form-group">
          <label className="form-label">Case Number / ID</label>
          <input className="form-input" required value={caseNumber} onChange={e => setCaseNumber(e.target.value)} placeholder="e.g. WP-2026-05" />
        </div>
        <div className="form-group">
          <label className="form-label">Case Title</label>
          <input className="form-input" required value={caseTitle} onChange={e => setCaseTitle(e.target.value)} placeholder="e.g. John Doe vs State" />
        </div>
        <div className="form-group">
          <label className="form-label">Court</label>
          <select className="form-input" value={court} onChange={e => setCourt(e.target.value)}>
            <option>Supreme Court</option>
            <option>High Court</option>
            <option>District Court</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Judge / Bench Name</label>
          <input className="form-input" required value={bench} onChange={e => setBench(e.target.value)} placeholder="e.g. Hon'ble Justice Smith" />
        </div>
        <div className="form-group">
          <label className="form-label">Judgment PDF</label>
          <input className="form-input" type="file" accept="application/pdf" required onChange={e => setFile(e.target.files?.[0] || null)} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', marginTop: '1rem' }}>
          {loading ? 'Processing AI...' : 'Submit & Generate Tasks'}
        </button>
      </form>
    </div>
  );

  const renderAllCases = () => (
    <div className="card">
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>All Uploaded Judgments</h2>
      {cases.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No cases found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Case ID</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Title</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Court</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Bench</th>
                <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {cases.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '1rem 0.5rem', fontWeight: 500 }}>{c.case_number}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{c.case_title}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{c.court}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{c.bench}</td>
                  <td style={{ padding: '1rem 0.5rem' }}>{new Date(c.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'upload': return renderUploadForm();
      case 'cases': return renderAllCases();
      case 'analytics': return <div className="card"><h2 style={{ fontSize: '1.25rem' }}>Analytics & Reporting</h2><p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Coming soon...</p></div>;
      case 'settings': return <div className="card"><h2 style={{ fontSize: '1.25rem' }}>System Settings</h2><p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Preferences and Configurations.</p></div>;
      default: return renderDashboard();
    }
  }

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} role={role} />
      
      <main className="main-content">
        <header className="header" style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('cases', 'All Cases')}
          </h1>
          <RoleSelector activeRole={role} onChange={(r) => setRole(r as Role)} />
        </header>

        {renderContent()}
      </main>
    </div>
  );
};

export default Dashboard;
