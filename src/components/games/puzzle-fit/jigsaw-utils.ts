/**
 * Jigsaw Puzzle Geometry, Seeded Cut Generator and Interlocking Tab Utilities
 *
 * 12 Pieces arranged in a 4-column x 3-row grid.
 * Board coordinates: 400 wide x 300 high (viewBox "0 0 400 300").
 * Each piece has a nominal cell size of 100 x 100.
 */

import { createMulberry32, hashStringToSeed } from '@engines/common/prng';

export const PIECE_COLS = 4;
export const PIECE_ROWS = 3;
export const TOTAL_PIECES = 12;
export const BOARD_WIDTH = 400;
export const BOARD_HEIGHT = 300;
export const CELL_WIDTH = 100;
export const CELL_HEIGHT = 100;

export interface PieceEdges {
  top: number; // 0 = border, 1 = outward tab, -1 = inward blank
  right: number;
  bottom: number;
  left: number;
}

export interface InternalEdge {
  dir: 1 | -1; // 1 = outward tab for first piece, -1 = inward blank
  neckOffset: number; // pixel offset along edge (-5 to +5)
  neckSize: number; // scale factor (0.88 to 1.12)
}

export interface JigsawCutPattern {
  // 9 vertical internal edges: key `${col},${row}` between (col, row) and (col+1, row) for col in 0..2, row in 0..2
  vertical: Record<string, InternalEdge>;
  // 8 horizontal internal edges: key `${col},${row}` between (col, row) and (col, row+1) for col in 0..3, row in 0..1
  horizontal: Record<string, InternalEdge>;
  fingerprint: string;
}

/**
 * Fallback static deterministic jigsaw interlocking edges for 4x3 grid.
 */
export const PIECE_EDGES: Record<number, PieceEdges> = {
  0: { top: 0, right: 1, bottom: -1, left: 0 },
  1: { top: 0, right: -1, bottom: 1, left: -1 },
  2: { top: 0, right: 1, bottom: -1, left: 1 },
  3: { top: 0, right: 0, bottom: 1, left: -1 },
  4: { top: 1, right: -1, bottom: 1, left: 0 },
  5: { top: -1, right: 1, bottom: -1, left: 1 },
  6: { top: 1, right: -1, bottom: 1, left: -1 },
  7: { top: -1, right: 0, bottom: -1, left: 1 },
  8: { top: -1, right: 1, bottom: 0, left: 0 },
  9: { top: 1, right: -1, bottom: 0, left: -1 },
  10: { top: -1, right: 1, bottom: 0, left: 1 },
  11: { top: 1, right: 0, bottom: 0, left: -1 },
};

/**
 * Generates a deterministic jigsaw cut pattern from the seed.
 * - Each internal edge randomly gets a tab (+1) or blank (-1).
 * - Neighboring pieces sharing an internal edge have exact opposite signs (+1 vs -1)
 *   and identical neck offset and size, interlocking with zero gaps.
 * - Exterior borders are always flat (0).
 */
export function generateCutPattern(seed: string): JigsawCutPattern {
  const seedNum = hashStringToSeed(seed + '_jigsaw_cuts_v2');
  const prng = createMulberry32(seedNum);

  const vertical: Record<string, InternalEdge> = {};
  const horizontal: Record<string, InternalEdge> = {};

  // 9 vertical internal edges (between col and col+1, for col in 0..2, row in 0..2)
  for (let r = 0; r < PIECE_ROWS; r++) {
    for (let c = 0; c < PIECE_COLS - 1; c++) {
      const dir: 1 | -1 = prng() < 0.5 ? 1 : -1;
      const neckOffset = Math.round((prng() * 10 - 5) * 10) / 10; // -5..+5 px
      const neckSize = Math.round((0.88 + prng() * 0.24) * 100) / 100; // 0.88..1.12
      vertical[`${c},${r}`] = { dir, neckOffset, neckSize };
    }
  }

  // 8 horizontal internal edges (between row and row+1, for col in 0..3, row in 0..1)
  for (let r = 0; r < PIECE_ROWS - 1; r++) {
    for (let c = 0; c < PIECE_COLS; c++) {
      const dir: 1 | -1 = prng() < 0.5 ? 1 : -1;
      const neckOffset = Math.round((prng() * 10 - 5) * 10) / 10;
      const neckSize = Math.round((0.88 + prng() * 0.24) * 100) / 100;
      horizontal[`${c},${r}`] = { dir, neckOffset, neckSize };
    }
  }

  // Build a concise fingerprint
  const vBits = Object.values(vertical).map((e) => (e.dir === 1 ? '1' : '0')).join('');
  const hBits = Object.values(horizontal).map((e) => (e.dir === 1 ? '1' : '0')).join('');
  const fingerprint = `v:${vBits}_h:${hBits}`;

  return { vertical, horizontal, fingerprint };
}

export function getCutPatternBySeed(seed: string): JigsawCutPattern {
  return generateCutPattern(seed);
}

/**
 * Returns column and row for a piece id (0..11)
 */
export function getPieceGridPos(pieceId: number): { col: number; row: number } {
  const col = pieceId % PIECE_COLS;
  const row = Math.floor(pieceId / PIECE_COLS);
  return { col, row };
}

/**
 * Returns the 4 edge directions for a piece given a cut pattern (or default).
 */
export function getPieceEdges(pieceId: number, cutPattern?: JigsawCutPattern): PieceEdges {
  if (!cutPattern) {
    return PIECE_EDGES[pieceId] || { top: 0, right: 0, bottom: 0, left: 0 };
  }

  const { col, row } = getPieceGridPos(pieceId);

  // Top
  let top = 0;
  if (row > 0) {
    const hCut = cutPattern.horizontal[`${col},${row - 1}`];
    top = hCut ? -hCut.dir : 0;
  }

  // Right
  let right = 0;
  if (col < PIECE_COLS - 1) {
    const vCut = cutPattern.vertical[`${col},${row}`];
    right = vCut ? vCut.dir : 0;
  }

  // Bottom
  let bottom = 0;
  if (row < PIECE_ROWS - 1) {
    const hCut = cutPattern.horizontal[`${col},${row}`];
    bottom = hCut ? hCut.dir : 0;
  }

  // Left
  let left = 0;
  if (col > 0) {
    const vCut = cutPattern.vertical[`${col - 1},${row}`];
    left = vCut ? -vCut.dir : 0;
  }

  return { top, right, bottom, left };
}

/**
 * Generates an SVG path for a jigsaw piece in board coordinate space.
 * Uses cubic Bezier curves to construct organic rounded puzzle tabs and matching sockets.
 * When cutPattern is supplied, uses seeded random tab direction and neck offset/size.
 */
export function generatePiecePath(pieceId: number, cutPattern?: JigsawCutPattern): string {
  const { col, row } = getPieceGridPos(pieceId);

  const x0 = col * CELL_WIDTH;
  const y0 = row * CELL_HEIGHT;
  const x1 = x0 + CELL_WIDTH;
  const y1 = y0 + CELL_HEIGHT;

  let path = `M ${x0} ${y0}`;

  // 1. Top Edge: from (x0, y0) to (x1, y0)
  if (row === 0) {
    path += ` L ${x1} ${y0}`;
  } else {
    let dir: number;
    let ox = 0;
    let sc = 1;
    if (cutPattern) {
      const hCut = cutPattern.horizontal[`${col},${row - 1}`];
      dir = -hCut.dir;
      ox = hCut.neckOffset;
      sc = hCut.neckSize;
    } else {
      dir = PIECE_EDGES[pieceId].top;
    }

    const s = -dir; // negative for outward (upwards)
    const cx = x0 + 50 + ox;
    const p1x = cx - 14 * sc;
    const p5x = cx + 14 * sc;

    path += ` L ${p1x} ${y0}`;
    path += ` C ${p1x} ${y0 + s * 4 * sc}, ${cx - 18 * sc} ${y0 + s * 16 * sc}, ${cx - 10 * sc} ${y0 + s * 18 * sc}`;
    path += ` C ${cx - 6 * sc} ${y0 + s * 19 * sc}, ${cx - 3 * sc} ${y0 + s * 19 * sc}, ${cx} ${y0 + s * 19 * sc}`;
    path += ` C ${cx + 3 * sc} ${y0 + s * 19 * sc}, ${cx + 6 * sc} ${y0 + s * 19 * sc}, ${cx + 10 * sc} ${y0 + s * 18 * sc}`;
    path += ` C ${cx + 18 * sc} ${y0 + s * 16 * sc}, ${p5x} ${y0 + s * 4 * sc}, ${p5x} ${y0}`;
    path += ` L ${x1} ${y0}`;
  }

  // 2. Right Edge: from (x1, y0) to (x1, y1)
  if (col === PIECE_COLS - 1) {
    path += ` L ${x1} ${y1}`;
  } else {
    let dir: number;
    let oy = 0;
    let sc = 1;
    if (cutPattern) {
      const vCut = cutPattern.vertical[`${col},${row}`];
      dir = vCut.dir;
      oy = vCut.neckOffset;
      sc = vCut.neckSize;
    } else {
      dir = PIECE_EDGES[pieceId].right;
    }

    const s = dir; // positive for outward (rightwards)
    const cy = y0 + 50 + oy;
    const p1y = cy - 14 * sc;
    const p5y = cy + 14 * sc;

    path += ` L ${x1} ${p1y}`;
    path += ` C ${x1 + s * 4 * sc} ${p1y}, ${x1 + s * 16 * sc} ${cy - 18 * sc}, ${x1 + s * 18 * sc} ${cy - 10 * sc}`;
    path += ` C ${x1 + s * 19 * sc} ${cy - 6 * sc}, ${x1 + s * 19 * sc} ${cy - 3 * sc}, ${x1 + s * 19 * sc} ${cy}`;
    path += ` C ${x1 + s * 19 * sc} ${cy + 3 * sc}, ${x1 + s * 19 * sc} ${cy + 6 * sc}, ${x1 + s * 18 * sc} ${cy + 10 * sc}`;
    path += ` C ${x1 + s * 16 * sc} ${cy + 18 * sc}, ${x1 + s * 4 * sc} ${p5y}, ${x1} ${p5y}`;
    path += ` L ${x1} ${y1}`;
  }

  // 3. Bottom Edge: from (x1, y1) to (x0, y1)
  if (row === PIECE_ROWS - 1) {
    path += ` L ${x0} ${y1}`;
  } else {
    let dir: number;
    let ox = 0;
    let sc = 1;
    if (cutPattern) {
      const hCut = cutPattern.horizontal[`${col},${row}`];
      dir = hCut.dir;
      ox = hCut.neckOffset;
      sc = hCut.neckSize;
    } else {
      dir = PIECE_EDGES[pieceId].bottom;
    }

    const s = dir; // positive for outward (downwards)
    const cx = x0 + 50 + ox;
    const p1x = cx + 14 * sc;
    const p5x = cx - 14 * sc;

    path += ` L ${p1x} ${y1}`;
    path += ` C ${p1x} ${y1 + s * 4 * sc}, ${cx + 18 * sc} ${y1 + s * 16 * sc}, ${cx + 10 * sc} ${y1 + s * 18 * sc}`;
    path += ` C ${cx + 6 * sc} ${y1 + s * 19 * sc}, ${cx + 3 * sc} ${y1 + s * 19 * sc}, ${cx} ${y1 + s * 19 * sc}`;
    path += ` C ${cx - 3 * sc} ${y1 + s * 19 * sc}, ${cx - 6 * sc} ${y1 + s * 19 * sc}, ${cx - 10 * sc} ${y1 + s * 18 * sc}`;
    path += ` C ${cx - 18 * sc} ${y1 + s * 16 * sc}, ${p5x} ${y1 + s * 4 * sc}, ${p5x} ${y1}`;
    path += ` L ${x0} ${y1}`;
  }

  // 4. Left Edge: from (x0, y1) to (x0, y0)
  if (col === 0) {
    path += ` L ${x0} ${y0}`;
  } else {
    let dir: number;
    let oy = 0;
    let sc = 1;
    if (cutPattern) {
      const vCut = cutPattern.vertical[`${col - 1},${row}`];
      dir = -vCut.dir;
      oy = vCut.neckOffset;
      sc = vCut.neckSize;
    } else {
      dir = PIECE_EDGES[pieceId].left;
    }

    const s = -dir; // negative for outward (leftwards)
    const cy = y0 + 50 + oy;
    const p1y = cy + 14 * sc;
    const p5y = cy - 14 * sc;

    path += ` L ${x0} ${p1y}`;
    path += ` C ${x0 + s * 4 * sc} ${p1y}, ${x0 + s * 16 * sc} ${cy + 18 * sc}, ${x0 + s * 18 * sc} ${cy + 10 * sc}`;
    path += ` C ${x0 + s * 19 * sc} ${cy + 6 * sc}, ${x0 + s * 19 * sc} ${cy + 3 * sc}, ${x0 + s * 19 * sc} ${cy}`;
    path += ` C ${x0 + s * 19 * sc} ${cy - 3 * sc}, ${x0 + s * 19 * sc} ${cy - 6 * sc}, ${x0 + s * 18 * sc} ${cy - 10 * sc}`;
    path += ` C ${x0 + s * 16 * sc} ${cy - 18 * sc}, ${x0 + s * 4 * sc} ${p5y}, ${x0} ${p5y}`;
    path += ` L ${x0} ${y0}`;
  }

  path += ' Z';
  return path;
}

/**
 * Calculates slot index (0..11) from viewport client pointer coordinates (x, y)
 * relative to the board's bounding client rect.
 * Returns null if pointer is outside the board.
 */
export function detectSlotFromPoint(
  clientX: number,
  clientY: number,
  boardRect: DOMRect | null,
  tolerancePx: number = 24
): number | null {
  if (!boardRect) return null;

  if (
    clientX < boardRect.left - tolerancePx ||
    clientX > boardRect.right + tolerancePx ||
    clientY < boardRect.top - tolerancePx ||
    clientY > boardRect.bottom + tolerancePx
  ) {
    return null;
  }

  const clampedX = Math.max(boardRect.left, Math.min(boardRect.right, clientX));
  const clampedY = Math.max(boardRect.top, Math.min(boardRect.bottom, clientY));

  const relX = (clampedX - boardRect.left) / boardRect.width;
  const relY = (clampedY - boardRect.top) / boardRect.height;

  const col = Math.min(PIECE_COLS - 1, Math.max(0, Math.floor(relX * PIECE_COLS)));
  const row = Math.min(PIECE_ROWS - 1, Math.max(0, Math.floor(relY * PIECE_ROWS)));

  return row * PIECE_COLS + col;
}

/**
 * Visual state of a slot on the board.
 * Crucial PRD Rule: NO slot has any highlight state that depends on which piece is selected.
 * When dragging or hovering, the slot gets the SAME neutral white glow whether right or wrong.
 */
export type SlotVisualState = 'empty' | 'hovered' | 'error' | 'filled';

export function getSlotVisualState(
  slotIndex: number,
  filledSlots: (number | null)[],
  hoveredSlotIndex: number | null,
  errorSlotIndex: number | null,
  selectedPieceId: number | null
): SlotVisualState {
  // Deliberately ignore selectedPieceId: slot visual state must never reveal piece hints
  void selectedPieceId;
  if (filledSlots[slotIndex] !== null) {
    return 'filled';
  }
  if (errorSlotIndex === slotIndex) {
    return 'error';
  }
  if (hoveredSlotIndex === slotIndex) {
    return 'hovered';
  }
  return 'empty';
}
