import { WordHuntPuzzle } from './words';

export interface GridPos {
  r: number;
  c: number;
}

export interface FoundWord {
  word: string;
  positions: GridPos[];
  pointsEarned: number;
  t: number;
}

export interface WordHuntConfig {
  seed: string;
  roundTimerSeconds: number;
  totalTargets: number;
  successMinimumWords: number;
  pointsPerLetter: number;
  allTargetsBonus: number;
  rulesVersion: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface WordHuntState {
  config: WordHuntConfig;
  puzzle: WordHuntPuzzle;
  foundWords: FoundWord[];
  foundWordKeys: string[]; // uppercase normalized
  score: number;
  isComplete: boolean;
  completionTimeMs: number | null;
}

export type WordHuntAction =
  | {
      type: 'SELECT_WORD';
      word: string;
      positions: GridPos[];
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

