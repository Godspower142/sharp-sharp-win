import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { RULES_VERSION, TARGET_HIT_DEFAULTS } from './config';
import {
  MovingTargetDef,
  TapLogEntry,
  TargetHitAction,
  TargetHitConfig,
  TargetHitState,
} from './types';

export * from './types';
export * from './config';

export class TargetHitEngine
  implements GameEngine<TargetHitConfig, TargetHitState, TargetHitAction>
{
  readonly id = 'target-hit';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Deterministically generates 20 moving targets across 45 seconds from a seed.
   * Zero Math.random or Date.now.
   */
  createConfig(seed: string): TargetHitConfig {
    const seedInt = hashStringToSeed(seed);
    const prng = createMulberry32(seedInt);

    const totalTargets = TARGET_HIT_DEFAULTS.totalTargets;
    const roundDurationMs = TARGET_HIT_DEFAULTS.roundDurationMs;
    const lifetimeMs = TARGET_HIT_DEFAULTS.targetLifetimeMs;
    const targets: MovingTargetDef[] = [];

    // Distribute 20 targets across ~42 seconds so the last one finishes before 45s
    const spawnInterval = (roundDurationMs - lifetimeMs - 1000) / totalTargets;

    for (let i = 0; i < totalTargets; i++) {
      const spawnTimeMs = Math.round(500 + i * spawnInterval + (prng() * 300 - 150));
      // Start positions between 0.15 and 0.85
      const startX = Math.round((0.15 + prng() * 0.7) * 1000) / 1000;
      const startY = Math.round((0.15 + prng() * 0.7) * 1000) / 1000;

      // Small movement velocity vector between -0.06 and +0.06 / sec
      const vx = Math.round((prng() * 0.12 - 0.06) * 1000) / 1000;
      const vy = Math.round((prng() * 0.12 - 0.06) * 1000) / 1000;

      targets.push({
        id: i + 1,
        spawnTimeMs,
        lifetimeMs,
        startX,
        startY,
        vx,
        vy,
        radius: TARGET_HIT_DEFAULTS.targetHitRadiusPct,
      });
    }

    return {
      seed,
      roundDurationMs,
      totalTargets,
      pointsPerHit: TARGET_HIT_DEFAULTS.pointsPerHit,
      pointsPerMiss: TARGET_HIT_DEFAULTS.pointsPerMiss,
      successThreshold: TARGET_HIT_DEFAULTS.successThreshold,
      targetLifetimeMs: lifetimeMs,
      targets,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes game state.
   */
  init(config: TargetHitConfig): TargetHitState {
    return {
      config,
      elapsedMs: 0,
      score: 0,
      hits: 0,
      misses: 0,
      hitTargetIds: [],
      tapHistory: [],
      isComplete: false,
    };
  }

  /**
   * Calculates target position at timestamp t.
   */
  getTargetPosition(
    target: MovingTargetDef,
    tMs: number
  ): { x: number; y: number; isActive: boolean } {
    if (tMs < target.spawnTimeMs || tMs > target.spawnTimeMs + target.lifetimeMs) {
      return { x: target.startX, y: target.startY, isActive: false };
    }

    const dtSec = (tMs - target.spawnTimeMs) / 1000;
    let x = target.startX + target.vx * dtSec;
    let y = target.startY + target.vy * dtSec;

    // Clamp inside boundary bounds
    x = Math.max(0.08, Math.min(0.92, x));
    y = Math.max(0.08, Math.min(0.92, y));

    return { x, y, isActive: true };
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: TargetHitState, action: TargetHitAction): TargetHitState {
    if (state.isComplete) {
      return state;
    }

    if (action.type === 'FINISH') {
      return {
        ...state,
        elapsedMs: Math.min(state.config.roundDurationMs, action.t),
        isComplete: true,
      };
    }

    const tMs = Math.min(state.config.roundDurationMs, Math.max(0, action.t));

    // Past 45s: conclude round
    if (tMs >= state.config.roundDurationMs) {
      return {
        ...state,
        elapsedMs: state.config.roundDurationMs,
        isComplete: true,
      };
    }

    // Check collision against all active, unhit targets at time t
    let hitTarget: MovingTargetDef | null = null;

    for (const target of state.config.targets) {
      if (state.hitTargetIds.includes(target.id)) {
        continue; // Already hit
      }

      const pos = this.getTargetPosition(target, tMs);
      if (!pos.isActive) {
        continue;
      }

      const dist = Math.hypot(action.x - pos.x, action.y - pos.y);
      if (dist <= target.radius) {
        hitTarget = target;
        break; // Hit registered
      }
    }

    let updatedScore = state.score;
    let hits = state.hits;
    let misses = state.misses;
    const hitTargetIds = [...state.hitTargetIds];
    let pointsDelta = 0;

    if (hitTarget) {
      hits += 1;
      pointsDelta = state.config.pointsPerHit;
      updatedScore += pointsDelta;
      hitTargetIds.push(hitTarget.id);
    } else {
      misses += 1;
      pointsDelta = -state.config.pointsPerMiss;
      updatedScore = Math.max(0, updatedScore + pointsDelta);
    }

    const tapLog: TapLogEntry = {
      x: action.x,
      y: action.y,
      t: tMs,
      isHit: hitTarget !== null,
      targetId: hitTarget ? hitTarget.id : null,
      pointsDelta,
    };

    const isAllHit = hits >= state.config.totalTargets;

    return {
      ...state,
      elapsedMs: tMs,
      score: updatedScore,
      hits,
      misses,
      hitTargetIds,
      tapHistory: [...state.tapHistory, tapLog],
      isComplete: isAllHit,
    };
  }

  isFinished(state: TargetHitState, tMs: number): boolean {
    return (
      state.isComplete ||
      tMs >= state.config.roundDurationMs ||
      state.hits >= state.config.totalTargets
    );
  }

  /**
   * Produces verified result per GAMES.md:
   * - Success: >= 15 of 20 targets hit
   * - Tiebreak: higher accuracy (hits / 20 or hits / taps)
   */
  result(state: TargetHitState): GameResult {
    const success = state.hits >= state.config.successThreshold;
    const totalTaps = state.hits + state.misses;
    // Accuracy percentage based on total attempts (or out of 20 targets)
    const accuracyPct =
      totalTaps > 0
        ? Math.round((state.hits / totalTaps) * 100)
        : Math.round((state.hits / state.config.totalTargets) * 100);

    return {
      score: state.score,
      success,
      tiebreak: {
        accuracyPct,
        hits: state.hits,
        totalTaps,
      },
    };
  }
}

export const targetHitEngine = new TargetHitEngine();

