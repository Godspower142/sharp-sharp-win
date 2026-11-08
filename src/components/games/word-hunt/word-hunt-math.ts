export interface GridPos {
  r: number;
  c: number;
}

export const DIRECTIONS_8 = [
  { dr: 0, dc: 1 }, // Right
  { dr: 1, dc: 1 }, // Down-Right
  { dr: 1, dc: 0 }, // Down
  { dr: 1, dc: -1 }, // Down-Left
  { dr: 0, dc: -1 }, // Left
  { dr: -1, dc: -1 }, // Up-Left
  { dr: -1, dc: 0 }, // Up
  { dr: -1, dc: 1 }, // Up-Right
];

/**
 * Given a start position and an end/current position on a grid, snaps the vector
 * to the nearest of the 8 straight directions (horizontal, vertical, or diagonal)
 * and returns the line of coordinates from start to end (clamped to grid boundaries).
 */
export function getSnappedLine(
  start: GridPos,
  current: GridPos,
  rows: number = 10,
  cols: number = 10
): GridPos[] {
  const dr = current.r - start.r;
  const dc = current.c - start.c;

  if (dr === 0 && dc === 0) {
    return [{ r: start.r, c: start.c }];
  }

  // Snap direction vector using angle
  const angle = Math.atan2(dr, dc);
  const octant = Math.round(angle / (Math.PI / 4));
  const unitDc = Math.round(Math.cos(octant * (Math.PI / 4)));
  const unitDr = Math.round(Math.sin(octant * (Math.PI / 4)));

  // Distance in grid steps: Chebyshev distance
  const maxSteps = Math.max(Math.abs(dr), Math.abs(dc));

  const path: GridPos[] = [];
  for (let step = 0; step <= maxSteps; step++) {
    const r = start.r + unitDr * step;
    const c = start.c + unitDc * step;
    if (r < 0 || r >= rows || c < 0 || c >= cols) {
      break;
    }
    path.push({ r, c });
  }

  return path.length > 0 ? path : [{ r: start.r, c: start.c }];
}

/**
 * Checks if two grid positions lie on a straight line (horizontal, vertical, or diagonal).
 */
export function isStraightLine(p1: GridPos, p2: GridPos): boolean {
  const dr = Math.abs(p2.r - p1.r);
  const dc = Math.abs(p2.c - p1.c);
  return dr === 0 || dc === 0 || dr === dc;
}

/**
 * Extracts candidate word string from a list of positions given a 2D letter grid.
 */
export function getWordFromPositions(
  grid: string[][],
  positions: GridPos[]
): string {
  let word = '';
  for (const pos of positions) {
    if (
      pos.r >= 0 &&
      pos.r < grid.length &&
      pos.c >= 0 &&
      pos.c < (grid[0]?.length ?? 0)
    ) {
      word += grid[pos.r][pos.c];
    }
  }
  return word;
}
