import { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ALERTS,
  INITIAL_GALLERY,
  INITIAL_REVIEW,
  INITIAL_STATIONS,
  INITIAL_TIMELINE,
  nowTime,
  pickScenario,
} from '../data/mock';
import type {
  AlertItem,
  GalleryItem,
  InspectionEvent,
  ProductionState,
  ReviewItem,
  Station,
  TwinBoard,
} from '../types';

export interface Stats {
  boards: number;
  passed: number;
  rejected: number;
  review: number;
  yieldPct: number;
  speed: number;
  queue: number;
  camerasOnline: number;
  camerasTotal: number;
  aiWorkers: number;
}

const INITIAL_STATS: Stats = {
  boards: 1200,
  passed: 1170,
  rejected: 20,
  review: 10,
  yieldPct: 98.2,
  speed: 18,
  queue: 3,
  camerasOnline: 3,
  camerasTotal: 4,
  aiWorkers: 2,
};

type PendingDecision = {
  boardId: number;
  boardKey: string;
  defect: ReturnType<typeof pickScenario>['defect'];
  confidence: number;
  decision: ReturnType<typeof pickScenario>['decision'];
  reason: string;
};

export function useSimulation() {
  const [production, setProduction] = useState<ProductionState>('running');
  const [stats, setStats] = useState<Stats>(INITIAL_STATS);
  const [timeline, setTimeline] = useState<InspectionEvent[]>(INITIAL_TIMELINE);
  const [current, setCurrent] = useState<InspectionEvent | null>(
    INITIAL_TIMELINE[INITIAL_TIMELINE.length - 1] ?? null,
  );
  const [reviewQueue, setReviewQueue] = useState<ReviewItem[]>(INITIAL_REVIEW);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [stations, setStations] = useState<Station[]>(INITIAL_STATIONS);
  const [gallery, setGallery] = useState<GalleryItem[]>(INITIAL_GALLERY);
  const [boards, setBoards] = useState<TwinBoard[]>([]);
  const [servoActive, setServoActive] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cpu, setCpu] = useState(41);
  const [temp, setTemp] = useState(52);
  const [ram, setRam] = useState(39);
  const [fps, setFps] = useState(28);

  const boardCounter = useRef(10284);
  const animRef = useRef<number | null>(null);
  const lastSpawn = useRef(0);
  const productionRef = useRef(production);
  const pendingRef = useRef<PendingDecision[]>([]);
  const flashUntil = useRef(0);
  const decidedIds = useRef(new Set<string>());

  useEffect(() => {
    productionRef.current = production;
  }, [production]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Apply decisions produced by the animation loop
  useEffect(() => {
    const id = window.setInterval(() => {
      const pending = pendingRef.current;
      if (!pending.length) return;
      pendingRef.current = [];

      for (const p of pending) {
        const event: InspectionEvent = {
          id: `${p.boardKey}-ev`,
          boardId: p.boardId,
          time: nowTime(),
          defect: p.defect,
          confidence: p.confidence,
          decision: p.decision,
          reason: p.reason,
        };
        setCurrent(event);
        setTimeline((tl) => [event, ...tl].slice(0, 14));
        setGallery((g) =>
          [
            {
              id: `${p.boardKey}-g`,
              boardId: p.boardId,
              decision: p.decision,
              defect: p.defect,
              confidence: p.confidence,
              timestamp: event.time,
              notes:
                p.decision === 'REVIEW' ? 'Awaiting operator decision' : '—',
            },
            ...g,
          ].slice(0, 24),
        );

        setStats((s) => {
          const boardsN = s.boards + 1;
          let passed = s.passed;
          let rejected = s.rejected;
          let review = s.review;
          if (p.decision === 'PASS') passed += 1;
          else if (p.decision === 'REJECT') rejected += 1;
          else if (p.decision === 'REVIEW') review += 1;
          const yieldPct =
            Math.round((passed / Math.max(1, boardsN)) * 1000) / 10;
          return { ...s, boards: boardsN, passed, rejected, review, yieldPct };
        });

        if (p.decision === 'REVIEW' || p.decision === 'REINSPECT') {
          setReviewQueue((q) =>
            [
              {
                id: `${p.boardKey}-rq`,
                boardId: p.boardId,
                defect: p.defect,
                confidence: p.confidence,
                imageSeed: p.boardId % 30,
                queuedAt: event.time,
              },
              ...q,
            ].slice(0, 8),
          );
        }

        if (p.decision === 'REJECT') {
          setServoActive(true);
          window.setTimeout(() => setServoActive(false), 900);
        }
      }
    }, 100);
    return () => clearInterval(id);
  }, []);

  // Animation loop for conveyor boards
  useEffect(() => {
    let last = performance.now();

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const running = productionRef.current === 'running';

      if (running && t - lastSpawn.current > 3200) {
        lastSpawn.current = t;
        boardCounter.current += 1;
        const id = `b-${boardCounter.current}`;
        setBoards((prev) => [
          ...prev.slice(-4),
          {
            id,
            boardId: boardCounter.current,
            progress: 0,
            phase: 'incoming',
          },
        ]);
        setStats((s) => ({
          ...s,
          queue: Math.min(8, Math.max(0, s.queue - 1) + (Math.random() > 0.55 ? 1 : 0)),
        }));
      }

      setCameraFlash(t < flashUntil.current);

      if (running) {
        setBoards((prev) => {
          const next: TwinBoard[] = [];
          for (const b of prev) {
            let { progress, phase, decision, defect } = b;
            progress += 18 * dt;

            if (progress >= 38 && progress < 48 && phase === 'incoming') {
              phase = 'inspect';
              flashUntil.current = t + 280;
            }

            if (progress >= 52 && phase === 'inspect' && !decidedIds.current.has(b.id)) {
              decidedIds.current.add(b.id);
              const scenario = pickScenario();
              decision = scenario.decision;
              defect = scenario.defect;
              pendingRef.current.push({
                boardId: b.boardId,
                boardKey: b.id,
                defect: scenario.defect,
                confidence: scenario.confidence,
                decision: scenario.decision,
                reason: scenario.reason,
              });

              if (scenario.decision === 'REJECT') phase = 'reject';
              else if (
                scenario.decision === 'REVIEW' ||
                scenario.decision === 'REINSPECT'
              )
                phase = 'review';
              else phase = 'accept';
            }

            if (progress < 105) {
              next.push({ ...b, progress, phase, decision, defect });
            } else {
              decidedIds.current.delete(b.id);
            }
          }
          return next;
        });
      }

      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  // Device metrics drift
  useEffect(() => {
    const id = window.setInterval(() => {
      setCpu((c) => clamp(c + (Math.random() - 0.5) * 4, 28, 78));
      setTemp((t) => clamp(t + (Math.random() - 0.5) * 1.2, 44, 68));
      setRam((r) => clamp(r + (Math.random() - 0.5) * 2, 32, 62));
      setFps((f) => Math.round(clamp(f + (Math.random() - 0.5) * 2, 24, 30)));
      setStats((s) => ({
        ...s,
        speed:
          productionRef.current === 'running'
            ? Math.round(clamp(s.speed + (Math.random() - 0.5) * 1.2, 14, 22))
            : 0,
      }));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const start = () => {
    setProduction('running');
    showToast('Conveyor started');
  };
  const pause = () => {
    setProduction('paused');
    showToast('Conveyor paused');
  };
  const emergencyStop = () => {
    setProduction('emergency');
    setBoards([]);
    decidedIds.current.clear();
    showToast('EMERGENCY STOP engaged');
    setAlerts((a) =>
      [
        {
          id: `al-${Date.now()}`,
          time: nowTime(),
          severity: 'critical' as const,
          message: 'Emergency stop activated by operator',
        },
        ...a,
      ].slice(0, 10),
    );
  };
  const resetServo = () => {
    setServoActive(true);
    window.setTimeout(() => setServoActive(false), 700);
    showToast('Servo reset complete');
  };
  const manualReject = () => {
    setServoActive(true);
    window.setTimeout(() => setServoActive(false), 900);
    showToast('Manual reject triggered');
  };
  const captureImage = () => {
    flashUntil.current = performance.now() + 280;
    showToast('Frame captured from Station 1');
  };

  const resolveReview = (
    id: string,
    action: 'approve' | 'reject' | 'reinspect',
  ) => {
    setReviewQueue((q) => q.filter((x) => x.id !== id));
    if (action === 'approve') {
      setStats((s) => ({
        ...s,
        passed: s.passed + 1,
        review: Math.max(0, s.review - 1),
      }));
      showToast('Board approved by operator');
    } else if (action === 'reject') {
      setStats((s) => ({
        ...s,
        rejected: s.rejected + 1,
        review: Math.max(0, s.review - 1),
      }));
      setServoActive(true);
      window.setTimeout(() => setServoActive(false), 900);
      showToast('Board rejected by operator');
    } else {
      showToast('Board queued for reinspect');
    }
  };

  const restoreStation3 = () => {
    setStations((st) =>
      st.map((s) =>
        s.id === 3
          ? { ...s, status: 'online', latencyMs: 47, frames: 12, note: undefined }
          : s,
      ),
    );
    setStats((s) => ({ ...s, camerasOnline: 4 }));
    showToast('Station 3 brought online');
  };

  return {
    production,
    stats,
    timeline,
    current,
    reviewQueue,
    alerts,
    stations,
    gallery,
    boards,
    servoActive,
    cameraFlash,
    toast,
    cpu,
    temp,
    ram,
    fps,
    start,
    pause,
    emergencyStop,
    resetServo,
    manualReject,
    captureImage,
    resolveReview,
    restoreStation3,
    showToast,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
