export const FRUIT_TYPES = [
  'watermelon',
  'orange',
  'strawberry',
  'banana',
  'grape',
] as const;

export type FruitType = (typeof FRUIT_TYPES)[number];

export interface GridPos {
  r: number;
  c: number;
}

export interface TapResolution {
  tapIndex: number;
  tappedPos: GridPos;
  fruitType: FruitType;
  clearedCount: number;
  clearedCells: GridPos[];
  pointsEarned: number;
  bonusEarned: number;
  isValid: boolean;
}

export interface FruitSmashConfig {
  seed: string;
  gridRows: number;
  gridCols: number;
  roundDurationMs: number;
  targetScore: number;
  pointsPerFruit: number;
  bonusForGroupOfFivePlus: number;
  minGroupSize: number;
  rulesVersion: string;
}

export interface FruitSmashState {
  config: FruitSmashConfig;
  grid: FruitType[][];
  score: number;
  elapsedMs: number;
  tapsMade: number;
  history: TapResolution[];
  isTargetReached: boolean;
  targetReachedAtMs: number | null;
  isComplete: boolean;
  completedAtMs: number | null;
}

export type FruitSmashAction =
  | {
      type: 'TAP';
      r: number;
      c: number;
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

