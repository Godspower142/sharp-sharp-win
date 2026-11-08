export const SHAPE_TYPES = [
  'circle',
  'square',
  'triangle',
  'diamond',
  'star',
  'hexagon',
  'pentagon',
  'heart',
  'cross',
  'clover',
  'crescent',
  'shield',
] as const;

export type ShapeType = (typeof SHAPE_TYPES)[number];

export interface PuzzlePiece {
  id: number; // 0..11
  shape: ShapeType;
  color: string;
  targetSlot: number; // 0..11
  label: string;
}

export interface PlacementAttempt {
  attemptIndex: number;
  pieceId: number;
  targetSlot: number;
  isCorrect: boolean;
  pointsDelta: number;
  t: number;
}

export interface PuzzleFitConfig {
  seed: string;
  totalPieces: number;
  roundTimerSeconds: number;
  pointsPerCorrectPiece: number;
  penaltyPerWrongPlacement: number;
  pointsPerUnusedSecond: number;
  rulesVersion: string;
}

export interface PuzzleFitState {
  config: PuzzleFitConfig;
  pieces: PuzzlePiece[];
  trayPieceIds: number[]; // pieces remaining to be placed
  slots: (number | null)[]; // array of 12 slots, null or pieceId
  correctPlacedCount: number;
  wrongPlacementsCount: number;
  score: number;
  history: PlacementAttempt[];
  isComplete: boolean;
  completionTimeMs: number | null;
  unusedSecondsBonus: number;
}

export type PuzzleFitAction =
  | {
      type: 'PLACE';
      pieceId: number;
      targetSlot: number;
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

