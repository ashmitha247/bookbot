import type { InspectionEvent } from '../types';

interface Props {
  items: InspectionEvent[];
}

export function Timeline({ items }: Props) {
  return (
    <section className="panel timeline-panel">
      <header className="panel-head">
        <h2>Inspection Timeline</h2>
      </header>
      <ul className="timeline-list">
        {items.map((item) => (
          <li key={item.id} className={`tl-${item.decision.toLowerCase()}`}>
            <span className="mono time">{item.time}</span>
            <span className={`decision-badge decision-${item.decision.toLowerCase()}`}>
              {item.decision}
            </span>
            <span className="mono board">#{item.boardId}</span>
            <span className="defect">{item.defect}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
