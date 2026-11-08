export const RULES_VERSION = 'sweet-match-v1.0';

export const SWEET_MATCH_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  gridRows: 7,
  gridCols: 7,
  roundDurationMs: 90000, // 90 seconds
  targetScore: 500, // Success at 500 points
  pointsPerCandy: 10, // 10 per matched candy
  bonusForGroupOfFourPlus: 20, // +20 for 4+
  bonusPerComboCascade: 20, // +20 per combo cascade
} as const;

