interface DeviceProps {
  fps: number;
  cpu: number;
  temp: number;
  ram: number;
}

export function DeviceMonitor({ fps, cpu, temp, ram }: DeviceProps) {
  return (
    <section className="panel device-panel">
      <header className="panel-head">
        <h2>Device Monitor</h2>
      </header>
      <div className="metric-grid">
        <Metric label="Camera FPS" value={String(fps)} />
        <Metric label="CPU" value={`${Math.round(cpu)}%`} warn={cpu > 70} />
        <Metric label="Temperature" value={`${Math.round(temp)}°C`} warn={temp > 60} />
        <Metric label="RAM" value={`${Math.round(ram)}%`} />
        <Metric label="Disk" value="64%" />
      </div>
    </section>
  );
}

export function BackendMonitor() {
  const services = [
    { name: 'Go Gateway', status: 'Healthy' },
    { name: 'NATS', status: 'Healthy' },
    { name: 'YOLO Worker', status: 'Running' },
    { name: 'Decision Engine', status: 'Healthy' },
    { name: 'Database', status: 'Healthy' },
  ];

  return (
    <section className="panel backend-panel">
      <header className="panel-head">
        <h2>Backend Monitor</h2>
      </header>
      <ul className="service-list">
        {services.map((s) => (
          <li key={s.name}>
            <span>{s.name}</span>
            <span className="status-chip online">
              <i className="dot" />
              {s.status}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Metric({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className={`metric ${warn ? 'warn' : ''}`}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
    </div>
  );
}
