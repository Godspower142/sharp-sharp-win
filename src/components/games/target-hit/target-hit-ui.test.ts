import { describe, it, expect } from 'vitest';
import {
  calculateAccuracyDisplay,
  getStreakLabel,
  getDespawnRingProgress,
  calculateInterpolatedPosition,
  getPixelHitRadius,
} from './target-hit-math';
import { MovingTargetDef } from '@engines/target-hit/types';

describe('Target Hit UI Math & Logic', () => {
  describe('calculateAccuracyDisplay', () => {
    it('returns "--" before any targets are presented/resolved', () => {
      expect(calculateAccuracyDisplay(0, 0)).toBe('--');
    });

    it('calculates correct accuracy percentage once targets are presented', () => {
      expect(calculateAccuracyDisplay(1, 1)).toBe('100%');
      expect(calculateAccuracyDisplay(1, 2)).toBe('50%');
      expect(calculateAccuracyDisplay(15, 20)).toBe('75%');
      expect(calculateAccuracyDisplay(0, 5)).toBe('0%');
    });

    it('clamps display safely within [0%, 100%]', () => {
      expect(calculateAccuracyDisplay(-2, 10)).toBe('0%');
      expect(calculateAccuracyDisplay(25, 20)).toBe('100%');
    });
  });

  describe('getStreakLabel', () => {
    it('returns null for single hit or zero streak', () => {
      expect(getStreakLabel(0)).toBeNull();
      expect(getStreakLabel(1)).toBeNull();
    });

    it('returns formatted streak label for streaks >= 2', () => {
      expect(getStreakLabel(2)).toBe('x2 streak!');
      expect(getStreakLabel(3)).toBe('x3 streak!');
      expect(getStreakLabel(7)).toBe('x7 streak!');
    });
  });

  describe('getDespawnRingProgress', () => {
    const spawnTimeMs = 1000;
    const lifetimeMs = 2500;

    it('returns progress 1.0 and yellow-400 at start of target lifetime', () => {
      const res = getDespawnRingProgress(1000, spawnTimeMs, lifetimeMs);
      expect(res.progress).toBe(1);
      expect(res.color).toBe('#FACC15');
    });

    it('turns amber when less than 60% lifetime remains', () => {
      // 50% remaining (1250ms passed)
      const res = getDespawnRingProgress(2250, spawnTimeMs, lifetimeMs);
      expect(res.progress).toBeCloseTo(0.5, 2);
      expect(res.color).toBe('#F59E0B');
    });

    it('turns red when less than 30% lifetime remains', () => {
      // 20% remaining (2000ms passed)
      const res = getDespawnRingProgress(3000, spawnTimeMs, lifetimeMs);
      expect(res.progress).toBeCloseTo(0.2, 2);
      expect(res.color).toBe('#EF4444');
    });

    it('clamps progress to 0 when time expires', () => {
      const res = getDespawnRingProgress(4000, spawnTimeMs, lifetimeMs);
      expect(res.progress).toBe(0);
      expect(res.color).toBe('#EF4444');
    });
  });

  describe('calculateInterpolatedPosition', () => {
    const target: MovingTargetDef = {
      id: 1,
      spawnTimeMs: 1000,
      lifetimeMs: 2500,
      startX: 0.5,
      startY: 0.5,
      vx: 0.05,
      vy: -0.05,
      radius: 0.09,
    };

    it('is inactive before spawnTimeMs', () => {
      const pos = calculateInterpolatedPosition(target, 500);
      expect(pos.isActive).toBe(false);
    });

    it('is inactive after lifetimeMs expires', () => {
      const pos = calculateInterpolatedPosition(target, 4000);
      expect(pos.isActive).toBe(false);
    });

    it('interpolates position and calculates dynamic 3D tilt while active', () => {
      // 1 sec into movement
      const pos = calculateInterpolatedPosition(target, 2000);
      expect(pos.isActive).toBe(true);
      expect(pos.x).toBeCloseTo(0.55, 2);
      expect(pos.y).toBeCloseTo(0.45, 2);
      expect(pos.tiltDeg).toBe(Math.round(0.05 * 120));
    });

    it('clamps coordinates safely within arena play bounds [0.08, 0.92]', () => {
      const fastTarget: MovingTargetDef = {
        ...target,
        startX: 0.9,
        vx: 0.5,
      };
      const pos = calculateInterpolatedPosition(fastTarget, 2000);
      expect(pos.x).toBe(0.92);
    });
  });

  describe('Engine Hit Radius Threshold Check', () => {
    it('verifies normalized 0.09 radius is strictly greater than 22px at 360px arena width', () => {
      const radiusAt360 = getPixelHitRadius(0.09, 360);
      expect(radiusAt360).toBe(32.4);
      expect(radiusAt360).toBeGreaterThan(22);
    });

    it('verifies normalized 0.09 radius is strictly greater than 22px even at compact 320px arena width', () => {
      const radiusAt320 = getPixelHitRadius(0.09, 320);
      expect(radiusAt320).toBe(28.8);
      expect(radiusAt320).toBeGreaterThan(22);
    });
  });
});

