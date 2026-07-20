import type { AlertItem } from '../types';

interface Props {
  alerts: AlertItem[];
}

export function AlertCenter({ alerts }: Props) {
  return (
    <section className="panel alerts-panel">
      <header className="panel-head">
        <h2>Alert Center</h2>
      </header>
      <ul className="alert-list">
        {alerts.map((a) => (
          <li key={a.id} className={`alert-${a.severity}`}>
            <span className="mono time">{a.time}</span>
            <span className="sev">{a.severity}</span>
            <span>{a.message}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
