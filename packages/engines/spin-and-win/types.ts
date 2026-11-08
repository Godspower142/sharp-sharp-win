import { WheelSlice } from './config';

export interface SpinResult {
  spinIndex: number;
  sliceIndex: number;
  slice: WheelSlice;
  t: number;
}

export interface SpinAndWinConfig {
  seed: string;
  totalSpins: number;
  rulesVersion: string;
}

export interface SpinAndWinState {
  config: SpinAndWinConfig;
  spinsUsed: number;
  spinsRemaining: number;
  score: number;
  badgesCollected: string[];
  history: SpinResult[];
  lastSliceIndex: number | null;
  isComplete: boolean;
  completedAtMs: number | null;
}

export type SpinAndWinAction =
  | {
      type: 'SPIN';
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

