import { describe, it, expect } from 'vitest';
import { BubbleShooterEngine, bubbleShooterEngine } from './index';
import { BubbleShooterAction } from './types';

describe('BubbleShooterEngine Unit Tests', () => {
  it('generates identical initial state from identical seed', () => {
    const config1 = bubbleShooterEngine.createConfig('seed-bubble-123');
    const config2 = bubbleShooterEngine.createConfig('seed-bubble-123');

    const state1 = bubbleShooterEngine.init(config1);
    const state2 = bubbleShooterEngine.init(config2);

    expect(state1.grid).toEqual(state2.grid);
    expect(state1.currentBubble).toBe(state2.currentBubble);
    expect(state1.nextBubble).toBe(state2.nextBubble);
    expect(state1.shotsRemaining).toBe(30);
  });

  it('pops a cluster of 3 matching bubbles (+20 pts each)', () => {
    const engine = new BubbleShooterEngine();
    const config = engine.createConfig('test-cluster-pop');
    let state = engine.init(config);

    // Clear column 0 for clean test
    for (let r = 0; r < config.gridRows; r++) {
      state.grid[r][0] = null;
    }
    // Place two red bubbles at top of col 0 and col 1
    state.grid[0][0] = 'red';
    state.grid[0][1] = 'red';
    state.currentBubble = 'red';

    // Shoot into col 0 -> lands at r=1, c=0 (adjacent to r=0,c=0 and r=0,c=1)
    state = engine.reduce(state, {
      type: 'SHOOT',
      col: 0,
      t: 1000,
    });

    expect(state.shotsUsed).toBe(1);
    expect(state.shotsRemaining).toBe(29);
    // Cluster of 3 red popped
    expect(state.score).toBe(60); // 3 * 20
    expect(state.history[0].poppedCount).toBe(3);
    expect(state.grid[0][0]).toBeNull();
    expect(state.grid[0][1]).toBeNull();
  });

  it('drops and pops disconnected floating bubbles', () => {
    const engine = new BubbleShooterEngine();
    const config = engine.createConfig('test-disconnected');
    let state = engine.init(config);

    // Clear all rows
    for (let r = 0; r < config.gridRows; r++) {
      for (let c = 0; c < config.gridCols; c++) {
        state.grid[r][c] = null;
      }
    }

    // Anchor at ceiling: row 0 cols 0 and 1 are red
    state.grid[0][0] = 'red';
    state.grid[0][1] = 'red';
    // Hanging yellow bubble under (0,0)
    state.grid[1][0] = 'yellow';
    // Keep an unrelated bubble elsewhere so board is not completely cleared
    state.grid[0][7] = 'blue';

    state.currentBubble = 'red';
    state = engine.reduce(state, {
      type: 'SHOOT',
      col: 2,
      t: 1200,
    });

    // (0,2) red lands at ceiling, connecting to (0,1) red and (0,0) red -> 3 reds pop!
    // (1,0) yellow is now completely detached from row 0 -> disconnected!
    expect(state.history[0].poppedCount).toBe(3);
    expect(state.history[0].disconnectedCount).toBe(1);
    expect(state.score).toBe((3 + 1) * 20); // 80 points
    expect(state.grid[1][0]).toBeNull();
    expect(state.grid[0][7]).toBe('blue');
  });

  it('awards +100 board clear bonus on full clear', () => {
    const engine = new BubbleShooterEngine();
    const config = engine.createConfig('test-clear');
    let state = engine.init(config);

    // Clear everything except 2 bubbles
    for (let r = 0; r < config.gridRows; r++) {
      for (let c = 0; c < config.gridCols; c++) {
        state.grid[r][c] = null;
      }
    }

    state.grid[0][0] = 'purple';
    state.grid[0][1] = 'purple';
    state.currentBubble = 'purple';

    state = engine.reduce(state, {
      type: 'SHOOT',
      col: 2,
      t: 1500,
    });

    // (0,2) purple + (0,0) purple + (0,1) purple = 3 purple popped
    // Board is now completely cleared!
    expect(state.isBoardCleared).toBe(true);
    expect(state.isComplete).toBe(true);
    expect(state.score).toBe(3 * 20 + 100); // 60 + 100 = 160
    const res = engine.result(state);
    expect(res.success).toBe(true);
    expect(res.score).toBe(160);
    expect(res.tiebreak.isBoardCleared).toBe(1);
    expect(res.tiebreak.shotsUsed).toBe(1);
  });

  it('golden replay test: deterministic actions match expected outcome', () => {
    const engine = new BubbleShooterEngine();
    const goldenSeed = 'golden-replay-bubble-seed';
    const config = engine.createConfig(goldenSeed);

    const runReplay = () => {
      let state = engine.init(config);
      const shots: BubbleShooterAction[] = [
        { type: 'SHOOT', col: 0, t: 1000 },
        { type: 'SHOOT', col: 1, t: 2000 },
        { type: 'SHOOT', col: 2, t: 3000 },
        { type: 'SHOOT', col: 3, t: 4000 },
        { type: 'SHOOT', col: 4, t: 5000 },
        { type: 'SHOOT', col: 5, t: 6000 },
        { type: 'SHOOT', col: 6, t: 7000 },
        { type: 'SHOOT', col: 7, t: 8000 },
      ];

      for (const action of shots) {
        state = engine.reduce(state, action);
      }
      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.score).toBe(run2.score);
    expect(run1.shotsUsed).toBe(8);
    expect(run1.shotsRemaining).toBe(22);
    expect(run1.grid).toEqual(run2.grid);
    expect(run1.history).toEqual(run2.history);
  });
});
