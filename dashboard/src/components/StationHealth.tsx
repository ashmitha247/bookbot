import type { Station } from '../types';

interface Props {
  stations: Station[];
  onRestoreStation3: () => void;
}

export function StationHealth({ stations, onRestoreStation3 }: Props) {
  return (
    <section className="panel stations-panel">
      <header className="panel-head">
        <h2>Station Health</h2>
      </header>
      <div className="station-grid">
        {stations.map((s) => (
          <article key={s.id} className={`station status-${s.status}`}>
            <div className="station-top">
              <h3>{s.name}</h3>
              <StatusDot status={s.status} />
            </div>
            <dl>
              <div>
                <dt>Latency</dt>
                <dd className="mono">{s.latencyMs} ms</dd>
              </div>
              <div>
                <dt>Frames</dt>
                <dd className="mono">{s.frames}</dd>
              </div>
            </dl>
            {s.note && <p className="station-note">{s.note}</p>}
            {s.id === 3 && s.status === 'offline' && (
              <button type="button" className="btn btn-small" onClick={onRestoreStation3}>
                Reconnect
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function StatusDot({ status }: { status: Station['status'] }) {
  const label =
    status === 'online'
      ? 'Online'
      : status === 'offline'
        ? 'Offline'
        : status === 'high_cpu'
          ? 'High CPU'
          : 'Degraded';
  return (
    <span className={`status-chip ${status}`}>
      <i className="dot" />
      {label}
    </span>
  );
}
