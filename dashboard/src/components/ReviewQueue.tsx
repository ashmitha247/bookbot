import { PcbVisual } from './PcbVisual';
import type { ReviewItem } from '../types';

interface Props {
  items: ReviewItem[];
  onResolve: (id: string, action: 'approve' | 'reject' | 'reinspect') => void;
}

export function ReviewQueue({ items, onResolve }: Props) {
  return (
    <section className="panel review-panel">
      <header className="panel-head">
        <h2>Manual Review Queue</h2>
        <span className="count-pill">{items.length} waiting</span>
      </header>
      {items.length === 0 ? (
        <div className="empty-state">Queue clear — AI decisions confident.</div>
      ) : (
        <div className="review-list">
          {items.map((item) => (
            <article key={item.id} className="review-card">
              <PcbVisual
                seed={item.imageSeed}
                decision="REVIEW"
                defect={item.defect}
                size={120}
              />
              <div className="review-meta">
                <h3 className="mono">Board #{item.boardId}</h3>
                <p>
                  Suspected: <strong>{item.defect}</strong>
                </p>
                <p>
                  Confidence:{' '}
                  <span className="mono warn-text">{item.confidence}%</span>
                </p>
                <p className="subtle">Queued {item.queuedAt}</p>
                <div className="review-actions">
                  <button
                    type="button"
                    className="btn btn-pass"
                    onClick={() => onResolve(item.id, 'approve')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-reject"
                    onClick={() => onResolve(item.id, 'reject')}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onResolve(item.id, 'reinspect')}
                  >
                    Reinspect
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
