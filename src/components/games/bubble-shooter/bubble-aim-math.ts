/**
 * Bubble Shooter Aiming, Geometry & Snapping Math (Rail-Based System)
 *
 * Board & Cannon share ONE unified coordinate system inside the board container.
 * Square Grid: 8 columns x 8 rows.
 * Cannon slides horizontally along a rail at the bottom of the board.
 * Shots travel in a strictly vertical path within the target column.
 */

import { BubbleColor } from '@engines/bubble-shooter/types';

export const GRID_COLS = 8;
export const GRID_ROWS = 8;
export const MAX_SHOTS = 30;

// Standard reference board dimensions
export const BOARD_WIDTH = 320;
export const GRID_HEIGHT = 288; // 8 rows * 36px
export const BOARD_HEIGHT = 352; // 288px grid + 64px launcher area
export const BARREL_LENGTH = 32;
export const CANNON_PIVOT_Y = 328; // Rail center at bottom

export interface Point {
  x: number;
  y: number;
}

export interface VerticalAimGeometry {
  cannonX: number;
  pivot: Point;
  nozzle: Point;
  landingCenter: Point;
  angleRad: number;
  angleDeg: number;
  lineStart: Point;
  lineEnd: Point;
  isVertical: boolean;
}

/**
 * Calculates cell width and row height for the grid.
 */
export function getGridMetrics(
  boardWidth: number = BOARD_WIDTH,
  gridHeight: number = GRID_HEIGHT
): { colWidth: number; rowHeight: number } {
  const colWidth = boardWidth / GRID_COLS;
  const rowHeight = gridHeight / GRID_ROWS;
  return { colWidth, rowHeight };
}

/**
 * Returns the exact horizontal center coordinate (x) for any column.
 */
export function getColumnCenter(
  col: number,
  boardWidth: number = BOARD_WIDTH
): number {
  const colWidth = boardWidth / GRID_COLS;
  return (col + 0.5) * colWidth;
}

/**
 * Returns the exact (x, y) center coordinate of cell (col, row) inside the board.
 */
export function getCellCenter(
  col: number,
  row: number,
  boardWidth: number = BOARD_WIDTH,
  gridHeight: number = GRID_HEIGHT
): Point {
  const { colWidth, rowHeight } = getGridMetrics(boardWidth, gridHeight);
  return {
    x: (col + 0.5) * colWidth,
    y: (row + 0.5) * rowHeight,
  };
}

/**
 * Returns the cannon pivot position when aligned with a specific column.
 */
export function getCannonPivot(
  col: number,
  boardWidth: number = BOARD_WIDTH,
  boardHeight: number = BOARD_HEIGHT
): Point {
  return {
    x: getColumnCenter(col, boardWidth),
    y: boardHeight - (BOARD_HEIGHT - CANNON_PIVOT_Y),
  };
}

/**
 * Returns the nozzle (barrel tip) position for a vertical cannon aligned with a column.
 * Since the barrel points straight up, nozzle.x === cannonX, and nozzle.y is pivot.y - barrelLength.
 */
export function getNozzlePosition(
  col: number,
  boardWidth: number = BOARD_WIDTH,
  barrelLength: number = BARREL_LENGTH
): Point {
  const pivot = getCannonPivot(col, boardWidth);
  return {
    x: pivot.x,
    y: pivot.y - barrelLength,
  };
}

/**
 * Computes the vertical aim trajectory geometry for a column shot:
 * - Cannon slides along rail to center of target column
 * - Barrel points straight UP (angle 0)
 * - Nozzle sits directly above cannon base at column center
 * - Dotted line travels straight UP to center of landing cell
 * - Line start: nozzle (x, y)
 * - Line end: landing cell center (x, y)
 */
export function getVerticalAimGeometry(
  targetCol: number,
  landingRow: number,
  boardWidth: number = BOARD_WIDTH,
  gridHeight: number = GRID_HEIGHT,
  boardHeight: number = BOARD_HEIGHT,
  barrelLength: number = BARREL_LENGTH
): VerticalAimGeometry {
  const cannonX = getColumnCenter(targetCol, boardWidth);
  const pivot = getCannonPivot(targetCol, boardWidth, boardHeight);
  const nozzle = getNozzlePosition(targetCol, boardWidth, barrelLength);
  const landingCenter = getCellCenter(targetCol, landingRow, boardWidth, gridHeight);

  return {
    cannonX,
    pivot,
    nozzle,
    landingCenter,
    angleRad: 0,
    angleDeg: 0,
    lineStart: nozzle,
    lineEnd: landingCenter,
    isVertical: nozzle.x === landingCenter.x,
  };
}

/**
 * Verifies that all grid cells between the nozzle and the landing cell in the target column are empty.
 * In a column shot, rows from landingRow down to GRID_ROWS - 1 must all be null.
 */
export function areCellsBetweenEmpty(
  grid: (BubbleColor | null)[][],
  col: number,
  landingRow: number
): boolean {
  // All rows from landingRow down to the bottom of the grid must be null
  for (let r = landingRow; r < grid.length; r++) {
    if (grid[r][col] !== null) {
      return false;
    }
  }
  return true;
}

/**
 * Snaps a horizontal client X coordinate to a grid column index (0..7).
 */
export function calculateTargetColumn(
  clientX: number,
  boardRect: { left: number; width: number }
): number {
  if (boardRect.width <= 0) return 3;
  const relX = clientX - boardRect.left;
  const colWidth = boardRect.width / GRID_COLS;
  const col = Math.floor(relX / colWidth);
  return Math.max(0, Math.min(GRID_COLS - 1, col));
}

/**
 * Checks if a pointer drag has moved outside the board boundaries (with optional margin).
 * If true, dragging cancels without firing.
 */
export function isPointerOutsideBoard(
  clientX: number,
  clientY: number,
  boardRect: { left: number; right: number; top: number; bottom: number },
  margin: number = 24
): boolean {
  return (
    clientX < boardRect.left - margin ||
    clientX > boardRect.right + margin ||
    clientY < boardRect.top - margin ||
    clientY > boardRect.bottom + margin
  );
}
