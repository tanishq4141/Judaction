import React from 'react';

type Role = 'Judge' | 'Police' | 'Healthcare' | 'Gov';

interface Props {
  activeRole: Role;
  onChange: (role: Role) => void;
}

const ROLES: Role[] = ['Judge', 'Police', 'Healthcare', 'Gov'];

const RoleSelector: React.FC<Props> = ({ activeRole, onChange }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>Viewing as:</span>
      <select 
        value={activeRole} 
        onChange={(e) => onChange(e.target.value as Role)}
        style={{
          padding: '0.5rem 1rem',
          borderRadius: '0.5rem',
          border: '1px solid var(--border)',
          backgroundColor: 'white',
          fontSize: '0.875rem',
          cursor: 'pointer'
        }}
      >
        {ROLES.map(role => (
          <option key={role} value={role}>{role} Department</option>
        ))}
      </select>
    </div>
  );
}

export default RoleSelector;
