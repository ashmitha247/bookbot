import { useEffect, useState } from 'react';
import { AlertCenter } from './components/AlertCenter';
import { Analytics } from './components/Analytics';
import { ConveyorControls } from './components/ConveyorControls';
import { ConveyorTwin } from './components/ConveyorTwin';
import { DecisionEngine } from './components/DecisionEngine';
import { ImageGallery } from './components/ImageGallery';
import { LiveInspection } from './components/LiveInspection';
import { BackendMonitor, DeviceMonitor } from './components/Monitors';
import { ReplayPanel } from './components/ReplayPanel';
import { ReportsUsers } from './components/ReportsUsers';
import { ReviewQueue } from './components/ReviewQueue';
import { StationHealth } from './components/StationHealth';
import { Timeline } from './components/Timeline';
import { useSimulation } from './hooks/useSimulation';
import './App.css';

export default function App() {
  const sim = useSimulation();
  const [role, setRole] = useState('Operator');
  const [nav, setNav] = useState<'overview' | 'operations' | 'analytics' | 'system'>(
    'overview',
  );
  const [clock, setClock] = useState(() => new Date().toLocaleString());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date().toLocaleString()), 1000);
    return () => clearInterval(id);
  }, []);

  const statusLabel =
    sim.production === 'running'
      ? 'Running'
      : sim.production === 'paused'
        ? 'Paused'
        : sim.production === 'emergency'
          ? 'E-STOP'
          : 'Stopped';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand-block">
          <p className="eyebrow">Capstone Demo · Fake Live Data</p>
          <h1>SMART PCB INSPECTION PLATFORM</h1>
          <p className="tagline">
            Manufacturing inspection cell — AI observes, decision engine acts
          </p>
        </div>
        <div className="top-meta">
          <div className="clock mono">{clock}</div>
          <div className="role-chip">{role}</div>
        </div>
      </header>

      <section className="status-strip">
        <StatusItem
          label="Production Status"
          value={statusLabel}
          tone={
            sim.production === 'running'
              ? 'pass'
              : sim.production === 'emergency'
                ? 'reject'
                : 'review'
          }
          pulse={sim.production === 'running'}
        />
        <StatusItem
          label="Conveyor Speed"
          value={`${sim.stats.speed} boards/min`}
          mono
        />
        <StatusItem
          label="Cameras Online"
          value={`${sim.stats.camerasOnline} / ${sim.stats.camerasTotal}`}
          mono
          tone={sim.stats.camerasOnline < sim.stats.camerasTotal ? 'review' : 'pass'}
        />
        <StatusItem
          label="Today's Yield"
          value={`${sim.stats.yieldPct}%`}
          mono
          tone="pass"
        />
        <StatusItem label="Queue" value={`${sim.stats.queue} waiting`} mono />
        <StatusItem
          label="AI Workers"
          value={`${sim.stats.aiWorkers} Active`}
          mono
          tone="pass"
        />
      </section>

      <nav className="nav-tabs" aria-label="Dashboard sections">
        {(
          [
            ['overview', 'Overview'],
            ['operations', 'Operations'],
            ['analytics', 'Analytics'],
            ['system', 'System'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={nav === id ? 'active' : ''}
            onClick={() => setNav(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="main">
        {nav === 'overview' && (
          <>
            <ConveyorTwin
              boards={sim.boards}
              servoActive={sim.servoActive}
              cameraFlash={sim.cameraFlash}
              running={sim.production === 'running'}
            />
            <div className="two-col">
              <LiveInspection current={sim.current} />
              <Timeline items={sim.timeline} />
            </div>
            <DecisionEngine />
          </>
        )}

        {nav === 'operations' && (
          <>
            <div className="two-col">
              <ConveyorControls
                production={sim.production}
                onStart={sim.start}
                onPause={sim.pause}
                onEStop={sim.emergencyStop}
                onResetServo={sim.resetServo}
                onManualReject={sim.manualReject}
                onCapture={sim.captureImage}
              />
              <ReviewQueue items={sim.reviewQueue} onResolve={sim.resolveReview} />
            </div>
            <div className="two-col">
              <ReplayPanel />
              <AlertCenter alerts={sim.alerts} />
            </div>
            <ImageGallery items={sim.gallery} />
          </>
        )}

        {nav === 'analytics' && (
          <>
            <Analytics stats={sim.stats} />
            <ReportsUsers
              onToast={sim.showToast}
              role={role}
              onRoleChange={setRole}
            />
          </>
        )}

        {nav === 'system' && (
          <>
            <StationHealth
              stations={sim.stations}
              onRestoreStation3={sim.restoreStation3}
            />
            <div className="two-col">
              <DeviceMonitor
                fps={sim.fps}
                cpu={sim.cpu}
                temp={sim.temp}
                ram={sim.ram}
              />
              <BackendMonitor />
            </div>
            <AlertCenter alerts={sim.alerts} />
          </>
        )}
      </main>

      <footer className="footer">
        <span>Smart PCB Manufacturing Inspection Cell · Demo UI for faculty review</span>
        <span className="mono">Go Gateway · NATS · YOLO · Decision Engine · Servo I/O</span>
      </footer>

      {sim.toast && <div className="toast">{sim.toast}</div>}
    </div>
  );
}

function StatusItem({
  label,
  value,
  mono,
  tone,
  pulse,
}: {
  label: string;
  value: string;
  mono?: boolean;
  tone?: 'pass' | 'reject' | 'review';
  pulse?: boolean;
}) {
  return (
    <div className={`status-item ${tone ?? ''}`}>
      <span className="label">{label}</span>
      <strong className={`${mono ? 'mono' : ''} ${pulse ? 'pulse-text' : ''}`}>
        {pulse && <i className="live-dot" />}
        {value}
      </strong>
    </div>
  );
}
