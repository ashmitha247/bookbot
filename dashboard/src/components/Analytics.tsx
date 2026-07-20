import { DEFECT_COUNTS } from '../data/mock';
import type { Stats } from '../hooks/useSimulation';

interface Props {
  stats: Stats;
}

export function Analytics({ stats }: Props) {
  const total = stats.passed + stats.rejected + stats.review || 1;
  const passPct = Math.round((stats.passed / total) * 100);
  const rejectPct = Math.round((stats.rejected / total) * 100);
  const reviewPct = Math.max(0, 100 - passPct - rejectPct);
  const maxDefect = Math.max(...DEFECT_COUNTS.map((d) => d.count));

  const passAngle = (passPct / 100) * 360;
  const rejectAngle = (rejectPct / 100) * 360;

  return (
    <section className="panel analytics-panel">
      <header className="panel-head">
        <h2>Production Analytics</h2>
      </header>

      <div className="kpi-row">
        <div className="kpi">
          <span>Today's Boards</span>
          <strong className="mono">{stats.boards.toLocaleString()}</strong>
        </div>
        <div className="kpi pass">
          <span>Passed</span>
          <strong className="mono">{stats.passed.toLocaleString()}</strong>
        </div>
        <div className="kpi reject">
          <span>Rejected</span>
          <strong className="mono">{stats.rejected.toLocaleString()}</strong>
        </div>
        <div className="kpi review">
          <span>Manual Review</span>
          <strong className="mono">{stats.review.toLocaleString()}</strong>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-block">
          <h3>Disposition Mix</h3>
          <div className="pie-wrap">
            <div
              className="pie"
              style={{
                background: `conic-gradient(
                  #1f8a4c 0deg ${passAngle}deg,
                  #c0392b ${passAngle}deg ${passAngle + rejectAngle}deg,
                  #c47a12 ${passAngle + rejectAngle}deg 360deg
                )`,
              }}
            />
            <ul className="pie-legend">
              <li>
                <i className="swatch pass" /> Pass {passPct}%
              </li>
              <li>
                <i className="swatch reject" /> Reject {rejectPct}%
              </li>
              <li>
                <i className="swatch review" /> Review {reviewPct}%
              </li>
            </ul>
          </div>
        </div>

        <div className="chart-block">
          <h3>Defect Frequency</h3>
          <ul className="bar-chart">
            {DEFECT_COUNTS.map((d) => (
              <li key={d.name}>
                <span>{d.name}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${(d.count / maxDefect) * 100}%` }}
                  />
                </div>
                <span className="mono">{d.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="chart-block">
          <h3>Line Heat Map</h3>
          <div className="heat-map">
            {[
              { line: 'Line 1', status: 'ok' },
              { line: 'Line 2', status: 'ok' },
              { line: 'Line 3', status: 'bad' },
              { line: 'Line 4', status: 'ok' },
            ].map((l) => (
              <div key={l.line} className={`heat-cell ${l.status}`}>
                <span>{l.line}</span>
                <strong>{l.status === 'ok' ? 'Nominal' : 'High Rejects'}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
