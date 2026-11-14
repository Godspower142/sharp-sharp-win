import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import {
  RULES_VERSION,
  SPACE_RUN_DEFAULTS,
  FAIRNESS_RULES,
  PatternType,
  getApproachTimeAt,
  getPhaseAt,
} from './config';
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
   * Deterministically generates a 60-second obstacle course from a seed
   * governed by the DIFFICULTY_CURVE data and FAIRNESS_RULES.
   * Zero Math.random or Date.now.
   */
  createConfig(seed: string): SpaceRunConfig {
    const seedInt = hashStringToSeed(seed);
    const prng = createMulberry32(seedInt);

    const courseDurationMs = SPACE_RUN_DEFAULTS.courseDurationMs;
    const obstacles: CourseObstacle[] = [];
    const tokens: CourseToken[] = [];

    const allLanes: LaneIndex[] = [0, 1, 2];
    let currentT = 2200; // Start first obstacle after 2.2s
    let obstacleId = 1;
    let tokenId = 1;

    let prevRowTime = 0;
    let prevSafeLanes: LaneIndex[] = [0, 1, 2];
    let lastSingleSafeLane: LaneIndex | null = null;
    let consecutiveSameSafeLaneCount = 0;
    let earlyCenterBlocked = false;

    // Helper: Push and register a validated obstacle row
    const addObstacleRow = (
      targetT: number,
      blockedLanes: LaneIndex[],
      type: 'asteroid' | 'laser_barrier'
    ) => {
      // 1. Fairness: Guarantee at least 1 safe escape lane
      const safeLanes = allLanes.filter((l) => !blockedLanes.includes(l));
      if (safeLanes.length === 0) {
        // Fallback: unblock one lane
        blockedLanes.pop();
      }

      const activeSafeLanes = allLanes.filter((l) => !blockedLanes.includes(l));

      // 2. Fairness: Safe lane repetition limit (max 3 consecutive with same single safe lane)
      if (activeSafeLanes.length === 1) {
        const singleSafe = activeSafeLanes[0];
        if (singleSafe === lastSingleSafeLane) {
          consecutiveSameSafeLaneCount++;
          if (consecutiveSameSafeLaneCount > FAIRNESS_RULES.maxConsecutiveSameSafeLane) {
            // Reroute safe lane to an alternative lane
            const altSafe = ((singleSafe + 1) % 3) as LaneIndex;
            blockedLanes.length = 0;
            for (const l of allLanes) {
              if (l !== altSafe) blockedLanes.push(l);
            }
            consecutiveSameSafeLaneCount = 1;
            lastSingleSafeLane = altSafe;
          }
        } else {
          lastSingleSafeLane = singleSafe;
          consecutiveSameSafeLaneCount = 1;
        }
      } else {
        lastSingleSafeLane = null;
        consecutiveSameSafeLaneCount = 0;
      }

      const finalSafeLanes = allLanes.filter((l) => !blockedLanes.includes(l));

      // 3. Fairness: Calculate minimum required gap from previous row
      let rowTime = targetT;
      if (prevRowTime > 0) {
        let minShift = 2;
        for (const p of prevSafeLanes) {
          for (const n of finalSafeLanes) {
            const shift = Math.abs(p - n);
            if (shift < minShift) minShift = shift;
          }
        }

        const requiredGap =
          minShift === 2
            ? FAIRNESS_RULES.minGapTwoLaneShiftMs
            : minShift === 1
            ? FAIRNESS_RULES.minGapOneLaneShiftMs
            : FAIRNESS_RULES.minGapSameLaneMs;

        if (rowTime - prevRowTime < requiredGap) {
          rowTime = prevRowTime + requiredGap;
        }
      }

      if (rowTime >= courseDurationMs - 1200) {
        return;
      }

      if (blockedLanes.includes(1) && rowTime < 12000) {
        earlyCenterBlocked = true;
      }

      const approachTimeMs = getApproachTimeAt(rowTime);

      obstacles.push({
        id: obstacleId++,
        timeMs: rowTime,
        lanes: [...blockedLanes],
        type,
        approachTimeMs,
      });

      prevRowTime = rowTime;
      prevSafeLanes = finalSafeLanes;
    };

    // Helper: Add a token in a safe lane
    const addToken = (tokenTime: number, preferredLane?: LaneIndex) => {
      if (tokenTime >= courseDurationMs - 1500) return;

      // Find obstacles within 300ms window
      const nearbyObstacles = obstacles.filter(
        (o) => Math.abs(o.timeMs - tokenTime) < 320
      );
      const blockedNearby = new Set<LaneIndex>();
      for (const o of nearbyObstacles) {
        for (const l of o.lanes) blockedNearby.add(l);
      }

      const safeLanes = allLanes.filter((l) => !blockedNearby.has(l));
      if (safeLanes.length === 0) return; // Skip if no clear safe path

      const tokenLane =
        preferredLane !== undefined && safeLanes.includes(preferredLane)
          ? preferredLane
          : safeLanes[Math.floor(prng() * safeLanes.length)];

      tokens.push({
        id: tokenId++,
        timeMs: tokenTime,
        lane: tokenLane,
        approachTimeMs: getApproachTimeAt(tokenTime),
      });
    };

    // Main Course Generation Loop
    while (currentT < courseDurationMs - 1800) {
      const phase = getPhaseAt(currentT);

      // Select pattern from allowed patterns for this phase
      const patternIdx = Math.floor(prng() * phase.allowedPatterns.length);
      const pattern: PatternType = phase.allowedPatterns[patternIdx];

      // Nominal gap between rows from phase curve
      const nominalGap = Math.round(
        phase.minGapMs + prng() * (phase.maxGapMs - phase.minGapMs)
      );

      // Ensure center lane (1) is blocked at least once before 12 seconds
      // (ensures idle bots die before 15 seconds)
      const forceCenterBlock = !earlyCenterBlocked && currentT > 4500 && currentT < 11000;

      switch (pattern) {
        case 'single': {
          let blockedLane: LaneIndex;
          if (forceCenterBlock) {
            blockedLane = 1;
          } else {
            blockedLane = Math.floor(prng() * 3) as LaneIndex;
          }

          addObstacleRow(currentT, [blockedLane], 'asteroid');

          if (prng() < phase.tokenProbability) {
            const safeLanes = allLanes.filter((l) => l !== blockedLane);
            const tokenLane =
              phase.tokenRisk === 'danger'
                ? safeLanes[0] // Adjacent risk lane
                : safeLanes[Math.floor(prng() * safeLanes.length)];
            addToken(currentT - Math.round(nominalGap * 0.45), tokenLane);
          }
          currentT += nominalGap;
          break;
        }

        case 'pair': {
          // Two lanes blocked: laser barrier
          let safeLane: LaneIndex;
          if (forceCenterBlock) {
            // Block center: safe lane must be 0 or 2
            safeLane = prng() < 0.5 ? 0 : 2;
          } else {
            safeLane = Math.floor(prng() * 3) as LaneIndex;
          }
          const blocked = allLanes.filter((l) => l !== safeLane);
          addObstacleRow(currentT, blocked, 'laser_barrier');

          if (prng() < phase.tokenProbability) {
            addToken(currentT - Math.round(nominalGap * 0.45), safeLane);
          }
          currentT += nominalGap;
          break;
        }

        case 'zigzag': {
          // Rapid 2-row sequence with alternating safe lanes
          const safe1 = (Math.floor(prng() * 3) as LaneIndex);
          const safe2Candidates = allLanes.filter((l) => l !== safe1);
          const safe2 = safe2Candidates[Math.floor(prng() * safe2Candidates.length)];

          const isLaser1 = prng() < phase.laserShare;
          const blocked1 = isLaser1
            ? allLanes.filter((l) => l !== safe1)
            : [allLanes.find((l) => l !== safe1 && l !== safe2) ?? ((safe1 + 1) % 3 as LaneIndex)];

          addObstacleRow(currentT, blocked1, isLaser1 ? 'laser_barrier' : 'asteroid');

          // Quick transition gap respecting shift distance
          const shiftDist = Math.abs(safe1 - safe2);
          const quickGap = shiftDist === 2 ? 650 : 420;
          const t2 = currentT + quickGap;

          const isLaser2 = prng() < phase.laserShare;
          const blocked2 = isLaser2
            ? allLanes.filter((l) => l !== safe2)
            : [safe1]; // block the previous safe lane

          addObstacleRow(t2, blocked2, isLaser2 ? 'laser_barrier' : 'asteroid');

          if (prng() < phase.tokenProbability) {
            addToken(t2 + Math.round(nominalGap * 0.4), safe2);
          }
          currentT = t2 + nominalGap;
          break;
        }

        case 'gate-then-rock': {
          // Laser barrier followed by an asteroid on that safe lane
          const safe1 = (Math.floor(prng() * 3) as LaneIndex);
          const blocked1 = allLanes.filter((l) => l !== safe1);
          addObstacleRow(currentT, blocked1, 'laser_barrier');

          // Rock placed in safe1 lane, forcing exit to safe2
          const safe2Candidates = allLanes.filter((l) => l !== safe1);
          const safe2 = safe2Candidates[Math.floor(prng() * safe2Candidates.length)];
          const shiftDist = Math.abs(safe1 - safe2);
          const followGap = shiftDist === 2 ? 650 : 400;

          const t2 = currentT + followGap;
          addObstacleRow(t2, [safe1], 'asteroid');

          if (prng() < phase.tokenProbability) {
            addToken(t2 + Math.round(nominalGap * 0.4), safe2);
          }
          currentT = t2 + nominalGap;
          break;
        }

        case 'token-line': {
          // Calm streak with single asteroid + 2 sequential tokens
          const blockedLane = (Math.floor(prng() * 3) as LaneIndex);
          addObstacleRow(currentT, [blockedLane], 'asteroid');

          const safeLanes = allLanes.filter((l) => l !== blockedLane);
          const lineLane = safeLanes[Math.floor(prng() * safeLanes.length)];

          addToken(currentT + Math.round(nominalGap * 0.35), lineLane);
          addToken(currentT + Math.round(nominalGap * 0.70), lineLane);

          currentT += nominalGap;
          break;
        }

        case 'token-in-danger': {
          // High-pressure row with token placed beside obstacle
          const isLaser = prng() < phase.laserShare;
          let safeLane: LaneIndex;
          if (isLaser) {
            safeLane = Math.floor(prng() * 3) as LaneIndex;
            const blocked = allLanes.filter((l) => l !== safeLane);
            addObstacleRow(currentT, blocked, 'laser_barrier');
            // Token in the single tight safe lane right at the gate
            addToken(currentT - 250, safeLane);
          } else {
            const blockedLane = Math.floor(prng() * 3) as LaneIndex;
            addObstacleRow(currentT, [blockedLane], 'asteroid');
            // Token in safe lane adjacent to asteroid
            const adjacentLane = (blockedLane === 1
              ? (prng() < 0.5 ? 0 : 2)
              : 1) as LaneIndex;
            addToken(currentT - 200, adjacentLane);
          }
          currentT += nominalGap;
          break;
        }

        default: {
          currentT += nominalGap;
          break;
        }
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
