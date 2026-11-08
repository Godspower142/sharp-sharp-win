export const GEM_TYPES = [
  'ruby', // Red diamond
  'sapphire', // Blue hexagon
  'emerald', // Green square
  'amethyst', // Purple triangle
  'topaz', // Yellow circle
  'diamond', // Cyan star
] as const;

export type GemType = (typeof GEM_TYPES)[number];

export interface GridPos {
  r: number;
  c: number;
}

export interface SwapMove {
  from: GridPos;
  to: GridPos;
  t: number; // millisecond timestamp of the move
}

export interface MatchGroup {
  gemType: GemType;
  cells: GridPos[];
}

export interface CascadeStep {
  matches: MatchGroup[];
  pointsEarned: number;
}

export interface MoveResolution {
  moveIndex: number;
  from: GridPos;
  to: GridPos;
  isValid: boolean;
  cascades: CascadeStep[];
  pointsEarned: number;
  movesRemaining: number;
}

export interface GemMatchConfig {
  seed: string;
  gridRows: number;
  gridCols: number;
  maxMoves: number;
  targetScore: number;
  pointsPerGem: number;
  bonusForGroupOfFourPlus: number;
  bonusPerUnusedMoveAfterTarget: number;
  rulesVersion: string;
}

export interface GemMatchState {
  config: GemMatchConfig;
  grid: GemType[][];
  movesUsed: number;
  movesRemaining: number;
  score: number;
  history: MoveResolution[];
  isTargetReached: boolean;
  targetReachedAtMove: number | null;
  unusedMoveBonusAwarded: boolean;
  isComplete: boolean;
}

export type GemMatchAction = {
  type: 'SWAP';
  from: GridPos;
  to: GridPos;
  t: number;
};

