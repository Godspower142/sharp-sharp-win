export const RULES_VERSION = 'puzzle-fit-v1.0';

export const PUZZLE_FIT_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  totalPieces: 12,
  roundTimerSeconds: 120,
  pointsPerCorrectPiece: 100,
  penaltyPerWrongPlacement: 5,
  pointsPerUnusedSecond: 1,
} as const;

