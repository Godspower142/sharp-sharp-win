import { describe, it, expect } from 'vitest';
import { SweetMatchEngine, sweetMatchEngine, traceMove } from './index';
import { SweetMatchAction, GridPos } from './types';

describe('SweetMatchEngine Unit Tests', () => {
  it('generates identical initial grid from identical seed', () => {
    const config1 = sweetMatchEngine.createConfig('seed-sweet-12345');
    const config2 = sweetMatchEngine.createConfig('seed-sweet-12345');

    const state1 = sweetMatchEngine.init(config1);
    const state2 = sweetMatchEngine.init(config2);

    expect(state1.grid).toEqual(state2.grid);
    expect(state1.grid.length).toBe(7);
    expect(state1.grid[0].length).toBe(7);
  });

  it('guarantees initial board has zero matches and at least one valid move', () => {
    const engine = new SweetMatchEngine();
    const config = engine.createConfig('seed-playable-check');
    const state = engine.init(config);

    // Assert zero initial 3-matches
    const initialMatches = engine.findMatches(state.grid);
    expect(initialMatches.length).toBe(0);

    // Assert board has at least one valid swap move
    const hasMove = engine.hasAvailableMove(state.grid);
    expect(hasMove).toBe(true);
  });

  it('awards +10 per candy on valid swap', () => {
    const engine = new SweetMatchEngine();
    const config = engine.createConfig('test-swap-scoring');
    let state = engine.init(config);

    // Inject known match setup: (0,0) and (0,1) are lollipop, (1,2) is lollipop
    // Swapping (0,2) with (1,2) aligns 3 lollipops at (0,0), (0,1), (0,2)
    state.grid[0][0] = 'lollipop';
    state.grid[0][1] = 'lollipop';
    state.grid[0][2] = 'chocolate';
    state.grid[1][2] = 'lollipop';

    state = engine.reduce(state, {
      type: 'SWAP',
      from: { r: 0, c: 2 },
      to: { r: 1, c: 2 },
      t: 3500,
    });

    expect(state.movesMade).toBe(1);
    expect(state.score).toBeGreaterThanOrEqual(30); // 3 candies * 10
    expect(state.history[0].isValid).toBe(true);
  });

  it('awards +20 bonus for match group of 4 or more candies', () => {
    const engine = new SweetMatchEngine();
    const config = engine.createConfig('test-bonus-4plus');
    let state = engine.init(config);

    // Inject 4-match: (0,0), (0,1), (0,2) are gummy_bear, (1,3) is gummy_bear
    // Swapping (0,3) with (1,3) creates 4 in a row
    state.grid[0][0] = 'gummy_bear';
    state.grid[0][1] = 'gummy_bear';
    state.grid[0][2] = 'gummy_bear';
    state.grid[0][3] = 'chocolate';
    state.grid[1][3] = 'gummy_bear';

    state = engine.reduce(state, {
      type: 'SWAP',
      from: { r: 0, c: 3 },
      to: { r: 1, c: 3 },
      t: 5000,
    });

    // 4 candies * 10 = 40, plus +20 group bonus = 60 minimum (excluding any cascade)
    expect(state.score).toBeGreaterThanOrEqual(60);
  });

  it('rejects invalid swap (no match) and does not increase score or moves', () => {
    const engine = new SweetMatchEngine();
    const config = engine.createConfig('test-invalid-swap');
    let state = engine.init(config);

    // Find an adjacent pair on the pristine board that does not form any match
    let invalidPair: { from: { r: number; c: number }; to: { r: number; c: number } } | null = null;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 6; c++) {
        const testGrid = state.grid.map((row) => [...row]);
        const tmp = testGrid[r][c];
        testGrid[r][c] = testGrid[r][c + 1];
        testGrid[r][c + 1] = tmp;
        if (engine.findMatches(testGrid).length === 0) {
          invalidPair = { from: { r, c }, to: { r, c: c + 1 } };
          break;
        }
      }
      if (invalidPair) break;
    }

    expect(invalidPair).not.toBeNull();
    const previousScore = state.score;
    state = engine.reduce(state, {
      type: 'SWAP',
      from: invalidPair!.from,
      to: invalidPair!.to,
      t: 2000,
    });

    expect(state.score).toBe(previousScore);
    expect(state.movesMade).toBe(0);
    expect(state.history.length).toBe(1);
    expect(state.history[0].isValid).toBe(false);
  });

  it('golden replay test: deterministic input actions reproduce exact score and state', () => {
    const engine = new SweetMatchEngine();
    const goldenSeed = 'golden-replay-sweet-match-v1';

    const runReplay = () => {
      const config = engine.createConfig(goldenSeed);
      let state = engine.init(config);

      // Force a known repeatable state
      state.grid[0][0] = 'lollipop';
      state.grid[0][1] = 'lollipop';
      state.grid[0][2] = 'chocolate';
      state.grid[1][2] = 'lollipop';

      const actions: SweetMatchAction[] = [
        { type: 'SWAP', from: { r: 0, c: 2 }, to: { r: 1, c: 2 }, t: 2500 },
        { type: 'FINISH', t: 15000 },
      ];

      for (const action of actions) {
        state = engine.reduce(state, action);
      }

      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.score).toBe(run2.score);
    expect(run1.movesMade).toBe(run2.movesMade);
    expect(run1.grid).toEqual(run2.grid);
    expect(run1.isComplete).toBe(true);

    const result = engine.result(run1);
    expect(engine.id).toBe('sweet-match');
    expect(engine.rulesVersion).toBe('sweet-match-v1.0');
    expect(result.score).toBe(run1.score);
  });

  it('event trace: traceMove final board and total points exactly equal engine.reduce over 500 seeded moves', () => {
    const engine = new SweetMatchEngine();

    for (let i = 0; i < 500; i++) {
      const config = engine.createConfig(`seeded-trace-parity-${i}`);
      const state = engine.init(config);

      // Find the first valid move on this board
      let validMove: { from: GridPos; to: GridPos } | null = null;
      const rows = config.gridRows;
      const cols = config.gridCols;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c + 1 < cols) {
            const testGrid = state.grid.map((row) => [...row]);
            testGrid[r][c] = state.grid[r][c + 1];
            testGrid[r][c + 1] = state.grid[r][c];
            if (engine.findMatches(testGrid).length > 0) {
              validMove = { from: { r, c }, to: { r, c: c + 1 } };
              break;
            }
          }
          if (r + 1 < rows) {
            const testGrid = state.grid.map((row) => [...row]);
            testGrid[r][c] = state.grid[r + 1][c];
            testGrid[r + 1][c] = state.grid[r][c];
            if (engine.findMatches(testGrid).length > 0) {
              validMove = { from: { r, c }, to: { r: r + 1, c } };
              break;
            }
          }
        }
        if (validMove) break;
      }

      expect(validMove).not.toBeNull();
      const move = validMove!;

      // 1. Engine reduction
      const reduced = engine.reduce(state, {
        type: 'SWAP',
        from: move.from,
        to: move.to,
        t: 2000,
      });

      // 2. Pure traceMove
      const trace = traceMove(
        state.grid,
        move.from,
        move.to,
        config.seed,
        1,
        config
      );

      expect(trace.isValid).toBe(true);
      expect(trace.totalPoints).toBe(reduced.score - state.score);
      expect(trace.finalGrid).toEqual(reduced.grid);
      expect(trace.steps.length).toBe(reduced.history[0].cascades.length);

      // Verify trace step contents
      for (let s = 0; s < trace.steps.length; s++) {
        const step = trace.steps[s];
        expect(step.step).toBe(s + 1);
        expect(step.matches.length).toBeGreaterThanOrEqual(1);
        expect(step.removals.length).toBeGreaterThanOrEqual(3);
        expect(step.refills.length).toBe(step.removals.length);
      }
    }
  });
});
