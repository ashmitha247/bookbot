import {
  Camera,
  CircleStop,
  OctagonX,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { ProductionState } from '../types';

interface Props {
  production: ProductionState;
  onStart: () => void;
  onPause: () => void;
  onEStop: () => void;
  onResetServo: () => void;
  onManualReject: () => void;
  onCapture: () => void;
}

export function ConveyorControls({
  production,
  onStart,
  onPause,
  onEStop,
  onResetServo,
  onManualReject,
  onCapture,
}: Props) {
  return (
    <section className="panel controls-panel">
      <header className="panel-head">
        <h2>Conveyor Control</h2>
        <span className="mono subtle">Hardware I/O (demo)</span>
      </header>
      <div className="control-grid">
        <button
          type="button"
          className="btn btn-start"
          onClick={onStart}
          disabled={production === 'running'}
        >
          <Play size={16} /> Start
        </button>
        <button
          type="button"
          className="btn btn-pause"
          onClick={onPause}
          disabled={production !== 'running'}
        >
          <Pause size={16} /> Pause
        </button>
        <button type="button" className="btn btn-estop" onClick={onEStop}>
          <OctagonX size={16} /> Emergency Stop
        </button>
        <button type="button" className="btn" onClick={onResetServo}>
          <RotateCcw size={16} /> Reset Servo
        </button>
        <button type="button" className="btn" onClick={onManualReject}>
          <CircleStop size={16} /> Manual Reject
        </button>
        <button type="button" className="btn" onClick={onCapture}>
          <Camera size={16} /> Capture Image
        </button>
      </div>
    </section>
  );
}
