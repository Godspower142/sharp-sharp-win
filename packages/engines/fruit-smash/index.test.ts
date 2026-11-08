import { describe, it, expect } from 'vitest';
import { FruitSmashEngine, fruitSmashEngine } from './index';
import { FruitSmashAction } from './types';

describe('FruitSmashEngine Unit Tests', () => {
  it('generates identical initial grid from identical seed', () => {
    const config1 = fruitSmashEngine.createConfig('seed-fruit-123');
    const config2 = fruitSmashEngine.createConfig('seed-fruit-123');

    const state1 = fruitSmashEngine.init(config1);
    const state2 = fruitSmashEngine.init(config2);

    expect(state1.grid).toEqual(state2.grid);
    expect(state1.grid.length).toBe(7);
    expect(state1.grid[0].length).toBe(7);
  });

  it('awards 15 points per fruit when tapping a group of 2 or more', () => {
    const engine = new FruitSmashEngine();
    const config = engine.createConfig('test-tap-score');
    let state = engine.init(config);

    // Setup 3 adjacent watermelons
    state.grid[0][0] = 'watermelon';
    state.grid[0][1] = 'watermelon';
    state.grid[1][0] = 'watermelon';
    state.grid[1][1] = 'orange'; // isolate
    state.grid[0][2] = 'orange';
    state.grid[2][0] = 'orange';

    state = engine.reduce(state, {
      type: 'TAP',
      r: 0,
      c: 0,
      t: 1500,
    });

    expect(state.tapsMade).toBe(1);
    expect(state.score).toBe(45); // 3 * 15
    expect(state.history[0].isValid).toBe(true);
    expect(state.history[0].clearedCount).toBe(3);
  });

  it('awards +50 bonus when clearing 5 or more together', () => {
    const engine = new FruitSmashEngine();
    const config = engine.createConfig('test-five-plus-bonus');
    let state = engine.init(config);

    // Setup 5 connected strawberries
    state.grid[0][0] = 'strawberry';
    state.grid[0][1] = 'strawberry';
    state.grid[0][2] = 'strawberry';
    state.grid[0][3] = 'strawberry';
    state.grid[0][4] = 'strawberry';
    state.grid[0][5] = 'grape';

    // Isolate below
    for (let c = 0; c < 5; c++) {
      state.grid[1][c] = 'grape';
    }

    state = engine.reduce(state, {
      type: 'TAP',
      r: 0,
      c: 2,
      t: 2000,
    });

    // 5 * 15 = 75, plus 50 bonus = 125
    expect(state.score).toBe(125);
    expect(state.history[0].bonusEarned).toBe(50);
  });

  it('rejects tapping single isolated fruit (group < 2)', () => {
    const engine = new FruitSmashEngine();
    const config = engine.createConfig('test-isolated-tap');
    let state = engine.init(config);

    // Isolate a banana
    state.grid[2][2] = 'banana';
    state.grid[1][2] = 'grape';
    state.grid[3][2] = 'grape';
    state.grid[2][1] = 'grape';
    state.grid[2][3] = 'grape';

    state = engine.reduce(state, {
      type: 'TAP',
      r: 2,
      c: 2,
      t: 1000,
    });

    expect(state.score).toBe(0);
    expect(state.tapsMade).toBe(0);
    expect(state.history[0].isValid).toBe(false);
  });

  it('golden replay test: deterministic input actions reproduce exact score and state', () => {
    const engine = new FruitSmashEngine();
    const goldenSeed = 'golden-replay-fruit-smash-seed';

    const runReplay = () => {
      const config = engine.createConfig(goldenSeed);
      let state = engine.init(config);

      state.grid[0][0] = 'watermelon';
      state.grid[0][1] = 'watermelon';
      state.grid[1][0] = 'watermelon';

      const actions: FruitSmashAction[] = [
        { type: 'TAP', r: 0, c: 0, t: 3000 },
        { type: 'FINISH', t: 10000 },
      ];

      for (const action of actions) {
        state = engine.reduce(state, action);
      }

      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.score).toBe(run2.score);
    expect(run1.grid).toEqual(run2.grid);
    expect(run1.isComplete).toBe(true);

    const res = engine.result(run1);
    expect(res.score).toBe(run1.score);
    expect(engine.id).toBe('fruit-smash');
  });
});
