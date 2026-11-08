export const RULES_VERSION = 'fruit-smash-v1.0';

export const FRUIT_SMASH_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  gridRows: 7,
  gridCols: 7,
  roundDurationMs: 60000, // 60 seconds
  targetScore: 600, // Success at 600 points
  pointsPerFruit: 15, // 15 points per fruit
  bonusForGroupOfFivePlus: 50, // +50 when clearing 5 or more together
  minGroupSize: 2, // Connected groups of 2 or more
} as const;

