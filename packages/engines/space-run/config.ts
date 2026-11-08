export const RULES_VERSION = 'space-run-v1.0';

export const SPACE_RUN_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  courseDurationMs: 60000, // 60 seconds
  pointsPerSecondSurvived: 10, // +10 per second survived
  pointsPerToken: 5, // +5 per token collected
  totalLanes: 3, // 0 = Left, 1 = Center, 2 = Right
  targetSuccessSeconds: 60, // Success = survive the full 60 seconds
} as const;

