export const RULES_VERSION = 'gem-match-v1.0';

export const GEM_MATCH_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  gridRows: 7,
  gridCols: 7,
  maxMoves: 30,
  targetScore: 700,
  pointsPerGem: 10,
  bonusForGroupOfFourPlus: 50,
  bonusPerUnusedMoveAfterTarget: 10,
} as const;

