import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';

const STEPS = [
  'Board enters cell',
  'Conveyor stops at sensor',
  'Camera flash / capture',
  'YOLO detection complete',
  'Decision engine evaluates',
  'Servo actuates (if reject)',
  'Board exits to bin',
];

export function ReplayPanel() {
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (!playing) return;
    setStep(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      if (i >= STEPS.length) {
        window.clearInterval(id);
        setPlaying(false);
        return;
      }
      setStep(i);
    }, 700);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <section className="panel replay-panel">
      <header className="panel-head">
        <h2>Inspection Replay</h2>
        <span className="mono subtle">CCTV-style playback</span>
      </header>
      <button
        type="button"
        className="btn btn-start"
        disabled={playing}
        onClick={() => setPlaying(true)}
      >
        <Play size={16} /> Replay Last Inspection
      </button>
      <ol className="replay-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'active' : i < step ? 'done' : ''}>
            <span className="mono">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
    </section>
  );
}
