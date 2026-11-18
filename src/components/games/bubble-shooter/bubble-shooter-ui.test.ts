import { describe, it, expect } from 'vitest';
import {
  calculateTargetColumn,
  isPointerOutsideBoard,
  getVerticalAimGeometry,
  getCellCenter,
  getColumnCenter,
  getCannonPivot,
  getNozzlePosition,
  areCellsBetweenEmpty,
  GRID_COLS,
  GRID_ROWS,
  MAX_SHOTS,
  BOARD_WIDTH,
  GRID_HEIGHT,
  BARREL_LENGTH,
  CANNON_PIVOT_Y,
} from './bubble-aim-math';
import { BubbleShooterEngine } from '@engines/bubble-shooter';
import { BubbleColor, BubbleShooterAction } from '@engines/bubble-shooter/types';

describe('Bubble Shooter Vertical Rail & Shot Path Tests', () => {
  const engine = new BubbleShooterEngine();

  describe('Constants & PRD Rules', () => {
    it('defines exact PRD grid specifications', () => {
      expect(GRID_COLS).toBe(8);
      expect(GRID_ROWS).toBe(8);
      expect(MAX_SHOTS).toBe(30);
    });
  });

  describe('Column-Based Vertical Shot & Empty Path Invariants', () => {
    // Board State 1: Initial game state generated from engine seed
    const config1 = engine.createConfig('seed-state-1');
    const state1 = engine.init(config1);

    // Board State 2: Irregular depths across columns
    const gridState2: (BubbleColor | null)[][] = Array.from({ length: 8 }, () =>
      Array.from({ length: 8 }, () => null)
    );
    // col 0: 2 bubbles (rows 0, 1) -> landing row 2
    gridState2[0][0] = 'red';
    gridState2[1][0] = 'blue';
    // col 1: 5 bubbles (rows 0..4) -> landing row 5
    for (let r = 0; r <= 4; r++) gridState2[r][1] = 'yellow';
    // col 2: completely empty -> landing row 0
    // col 3: 7 bubbles (rows 0..6) -> landing row 7
    for (let r = 0; r <= 6; r++) gridState2[r][3] = 'green';
    // col 4: 1 bubble (row 0) -> landing row 1
    gridState2[0][4] = 'purple';
    // col 5: 3 bubbles (rows 0..2) -> landing row 3
    for (let r = 0; r <= 2; r++) gridState2[r][5] = 'red';
    // col 6: 6 bubbles (rows 0..5) -> landing row 6
    for (let r = 0; r <= 5; r++) gridState2[r][6] = 'blue';
    // col 7: completely empty -> landing row 0

    // Board State 3: Sparse, deep, and full columns
    const gridState3: (BubbleColor | null)[][] = Array.from({ length: 8 }, () =>
      Array.from({ length: 8 }, () => null)
    );
    // col 0: row 0 only
    gridState3[0][0] = 'purple';
    // col 1: rows 0..3
    for (let r = 0; r <= 3; r++) gridState3[r][1] = 'red';
    // col 2: rows 0..2
    for (let r = 0; r <= 2; r++) gridState3[r][2] = 'green';
    // col 3: completely FULL (rows 0..7) -> landing null
    for (let r = 0; r <= 7; r++) gridState3[r][3] = 'yellow';
    // col 4: empty
    // col 5: rows 0..5
    for (let r = 0; r <= 5; r++) gridState3[r][5] = 'blue';
    // col 6: row 0 only
    gridState3[0][6] = 'yellow';
    // col 7: rows 0..4
    for (let r = 0; r <= 4; r++) gridState3[r][7] = 'red';

    const boardStates = [
      { name: 'Board State 1 (Standard Initial)', grid: state1.grid },
      { name: 'Board State 2 (Irregular Heights)', grid: gridState2 },
      { name: 'Board State 3 (Sparse & Full Column)', grid: gridState3 },
    ];

    boardStates.forEach(({ name, grid }) => {
      describe(`Verifying ${name}`, () => {
        for (let col = 0; col < GRID_COLS; col++) {
          it(`column ${col}: passes only through empty cells, matches engine landing, and aligns cannon X`, () => {
            const landing = engine.calculateLandingPosition(grid, col);

            if (landing !== null) {
              // 1. Engine landing must be in this column
              expect(landing.c).toBe(col);

              // 2. All cells between nozzle and landing cell in that column are empty
              // That is, rows from landing.r to 7 must all be null
              const empty = areCellsBetweenEmpty(grid, col, landing.r);
              expect(empty).toBe(true);

              for (let r = landing.r; r < GRID_ROWS; r++) {
                expect(grid[r][col]).toBeNull();
              }

              // 3. Compute vertical aim geometry
              const geom = getVerticalAimGeometry(col, landing.r);
              const expectedLandingCenter = getCellCenter(col, landing.r, BOARD_WIDTH, GRID_HEIGHT);
              const expectedColCenter = getColumnCenter(col, BOARD_WIDTH);

              // 4. Line end equals the engine's landing cell center
              expect(geom.lineEnd.x).toBeCloseTo(expectedLandingCenter.x, 6);
              expect(geom.lineEnd.y).toBeCloseTo(expectedLandingCenter.y, 6);

              // 5. Cannon X equals the target column centre
              expect(geom.cannonX).toBeCloseTo(expectedColCenter, 6);
              expect(geom.cannonX).toBeCloseTo(expectedLandingCenter.x, 6);

              // 6. Line start (nozzle) is directly at column centre, pointing straight up
              expect(geom.lineStart.x).toBeCloseTo(expectedColCenter, 6);
              expect(geom.lineStart.x).toBeCloseTo(geom.lineEnd.x, 6);
              expect(geom.isVertical).toBe(true);

              // 7. Nozzle position is correctly above the rail pivot
              const pivot = getCannonPivot(col);
              const expectedNozzle = getNozzlePosition(col);
              expect(geom.pivot.x).toBeCloseTo(pivot.x, 6);
              expect(geom.pivot.y).toBe(CANNON_PIVOT_Y);
              expect(geom.nozzle.x).toBeCloseTo(expectedNozzle.x, 6);
              expect(geom.nozzle.y).toBe(CANNON_PIVOT_Y - BARREL_LENGTH);

              // 8. Straight up angle is 0 degrees
              expect(geom.angleRad).toBe(0);
              expect(geom.angleDeg).toBe(0);
            } else {
              // When column is completely full, engine returns null
              expect(landing).toBeNull();
              // All 8 rows in this column must be filled
              for (let r = 0; r < GRID_ROWS; r++) {
                expect(grid[r][col]).not.toBeNull();
              }
            }
          });
        }
      });
    });
  });

  describe('Touch & Input Math', () => {
    it('snaps horizontal clientX to proper column index 0..7', () => {
      const boardRect = { left: 100, width: 320 };
      // colWidth = 40px
      // 100 + 10 = col 0
      expect(calculateTargetColumn(110, boardRect)).toBe(0);
      // 100 + 50 = col 1
      expect(calculateTargetColumn(150, boardRect)).toBe(1);
      // 100 + 140 = col 3
      expect(calculateTargetColumn(240, boardRect)).toBe(3);
      // 100 + 310 = col 7
      expect(calculateTargetColumn(410, boardRect)).toBe(7);
      // Out-of-bounds clamps safely
      expect(calculateTargetColumn(50, boardRect)).toBe(0);
      expect(calculateTargetColumn(500, boardRect)).toBe(7);
    });

    it('cancels shot when dragged outside board boundaries', () => {
      const boardRect = { left: 100, right: 420, top: 100, bottom: 500 };
      // Inside board
      expect(isPointerOutsideBoard(200, 300, boardRect, 20)).toBe(false);
      // Beyond left margin (< 80)
      expect(isPointerOutsideBoard(70, 300, boardRect, 20)).toBe(true);
      // Beyond right margin (> 440)
      expect(isPointerOutsideBoard(450, 300, boardRect, 20)).toBe(true);
      // Beyond top margin (< 80)
      expect(isPointerOutsideBoard(200, 70, boardRect, 20)).toBe(true);
      // Beyond bottom margin (> 520)
      expect(isPointerOutsideBoard(200, 530, boardRect, 20)).toBe(true);
    });
  });

  describe('Round Completion & Scoring Invariants', () => {
    it('finishing a round after several shots reports the correct final score and shots used', () => {
      const gameEngine = new BubbleShooterEngine();
      const config = gameEngine.createConfig('test-round-scoring-seed');
      let state = gameEngine.init(config);

      expect(state.shotsUsed).toBe(0);
      expect(state.score).toBe(0);
      expect(state.isComplete).toBe(false);

      // Perform several shots across different columns
      const shotCols = [0, 1, 2, 3];
      const actions: BubbleShooterAction[] = [];

      shotCols.forEach((col, idx) => {
        const action: BubbleShooterAction = {
          type: 'SHOOT',
          col,
          t: (idx + 1) * 800,
        };
        actions.push(action);
        state = gameEngine.reduce(state, action);
      });

      expect(state.shotsUsed).toBe(shotCols.length);
      expect(state.shotsRemaining).toBe(config.maxShots - shotCols.length);

      const expectedAccumulatedScore = state.history.reduce(
        (acc, item) => acc + item.pointsEarned,
        0
      );
      expect(state.score).toBe(expectedAccumulatedScore);

      // Finish the round
      const finishAction: BubbleShooterAction = {
        type: 'FINISH',
        t: 5000,
      };
      actions.push(finishAction);
      const finalState = gameEngine.reduce(state, finishAction);

      expect(finalState.isComplete).toBe(true);
      expect(finalState.shotsUsed).toBe(shotCols.length);
      expect(finalState.score).toBe(expectedAccumulatedScore);

      // Verify the final game result object reports the correct score and shots used
      const gameResult = gameEngine.result(finalState);
      expect(gameResult.score).toBe(expectedAccumulatedScore);
      expect(gameResult.tiebreak?.shotsUsed).toBe(shotCols.length);
    });
  });
});
