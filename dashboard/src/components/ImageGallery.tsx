import { useState } from 'react';
import { PcbVisual } from './PcbVisual';
import type { GalleryItem } from '../types';

interface Props {
  items: GalleryItem[];
}

export function ImageGallery({ items }: Props) {
  const [selected, setSelected] = useState<GalleryItem | null>(items[0] ?? null);

  return (
    <section className="panel gallery-panel">
      <header className="panel-head">
        <h2>Image Gallery</h2>
        <span className="mono subtle">every inspected PCB stored</span>
      </header>
      <div className="gallery-layout">
        <div className="thumb-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`thumb ${selected?.id === item.id ? 'active' : ''} decision-${item.decision.toLowerCase()}`}
              onClick={() => setSelected(item)}
            >
              <PcbVisual
                seed={item.boardId}
                decision={item.decision}
                defect={item.defect}
                showBoxes={false}
                size={72}
              />
              <span className="mono">#{item.boardId}</span>
            </button>
          ))}
        </div>
        {selected && (
          <div className="gallery-detail">
            <PcbVisual
              seed={selected.boardId}
              decision={selected.decision}
              defect={selected.defect}
              size={240}
            />
            <dl>
              <div>
                <dt>Board</dt>
                <dd className="mono">#{selected.boardId}</dd>
              </div>
              <div>
                <dt>Decision</dt>
                <dd>
                  <span
                    className={`decision-badge decision-${selected.decision.toLowerCase()}`}
                  >
                    {selected.decision}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Defect</dt>
                <dd>{selected.defect}</dd>
              </div>
              <div>
                <dt>Confidence</dt>
                <dd className="mono">{selected.confidence}%</dd>
              </div>
              <div>
                <dt>Timestamp</dt>
                <dd className="mono">{selected.timestamp}</dd>
              </div>
              <div className="full">
                <dt>Operator Notes</dt>
                <dd>{selected.notes}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
