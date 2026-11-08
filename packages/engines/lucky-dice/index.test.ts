import { describe, it, expect } from 'vitest';
import { LuckyDiceEngine, luckyDiceEngine } from './index';
import { LuckyDiceAction } from './types';

describe('LuckyDiceEngine Unit Tests', () => {
  it('generates identical roll results from identical seed', () => {
    const config1 = luckyDiceEngine.createConfig('seed-dice-123');
    const config2 = luckyDiceEngine.createConfig('seed-dice-123');

    let state1 = luckyDiceEngine.init(config1);
    let state2 = luckyDiceEngine.init(config2);

    state1 = luckyDiceEngine.reduce(state1, { type: 'ROLL', t: 1000 });
    state2 = luckyDiceEngine.reduce(state2, { type: 'ROLL', t: 1000 });

    expect(state1.lastDice).toEqual(state2.lastDice);
    expect(state1.score).toBe(state2.score);
    expect(state1.charms).toEqual(state2.charms);
  });

  it('completes after 3 rolls and tracks charms and score', () => {
    const engine = new LuckyDiceEngine();
    const config = engine.createConfig('test-dice-rolls');
    let state = engine.init(config);

    expect(state.rollsRemaining).toBe(3);

    state = engine.reduce(state, { type: 'ROLL', t: 1000 });
    expect(state.rollsUsed).toBe(1);
    expect(state.rollsRemaining).toBe(2);

    state = engine.reduce(state, { type: 'ROLL', t: 2000 });
    expect(state.rollsUsed).toBe(2);
    expect(state.rollsRemaining).toBe(1);

    state = engine.reduce(state, { type: 'ROLL', t: 3000 });
    expect(state.rollsUsed).toBe(3);
    expect(state.rollsRemaining).toBe(0);
    expect(state.isComplete).toBe(true);

    const res = engine.result(state);
    expect(res.score).toBe(state.score);
    expect(res.success).toBe(true);
    expect(res.tiebreak.rollsUsed).toBe(3);
  });

  it('golden replay test: deterministic actions match expected outcome', () => {
    const engine = new LuckyDiceEngine();
    const config = engine.createConfig('golden-dice-seed');

    const runReplay = () => {
      let state = engine.init(config);
      const actions: LuckyDiceAction[] = [
        { type: 'ROLL', t: 1000 },
        { type: 'ROLL', t: 2500 },
        { type: 'ROLL', t: 4000 },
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
    expect(run1.lastDice).toEqual(run2.lastDice);
  });
});

