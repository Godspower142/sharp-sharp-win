import { describe, it, expect } from 'vitest';
import { SpinAndWinEngine, spinAndWinEngine } from './index';
import { SpinAndWinAction } from './types';

describe('SpinAndWinEngine Unit Tests', () => {
  it('generates identical spin sequence from identical seed', () => {
    const config1 = spinAndWinEngine.createConfig('seed-spin-123');
    const config2 = spinAndWinEngine.createConfig('seed-spin-123');

    let state1 = spinAndWinEngine.init(config1);
    let state2 = spinAndWinEngine.init(config2);

    state1 = spinAndWinEngine.reduce(state1, { type: 'SPIN', t: 1000 });
    state2 = spinAndWinEngine.reduce(state2, { type: 'SPIN', t: 1000 });

    expect(state1.lastSliceIndex).toBe(state2.lastSliceIndex);
    expect(state1.score).toBe(state2.score);
    expect(state1.badgesCollected).toEqual(state2.badgesCollected);
  });

  it('completes after 3 spins and sums virtual points and badges', () => {
    const engine = new SpinAndWinEngine();
    const config = engine.createConfig('test-3-spins');
    let state = engine.init(config);

    expect(state.spinsRemaining).toBe(3);

    state = engine.reduce(state, { type: 'SPIN', t: 1000 });
    expect(state.spinsUsed).toBe(1);
    expect(state.spinsRemaining).toBe(2);

    state = engine.reduce(state, { type: 'SPIN', t: 2000 });
    expect(state.spinsUsed).toBe(2);
    expect(state.spinsRemaining).toBe(1);

    state = engine.reduce(state, { type: 'SPIN', t: 3000 });
    expect(state.spinsUsed).toBe(3);
    expect(state.spinsRemaining).toBe(0);
    expect(state.isComplete).toBe(true);

    const res = engine.result(state);
    expect(res.score).toBe(state.score);
    expect(res.success).toBe(true);
    expect(res.tiebreak.spinsUsed).toBe(3);
    expect(res.tiebreak.badgesCount).toBe(3);
  });

  it('golden replay test: deterministic action history yields exact same result', () => {
    const engine = new SpinAndWinEngine();
    const config = engine.createConfig('golden-spin-seed');

    const runReplay = () => {
      let state = engine.init(config);
      const actions: SpinAndWinAction[] = [
        { type: 'SPIN', t: 1000 },
        { type: 'SPIN', t: 2500 },
        { type: 'SPIN', t: 4000 },
      ];
      for (const a of actions) {
        state = engine.reduce(state, a);
      }
      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.score).toBe(run2.score);
    expect(run1.history).toEqual(run2.history);
    expect(run1.badgesCollected).toEqual(run2.badgesCollected);
  });
});

