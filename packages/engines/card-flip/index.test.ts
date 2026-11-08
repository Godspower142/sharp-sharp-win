import { describe, it, expect } from 'vitest';
import { CardFlipEngine } from './index';

describe('CardFlipEngine (packages/engines/card-flip)', () => {
  const engine = new CardFlipEngine();
  const testSeed = 'seed-sharp-sharp-wins-card-flip-1';

  it('generates exactly 16 cards (8 pairs) with deterministic order for the same seed', () => {
    const config1 = engine.createConfig(testSeed);
    const config2 = engine.createConfig(testSeed);

    expect(config1.cards).toHaveLength(16);
    expect(config1.cards).toEqual(config2.cards);

    // Verify exactly 8 pairs (each symbol appears exactly twice)
    const counts: Record<string, number> = {};
    for (const card of config1.cards) {
      counts[card] = (counts[card] || 0) + 1;
    }
    expect(Object.keys(counts)).toHaveLength(8);
    for (const count of Object.values(counts)) {
      expect(count).toBe(2);
    }
  });

  it('generates a different board order for different seeds', () => {
    const configA = engine.createConfig('seed-alpha');
    const configB = engine.createConfig('seed-beta');

    expect(configA.cards).not.toEqual(configB.cards);
  });

  it('initializes state correctly', () => {
    const config = engine.createConfig(testSeed);
    const state = engine.init(config);

    expect(state.cards).toHaveLength(16);
    expect(state.matchedCardIndices).toEqual([]);
    expect(state.openCardIndices).toEqual([]);
    expect(state.flips).toBe(0);
    expect(state.matchedPairs).toBe(0);
    expect(state.elapsedMs).toBe(0);
    expect(state.isComplete).toBe(false);
  });

  it('rejects flips faster than minFlipIntervalMs (150ms)', () => {
    const config = engine.createConfig(testSeed);
    let state = engine.init(config);

    // First flip at t=1000ms
    state = engine.reduce(state, { type: 'FLIP', cardIndex: 0, t: 1000 });
    expect(state.flips).toBe(1);
    expect(state.openCardIndices).toEqual([0]);

    // Second flip at t=1100ms (only 100ms later -> faster than 150ms)
    const stateBefore = state;
    state = engine.reduce(state, { type: 'FLIP', cardIndex: 1, t: 1100 });
    expect(state).toBe(stateBefore); // rejected!
    expect(state.flips).toBe(1);

    // Valid second flip at t=1200ms (200ms later >= 150ms)
    state = engine.reduce(state, { type: 'FLIP', cardIndex: 1, t: 1200 });
    expect(state.flips).toBe(2);
  });

  it('rejects flips past the 90-second time limit', () => {
    const config = engine.createConfig(testSeed);
    let state = engine.init(config);

    state = engine.reduce(state, { type: 'FLIP', cardIndex: 0, t: 90001 });
    expect(state.flips).toBe(0);
  });

  it('handles matched pair logic and score calculation', () => {
    const config = engine.createConfig(testSeed);
    const targetSymbol = config.cards[0];
    const matchIndex = config.cards.findIndex(
      (symbol, idx) => idx !== 0 && symbol === targetSymbol
    );

    let state = engine.init(config);

    // Flip card 0 at t=500
    state = engine.reduce(state, { type: 'FLIP', cardIndex: 0, t: 500 });
    expect(state.openCardIndices).toEqual([0]);

    // Flip matching card at t=1000
    state = engine.reduce(state, { type: 'FLIP', cardIndex: matchIndex, t: 1000 });
    expect(state.matchedPairs).toBe(1);
    expect(state.matchedCardIndices).toContain(0);
    expect(state.matchedCardIndices).toContain(matchIndex);
    expect(state.openCardIndices).toEqual([]);

    // Check interim result: 1 pair = 100 pts, success = false because not all 8 pairs
    const res = engine.result(state);
    expect(res.score).toBe(100);
    expect(res.success).toBe(false);
  });

  it('executes a golden replay from start to finish with deterministic outcome', () => {
    const config = engine.createConfig(testSeed);
    let state = engine.init(config);

    // Build pairs map: symbol -> [index1, index2]
    const pairMap: Record<string, number[]> = {};
    config.cards.forEach((symbol, idx) => {
      if (!pairMap[symbol]) pairMap[symbol] = [];
      pairMap[symbol].push(idx);
    });

    let currentT = 1000;
    // Play all 8 pairs in 25 seconds total (finished at t=25000ms)
    for (const indices of Object.values(pairMap)) {
      state = engine.reduce(state, {
        type: 'FLIP',
        cardIndex: indices[0],
        t: currentT,
      });
      currentT += 300;
      state = engine.reduce(state, {
        type: 'FLIP',
        cardIndex: indices[1],
        t: currentT,
      });
      currentT += 1200;
    }

    expect(state.matchedPairs).toBe(8);
    expect(state.isComplete).toBe(true);
    expect(state.flips).toBe(16);

    const result = engine.result(state);
    expect(result.success).toBe(true);

    // Total time = 1000 + 7 * 1500 + 300 = 11800ms -> elapsed 11.8s
    // Unused seconds = floor((90000 - 11800) / 1000) = 78s
    // Total score = 8 * 100 (800) + 78 = 878
    expect(result.score).toBe(878);
    expect(result.tiebreak.flips).toBe(16);
    expect(result.tiebreak.elapsedMs).toBe(11800);
  });
});

