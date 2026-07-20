import { PcbVisual } from './PcbVisual';
import type { InspectionEvent } from '../types';

interface Props {
  current: InspectionEvent | null;
}

export function LiveInspection({ current }: Props) {
  const decision = current?.decision ?? 'PASS';
  const defect = current?.defect ?? 'None';

  return (
    <section className="panel live-feed">
      <header className="panel-head">
        <h2>Live Inspection Feed</h2>
        <span className="mono subtle">updates every few seconds</span>
      </header>
      {current ? (
        <div className="feed-grid" key={current.id}>
          <div className="feed-image">
            <PcbVisual
              seed={current.boardId}
              decision={decision}
              defect={defect}
              size={220}
            />
          </div>
          <dl className="feed-meta">
            <div>
              <dt>Board ID</dt>
              <dd className="mono">#{current.boardId}</dd>
            </div>
            <div>
              <dt>Defect</dt>
              <dd>{current.defect}</dd>
            </div>
            <div>
              <dt>Confidence</dt>
              <dd className="mono">{current.confidence}%</dd>
            </div>
            <div>
              <dt>Decision</dt>
              <dd>
                <span className={`decision-badge decision-${decision.toLowerCase()}`}>
                  {decision === 'PASS'
                    ? 'AUTO PASS'
                    : decision === 'REJECT'
                      ? 'AUTO REJECT'
                      : decision === 'REVIEW'
                        ? 'MANUAL REVIEW'
                        : decision}
                </span>
              </dd>
            </div>
            <div className="full">
              <dt>Reason</dt>
              <dd>{current.reason}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="empty-state">Waiting for next board on conveyor…</div>
      )}
    </section>
  );
}
