export function DecisionEngine() {
  const paths = [
    { from: 'YOLO Observation', to: 'PASS', detail: 'Continue on conveyor', tone: 'pass' },
    {
      from: 'Critical Defect',
      to: 'REJECT',
      detail: 'Actuate reject servo',
      tone: 'reject',
    },
    {
      from: 'Low Confidence',
      to: 'MANUAL REVIEW',
      detail: 'Queue for operator',
      tone: 'review',
    },
    {
      from: 'Camera Error',
      to: 'STOP LINE',
      detail: 'Halt conveyor + alert',
      tone: 'reject',
    },
    {
      from: 'Too Many Defects',
      to: 'ALERT SUPERVISOR',
      detail: 'Escalate production issue',
      tone: 'review',
    },
  ];

  return (
    <section className="panel decision-panel">
      <header className="panel-head">
        <h2>Decision Engine</h2>
        <span className="mono subtle">YOLO observes · backend decides</span>
      </header>
      <div className="decision-flow">
        <div className="flow-start">
          <strong>YOLO Worker</strong>
          <span>bounding boxes + confidence</span>
        </div>
        <div className="flow-arrow">↓</div>
        <div className="flow-engine">
          <strong>Decision Engine</strong>
          <span>severity rules · thresholds · line policy</span>
        </div>
        <ul className="flow-paths">
          {paths.map((p) => (
            <li key={p.to} className={`path-${p.tone}`}>
              <span>{p.from}</span>
              <span className="arrow">→</span>
              <strong>{p.to}</strong>
              <em>{p.detail}</em>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
