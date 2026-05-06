import React from 'react';

type Tab = 'dashboard' | 'upload' | 'cases' | 'analytics' | 'settings';
type Role = 'Judge' | 'Police' | 'Healthcare' | 'Gov';

interface SidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  role: Role;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, role }) => {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        JudicialAction AI
      </div>
      <nav className="sidebar-nav">
        <a 
          className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('dashboard'); }}
        >
          Dashboard Overview
        </a>
        
        {role === 'Judge' && (
          <a 
            className={`sidebar-item ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); setActiveTab('upload'); }}
          >
            Upload Judgment
          </a>
        )}

        <a 
          className={`sidebar-item ${activeTab === 'cases' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('cases'); }}
        >
          All Cases
        </a>
        
        <a 
          className={`sidebar-item ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('analytics'); }}
        >
          Analytics (WIP)
        </a>

        <a 
          className={`sidebar-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('settings'); }}
        >
          Settings
        </a>
      </nav>
      <div style={{ padding: '1.5rem', borderTop: '1px solid var(--sidebar-hover)' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Logged in as:</p>
        <p style={{ fontWeight: 500 }}>{role} Department</p>
      </div>
    </aside>
  );
};

export default Sidebar;
