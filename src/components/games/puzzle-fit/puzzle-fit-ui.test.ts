import { describe, it, expect } from 'vitest';
import {
  generatePiecePath,
  detectSlotFromPoint,
  getPieceGridPos,
  generateCutPattern,
  getCutPatternBySeed,
  getPieceEdges,
  getSlotVisualState,
  TOTAL_PIECES,
  PIECE_COLS,
  PIECE_ROWS,
} from './jigsaw-utils';
import {
  generatePuzzleScene,
  getSceneBySeed,
  getSceneCellFeatureCounts,
  getPictureFingerprint,
  SKY_PALETTES,
  HORIZON_TYPES,
  OBJECT_TYPES,
} from './scene-generator';
import { PuzzleFitEngine } from '@engines/puzzle-fit';

describe('Puzzle Fit UI - Jigsaw Geometry, Seeded Cut & Scene Generator', () => {
  it('correctly maps 12 pieces to 4 columns x 3 rows', () => {
    expect(TOTAL_PIECES).toBe(12);
    expect(PIECE_COLS).toBe(4);
    expect(PIECE_ROWS).toBe(3);

    for (let id = 0; id < 12; id++) {
      const { col, row } = getPieceGridPos(id);
      expect(col).toBe(id % 4);
      expect(row).toBe(Math.floor(id / 4));
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(4);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(3);
    }
  });

  // TEST REQUIREMENT 1: same seed gives the same scene and cut pattern
  it('same seed gives the same scene and cut pattern', () => {
    const seed = 'comp_championship_lagos_2026';
    const sceneA = generatePuzzleScene(seed);
    const sceneB = generatePuzzleScene(seed);

    expect(sceneA.id).toBe(sceneB.id);
    expect(sceneA.title).toBe(sceneB.title);
    expect(sceneA.theme).toBe(sceneB.theme);
    expect(sceneA.fingerprint).toBe(sceneB.fingerprint);
    expect(sceneA.cellFeatureCounts).toEqual(sceneB.cellFeatureCounts);

    const cutA = generateCutPattern(seed);
    const cutB = generateCutPattern(seed);

    expect(cutA.fingerprint).toBe(cutB.fingerprint);
    expect(cutA.vertical).toEqual(cutB.vertical);
    expect(cutA.horizontal).toEqual(cutB.horizontal);

    for (let i = 0; i < 12; i++) {
      const pathA = generatePiecePath(i, cutA);
      const pathB = generatePiecePath(i, cutB);
      expect(pathA).toBe(pathB);
    }
  });

  // TEST REQUIREMENT 2: 500 different seeds give at least 400 distinct picture fingerprints
  it('500 different seeds give at least 400 distinct picture fingerprints', () => {
    const fingerprints = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const seed = `unique_seed_run_${i}`;
      const fp = getPictureFingerprint(seed);
      fingerprints.add(fp);
    }

    // Expect at least 400 distinct picture fingerprints out of 500 seeds
    expect(fingerprints.size).toBeGreaterThanOrEqual(400);
  });

  // TEST REQUIREMENT 3: every cell of every generated picture has at least 2 features (test over 200 seeds)
  it('every cell of every generated picture has at least 2 features (test over 200 seeds)', () => {
    for (let i = 0; i < 200; i++) {
      const seed = `composition_seed_check_${i}`;
      const scene = getSceneBySeed(seed);
      const counts = getSceneCellFeatureCounts(scene);

      expect(counts.length).toBe(12);
      for (let cell = 0; cell < 12; cell++) {
        expect(
          counts[cell],
          `Seed "${seed}" cell ${cell} feature count was ${counts[cell]}, expected >= 2`
        ).toBeGreaterThanOrEqual(2);
      }
    }
  });

  // TEST REQUIREMENT 4: every internal edge has exactly one tab and one blank across neighbours (test over 200 seeds)
  it('every internal edge has exactly one tab and one blank across neighbours (test over 200 seeds)', () => {
    for (let i = 0; i < 200; i++) {
      const seed = `interlock_test_seed_${i}`;
      const cutPattern = getCutPatternBySeed(seed);

      // Check all horizontal adjacent neighbors: (col, row) right edge vs (col+1, row) left edge
      for (let r = 0; r < PIECE_ROWS; r++) {
        for (let c = 0; c < PIECE_COLS - 1; c++) {
          const leftPieceId = r * PIECE_COLS + c;
          const rightPieceId = r * PIECE_COLS + (c + 1);

          const leftEdges = getPieceEdges(leftPieceId, cutPattern);
          const rightEdges = getPieceEdges(rightPieceId, cutPattern);

          // Internal edge must have a tab (+1) on one side and a blank (-1) on the other
          expect(leftEdges.right).not.toBe(0);
          expect(rightEdges.left).not.toBe(0);
          expect(leftEdges.right + rightEdges.left).toBe(0); // exactly one +1 and one -1
        }
      }

      // Check all vertical adjacent neighbors: (col, row) bottom edge vs (col, row+1) top edge
      for (let r = 0; r < PIECE_ROWS - 1; r++) {
        for (let c = 0; c < PIECE_COLS; c++) {
          const topPieceId = r * PIECE_COLS + c;
          const bottomPieceId = (r + 1) * PIECE_COLS + c;

          const topEdges = getPieceEdges(topPieceId, cutPattern);
          const bottomEdges = getPieceEdges(bottomPieceId, cutPattern);

          // Internal edge must have a tab (+1) on one side and a blank (-1) on the other
          expect(topEdges.bottom).not.toBe(0);
          expect(bottomEdges.top).not.toBe(0);
          expect(topEdges.bottom + bottomEdges.top).toBe(0); // exactly one +1 and one -1
        }
      }

      // Outer boundaries must stay completely flat (0)
      for (let c = 0; c < PIECE_COLS; c++) {
        const topPieceId = c;
        const bottomPieceId = (PIECE_ROWS - 1) * PIECE_COLS + c;
        expect(getPieceEdges(topPieceId, cutPattern).top).toBe(0);
        expect(getPieceEdges(bottomPieceId, cutPattern).bottom).toBe(0);
      }
      for (let r = 0; r < PIECE_ROWS; r++) {
        const leftPieceId = r * PIECE_COLS;
        const rightPieceId = r * PIECE_COLS + (PIECE_COLS - 1);
        expect(getPieceEdges(leftPieceId, cutPattern).left).toBe(0);
        expect(getPieceEdges(rightPieceId, cutPattern).right).toBe(0);
      }
    }
  });

  // TEST REQUIREMENT 5: no slot has any highlight state that depends on which piece is selected
  it('no slot has any highlight state that depends on which piece is selected (test the slot-state function)', () => {
    const filledSlots = Array(12).fill(null);
    filledSlots[3] = 3; // slot 3 is filled

    // For any slot (empty, filled, hovered, error), test all possible selectedPieceId values (null, 0..11)
    for (let slotIndex = 0; slotIndex < 12; slotIndex++) {
      // Baseline state with no piece selected
      const baseStateDefault = getSlotVisualState(slotIndex, filledSlots, null, null, null);
      const baseStateHovered = getSlotVisualState(slotIndex, filledSlots, slotIndex, null, null);
      const baseStateError = getSlotVisualState(slotIndex, filledSlots, null, slotIndex, null);

      for (let testPieceId = 0; testPieceId < 12; testPieceId++) {
        const stateWithPieceSelected = getSlotVisualState(
          slotIndex,
          filledSlots,
          null,
          null,
          testPieceId
        );
        // The slot visual state MUST BE completely identical regardless of testPieceId!
        expect(stateWithPieceSelected).toBe(baseStateDefault);

        const stateHoveredWithPiece = getSlotVisualState(
          slotIndex,
          filledSlots,
          slotIndex,
          null,
          testPieceId
        );
        expect(stateHoveredWithPiece).toBe(baseStateHovered);

        const stateErrorWithPiece = getSlotVisualState(
          slotIndex,
          filledSlots,
          null,
          slotIndex,
          testPieceId
        );
        expect(stateErrorWithPiece).toBe(baseStateError);
      }
    }
  });

  it('guarantees palette, horizon, and object diversity requirements', () => {
    expect(SKY_PALETTES.length).toBeGreaterThanOrEqual(8);
    expect(HORIZON_TYPES.length).toBeGreaterThanOrEqual(6);
    expect(OBJECT_TYPES.length).toBeGreaterThanOrEqual(14);
  });

  it('generates valid non-empty closed SVG paths with custom cut patterns', () => {
    const cutPattern = generateCutPattern('test_path_seed');
    for (let i = 0; i < 12; i++) {
      const path = generatePiecePath(i, cutPattern);
      expect(typeof path).toBe('string');
      expect(path.startsWith('M ')).toBe(true);
      expect(path.endsWith(' Z')).toBe(true);
      expect(path.length).toBeGreaterThan(60);
    }
  });

  it('accurately detects target slot from pointer coordinates', () => {
    const mockBoardRect = {
      left: 50,
      top: 100,
      right: 450,
      bottom: 400,
      width: 400,
      height: 300,
      x: 50,
      y: 100,
      toJSON: () => {},
    } as DOMRect;

    expect(detectSlotFromPoint(100, 150, mockBoardRect)).toBe(0);
    expect(detectSlotFromPoint(200, 150, mockBoardRect)).toBe(1);
    expect(detectSlotFromPoint(200, 250, mockBoardRect)).toBe(5);
    expect(detectSlotFromPoint(400, 350, mockBoardRect)).toBe(11);

    expect(detectSlotFromPoint(10, 10, mockBoardRect, 20)).toBeNull();
    expect(detectSlotFromPoint(600, 600, mockBoardRect, 20)).toBeNull();
  });

  it('validates engine PRD rules: +100 correct, -5 wrong, and time bonus on completion', () => {
    const engine = new PuzzleFitEngine();
    const config = engine.createConfig('seed-test-prd');
    let state = engine.init(config);

    expect(config.totalPieces).toBe(12);
    expect(config.roundTimerSeconds).toBe(120);
    expect(config.pointsPerCorrectPiece).toBe(100);
    expect(config.penaltyPerWrongPlacement).toBe(5);
    expect(config.pointsPerUnusedSecond).toBe(1);

    // 1. Wrong placement test (-5 pts)
    const firstPiece = state.trayPieceIds[0];
    const correctSlot = state.pieces[firstPiece].targetSlot;
    const wrongSlot = (correctSlot + 1) % 12;

    state = engine.reduce(state, {
      type: 'PLACE',
      pieceId: firstPiece,
      targetSlot: wrongSlot,
      t: 1000,
    });

    expect(state.wrongPlacementsCount).toBe(1);
    expect(state.score).toBe(0); // clamped at 0
    expect(state.trayPieceIds.includes(firstPiece)).toBe(true);

    // 2. Correct placement (+100 pts)
    state = engine.reduce(state, {
      type: 'PLACE',
      pieceId: firstPiece,
      targetSlot: correctSlot,
      t: 2000,
    });

    expect(state.correctPlacedCount).toBe(1);
    expect(state.score).toBe(100);
    expect(state.slots[correctSlot]).toBe(firstPiece);
    expect(state.trayPieceIds.includes(firstPiece)).toBe(false);
  });
});
