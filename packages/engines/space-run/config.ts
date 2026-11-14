export const RULES_VERSION = 'space-run-v1.1';

export const SPACE_RUN_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  courseDurationMs: 60000, // 60 seconds
  pointsPerSecondSurvived: 10, // +10 per second survived
  pointsPerToken: 5, // +5 per token collected
  totalLanes: 3, // 0 = Left, 1 = Center, 2 = Right
  targetSuccessSeconds: 60, // Success = survive the full 60 seconds
} as const;

export type PatternType =
  | 'single'
  | 'pair'
  | 'zigzag'
  | 'gate-then-rock'
  | 'token-line'
  | 'token-in-danger';

export interface PhaseConfig {
  /** Identifier for this phase */
  name: 'warm-up' | 'building' | 'intense' | 'peak';
  /** Start of this phase in elapsed milliseconds */
  startTimeMs: number;
  /** End of this phase in elapsed milliseconds */
  endTimeMs: number;
  /** How long an obstacle is visible from horizon to ship at phase start (ms) */
  approachTimeStartMs: number;
  /** How long an obstacle is visible from horizon to ship at phase end (ms) */
  approachTimeEndMs: number;
  /** Minimum nominal time gap between obstacle rows (ms) */
  minGapMs: number;
  /** Maximum nominal time gap between obstacle rows (ms) */
  maxGapMs: number;
  /** Proportion of obstacle rows that are two-lane laser gates (0.0 to 1.0) */
  laserShare: number;
  /** Allowed obstacle & token pattern templates for this phase */
  allowedPatterns: PatternType[];
  /** Token placement risk profile: 'safe' = open clear lane, 'medium' = adjacent lane, 'danger' = high risk near obstacles */
  tokenRisk: 'safe' | 'medium' | 'danger';
  /** Probability of generating an energy token opportunity per obstacle row */
  tokenProbability: number;
}

/**
 * Tunable difficulty curve configuration data.
 * All phase transition thresholds, approach times, gaps, patterns, and ratios are defined here.
 */
export const DIFFICULTY_CURVE: PhaseConfig[] = [
  // ── Phase 1: 0 to 10 s WARM-UP ──────────────────────────────────────────
  // Slow approach, long gaps, single obstacles only, tokens in safe lanes.
  {
    name: 'warm-up',
    startTimeMs: 0,
    endTimeMs: 10000,
    approachTimeStartMs: 2400,
    approachTimeEndMs: 2000,
    minGapMs: 1900,
    maxGapMs: 2400,
    laserShare: 0.0, // asteroids only in warm-up
    allowedPatterns: ['single', 'token-line'],
    tokenRisk: 'safe',
    tokenProbability: 0.80,
  },
  // ── Phase 2: 10 to 25 s BUILDING ─────────────────────────────────────────
  // Faster approach, laser gates introduced, occasional two-lane blockers.
  {
    name: 'building',
    startTimeMs: 10000,
    endTimeMs: 25000,
    approachTimeStartMs: 2000,
    approachTimeEndMs: 1600,
    minGapMs: 1400,
    maxGapMs: 1850,
    laserShare: 0.35, // 35% laser gates
    allowedPatterns: ['single', 'pair', 'token-line'],
    tokenRisk: 'safe',
    tokenProbability: 0.75,
  },
  // ── Phase 3: 25 to 40 s INTENSE ──────────────────────────────────────────
  // Faster again, shorter gaps, zigzags, tokens placed beside obstacles.
  {
    name: 'intense',
    startTimeMs: 25000,
    endTimeMs: 40000,
    approachTimeStartMs: 1600,
    approachTimeEndMs: 1350,
    minGapMs: 1050,
    maxGapMs: 1450,
    laserShare: 0.50, // 50% laser gates
    allowedPatterns: ['single', 'pair', 'zigzag', 'token-in-danger'],
    tokenRisk: 'medium',
    tokenProbability: 0.70,
  },
  // ── Phase 4: 40 to 60 s PEAK ─────────────────────────────────────────────
  // Fastest approach, tightest gaps, mixed patterns, gate-plus-asteroid combos.
  {
    name: 'peak',
    startTimeMs: 40000,
    endTimeMs: 60000,
    approachTimeStartMs: 1350,
    approachTimeEndMs: 1200,
    minGapMs: 800,
    maxGapMs: 1150,
    laserShare: 0.65, // 65% laser gates
    allowedPatterns: ['pair', 'zigzag', 'gate-then-rock', 'token-in-danger'],
    tokenRisk: 'danger',
    tokenProbability: 0.65,
  },
];

/**
 * Fairness rules strictly enforced by the generator and verified by tests.
 */
export const FAIRNESS_RULES = {
  /** If the safe lane requires a 2-lane shift (e.g. 0 -> 2), gap must be at least this (ms) */
  minGapTwoLaneShiftMs: 600,
  /** If the safe lane requires a 1-lane shift (e.g. 0 -> 1), gap must be at least this (ms) */
  minGapOneLaneShiftMs: 350,
  /** Minimum gap if consecutive rows share a safe lane (ms) */
  minGapSameLaneMs: 250,
  /** No more than this number of consecutive rows may share the same single safe lane */
  maxConsecutiveSameSafeLane: 3,
  /** At least this percentage of tokens must be reachable without crossing a blocked lane */
  minReachableTokenRatio: 0.70,
  /** Visible approach time floor (ms) — never drops below 1.0 s */
  minApproachTimeMs: 1000,
} as const;

/**
 * Returns the phase configuration for a given timestamp in milliseconds.
 */
export function getPhaseAt(timeMs: number): PhaseConfig {
  const t = Math.max(0, Math.min(60000, timeMs));
  const phase = DIFFICULTY_CURVE.find((p) => t >= p.startTimeMs && t < p.endTimeMs);
  return phase ?? DIFFICULTY_CURVE[DIFFICULTY_CURVE.length - 1];
}

/**
 * Smoothly interpolates the visible approach time (in ms) across phases.
 * Guaranteed to never drop below FAIRNESS_RULES.minApproachTimeMs (1000 ms).
 */
export function getApproachTimeAt(timeMs: number): number {
  const t = Math.max(0, Math.min(60000, timeMs));
  const phase = getPhaseAt(t);

  const duration = phase.endTimeMs - phase.startTimeMs;
  const progress = duration > 0 ? (t - phase.startTimeMs) / duration : 0;
  const interpolated =
    phase.approachTimeStartMs +
    (phase.approachTimeEndMs - phase.approachTimeStartMs) * progress;

  return Math.max(FAIRNESS_RULES.minApproachTimeMs, Math.round(interpolated));
}

/**
 * Speed multiplier relative to initial approach time (1.0x at 2400ms, ~2.0x at 1200ms).
 */
export function getSpeedMultiplierAt(timeMs: number): number {
  const baseApproach = DIFFICULTY_CURVE[0].approachTimeStartMs; // 2400 ms
  const currentApproach = getApproachTimeAt(timeMs);
  return Number((baseApproach / currentApproach).toFixed(3));
}
