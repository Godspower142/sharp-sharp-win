export const RULES_VERSION = 'word-hunt-v1.0';

export const WORD_HUNT_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  roundTimerSeconds: 90,
  totalTargets: 10,
  successMinimumWords: 7,
  pointsPerLetter: 20,
  allTargetsBonus: 100,
} as const;

