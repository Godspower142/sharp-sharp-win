import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { RULES_VERSION, SPACE_RUN_DEFAULTS } from './config';
import {
  CourseObstacle,
  CourseToken,
  LaneIndex,
  SpaceRunAction,
  SpaceRunConfig,
  SpaceRunState,
} from './types';

export * from './types';
export * from './config';

export class SpaceRunEngine
  implements GameEngine<SpaceRunConfig, SpaceRunState, SpaceRunAction>
{
  readonly id = 'space-run';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Deterministically generates a 60-second obstacle course from a seed.
   * Zero Math.random or Date.now.
   */
  createConfig(seed: string): SpaceRunConfig {
    const seedInt = hashStringToSeed(seed);
    const prng = createMulberry32(seedInt);

    const courseDurationMs = SPACE_RUN_DEFAULTS.courseDurationMs;
    const obstacles: CourseObstacle[] = [];
    const tokens: CourseToken[] = [];

    let currentT = 2000;
    let obstacleId = 1;
    let tokenId = 1;

    while (currentT < courseDurationMs - 2000) {
      // Step interval between obstacles (1600ms - 2400ms)
      const interval = Math.round(1600 + prng() * 800);
      currentT += interval;
      if (currentT >= courseDurationMs - 1500) break;

      // Obstacle type and blocked lanes
      const isTwoLanes = prng() < 0.35;
      const allLanes: LaneIndex[] = [0, 1, 2];
      const blockedLanes: LaneIndex[] = [];

      if (isTwoLanes) {
        // Pick one safe lane, block the other two
        const safeLane = Math.floor(prng() * 3) as LaneIndex;
        for (const l of allLanes) {
          if (l !== safeLane) blockedLanes.push(l);
        }
      } else {
        // Block one lane
        const blockedLane = Math.floor(prng() * 3) as LaneIndex;
        blockedLanes.push(blockedLane);
      }

      obstacles.push({
        id: obstacleId++,
        timeMs: currentT,
        lanes: blockedLanes,
        type: isTwoLanes ? 'laser_barrier' : 'asteroid',
      });

      // Spawn energy token between obstacles in a clear lane
      if (prng() < 0.75) {
        const tokenTime = currentT - Math.round(interval * 0.5);
        const safeLanes = allLanes.filter((l) => !blockedLanes.includes(l));
        const tokenLane = safeLanes[Math.floor(prng() * safeLanes.length)];
        tokens.push({
          id: tokenId++,
          timeMs: tokenTime,
          lane: tokenLane,
        });
      }
    }

    return {
      seed,
      courseDurationMs,
      pointsPerSecondSurvived: SPACE_RUN_DEFAULTS.pointsPerSecondSurvived,
      pointsPerToken: SPACE_RUN_DEFAULTS.pointsPerToken,
      obstacles,
      tokens,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes player at center lane (1) with 0 elapsed time.
   */
  init(config: SpaceRunConfig): SpaceRunState {
    return {
      config,
      currentLane: 1, // Start in Center lane
      elapsedMs: 0,
      survivalTimeMs: 0,
      tokensCollected: 0,
      score: 0,
      crashed: false,
      crashedAtMs: null,
      collectedTokenIds: [],
      moveHistory: [{ lane: 1, t: 0 }],
      isComplete: false,
    };
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: SpaceRunState, action: SpaceRunAction): SpaceRunState {
    if (state.isComplete || state.crashed) {
      return state;
    }

    const tMs = Math.min(state.config.courseDurationMs, Math.max(0, action.t));
    const prevT = state.elapsedMs;

    let currentLane = state.currentLane;
    const moveHistory = [...state.moveHistory];

    if (action.type === 'MOVE') {
      currentLane = action.lane;
      moveHistory.push({ lane: action.lane, t: tMs });
    }

    // 1. Check for token collection in time window (prevT .. tMs]
    const collectedTokenIds = [...state.collectedTokenIds];
    let newTokens = 0;

    for (const token of state.config.tokens) {
      if (
        token.timeMs > prevT &&
        token.timeMs <= tMs &&
        !collectedTokenIds.includes(token.id)
      ) {
        const laneAtTokenTime =
          token.timeMs === tMs && action.type === 'MOVE'
            ? action.lane
            : state.currentLane;
        if (token.lane === laneAtTokenTime) {
          collectedTokenIds.push(token.id);
          newTokens++;
        }
      }
    }

    // 2. Check for obstacle collision in time window (prevT .. tMs]
    let crashed = false;
    let crashedAtMs: number | null = null;

    for (const obstacle of state.config.obstacles) {
      if (obstacle.timeMs > prevT && obstacle.timeMs <= tMs) {
        const laneAtObstacleTime =
          obstacle.timeMs === tMs && action.type === 'MOVE'
            ? action.lane
            : state.currentLane;
        if (obstacle.lanes.includes(laneAtObstacleTime)) {
          crashed = true;
          crashedAtMs = obstacle.timeMs;
          break;
        }
      }
    }

    let survivalTimeMs = crashed && crashedAtMs !== null ? crashedAtMs : tMs;
    const isComplete = crashed || survivalTimeMs >= state.config.courseDurationMs;

    if (survivalTimeMs >= state.config.courseDurationMs) {
      survivalTimeMs = state.config.courseDurationMs;
    }

    const totalTokens = state.tokensCollected + newTokens;
    const secondsSurvived = Math.floor(survivalTimeMs / 1000);
    const score =
      secondsSurvived * state.config.pointsPerSecondSurvived +
      totalTokens * state.config.pointsPerToken;

    return {
      ...state,
      currentLane,
      elapsedMs: tMs,
      survivalTimeMs,
      tokensCollected: totalTokens,
      score,
      crashed,
      crashedAtMs,
      collectedTokenIds,
      moveHistory,
      isComplete,
    };
  }

  isFinished(state: SpaceRunState): boolean {
    return (
      state.isComplete ||
      state.crashed ||
      state.survivalTimeMs >= state.config.courseDurationMs
    );
  }

  /**
   * Produces verified result per GAMES.md:
   * - Success: survive full 60 s
   * - Tiebreak: survival time
   */
  result(state: SpaceRunState): GameResult {
    const success =
      state.survivalTimeMs >= state.config.courseDurationMs && !state.crashed;

    return {
      score: state.score,
      success,
      tiebreak: {
        survivalTimeMs: state.survivalTimeMs,
        tokensCollected: state.tokensCollected,
      },
    };
  }
}

export const spaceRunEngine = new SpaceRunEngine();
