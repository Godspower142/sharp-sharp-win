export const RULES_VERSION = 'card-flip-v1.0';

export const CARD_FLIP_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  timeLimitMs: 90000, // 90 seconds
  pointsPerPair: 100, // 100 pts per matched pair
  pointsPerUnusedSecond: 1, // +1 pt per unused whole second upon completing all 8 pairs
  minFlipIntervalMs: 150, // reject taps faster than 150ms
  totalPairs: 8,
  totalCards: 16,
} as const;

