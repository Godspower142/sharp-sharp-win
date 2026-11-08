export interface RollResult {
  rollIndex: number;
  dice: [number, number]; // two dice, 1..6 each
  sum: number;
  isDouble: boolean;
  isLuckySum: boolean; // 7 or 11
  pointsEarned: number;
  charmEarned: string | null;
  t: number;
}

export interface LuckyDiceConfig {
  seed: string;
  totalRolls: number;
  doubleBonus: number;
  luckySumBonus: number;
  rulesVersion: string;
}

export interface LuckyDiceState {
  config: LuckyDiceConfig;
  rollsUsed: number;
  rollsRemaining: number;
  score: number;
  charms: string[];
  history: RollResult[];
  lastDice: [number, number] | null;
  isComplete: boolean;
  completedAtMs: number | null;
}

export type LuckyDiceAction =
  | {
      type: 'ROLL';
      t: number;
    }
  | {
      type: 'FINISH';
      t: number;
    };

