import { describe, it, expect } from 'vitest';
import { TargetHitEngine, targetHitEngine } from './index';

describe('TargetHitEngine Unit Tests', () => {
  it('generates exactly 20 targets deterministically from the same seed', () => {
    const config1 = targetHitEngine.createConfig('seed-target-12345');
    const config2 = targetHitEngine.createConfig('seed-target-12345');

    expect(config1.targets.length).toBe(20);
    expect(config2.targets.length).toBe(20);
    expect(config1.targets).toEqual(config2.targets);
  });

  it('registers a hit (+50 pts) when tap is within active target radius', () => {
    const engine = new TargetHitEngine();
    const config = engine.createConfig('seed-hit-test');
    let state = engine.init(config);

    const target1 = config.targets[0];
    const tapTime = target1.spawnTimeMs + 500; // active window
    const pos = engine.getTargetPosition(target1, tapTime);

    expect(pos.isActive).toBe(true);

    // Tap right on target center
    state = engine.reduce(state, {
      type: 'TAP',
      x: pos.x,
      y: pos.y,
      t: tapTime,
    });

    expect(state.hits).toBe(1);
    expect(state.score).toBe(50);
    expect(state.hitTargetIds).toContain(target1.id);
  });

  it('registers a miss (-10 pts) when tap is far from any target', () => {
    const engine = new TargetHitEngine();
    const config = engine.createConfig('seed-miss-test');
    let state = engine.init(config);

    // Tap far in corner at 1000ms where no target is located
    state = engine.reduce(state, {
      type: 'TAP',
      x: 0.01,
      y: 0.01,
      t: 1000,
    });

    expect(state.misses).toBe(1);
    expect(state.hits).toBe(0);
    expect(state.score).toBe(0); // Score floored at 0
  });

  it('verifies success condition requires at least 15 of 20 hits', () => {
    const engine = new TargetHitEngine();
    const config = engine.createConfig('seed-success-test');
    let state = engine.init(config);

    // Simulate 14 hits out of 20
    for (let i = 0; i < 14; i++) {
      const target = config.targets[i];
      const t = target.spawnTimeMs + 200;
      const pos = engine.getTargetPosition(target, t);
      state = engine.reduce(state, { type: 'TAP', x: pos.x, y: pos.y, t });
    }

    expect(state.hits).toBe(14);
    let result = engine.result(state);
    expect(result.success).toBe(false);

    // Add 15th hit
    const target15 = config.targets[14];
    const t15 = target15.spawnTimeMs + 200;
    const pos15 = engine.getTargetPosition(target15, t15);
    state = engine.reduce(state, { type: 'TAP', x: pos15.x, y: pos15.y, t: t15 });

    expect(state.hits).toBe(15);
    result = engine.result(state);
    expect(result.success).toBe(true);
  });

  it('golden replay test: deterministic tap replay reproduces exact verified score and accuracy', () => {
    const engine = new TargetHitEngine();
    const config = engine.createConfig('seed-target-golden-2026');
    let state = engine.init(config);

    // 16 hits, 2 misses
    for (let i = 0; i < 16; i++) {
      const target = config.targets[i];
      const t = target.spawnTimeMs + 300;
      const pos = engine.getTargetPosition(target, t);
      state = engine.reduce(state, { type: 'TAP', x: pos.x, y: pos.y, t });
    }

    // 2 intentional misses
    state = engine.reduce(state, { type: 'TAP', x: 0.01, y: 0.01, t: 40000 });
    state = engine.reduce(state, { type: 'TAP', x: 0.02, y: 0.02, t: 41000 });

    // 16 hits * 50 = 800 - (2 * 10) = 780
    expect(state.score).toBe(780);
    expect(state.hits).toBe(16);
    expect(state.misses).toBe(2);

    const result = engine.result(state);
    expect(result.score).toBe(780);
    expect(result.success).toBe(true);
    expect(result.tiebreak.hits).toBe(16);
    // Accuracy = 16 / 18 = 88.88% -> 89%
    expect(result.tiebreak.accuracyPct).toBe(89);
  });
});

