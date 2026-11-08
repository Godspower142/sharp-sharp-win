import { describe, it, expect } from 'vitest';
import {
  calculatePerspectiveScale,
  calculatePerspectiveY,
  calculatePerspectiveX,
  calculateBankAngle,
  isNearMiss,
  calculateStarStretch,
  COURSE_DURATION_MS,
} from './space-run-math';
import { LaneIndex } from '@engines/space-run/types';

describe('Space Run UI - Perspective Projection & Flight Math', () => {
  it('perspective scale increases monotonically from horizon to player', () => {
    const scaleHorizon = calculatePerspectiveScale(0.0);
    const scaleMid = calculatePerspectiveScale(0.5);
    const scalePlayer = calculatePerspectiveScale(1.0);

    expect(scaleHorizon).toBeGreaterThanOrEqual(0.15);
    expect(scaleHorizon).toBeLessThan(scaleMid);
    expect(scaleMid).toBeLessThan(scalePlayer);
    expect(scalePlayer).toBeGreaterThanOrEqual(1.0);
  });

  it('perspective Y position projects downward from horizon (22%) to player line (82%)', () => {
    const y0 = calculatePerspectiveY(0);
    const y50 = calculatePerspectiveY(0.5);
    const y100 = calculatePerspectiveY(1.0);

    expect(y0).toBe(22);
    expect(y50).toBeGreaterThan(22);
    expect(y50).toBeLessThan(82);
    expect(y100).toBe(82);
  });

  it('perspective X spreads lanes outwards as they approach the camera', () => {
    const center0 = calculatePerspectiveX(1, 0);
    const center100 = calculatePerspectiveX(1, 1);
    expect(center0).toBe(50);
    expect(center100).toBe(50);

    // Left lane (0) and Right lane (2)
    const leftHorizon = calculatePerspectiveX(0, 0);
    const rightHorizon = calculatePerspectiveX(2, 0);
    const horizonSpread = rightHorizon - leftHorizon;

    const leftBottom = calculatePerspectiveX(0, 1);
    const rightBottom = calculatePerspectiveX(2, 1);
    const bottomSpread = rightBottom - leftBottom;

    // Lanes should be narrower at horizon and wider at bottom
    expect(leftHorizon).toBeGreaterThan(leftBottom);
    expect(rightHorizon).toBeLessThan(rightBottom);
    expect(bottomSpread).toBeGreaterThan(horizonSpread * 2);
  });

  it('calculates ship banking tilt during lane transitions', () => {
    // Ship moving from Lane 1 to Lane 0 (leftward)
    const bankLeft = calculateBankAngle(1, 0);
    expect(bankLeft).toBe(-20);

    // Ship moving from Lane 1 to Lane 2 (rightward)
    const bankRight = calculateBankAngle(1, 2);
    expect(bankRight).toBe(20);

    // Ship settled at target lane
    const bankSettled = calculateBankAngle(1, 1);
    expect(bankSettled).toBe(0);

    // Small interpolation difference
    const bankSlight = calculateBankAngle(1.2, 1);
    expect(bankSlight).toBeCloseTo(-4, 1);
  });

  it('correctly detects near-misses on adjacent lanes without collision', () => {
    const playerLane: LaneIndex = 1; // Center lane

    // Obstacle passing in Lane 0 (adjacent) at passing progress (0.95) -> Near miss!
    expect(isNearMiss(playerLane, [0], 0.95)).toBe(true);

    // Obstacle passing in Lane 2 (adjacent) at passing progress (0.95) -> Near miss!
    expect(isNearMiss(playerLane, [2], 0.95)).toBe(true);

    // Obstacle hits player (Lane 1) -> Crash, NOT near miss
    expect(isNearMiss(playerLane, [1], 0.95)).toBe(false);

    // Obstacle in same lane + adjacent lane (blocked 0 and 1) -> Hits player -> Not near miss
    expect(isNearMiss(playerLane, [0, 1], 0.95)).toBe(false);

    // Obstacle too far upstream (progress 0.3) -> Not near miss yet
    expect(isNearMiss(playerLane, [0], 0.3)).toBe(false);
  });

  it('starfield stretch increases with elapsed flight time', () => {
    const stretch0 = calculateStarStretch(0);
    const stretch30s = calculateStarStretch(30000);
    const stretch60s = calculateStarStretch(COURSE_DURATION_MS);

    expect(stretch0).toBe(1.0);
    expect(stretch30s).toBeGreaterThan(stretch0);
    expect(stretch60s).toBeGreaterThan(stretch30s);
    expect(stretch60s).toBeCloseTo(2.4, 1);
  });
});

