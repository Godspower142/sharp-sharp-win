export const BUBBLE_COLORS = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
] as const;

export type BubbleColor = (typeof BUBBLE_COLORS)[number];

export interface GridPos {
  r: number;
  c: number;
}

export interface ShotResolution {
  shotIndex: number;
  firedColor: BubbleColor;
  targetCol: number;
  landingPos: GridPos;
  poppedCount: number;
  poppedPositions: GridPos[];
  disconnectedCount: number;
  pointsEarned: number;
  isBoardCleared: boolean;
}

export interface BubbleShooterConfig {
  seed: string;
  gridRows: number;
  gridCols: number;
  initialFilledRows: number;
  maxShots: number;
  pointsPerBubble: number;
  boardClearBonus: number;
  rulesVersion: string;
}

export interface BubbleShooterState {
  config: BubbleShooterConfig;
  grid: (BubbleColor | null)[][];
  currentBubble: BubbleColor;
  nextBubble: BubbleColor;
  shotsUsed: number;
  shotsRemaining: number;
  score: number;
  history: ShotResolution[];
  isBoardCleared: boolean;
  isComplete: boolean;
  completedAtMs: number | null;
}

export type BubbleShooterAction =
  | {
      type: 'SHOOT';
      col: number; // 0..gridCols-1
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

