import React, { useState, useEffect } from 'react';
import '../index.css';
import RoleSelector from '../components/RoleSelector';
import Sidebar from '../components/Sidebar';
import { 
  uploadJudgment, 
  fetchTasks, 
  fetchJudgments, 
  updateTaskStatus, 
  publishDrafts, 
  editTask, 
  deleteTask 
} from '../services/api';

type Role = 'Judge' | 'Police' | 'Healthcare' | 'Gov';
type Tab = 'dashboard' | 'upload' | 'cases' | 'analytics' | 'settings';

interface Task {
  id: number;
  judgment_id: number;
  case_id: string;
  department: string;
  specific_entity: string;
  description: string;
  deadline: string;
  status: 'DRAFT' | 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'UNDER_PROGRESS' | 'REVIEW' | 'COMPLETED';
  action_type?: string;
  confidence?: number;
  source_text?: string;
  judgment?: {
    case_title: string;
    court: string;
    bench: string;
    judgment_date: string;
  }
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
  const [aiProcessing, setAiProcessing] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<number | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Task>>({});

  // Form State
  const [caseNumber, setCaseNumber] = useState('');
  const [caseTitle, setCaseTitle] = useState('');
  const [court, setCourt] = useState('Supreme Court');
  const [bench, setBench] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const loadTasks = async () => {
    try {
      const data = await fetchTasks(role, role);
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
    if (role !== 'Judge' && activeTab === 'upload') {
      setActiveTab('dashboard');
    }
  }, [role, activeTab]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a PDF file.");
      return;
    }

    setLoading(true);
    try {
      const result = await uploadJudgment(file, caseNumber, caseTitle, court, bench);
      
      setCaseNumber('');
      setCaseTitle('');
      setBench('');
      setFile(null);
      setActiveTab('dashboard');
      setLoading(false);
      setAiProcessing(true);

      // Poll until AI finishes
      const judgmentId = result.judgment_id;
      const poll = setInterval(async () => {
        const updatedCases = await fetchJudgments();
        const j = updatedCases.find((c: Judgment) => c.id === judgmentId);
        if (j && j.status !== 'processing') {
          clearInterval(poll);
          setAiProcessing(false);
          await loadTasks();
          await loadCases();
        }
      }, 2000);

      // Safety timeout after 2 minutes
      setTimeout(() => {
        clearInterval(poll);
        setAiProcessing(false);
        loadTasks();
        loadCases();
      }, 120000);
      
    } catch (error) {
      console.error(error);
      alert('Failed to upload judgment.');
      setLoading(false);
      setAiProcessing(false);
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

  const handlePublishCase = async (caseId: string) => {
    if (window.confirm(`Publish all draft tasks for Case ${caseId}? This will notify the respective departments.`)) {
      try {
        await publishDrafts(caseId);
        loadTasks();
      } catch (error) {
        console.error("Failed to publish tasks", error);
      }
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (window.confirm("Are you sure you want to delete this draft task?")) {
      try {
        await deleteTask(taskId);
        loadTasks();
      } catch (error) {
        console.error("Failed to delete task", error);
      }
    }
  };

  const startEdit = (task: Task) => {
    setEditingTaskId(task.id);
    setEditForm(task);
  };

  const saveEdit = async () => {
    if (!editingTaskId || !editForm.department || !editForm.description || !editForm.deadline) return;
    try {
      await editTask(editingTaskId, {
        department: editForm.department,
        specific_entity: editForm.specific_entity || "",
        description: editForm.description,
        deadline: editForm.deadline
      });
      setEditingTaskId(null);
      loadTasks();
    } catch (error) {
      console.error("Failed to save edit", error);
    }
  };

  const renderStatusBadge = (status: string) => {
    let statusClass = status.toLowerCase();
    if (statusClass === 'under_progress') statusClass = 'progress';
    return (
      <span className={`badge badge-${statusClass}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const renderActionTypeBadge = (actionType: string) => {
    const config: Record<string, { label: string; className: string }> = {
      'compliance': { label: '⚖️ Compliance', className: 'badge-accepted' },
      'appeal_consideration': { label: '📋 Appeal Review', className: 'badge-pending' },
      'filing': { label: '📄 Filing', className: 'badge-progress' },
      'information': { label: 'ℹ️ Information', className: 'badge-draft' },
    };
    const c = config[actionType] || config['compliance'];
    return <span className={`badge ${c.className}`}>{c.label}</span>;
  };

  const renderConfidenceBar = (confidence: number) => {
    const pct = Math.round(confidence * 100);
    let color = 'var(--success)';
    if (pct < 70) color = 'var(--danger)';
    else if (pct < 90) color = 'var(--warning)';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div style={{ width: '60px', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', borderRadius: '3px', backgroundColor: color, transition: 'width 0.3s ease' }} />
        </div>
        <span className="text-sm" style={{ fontWeight: 600, color }}>{pct}%</span>
      </div>
    );
  };

  const renderAiProcessingOverlay = () => {
    if (!aiProcessing) return null;
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, animation: 'fadeIn 0.3s ease'
      }}>
        <div style={{
          background: 'var(--surface)', borderRadius: '1.5rem', padding: '3rem 4rem',
          textAlign: 'center', boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
          maxWidth: '480px', width: '90%'
        }}>
          <div style={{
            width: '64px', height: '64px', margin: '0 auto 1.5rem',
            border: '4px solid var(--border)', borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem', fontFamily: 'var(--font-heading)' }}>
            🧠 AI is Analyzing the Judgment
          </h2>
          <p className="text-muted" style={{ lineHeight: 1.7 }}>
            Gemini is reading the PDF, extracting directives, and generating action plans for each department...
          </p>
          <div style={{
            marginTop: '1.5rem', padding: '0.75rem 1.5rem',
            background: 'var(--primary-light)', borderRadius: '0.75rem',
            fontSize: '0.85rem', color: 'var(--primary)'
          }}>
            ⏱ This usually takes 15–30 seconds
          </div>
        </div>
      </div>
    );
  };

  const renderDashboard = () => {
    const drafts = tasks.filter(t => t.status === 'DRAFT');
    const activeTasks = tasks.filter(t => t.status !== 'DRAFT');

    return (
      <div className="animate-fade-in">
        {role === 'Judge' && drafts.length > 0 && (
          <div className="card card-warning animate-pulse-warning">
            <h2 className="card-title" style={{ color: 'var(--warning-text)' }}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '24px', height: '24px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              Action Required: Review AI-Generated Draft Tasks
            </h2>
            <p className="mb-4" style={{ color: 'var(--warning-text)' }}>The AI has analyzed the judgment and generated proposed action items. Review confidence scores, verify source text, edit or delete tasks before publishing to departments.</p>
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Case ID</th>
                    <th>Department & Entity</th>
                    <th>Action Type</th>
                    <th>Description</th>
                    <th>Confidence</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {drafts.map(task => (
                    <React.Fragment key={task.id}>
                      <tr>
                        <td className="font-semibold">{task.case_id}</td>
                        {editingTaskId === task.id ? (
                          <>
                            <td>
                              <select className="form-input mb-1" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})}>
                                  <option>Police</option><option>Healthcare</option><option>Gov</option><option>Registry</option>
                              </select>
                              <input className="form-input text-sm" value={editForm.specific_entity} onChange={e => setEditForm({...editForm, specific_entity: e.target.value})} placeholder="Specific Entity" />
                            </td>
                            <td>—</td>
                            <td>
                              <textarea className="form-input text-sm mb-1" value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} style={{ height: '80px', resize: 'vertical' }} />
                              <input className="form-input text-sm" type="date" value={new Date(editForm.deadline || '').toISOString().split('T')[0]} onChange={e => setEditForm({...editForm, deadline: e.target.value})} />
                            </td>
                            <td>—</td>
                            <td style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              <button className="btn btn-sm btn-success" style={{ width: '100%' }} onClick={saveEdit}>Save</button>
                              <button className="btn btn-sm btn-secondary" style={{ width: '100%' }} onClick={() => setEditingTaskId(null)}>Cancel</button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td>
                              <strong>{task.department}</strong><br/>
                              <span className="text-sm text-muted">{task.specific_entity || 'Generic'}</span>
                            </td>
                            <td>{renderActionTypeBadge(task.action_type || 'compliance')}</td>
                            <td>
                              <div>{task.description}</div>
                              {task.source_text && (
                                <button 
                                  className="btn btn-sm btn-outline mt-2" 
                                  onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                                  style={{ fontSize: '0.75rem' }}
                                >
                                  {expandedTaskId === task.id ? '▲ Hide Source' : '▼ View Source Text'}
                                </button>
                              )}
                            </td>
                            <td>{renderConfidenceBar(task.confidence ?? 0.5)}</td>
                            <td style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <button className="btn btn-sm btn-outline" onClick={() => startEdit(task)}>Edit</button>
                              <button className="btn btn-sm btn-primary" onClick={() => handlePublishCase(task.case_id)}>Publish</button>
                              <button className="btn btn-sm btn-danger" onClick={() => handleDeleteTask(task.id)}>Delete</button>
                            </td>
                          </>
                        )}
                      </tr>
                      {expandedTaskId === task.id && task.source_text && (
                        <tr className="expanded-row">
                          <td colSpan={6} style={{ padding: '1rem 1.5rem' }}>
                            <div style={{ background: 'var(--primary-light)', borderRadius: '0.75rem', padding: '1rem', borderLeft: '4px solid var(--primary)' }}>
                              <p className="text-sm font-semibold text-muted mb-1">📌 Source from Judgment PDF:</p>
                              <p className="text-sm" style={{ fontStyle: 'italic', lineHeight: 1.6 }}>"{task.source_text}"</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="card-title">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '24px', height: '24px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"></path></svg>
            {role === 'Judge' ? 'Published Task Tracker' : `${role} Department Dashboard`}
          </h2>
          {activeTasks.length === 0 ? (
            <p className="text-muted">No active tasks found.</p>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Case Details</th>
                    <th>Department & Entity</th>
                    <th>Action Type</th>
                    <th>Description</th>
                    <th>Deadline</th>
                    <th>Status</th>
                    {role !== 'Judge' && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {activeTasks.map(task => (
                    <React.Fragment key={task.id}>
                      <tr className={expandedTaskId === task.id ? 'expanded-row' : ''}>
                        <td>
                          <button 
                            className="btn btn-sm btn-outline gap-2"
                            onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                          >
                            {task.case_id} 
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '16px', height: '16px', transform: expandedTaskId === task.id ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                          </button>
                        </td>
                        <td>
                          <strong>{task.department}</strong><br/>
                          <span className="text-sm text-muted">{task.specific_entity || 'Generic'}</span>
                        </td>
                        <td>{renderActionTypeBadge(task.action_type || 'compliance')}</td>
                        <td>{task.description}</td>
                        <td>{new Date(task.deadline).toLocaleDateString()}</td>
                        <td>{renderStatusBadge(task.status)}</td>
                        {role !== 'Judge' && (
                          <td className="gap-2">
                            {task.status === 'PENDING' && <button className="btn btn-sm btn-info" onClick={() => handleStatusChange(task.id, 'ACCEPTED')}>Accept</button>}
                            {task.status === 'ACCEPTED' && <button className="btn btn-sm btn-primary" onClick={() => handleStatusChange(task.id, 'UNDER_PROGRESS')}>Start Progress</button>}
                            {task.status === 'UNDER_PROGRESS' && <button className="btn btn-sm" style={{ backgroundColor: 'var(--pending)', color: 'white' }} onClick={() => handleStatusChange(task.id, 'REVIEW')}>Send for Review</button>}
                            {task.status === 'REVIEW' && (role as string) === 'Judge' && <button className="btn btn-sm btn-success" onClick={() => handleStatusChange(task.id, 'COMPLETED')}>Complete</button>}
                          </td>
                        )}
                      </tr>
                      {expandedTaskId === task.id && (
                        <tr className="expanded-row">
                          <td colSpan={role === 'Judge' ? 6 : 7} style={{ padding: '1.5rem 2rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                              {task.judgment && (
                                <>
                                  <div style={{ background: 'var(--surface-hover)', borderRadius: '0.75rem', padding: '1rem' }}>
                                    <p className="text-sm font-semibold text-muted mb-1">Case Title</p>
                                    <p>{task.judgment.case_title}</p>
                                  </div>
                                  <div style={{ background: 'var(--surface-hover)', borderRadius: '0.75rem', padding: '1rem' }}>
                                    <p className="text-sm font-semibold text-muted mb-1">Court & Bench</p>
                                    <p>{task.judgment.court} — {task.judgment.bench}</p>
                                  </div>
                                </>
                              )}
                              <div style={{ background: 'var(--surface-hover)', borderRadius: '0.75rem', padding: '1rem' }}>
                                <p className="text-sm font-semibold text-muted mb-1">AI Confidence</p>
                                {renderConfidenceBar(task.confidence ?? 0.5)}
                              </div>
                              <div style={{ background: 'var(--surface-hover)', borderRadius: '0.75rem', padding: '1rem' }}>
                                <p className="text-sm font-semibold text-muted mb-1">Uploaded</p>
                                <p>{task.judgment ? new Date(task.judgment.judgment_date).toLocaleDateString() : 'N/A'}</p>
                              </div>
                            </div>
                            {task.source_text && (
                              <div style={{ background: 'var(--primary-light)', borderRadius: '0.75rem', padding: '1rem', borderLeft: '4px solid var(--primary)', marginTop: '1rem' }}>
                                <p className="text-sm font-semibold text-muted mb-1">📌 Source from Judgment PDF:</p>
                                <p className="text-sm" style={{ fontStyle: 'italic', lineHeight: 1.6 }}>"{task.source_text}"</p>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUploadForm = () => (
    <div className="card animate-fade-in" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h2 className="card-title">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '24px', height: '24px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
        Upload New Judgment
      </h2>
      <p className="text-muted mb-4">Upload a judgment PDF to automatically extract entities and generate tasks using Gemini AI.</p>
      
      <form onSubmit={handleFileUpload}>
        <div className="form-group">
          <label className="form-label">Case Number / ID</label>
          <input className="form-input" required value={caseNumber} onChange={e => setCaseNumber(e.target.value)} placeholder="e.g. WP-2026-05" />
        </div>
        <div className="form-group">
          <label className="form-label">Case Title</label>
          <input className="form-input" required value={caseTitle} onChange={e => setCaseTitle(e.target.value)} placeholder="e.g. John Doe vs State" />
        </div>
        <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div>
            <label className="form-label">Court</label>
            <select className="form-input" value={court} onChange={e => setCourt(e.target.value)}>
              <option>Supreme Court</option>
              <option>High Court</option>
              <option>District Court</option>
            </select>
          </div>
          <div>
            <label className="form-label">Judge / Bench Name</label>
            <input className="form-input" required value={bench} onChange={e => setBench(e.target.value)} placeholder="e.g. Hon'ble Justice Smith" />
          </div>
        </div>
        
        <div className="form-group mt-4">
          <label className="form-label">Judgment PDF</label>
          <div style={{ border: '2px dashed var(--border)', borderRadius: '0.75rem', padding: '2rem', textAlign: 'center', backgroundColor: 'var(--surface-hover)', cursor: 'pointer' }}>
            <svg className="text-muted mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '48px', height: '48px', margin: '0 auto' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
            <input className="form-input" type="file" accept="application/pdf" required onChange={e => setFile(e.target.files?.[0] || null)} style={{ border: 'none', background: 'transparent', boxShadow: 'none' }} />
          </div>
        </div>
        
        <button type="submit" className="btn btn-primary mt-4" disabled={loading} style={{ width: '100%' }}>
          {loading ? (
            <>
              <svg className="animate-pulse-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '20px', height: '20px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
              Processing AI...
            </>
          ) : (
            <>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '20px', height: '20px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              Submit & Generate Tasks
            </>
          )}
        </button>
      </form>
    </div>
  );

  const renderAllCases = () => (
    <div className="card animate-fade-in">
      <h2 className="card-title">All Uploaded Judgments</h2>
      {cases.length === 0 ? (
        <p className="text-muted">No cases found.</p>
      ) : (
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Title</th>
                <th>Court</th>
                <th>Bench</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {cases.map(c => (
                <tr key={c.id}>
                  <td className="font-semibold">{c.case_number}</td>
                  <td>{c.case_title}</td>
                  <td>{c.court}</td>
                  <td>{c.bench}</td>
                  <td>{new Date(c.created_at).toLocaleDateString()}</td>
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
      case 'analytics': return <div className="card animate-fade-in"><h2 className="card-title">Analytics & Reporting</h2><p className="text-muted mt-2">Coming soon...</p></div>;
      case 'settings': return <div className="card animate-fade-in"><h2 className="card-title">System Settings</h2><p className="text-muted mt-2">Preferences and Configurations.</p></div>;
      default: return renderDashboard();
    }
  }

  return (
    <div className="app-container">
      {renderAiProcessingOverlay()}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} role={role} />
      
      <main className="main-content">
        <header className="page-header">
          <div>
            <h1 className="page-title">
              {activeTab === 'dashboard' ? 'Dashboard Overview' : 
               activeTab === 'upload' ? 'Upload Judgment' : 
               activeTab === 'cases' ? 'All Cases' : 
               activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h1>
            <p className="text-muted mt-1">Welcome back. Here is the latest from your department.</p>
          </div>
          <RoleSelector activeRole={role} onChange={(r) => setRole(r as Role)} />
        </header>

        {renderContent()}
      </main>
    </div>
  );
};

export default Dashboard;
