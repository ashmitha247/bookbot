import type {
  AlertItem,
  DefectType,
  Decision,
  GalleryItem,
  InspectionEvent,
  ReviewItem,
  Station,
} from '../types';

export const DEFECT_COUNTS: { name: DefectType; count: number }[] = [
  { name: 'Open Circuit', count: 14 },
  { name: 'Short Circuit', count: 9 },
  { name: 'Mouse Bite', count: 6 },
  { name: 'Missing Drill', count: 5 },
  { name: 'Spur', count: 3 },
  { name: 'Cosmetic Scratch', count: 4 },
];

export const INITIAL_TIMELINE: InspectionEvent[] = [
  {
    id: 't1',
    boardId: 10278,
    time: '10:14',
    defect: 'None',
    confidence: 98,
    decision: 'PASS',
    reason: 'No defects detected',
  },
  {
    id: 't2',
    boardId: 10279,
    time: '10:14',
    defect: 'None',
    confidence: 97,
    decision: 'PASS',
    reason: 'No defects detected',
  },
  {
    id: 't3',
    boardId: 10280,
    time: '10:15',
    defect: 'Open Circuit',
    confidence: 99,
    decision: 'REJECT',
    reason: 'Critical electrical fault',
  },
  {
    id: 't4',
    boardId: 10281,
    time: '10:15',
    defect: 'None',
    confidence: 96,
    decision: 'PASS',
    reason: 'No defects detected',
  },
  {
    id: 't5',
    boardId: 10282,
    time: '10:16',
    defect: 'Cosmetic Scratch',
    confidence: 61,
    decision: 'REVIEW',
    reason: 'Low confidence — operator review required',
  },
  {
    id: 't6',
    boardId: 10283,
    time: '10:16',
    defect: 'None',
    confidence: 99,
    decision: 'PASS',
    reason: 'No defects detected',
  },
];

export const INITIAL_REVIEW: ReviewItem[] = [
  {
    id: 'r1',
    boardId: 10282,
    defect: 'Cosmetic Scratch',
    confidence: 61,
    imageSeed: 12,
    queuedAt: '10:16',
  },
  {
    id: 'r2',
    boardId: 10271,
    defect: 'Spur',
    confidence: 58,
    imageSeed: 7,
    queuedAt: '10:08',
  },
  {
    id: 'r3',
    boardId: 10265,
    defect: 'Mouse Bite',
    confidence: 64,
    imageSeed: 21,
    queuedAt: '09:55',
  },
];

export const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'a1',
    time: '10:18',
    severity: 'warning',
    message: 'High reject rate on Line 3 (last 15 min)',
  },
  {
    id: 'a2',
    time: '10:11',
    severity: 'critical',
    message: 'Station 3 offline — camera link lost',
  },
  {
    id: 'a3',
    time: '09:58',
    severity: 'warning',
    message: 'Camera focus drift detected on Station 2',
  },
  {
    id: 'a4',
    time: '09:44',
    severity: 'info',
    message: 'Queue overflow cleared — backlog cleared',
  },
];

export const INITIAL_STATIONS: Station[] = [
  { id: 1, name: 'Station 1', status: 'online', latencyMs: 42, frames: 231 },
  { id: 2, name: 'Station 2', status: 'online', latencyMs: 51, frames: 218 },
  {
    id: 3,
    name: 'Station 3',
    status: 'offline',
    latencyMs: 0,
    frames: 0,
    note: 'Camera disconnected',
  },
  {
    id: 4,
    name: 'Station 4',
    status: 'high_cpu',
    latencyMs: 88,
    frames: 190,
    note: 'CPU 91%',
  },
];

export const INITIAL_GALLERY: GalleryItem[] = Array.from({ length: 12 }, (_, i) => {
  const decisions: Decision[] = [
    'PASS',
    'PASS',
    'REJECT',
    'PASS',
    'REVIEW',
    'PASS',
    'PASS',
    'REJECT',
    'PASS',
    'PASS',
    'REVIEW',
    'PASS',
  ];
  const defects: DefectType[] = [
    'None',
    'None',
    'Open Circuit',
    'None',
    'Cosmetic Scratch',
    'None',
    'None',
    'Missing Drill',
    'None',
    'None',
    'Spur',
    'None',
  ];
  return {
    id: `g${i}`,
    boardId: 10284 - i,
    decision: decisions[i],
    defect: defects[i],
    confidence: [98, 97, 99, 96, 61, 99, 95, 98, 97, 94, 58, 99][i],
    timestamp: `10:${String(16 - Math.floor(i / 2)).padStart(2, '0')}`,
    notes: decisions[i] === 'REVIEW' ? 'Awaiting operator decision' : '—',
  };
});

export const SCENARIOS: {
  defect: DefectType;
  confidence: number;
  decision: Decision;
  reason: string;
  weight: number;
}[] = [
  {
    defect: 'None',
    confidence: 98,
    decision: 'PASS',
    reason: 'No defects detected',
    weight: 70,
  },
  {
    defect: 'Open Circuit',
    confidence: 99,
    decision: 'REJECT',
    reason: 'Critical electrical fault',
    weight: 6,
  },
  {
    defect: 'Missing Drill',
    confidence: 97,
    decision: 'REJECT',
    reason: 'Critical mechanical defect',
    weight: 4,
  },
  {
    defect: 'Short Circuit',
    confidence: 96,
    decision: 'REJECT',
    reason: 'Critical electrical fault',
    weight: 4,
  },
  {
    defect: 'Cosmetic Scratch',
    confidence: 60,
    decision: 'REVIEW',
    reason: 'Low confidence — operator review required',
    weight: 8,
  },
  {
    defect: 'Mouse Bite',
    confidence: 63,
    decision: 'REVIEW',
    reason: 'Borderline defect severity',
    weight: 4,
  },
  {
    defect: 'Blurry Image',
    confidence: 40,
    decision: 'REINSPECT',
    reason: 'Image quality insufficient — reinspect',
    weight: 3,
  },
  {
    defect: 'Spur',
    confidence: 88,
    decision: 'REJECT',
    reason: 'Trace anomaly above threshold',
    weight: 1,
  },
];

export function pickScenario() {
  const total = SCENARIOS.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const s of SCENARIOS) {
    r -= s.weight;
    if (r <= 0) return s;
  }
  return SCENARIOS[0];
}

export function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
