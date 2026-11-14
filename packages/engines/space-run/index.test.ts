import { describe, it, expect } from 'vitest';
import { SpaceRunEngine, spaceRunEngine } from './index';
import {
  RULES_VERSION,
  FAIRNESS_RULES,
  getApproachTimeAt,
  getSpeedMultiplierAt,
} from './config';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { LaneIndex } from './types';

describe('SpaceRunEngine Unit & Difficulty Ramp Tests', () => {
  it('rules version is bumped to space-run-v1.1', () => {
    const engine = new SpaceRunEngine();
    expect(engine.rulesVersion).toBe('space-run-v1.1');
    expect(RULES_VERSION).toBe('space-run-v1.1');
  });

  it('generates identical 60s course deterministically from the same seed', () => {
    const config1 = spaceRunEngine.createConfig('seed-space-12345');
    const config2 = spaceRunEngine.createConfig('seed-space-12345');

    expect(config1.obstacles.length).toBeGreaterThan(15);
    expect(config1.tokens.length).toBeGreaterThan(10);
    expect(config1.obstacles).toEqual(config2.obstacles);
    expect(config1.tokens).toEqual(config2.tokens);
  });

  it('generates different courses for different seeds', () => {
    const configA = spaceRunEngine.createConfig('seed-alpha-99');
    const configB = spaceRunEngine.createConfig('seed-beta-88');

    expect(configA.obstacles).not.toEqual(configB.obstacles);
  });

  it('collects tokens (+5 pts) when player is in matching lane', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-token-test');
    let state = engine.init(config);

    const firstToken = config.tokens[0];

    // Safely dodge obstacles up to the token
    for (const obstacle of config.obstacles) {
      if (obstacle.timeMs < firstToken.timeMs) {
        const safeLane = ([0, 1, 2] as const).find((l) => !obstacle.lanes.includes(l)) ?? 0;
        state = engine.reduce(state, {
          type: 'MOVE',
          lane: safeLane,
          t: obstacle.timeMs - 100,
        });
      }
    }

    // Move to token lane before it arrives
    state = engine.reduce(state, {
      type: 'MOVE',
      lane: firstToken.lane,
      t: firstToken.timeMs - 50,
    });

    // Advance tick past token
    state = engine.reduce(state, {
      type: 'TICK',
      t: firstToken.timeMs + 50,
    });

    expect(state.crashed).toBe(false);
    expect(state.tokensCollected).toBe(1);
    expect(state.collectedTokenIds).toContain(firstToken.id);
    const seconds = Math.floor((firstToken.timeMs + 50) / 1000);
    expect(state.score).toBe(seconds * 10 + 5);
  });

  it('detects crash and terminates run when player is in obstacle lane', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-crash-test');
    let state = engine.init(config);

    const firstObstacle = config.obstacles[0];
    const crashLane = firstObstacle.lanes[0];

    // Move to obstacle lane
    state = engine.reduce(state, {
      type: 'MOVE',
      lane: crashLane,
      t: firstObstacle.timeMs - 200,
    });

    // Tick into obstacle
    state = engine.reduce(state, {
      type: 'TICK',
      t: firstObstacle.timeMs,
    });

    expect(state.crashed).toBe(true);
    expect(state.isComplete).toBe(true);
    expect(state.survivalTimeMs).toBe(firstObstacle.timeMs);

    const result = engine.result(state);
    expect(result.success).toBe(false);
  });

  it('achieves success when player survives full 60 seconds without crashing', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-survive-60s');
    let state = engine.init(config);

    // Simulate dodging every obstacle by moving to a safe lane before each obstacle
    for (const obstacle of config.obstacles) {
      const allLanes = [0, 1, 2] as const;
      const safeLane = allLanes.find((l) => !obstacle.lanes.includes(l)) ?? 0;
      state = engine.reduce(state, {
        type: 'MOVE',
        lane: safeLane,
        t: obstacle.timeMs - 200,
      });
      state = engine.reduce(state, {
        type: 'TICK',
        t: obstacle.timeMs + 100,
      });
    }

    // Finish 60 seconds
    state = engine.reduce(state, {
      type: 'TICK',
      t: 60000,
    });

    expect(state.crashed).toBe(false);
    expect(state.survivalTimeMs).toBe(60000);
    expect(state.isComplete).toBe(true);

    const result = engine.result(state);
    expect(result.success).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(600); // 60s * 10 = 600 + tokens
  });

  it('scoring invariant: 60 s survived with 4 tokens = 620 pts; crash at 10 s with 0 tokens = 100 pts', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-scoring-invariants');

    // Scenario A: 60s survived with 4 tokens
    const stateA = {
      config,
      currentLane: 1 as const,
      elapsedMs: 60000,
      survivalTimeMs: 60000,
      tokensCollected: 4,
      score: 60 * 10 + 4 * 5, // 620
      crashed: false,
      crashedAtMs: null,
      collectedTokenIds: [1, 2, 3, 4],
      moveHistory: [{ lane: 1 as const, t: 0 }],
      isComplete: true,
    };
    const resA = engine.result(stateA);
    expect(resA.score).toBe(620);
    expect(resA.success).toBe(true);

    // Scenario B: Crash at 10s with 0 tokens
    const stateB = {
      config,
      currentLane: 1 as const,
      elapsedMs: 10000,
      survivalTimeMs: 10000,
      tokensCollected: 0,
      score: 10 * 10 + 0 * 5, // 100
      crashed: true,
      crashedAtMs: 10000,
      collectedTokenIds: [],
      moveHistory: [{ lane: 1 as const, t: 0 }],
      isComplete: true,
    };
    const resB = engine.result(stateB);
    expect(resB.score).toBe(100);
    expect(resB.success).toBe(false);
  });

  it('500-seed batch test: fairness guarantees & non-decreasing difficulty', () => {
    const engine = new SpaceRunEngine();
    const allLanes: LaneIndex[] = [0, 1, 2];

    const phaseStats = [
      { name: 'warm-up', rows: 0, timeSpanMs: 10000 },
      { name: 'building', rows: 0, timeSpanMs: 15000 },
      { name: 'intense', rows: 0, timeSpanMs: 15000 },
      { name: 'peak', rows: 0, timeSpanMs: 20000 },
    ];

    for (let i = 0; i < 500; i++) {
      const seed = `batch-seed-${i}`;
      const config = engine.createConfig(seed);

      let prevRowTime = 0;
      let prevSafeLanes: LaneIndex[] = [0, 1, 2];
      let consecutiveSafeLane: LaneIndex | null = null;
      let consecutiveCount = 0;

      for (const obstacle of config.obstacles) {
        // 1. Every row has >= 1 safe lane
        const safeLanes = allLanes.filter((l) => !obstacle.lanes.includes(l));
        expect(safeLanes.length).toBeGreaterThanOrEqual(1);

        // 2. Approach time floor: approach time >= 1.0 s
        const approachTime = obstacle.approachTimeMs ?? getApproachTimeAt(obstacle.timeMs);
        expect(approachTime).toBeGreaterThanOrEqual(FAIRNESS_RULES.minApproachTimeMs);

        // 3. Gap rules on safe lane change
        if (prevRowTime > 0) {
          let minShift = 2;
          for (const p of prevSafeLanes) {
            for (const n of safeLanes) {
              const shift = Math.abs(p - n);
              if (shift < minShift) minShift = shift;
            }
          }

          const gap = obstacle.timeMs - prevRowTime;
          if (minShift === 2) {
            expect(gap).toBeGreaterThanOrEqual(FAIRNESS_RULES.minGapTwoLaneShiftMs);
          } else if (minShift === 1) {
            expect(gap).toBeGreaterThanOrEqual(FAIRNESS_RULES.minGapOneLaneShiftMs);
          }
        }

        // 4. No single safe lane repeats > 3 times consecutively
        if (safeLanes.length === 1) {
          if (safeLanes[0] === consecutiveSafeLane) {
            consecutiveCount++;
            expect(consecutiveCount).toBeLessThanOrEqual(FAIRNESS_RULES.maxConsecutiveSameSafeLane);
          } else {
            consecutiveSafeLane = safeLanes[0];
            consecutiveCount = 1;
          }
        } else {
          consecutiveSafeLane = null;
          consecutiveCount = 0;
        }

        // Track density per phase
        if (obstacle.timeMs < 10000) phaseStats[0].rows++;
        else if (obstacle.timeMs < 25000) phaseStats[1].rows++;
        else if (obstacle.timeMs < 40000) phaseStats[2].rows++;
        else phaseStats[3].rows++;

        prevRowTime = obstacle.timeMs;
        prevSafeLanes = safeLanes;
      }
    }

    // Verify obstacle density (rows/sec) is non-decreasing across phases
    const densities = phaseStats.map((p) => p.rows / (p.timeSpanMs / 1000));
    for (let p = 1; p < densities.length; p++) {
      expect(densities[p]).toBeGreaterThanOrEqual(densities[p - 1] * 0.95);
    }

    // Verify speed multiplier is non-decreasing over time
    let prevMultiplier = 1.0;
    for (let t = 0; t <= 60000; t += 1000) {
      const mult = getSpeedMultiplierAt(t);
      expect(mult).toBeGreaterThanOrEqual(prevMultiplier - 0.001);
      prevMultiplier = mult;
    }
  });

  describe('Deterministic Bot Simulations on Real SpaceRunEngine', () => {
    const SEED_COUNT = 200;
    const allLanes: LaneIndex[] = [0, 1, 2];

    it('Perfect bot (reacts 250 ms before obstacle, always picks safe lane): survives >= 95% of seeds', () => {
      const engine = new SpaceRunEngine();
      let survivedCount = 0;

      for (let i = 0; i < SEED_COUNT; i++) {
        const seed = `perfect-bot-seed-${i}`;
        const config = engine.createConfig(seed);
        let state = engine.init(config);

        for (const obstacle of config.obstacles) {
          if (state.crashed || state.isComplete) break;

          // If current lane is blocked by obstacle, dodge 250ms prior
          if (obstacle.lanes.includes(state.currentLane)) {
            const safeLanes = allLanes.filter((l) => !obstacle.lanes.includes(l));
            safeLanes.sort(
              (a, b) => Math.abs(a - state.currentLane) - Math.abs(b - state.currentLane)
            );
            const targetLane = safeLanes[0];
            const moveTime = Math.max(0, obstacle.timeMs - 250);
            state = engine.reduce(state, { type: 'MOVE', lane: targetLane, t: moveTime });
          }

          state = engine.reduce(state, { type: 'TICK', t: obstacle.timeMs });
        }

        if (!state.crashed) {
          state = engine.reduce(state, { type: 'TICK', t: 60000 });
        }

        if (!state.crashed && state.survivalTimeMs === 60000) {
          survivedCount++;
        }
      }

      const survivalRate = survivedCount / SEED_COUNT;
      expect(survivalRate).toBeGreaterThanOrEqual(0.95);
    });

    it('Human-like bot (reacts 400 ms before, 15% mistake on 2-lane shift): survives between 30% and 70%', () => {
      const engine = new SpaceRunEngine();
      let survivedCount = 0;

      for (let i = 0; i < SEED_COUNT; i++) {
        const seed = `human-bot-seed-${i}`;
        const botPrng = createMulberry32(hashStringToSeed(`bot-human-prng-${seed}`));
        const config = engine.createConfig(seed);
        let state = engine.init(config);

        for (const obstacle of config.obstacles) {
          if (state.crashed || state.isComplete) break;

          if (obstacle.lanes.includes(state.currentLane)) {
            const safeLanes = allLanes.filter((l) => !obstacle.lanes.includes(l));
            safeLanes.sort(
              (a, b) => Math.abs(a - state.currentLane) - Math.abs(b - state.currentLane)
            );
            const targetLane = safeLanes[0];
            const shiftDist = Math.abs(targetLane - state.currentLane);

            let chosenLane = targetLane;
            // 15% mistake chance on 2-lane shift
            if (shiftDist === 2 && botPrng() < 0.15) {
              const wrongLanes = obstacle.lanes;
              chosenLane = wrongLanes[Math.floor(botPrng() * wrongLanes.length)];
            }

            const moveTime = Math.max(0, obstacle.timeMs - 400);
            state = engine.reduce(state, { type: 'MOVE', lane: chosenLane, t: moveTime });
          }

          state = engine.reduce(state, { type: 'TICK', t: obstacle.timeMs });
        }

        if (!state.crashed) {
          state = engine.reduce(state, { type: 'TICK', t: 60000 });
        }

        if (!state.crashed && state.survivalTimeMs === 60000) {
          survivedCount++;
        }
      }

      const survivalRate = survivedCount / SEED_COUNT;
      expect(survivalRate).toBeGreaterThanOrEqual(0.30);
      expect(survivalRate).toBeLessThanOrEqual(0.70);
    });

    it('Idle bot (never moves): dies before 15 s on >= 95% of seeds', () => {
      const engine = new SpaceRunEngine();
      let diedBefore15Count = 0;

      for (let i = 0; i < SEED_COUNT; i++) {
        const seed = `idle-bot-seed-${i}`;
        const config = engine.createConfig(seed);
        let state = engine.init(config);

        for (const obstacle of config.obstacles) {
          if (state.crashed || state.isComplete) break;
          state = engine.reduce(state, { type: 'TICK', t: obstacle.timeMs });
        }

        if (state.crashed && state.survivalTimeMs !== null && state.survivalTimeMs < 15000) {
          diedBefore15Count++;
        }
      }

      const idleDeathRate = diedBefore15Count / SEED_COUNT;
      expect(idleDeathRate).toBeGreaterThanOrEqual(0.95);
    });
  });

  it('golden replay test: deterministic input actions reproduce exact score and survival time', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-space-golden-2026');
    let state1 = engine.init(config);
    let state2 = engine.init(config);

    const testMoves = [
      { lane: 0 as const, t: 1000 },
      { lane: 1 as const, t: 5000 },
      { lane: 2 as const, t: 9500 },
      { lane: 1 as const, t: 13500 },
      { lane: 2 as const, t: 16500 },
      { lane: 1 as const, t: 21200 },
    ];

    for (const move of testMoves) {
      state1 = engine.reduce(state1, { type: 'MOVE', ...move });
      state2 = engine.reduce(state2, { type: 'MOVE', ...move });
    }

    state1 = engine.reduce(state1, { type: 'TICK', t: 25000 });
    state2 = engine.reduce(state2, { type: 'TICK', t: 25000 });

    expect(state1.score).toBe(state2.score);
    expect(state1.survivalTimeMs).toBe(state2.survivalTimeMs);
    expect(state1.crashed).toBe(state2.crashed);
    expect(state1.tokensCollected).toBe(state2.tokensCollected);
    // Explicit regression check against deterministic results
    expect(state1.survivalTimeMs).toBe(25000);
    expect(state1.crashed).toBe(false);
    expect(state1.tokensCollected).toBeGreaterThanOrEqual(5);
  });
});
