export const CANDY_TYPES = [
  'lollipop', // Pink swirl lollipop
  'gummy_bear', // Green gummy bear
  'jelly_bean', // Orange jelly bean
  'chocolate', // Rich brown chocolate square
  'wrapped_sweet', // Blue/purple wrapped sweet
  'star_candy', // Golden yellow sugar star
] as const;

export type CandyType = (typeof CANDY_TYPES)[number];

export interface GridPos {
  r: number;
  c: number;
}

export interface SwapMove {
  from: GridPos;
  to: GridPos;
  t: number;
}

export interface MatchGroup {
  candyType: CandyType;
  cells: GridPos[];
}

export interface FallItem {
  from: GridPos;
  to: GridPos;
  candyType: CandyType;
}

export interface RefillItem {
  to: GridPos;
  candyType: CandyType;
  fromRow: number;
}

export interface RemovalItem {
  pos: GridPos;
  candyType: CandyType;
  groupSize: number;
}

export interface CascadeTraceStep {
  step: number;
  matches: MatchGroup[];
  removals: RemovalItem[];
  falls: FallItem[];
  refills: RefillItem[];
  pointsEarned: number;
  comboBonusEarned: number;
  gridAfterStep: CandyType[][];
}

export interface MoveTrace {
  isValid: boolean;
  from: GridPos;
  to: GridPos;
  steps: CascadeTraceStep[];
  finalGrid: CandyType[][];
  totalPoints: number;
  comboCount: number;
}

export interface CascadeStep {
  matches: MatchGroup[];
  pointsEarned: number;
  comboBonusEarned: number;
}

export interface MoveResolution {
  moveIndex: number;
  from: GridPos;
  to: GridPos;
  isValid: boolean;
  cascades: CascadeStep[];
  pointsEarned: number;
  comboCount: number;
}

export interface SweetMatchConfig {
  seed: string;
  gridRows: number;
  gridCols: number;
  roundDurationMs: number;
  targetScore: number;
  pointsPerCandy: number;
  bonusForGroupOfFourPlus: number;
  bonusPerComboCascade: number;
  rulesVersion: string;
}

export interface SweetMatchState {
  config: SweetMatchConfig;
  grid: CandyType[][];
  score: number;
  elapsedMs: number;
  movesMade: number;
  history: MoveResolution[];
  isTargetReached: boolean;
  targetReachedAtMs: number | null;
  isComplete: boolean;
  completedAtMs: number | null;
}

export type SweetMatchAction =
  | {
      type: 'SWAP';
      from: GridPos;
      to: GridPos;
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

