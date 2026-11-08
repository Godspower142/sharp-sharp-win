export const RULES_VERSION = 'bubble-shooter-v1.0';

export const BUBBLE_SHOOTER_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  gridRows: 8,
  gridCols: 8,
  initialFilledRows: 4,
  maxShots: 30, // 30 shots maximum
  pointsPerBubble: 20, // 20 points per bubble popped
  boardClearBonus: 100, // +100 for clearing the whole board
} as const;

