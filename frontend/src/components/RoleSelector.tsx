import React from 'react';

type Role = 'Judge' | 'Police' | 'Healthcare' | 'Gov';

interface Props {
  activeRole: Role;
  onChange: (role: Role) => void;
}

const ROLES: Role[] = ['Judge', 'Police', 'Healthcare', 'Gov'];

const RoleSelector: React.FC<Props> = ({ activeRole, onChange }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--surface)', padding: '0.5rem', borderRadius: '1rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
      <span style={{ fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.875rem', paddingLeft: '0.5rem' }}>View as:</span>
      <select 
        value={activeRole} 
        onChange={(e) => onChange(e.target.value as Role)}
        style={{
          padding: '0.5rem 2.5rem 0.5rem 1rem',
          borderRadius: '0.75rem',
          border: 'none',
          backgroundColor: 'var(--background)',
          fontSize: '0.875rem',
          fontWeight: 600,
          color: 'var(--primary)',
          cursor: 'pointer',
          appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%234F46E5'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.75rem center',
          backgroundSize: '1rem',
          outline: 'none'
        }}
      >
        {ROLES.map(role => (
          <option key={role} value={role}>{role} Dept</option>
        ))}
      </select>
    </div>
  );
}

export default RoleSelector;

