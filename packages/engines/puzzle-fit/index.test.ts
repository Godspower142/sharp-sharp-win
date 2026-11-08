import { describe, it, expect } from 'vitest';
import { PuzzleFitEngine, puzzleFitEngine } from './index';
import { PuzzleFitAction } from './types';

describe('PuzzleFitEngine Unit Tests', () => {
  it('generates identical initial tray from identical seed', () => {
    const config1 = puzzleFitEngine.createConfig('seed-puzzle-123');
    const config2 = puzzleFitEngine.createConfig('seed-puzzle-123');

    const state1 = puzzleFitEngine.init(config1);
    const state2 = puzzleFitEngine.init(config2);

    expect(state1.trayPieceIds).toEqual(state2.trayPieceIds);
    expect(state1.trayPieceIds.length).toBe(12);
    expect(state1.slots.length).toBe(12);
    expect(state1.slots.every((s) => s === null)).toBe(true);
  });

  it('awards +100 for correct placement', () => {
    const engine = new PuzzleFitEngine();
    const config = engine.createConfig('test-correct-placement');
    let state = engine.init(config);

    // Pick first piece in tray
    const pieceId = state.trayPieceIds[0];
    const targetSlot = state.pieces[pieceId].targetSlot;

    state = engine.reduce(state, {
      type: 'PLACE',
      pieceId,
      targetSlot,
      t: 2500,
    });

    expect(state.correctPlacedCount).toBe(1);
    expect(state.score).toBe(100);
    expect(state.slots[targetSlot]).toBe(pieceId);
    expect(state.trayPieceIds.includes(pieceId)).toBe(false);
    expect(state.history[0].isCorrect).toBe(true);
  });

  it('applies -5 penalty for wrong placement and keeps piece in tray', () => {
    const engine = new PuzzleFitEngine();
    const config = engine.createConfig('test-wrong-placement');
    let state = engine.init(config);

    // Initial state with some score to test subtraction
    state.score = 50;

    const pieceId = state.trayPieceIds[0];
    const actualTarget = state.pieces[pieceId].targetSlot;
    const wrongSlot = (actualTarget + 1) % 12;

    state = engine.reduce(state, {
      type: 'PLACE',
      pieceId,
      targetSlot: wrongSlot,
      t: 1000,
    });

    expect(state.correctPlacedCount).toBe(0);
    expect(state.wrongPlacementsCount).toBe(1);
    expect(state.score).toBe(45); // 50 - 5
    expect(state.slots[wrongSlot]).toBeNull();
    expect(state.trayPieceIds.includes(pieceId)).toBe(true);
    expect(state.history[0].isCorrect).toBe(false);
  });

  it('completing all 12 pieces finishes game, grants unused seconds bonus, and marks success', () => {
    const engine = new PuzzleFitEngine();
    const config = engine.createConfig('test-all-12-pieces');
    let state = engine.init(config);

    // Complete all 12 pieces at t = 30000ms (30s used, 90 unused)
    for (let i = 0; i < 12; i++) {
      const pieceId = i;
      const targetSlot = state.pieces[pieceId].targetSlot;
      state = engine.reduce(state, {
        type: 'PLACE',
        pieceId,
        targetSlot,
        t: 30000,
      });
    }

    expect(state.correctPlacedCount).toBe(12);
    expect(state.trayPieceIds.length).toBe(0);
    expect(state.isComplete).toBe(true);
    // 12 * 100 = 1200 + 90 bonus = 1290
    expect(state.unusedSecondsBonus).toBe(90);
    expect(state.score).toBe(1290);

    const res = engine.result(state);
    expect(res.success).toBe(true);
    expect(res.score).toBe(1290);
    expect(res.tiebreak.completionTimeMs).toBe(30000);
    expect(res.tiebreak.wrongPlacements).toBe(0);
  });

  it('golden replay test: deterministic sequence produces exact outcome', () => {
    const engine = new PuzzleFitEngine();
    const config = engine.createConfig('golden-puzzle-seed');

    const runReplay = () => {
      let state = engine.init(config);
      const actions: PuzzleFitAction[] = [
        { type: 'PLACE', pieceId: state.trayPieceIds[0], targetSlot: (state.pieces[state.trayPieceIds[0]].targetSlot + 1) % 12, t: 1000 }, // wrong
        { type: 'PLACE', pieceId: state.trayPieceIds[0], targetSlot: state.pieces[state.trayPieceIds[0]].targetSlot, t: 3000 }, // correct
        { type: 'PLACE', pieceId: state.trayPieceIds[1], targetSlot: state.pieces[state.trayPieceIds[1]].targetSlot, t: 5000 }, // correct
      ];
      for (const a of actions) {
        state = engine.reduce(state, a);
      }
      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.score).toBe(run2.score);
    expect(run1.correctPlacedCount).toBe(run2.correctPlacedCount);
    expect(run1.wrongPlacementsCount).toBe(run2.wrongPlacementsCount);
    expect(run1.slots).toEqual(run2.slots);
    expect(run1.trayPieceIds).toEqual(run2.trayPieceIds);
  });
});

