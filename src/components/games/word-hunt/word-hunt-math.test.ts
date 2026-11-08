import { describe, it, expect } from 'vitest';
import {
  getSnappedLine,
  isStraightLine,
  getWordFromPositions,
} from './word-hunt-math';

describe('word-hunt-math Unit Tests', () => {
  it('identifies straight lines correctly', () => {
    // Horizontal
    expect(isStraightLine({ r: 2, c: 1 }, { r: 2, c: 5 })).toBe(true);
    // Vertical
    expect(isStraightLine({ r: 1, c: 3 }, { r: 6, c: 3 })).toBe(true);
    // Diagonal down-right
    expect(isStraightLine({ r: 1, c: 1 }, { r: 4, c: 4 })).toBe(true);
    // Diagonal up-right
    expect(isStraightLine({ r: 5, c: 2 }, { r: 2, c: 5 })).toBe(true);
    // Non-straight / knight's move
    expect(isStraightLine({ r: 1, c: 1 }, { r: 3, c: 2 })).toBe(false);
  });

  it('snaps dragging lines to 8-directions accurately', () => {
    // Pure horizontal
    const lineH = getSnappedLine({ r: 0, c: 0 }, { r: 0, c: 3 });
    expect(lineH).toEqual([
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 0, c: 3 },
    ]);

    // Pure vertical
    const lineV = getSnappedLine({ r: 0, c: 2 }, { r: 3, c: 2 });
    expect(lineV).toEqual([
      { r: 0, c: 2 },
      { r: 1, c: 2 },
      { r: 2, c: 2 },
      { r: 3, c: 2 },
    ]);

    // Diagonal down-right
    const lineD = getSnappedLine({ r: 1, c: 1 }, { r: 3, c: 3 });
    expect(lineD).toEqual([
      { r: 1, c: 1 },
      { r: 2, c: 2 },
      { r: 3, c: 3 },
    ]);

    // Backwards horizontal (right to left)
    const lineRevH = getSnappedLine({ r: 0, c: 4 }, { r: 0, c: 1 });
    expect(lineRevH).toEqual([
      { r: 0, c: 4 },
      { r: 0, c: 3 },
      { r: 0, c: 2 },
      { r: 0, c: 1 },
    ]);

    // Snapping an off-axis move to nearest axis (e.g. slight jitter)
    const lineJitter = getSnappedLine({ r: 2, c: 2 }, { r: 2, c: 5 });
    expect(lineJitter.length).toBe(4);
    expect(lineJitter[0]).toEqual({ r: 2, c: 2 });
    expect(lineJitter[3]).toEqual({ r: 2, c: 5 });
  });

  it('extracts word string from positions', () => {
    const grid = [
      ['A', 'B', 'C', 'D'],
      ['E', 'F', 'G', 'H'],
      ['I', 'J', 'K', 'L'],
    ];

    const positions = [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
    ];
    expect(getWordFromPositions(grid, positions)).toBe('ABC');

    const diag = [
      { r: 0, c: 0 },
      { r: 1, c: 1 },
      { r: 2, c: 2 },
    ];
    expect(getWordFromPositions(grid, diag)).toBe('AFK');
  });
});

