import { describe, it, expect } from 'vitest';
import { GemMatchEngine, gemMatchEngine, traceMove, GemType } from './index';

describe('GemMatchEngine Unit Tests', () => {
  it('generates identical initial grid deterministically from the same seed', () => {
    const config1 = gemMatchEngine.createConfig('seed-gem-12345');
    const config2 = gemMatchEngine.createConfig('seed-gem-12345');

    const state1 = gemMatchEngine.init(config1);
    const state2 = gemMatchEngine.init(config2);

    expect(state1.grid).toEqual(state2.grid);
    expect(state1.movesRemaining).toBe(30);
    expect(state1.score).toBe(0);
  });

  it('initial board has no pre-existing 3-in-a-row matches and has at least one valid move', () => {
    const config = gemMatchEngine.createConfig('seed-verify-playable');
    const state = gemMatchEngine.init(config);

    const matches = gemMatchEngine.findMatches(state.grid);
    expect(matches.length).toBe(0);

    const hasMove = gemMatchEngine.hasAvailableMove(state.grid);
    expect(hasMove).toBe(true);
  });

  it('invalid swap does not consume a move and leaves score at 0', () => {
    const config = gemMatchEngine.createConfig('seed-invalid-swap');
    const state = gemMatchEngine.init(config);

    // Force swap between two cells that do NOT make a match
    // Find two adjacent cells that don't match
    let invalidSwapFound = false;
    let nextState = state;

    for (let r = 0; r < 7 && !invalidSwapFound; r++) {
      for (let c = 0; c < 6 && !invalidSwapFound; c++) {
        const from = { r, c };
        const to = { r, c: c + 1 };
        // Check if swapping creates a match
        const testGrid = state.grid.map((row) => [...row]);
        const temp = testGrid[from.r][from.c];
        testGrid[from.r][from.c] = testGrid[to.r][to.c];
        testGrid[to.r][to.c] = temp;
        if (gemMatchEngine.findMatches(testGrid).length === 0) {
          invalidSwapFound = true;
          nextState = gemMatchEngine.reduce(state, {
            type: 'SWAP',
            from,
            to,
            t: 1000,
          });
        }
      }
    }

    expect(invalidSwapFound).toBe(true);
    expect(nextState.movesUsed).toBe(0);
    expect(nextState.movesRemaining).toBe(30);
    expect(nextState.score).toBe(0);
    expect(nextState.history[0].isValid).toBe(false);
  });

  it('valid swap consumes 1 move, clears gems, and awards 10 pts per gem', () => {
    const engine = new GemMatchEngine();
    const config = engine.createConfig('seed-valid-swap');
    let state = engine.init(config);

    // Setup an exact grid with a known guaranteed 3-gem match on swap
    state.grid[0][0] = 'ruby';
    state.grid[0][1] = 'ruby';
    state.grid[0][2] = 'emerald';
    state.grid[1][2] = 'ruby'; // swapping (0,2) with (1,2) creates 3 rubies horizontally

    state = engine.reduce(state, {
      type: 'SWAP',
      from: { r: 0, c: 2 },
      to: { r: 1, c: 2 },
      t: 1500,
    });

    expect(state.movesUsed).toBe(1);
    expect(state.movesRemaining).toBe(29);
    // At least 3 rubies cleared: 3 * 10 = 30 points (plus any cascades)
    expect(state.score).toBeGreaterThanOrEqual(30);
    expect(state.history[0].isValid).toBe(true);
  });

  it('awards +50 bonus for match groups of 4 or more', () => {
    const engine = new GemMatchEngine();
    const config = engine.createConfig('seed-group-4');
    let state = engine.init(config);

    // Setup a 4-gem horizontal match
    state.grid[0][0] = 'sapphire';
    state.grid[0][1] = 'sapphire';
    state.grid[0][2] = 'sapphire';
    state.grid[0][3] = 'emerald';
    state.grid[1][3] = 'sapphire'; // swap (0,3) with (1,3) makes 4 sapphires in row 0

    state = engine.reduce(state, {
      type: 'SWAP',
      from: { r: 0, c: 3 },
      to: { r: 1, c: 3 },
      t: 2000,
    });

    // 4 gems * 10 + 50 bonus = 90 pts (plus possible cascades)
    expect(state.score).toBeGreaterThanOrEqual(90);
  });

  it('awards +10 per unused move upon completing game after reaching target', () => {
    const engine = new GemMatchEngine();
    const config = engine.createConfig('seed-target-reach');
    const state = engine.init(config);

    // Simulate reaching 700 with 10 moves remaining
    state.score = 720;
    state.isTargetReached = true;
    state.targetReachedAtMove = 20;
    state.movesUsed = 20;
    state.movesRemaining = 10;

    // Finish early to claim unused move bonus
    const finishedState = engine.finishEarly(state);

    // 10 unused moves * 10 = 100 bonus -> total 820
    expect(finishedState.score).toBe(820);
    expect(finishedState.isComplete).toBe(true);

    const result = engine.result(finishedState);
    expect(result.success).toBe(true);
    expect(result.score).toBe(820);
    expect(result.tiebreak.movesUsed).toBe(20);
  });

  it('golden replay test: deterministic action sequence yields exact reproducible score', () => {
    const engine = new GemMatchEngine();
    const config = engine.createConfig('seed-golden-gem-2026');
    let state1 = engine.init(config);
    let state2 = engine.init(config);

    // Find first valid move on state1
    let firstValidMove: { from: { r: number; c: number }; to: { r: number; c: number } } | null = null;
    for (let r = 0; r < 7 && !firstValidMove; r++) {
      for (let c = 0; c < 6 && !firstValidMove; c++) {
        const testGrid = state1.grid.map((row) => [...row]);
        const temp = testGrid[r][c];
        testGrid[r][c] = testGrid[r][c + 1];
        testGrid[r][c + 1] = temp;
        if (engine.findMatches(testGrid).length > 0) {
          firstValidMove = { from: { r, c }, to: { r, c: c + 1 } };
        }
      }
    }

    expect(firstValidMove).not.toBeNull();
    if (!firstValidMove) return;

    state1 = engine.reduce(state1, { type: 'SWAP', ...firstValidMove, t: 1000 });
    state2 = engine.reduce(state2, { type: 'SWAP', ...firstValidMove, t: 1000 });

    expect(state1.score).toBe(state2.score);
    expect(state1.movesRemaining).toBe(state2.movesRemaining);
    expect(state1.grid).toEqual(state2.grid);
  });

  // ── Exact PRD & User Scoring Cases ──────────────────────────────────────────
  describe('Specific Scoring Cases', () => {
    it('awards exactly 30 points for an isolated 3-gem match', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('seed-exact-3');
      const state = engine.init(config);

      // Create a grid with exactly one 3-gem match and no cascading matches
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          state.grid[r][c] = ((r + c) % 2 === 0 ? 'ruby' : 'sapphire') as GemType;
        }
      }
      state.grid[0][0] = 'emerald';
      state.grid[0][1] = 'emerald';
      state.grid[0][2] = 'amethyst';
      state.grid[1][2] = 'emerald'; // swap (0,2) and (1,2) creates 3 emeralds

      const next = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 2 },
        to: { r: 1, c: 2 },
        t: 1000,
      });

      // 3 gems * 10 = 30 points on first cascade step
      expect(next.history[0].cascades[0].pointsEarned).toBe(30);
    });

    it('awards exactly 90 points for an isolated 4-gem match (40 + 50 bonus)', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('seed-exact-4');
      const state = engine.init(config);

      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          state.grid[r][c] = ((r + c) % 2 === 0 ? 'ruby' : 'sapphire') as GemType;
        }
      }
      state.grid[0][0] = 'topaz';
      state.grid[0][1] = 'topaz';
      state.grid[0][2] = 'topaz';
      state.grid[0][3] = 'diamond';
      state.grid[1][3] = 'topaz'; // swap (0,3) and (1,3) creates 4 topaz

      const next = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 3 },
        to: { r: 1, c: 3 },
        t: 1000,
      });

      // 4 gems * 10 + 50 = 90 points on first cascade step
      expect(next.history[0].cascades[0].pointsEarned).toBe(90);
    });

    it('awards exactly +50 for 5 unused moves once the 700-point target is met', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('seed-target-5-unused');
      const state = engine.init(config);

      state.score = 700;
      state.isTargetReached = true;
      state.targetReachedAtMove = 25;
      state.movesUsed = 25;
      state.movesRemaining = 5;

      const finished = engine.finishEarly(state);
      // 5 unused moves * 10 pts/move = +50 pts bonus -> total 750
      expect(finished.score).toBe(750);
      expect(finished.unusedMoveBonusAwarded).toBe(true);
      expect(finished.isComplete).toBe(true);
    });
  });

  // ── 500 Seeded Moves Parity Test ───────────────────────────────────────────
  it('event trace: traceMove final board and total points exactly equal engine.reduce over 500 seeded moves', () => {
    const engine = new GemMatchEngine();
    let verifiedMoveCount = 0;
    let seedCounter = 1;

    while (verifiedMoveCount < 500) {
      const seed = `gem-parity-seed-${seedCounter++}`;
      const config = engine.createConfig(seed);
      let state = engine.init(config);

      // Try moves on this board until complete or exhausted
      while (!state.isComplete && state.movesRemaining > 0 && verifiedMoveCount < 500) {
        // Find a valid move
        let move: { from: { r: number; c: number }; to: { r: number; c: number } } | null = null;
        for (let r = 0; r < 7 && !move; r++) {
          for (let c = 0; c < 7 && !move; c++) {
            if (c + 1 < 7) {
              const testGrid = state.grid.map((row) => [...row]);
              const temp = testGrid[r][c];
              testGrid[r][c] = testGrid[r][c + 1];
              testGrid[r][c + 1] = temp;
              if (engine.findMatches(testGrid).length > 0) {
                move = { from: { r, c }, to: { r, c: c + 1 } };
              }
            }
            if (!move && r + 1 < 7) {
              const testGrid = state.grid.map((row) => [...row]);
              const temp = testGrid[r][c];
              testGrid[r][c] = testGrid[r + 1][c];
              testGrid[r + 1][c] = temp;
              if (engine.findMatches(testGrid).length > 0) {
                move = { from: { r, c }, to: { r: r + 1, c } };
              }
            }
          }
        }

        if (!move) break; // Deadlock or no moves on this board, roll next seed

        // 1. Engine reduction
        const nextState = engine.reduce(state, {
          type: 'SWAP',
          from: move.from,
          to: move.to,
          t: 1000 + verifiedMoveCount,
        });

        // 2. Pure traceMove
        const trace = traceMove(
          state.grid,
          move.from,
          move.to,
          state.config.seed,
          state.movesUsed + 1,
          state.config
        );

        expect(trace.isValid).toBe(true);
        // Total points earned from this swap
        const engineMovePoints = nextState.history[nextState.history.length - 1].pointsEarned;
        expect(trace.totalPoints).toBe(engineMovePoints);

        // Final board grid must be 100% identical cell-for-cell
        expect(trace.finalGrid).toEqual(nextState.grid);

        state = nextState;
        verifiedMoveCount++;
      }
    }

    expect(verifiedMoveCount).toBeGreaterThanOrEqual(500);
  });
});
