import { Download, FileSpreadsheet, FileText } from 'lucide-react';

interface Props {
  onToast: (msg: string) => void;
  role: string;
  onRoleChange: (role: string) => void;
}

const ROLES = ['Admin', 'Operator', 'Quality Engineer', 'Auditor'];

export function ReportsUsers({ onToast, role, onRoleChange }: Props) {
  return (
    <div className="split-panels">
      <section className="panel reports-panel">
        <header className="panel-head">
          <h2>Reports</h2>
        </header>
        <div className="report-actions">
          <button
            type="button"
            className="btn"
            onClick={() => onToast('Daily PDF report prepared (demo)')}
          >
            <FileText size={16} /> Daily Report (PDF)
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onToast('CSV export ready (demo)')}
          >
            <FileSpreadsheet size={16} /> CSV Export
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onToast('Shift report generated (demo)')}
          >
            <Download size={16} /> Shift Report
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onToast('Monthly summary queued (demo)')}
          >
            <Download size={16} /> Monthly Report
          </button>
        </div>
      </section>

      <section className="panel users-panel">
        <header className="panel-head">
          <h2>User Management</h2>
        </header>
        <p className="subtle users-intro">
          Signed in as <strong>{role}</strong> — permissions change with role.
        </p>
        <div className="role-grid">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className={`role-btn ${role === r ? 'active' : ''}`}
              onClick={() => {
                onRoleChange(r);
                onToast(`Switched to ${r} view`);
              }}
            >
              {r}
            </button>
          ))}
        </div>
        <ul className="perm-list">
          <li className={can(role, 'control') ? 'yes' : 'no'}>Conveyor control</li>
          <li className={can(role, 'review') ? 'yes' : 'no'}>Manual review decisions</li>
          <li className={can(role, 'reports') ? 'yes' : 'no'}>Export reports</li>
          <li className={can(role, 'users') ? 'yes' : 'no'}>Manage users</li>
        </ul>
      </section>
    </div>
  );
}

function can(role: string, perm: string) {
  if (role === 'Admin') return true;
  if (role === 'Operator') return perm === 'control' || perm === 'review';
  if (role === 'Quality Engineer') return perm === 'review' || perm === 'reports';
  if (role === 'Auditor') return perm === 'reports';
  return false;
}
