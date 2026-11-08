import { describe, it, expect } from 'vitest';
import { SpaceRunEngine, spaceRunEngine } from './index';

describe('SpaceRunEngine Unit Tests', () => {
  it('generates identical 60s course deterministically from the same seed', () => {
    const config1 = spaceRunEngine.createConfig('seed-space-12345');
    const config2 = spaceRunEngine.createConfig('seed-space-12345');

    expect(config1.obstacles.length).toBeGreaterThan(15);
    expect(config1.tokens.length).toBeGreaterThan(10);
    expect(config1.obstacles).toEqual(config2.obstacles);
    expect(config1.tokens).toEqual(config2.tokens);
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

  it('golden replay test: deterministic input actions reproduce exact score and survival time', () => {
    const engine = new SpaceRunEngine();
    const config = engine.createConfig('seed-space-golden-2026');
    let state1 = engine.init(config);
    let state2 = engine.init(config);

    const testMoves = [
      { lane: 0 as const, t: 3000 },
      { lane: 2 as const, t: 8000 },
      { lane: 1 as const, t: 15000 },
      { lane: 0 as const, t: 22000 },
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
  });
});
