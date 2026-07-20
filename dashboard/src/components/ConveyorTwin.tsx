import type { TwinBoard } from '../types';

interface Props {
  boards: TwinBoard[];
  servoActive: boolean;
  cameraFlash: boolean;
  running: boolean;
}

export function ConveyorTwin({ boards, servoActive, cameraFlash, running }: Props) {
  return (
    <section className="panel twin-panel">
      <header className="panel-head">
        <h2>Digital Twin — Inspection Cell</h2>
        <span className={`live-pill ${running ? 'is-live' : ''}`}>
          {running ? 'LIVE' : 'HELD'}
        </span>
      </header>
      <div className="twin">
        <div className="twin-labels">
          <span>Entry</span>
          <span>Inspection</span>
          <span>Decision</span>
          <span>Bins</span>
        </div>

        <div className="conveyor-track">
          <div className={`belt ${running ? 'belt-moving' : ''}`} />
          {boards.map((b) => {
            const top =
              b.phase === 'reject'
                ? 62
                : b.phase === 'review'
                  ? 8
                  : b.phase === 'accept'
                    ? 38
                    : 38;
            const color =
              b.decision === 'REJECT'
                ? 'board-reject'
                : b.decision === 'REVIEW' || b.decision === 'REINSPECT'
                  ? 'board-review'
                  : b.decision === 'PASS'
                    ? 'board-pass'
                    : 'board-neutral';
            return (
              <div
                key={b.id}
                className={`twin-board ${color}`}
                style={{ left: `${Math.min(96, b.progress)}%`, top: `${top}%` }}
                title={`#${b.boardId}`}
              >
                <span>#{b.boardId.toString().slice(-3)}</span>
              </div>
            );
          })}

          <div className="camera-rig">
            <div className="camera-body">CAM</div>
            <div className={`camera-flash ${cameraFlash ? 'on' : ''}`} />
          </div>

          <div className={`servo-arm ${servoActive ? 'swing' : ''}`}>
            <div className="servo-base" />
            <div className="servo-stick" />
            <span className="servo-label">Reject Arm</span>
          </div>
        </div>

        <div className="bins">
          <div className="bin accept-bin">
            <strong>Accepted</strong>
            <span>PASS → continue</span>
          </div>
          <div className="bin review-bin">
            <strong>Manual Review</strong>
            <span>Low confidence</span>
          </div>
          <div className="bin reject-bin">
            <strong>Rejected</strong>
            <span>Critical defect</span>
          </div>
        </div>
      </div>
    </section>
  );
}
