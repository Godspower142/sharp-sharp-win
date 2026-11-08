export const RULES_VERSION = 'target-hit-v1.0';

export const TARGET_HIT_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  roundDurationMs: 45000, // 45 seconds
  totalTargets: 20, // 20 moving targets
  pointsPerHit: 50, // +50 per hit
  pointsPerMiss: 10, // -10 per miss
  successThreshold: 15, // Success = at least 15 of 20
  targetLifetimeMs: 2500, // Visible window per target before despawn
  targetHitRadiusPct: 0.09, // ~9% of play area width hit radius (generous and touch friendly)
  minReactionTimeMs: 80, // Anti-cheat plausibility check
} as const;

