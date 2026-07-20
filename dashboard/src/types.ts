export type Decision = 'PASS' | 'REJECT' | 'REVIEW' | 'REINSPECT' | 'STOP';

export type DefectType =
  | 'None'
  | 'Open Circuit'
  | 'Short Circuit'
  | 'Missing Drill'
  | 'Mouse Bite'
  | 'Spur'
  | 'Cosmetic Scratch'
  | 'Blurry Image'
  | 'Camera Error';

export type LineStatus = 'online' | 'degraded' | 'offline';

export interface InspectionEvent {
  id: string;
  boardId: number;
  time: string;
  defect: DefectType;
  confidence: number;
  decision: Decision;
  reason: string;
}

export interface ReviewItem {
  id: string;
  boardId: number;
  defect: DefectType;
  confidence: number;
  imageSeed: number;
  queuedAt: string;
}

export interface AlertItem {
  id: string;
  time: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

export interface Station {
  id: number;
  name: string;
  status: LineStatus | 'high_cpu';
  latencyMs: number;
  frames: number;
  note?: string;
}

export interface GalleryItem {
  id: string;
  boardId: number;
  decision: Decision;
  defect: DefectType;
  confidence: number;
  timestamp: string;
  notes: string;
}

export type ProductionState = 'running' | 'paused' | 'stopped' | 'emergency';

export interface TwinBoard {
  id: string;
  boardId: number;
  progress: number; // 0–100 along conveyor
  phase: 'incoming' | 'inspect' | 'decide' | 'accept' | 'reject' | 'review';
  decision?: Decision;
  defect?: DefectType;
}
