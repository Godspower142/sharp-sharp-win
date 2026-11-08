import { describe, it, expect } from 'vitest';
import {
  calculateGroupScorePreview,
  isPosInGroup,
  shouldCancelRelease,
  calculateManhattanDistance,
  calculateRippleDelayMs,
  getFruitJuiceColors,
  DEFAULT_SCORING_CONFIG,
} from './fruit-smash-math';
import { GridPos } from '@engines/fruit-smash/types';

describe('Fruit Smash UI Logic Tests', () => {
  describe('Group Score Preview Calculation', () => {
    it('returns ineligible status and helpful prompt for single fruit', () => {
      const preview = calculateGroupScorePreview(1, DEFAULT_SCORING_CONFIG);
      expect(preview.isEligible).toBe(false);
      expect(preview.totalPoints).toBe(0);
      expect(preview.previewText).toBe('Need 2+ to match');
    });

    it('correctly calculates points for minimum group size of 2 (no bonus)', () => {
      const preview = calculateGroupScorePreview(2, DEFAULT_SCORING_CONFIG);
      expect(preview.isEligible).toBe(true);
      expect(preview.basePoints).toBe(30);
      expect(preview.bonus).toBe(0);
      expect(preview.totalPoints).toBe(30);
      expect(preview.previewText).toBe('2 fruits, +30');
    });

    it('correctly calculates points for group of 4 (no bonus)', () => {
      const preview = calculateGroupScorePreview(4, DEFAULT_SCORING_CONFIG);
      expect(preview.isEligible).toBe(true);
      expect(preview.basePoints).toBe(60);
      expect(preview.bonus).toBe(0);
      expect(preview.totalPoints).toBe(60);
      expect(preview.previewText).toBe('4 fruits, +60');
    });

    it('adds +50 Mega Smash bonus for groups of 5 or more', () => {
      const preview = calculateGroupScorePreview(5, DEFAULT_SCORING_CONFIG);
      expect(preview.isEligible).toBe(true);
      expect(preview.basePoints).toBe(75);
      expect(preview.bonus).toBe(50);
      expect(preview.totalPoints).toBe(125);
      expect(preview.previewText).toContain('+50 bonus!');
      expect(preview.previewText).toBe('5 fruits, +125 (+50 bonus!)');
    });

    it('scales points with +50 bonus for larger combo groups of 8', () => {
      const preview = calculateGroupScorePreview(8, DEFAULT_SCORING_CONFIG);
      expect(preview.isEligible).toBe(true);
      expect(preview.basePoints).toBe(120);
      expect(preview.bonus).toBe(50);
      expect(preview.totalPoints).toBe(170);
      expect(preview.previewText).toBe('8 fruits, +170 (+50 bonus!)');
    });
  });

  describe('Cancel-on-Slide and Group Containment', () => {
    const group: GridPos[] = [
      { r: 2, c: 3 },
      { r: 2, c: 4 },
      { r: 3, c: 4 },
    ];

    it('recognizes cells inside the active group', () => {
      expect(isPosInGroup({ r: 2, c: 3 }, group)).toBe(true);
      expect(isPosInGroup({ r: 3, c: 4 }, group)).toBe(true);
    });

    it('recognizes cells outside the active group', () => {
      expect(isPosInGroup({ r: 1, c: 3 }, group)).toBe(false);
      expect(isPosInGroup({ r: 0, c: 0 }, group)).toBe(false);
    });

    it('handles null position or empty group safely', () => {
      expect(isPosInGroup(null, group)).toBe(false);
      expect(isPosInGroup({ r: 2, c: 3 }, null)).toBe(false);
      expect(isPosInGroup({ r: 2, c: 3 }, [])).toBe(false);
    });

    it('cancels release when pointer slides outside the group', () => {
      // Inside group -> do not cancel
      expect(shouldCancelRelease({ r: 2, c: 4 }, group)).toBe(false);
      // Slipped to a neighbor outside the group -> cancel
      expect(shouldCancelRelease({ r: 1, c: 4 }, group)).toBe(true);
      // Slipped off board (null) -> cancel
      expect(shouldCancelRelease(null, group)).toBe(true);
    });
  });

  describe('Ripple Delay and Distance Calculation', () => {
    const origin: GridPos = { r: 2, c: 2 };

    it('computes 0ms delay for the origin tile itself', () => {
      const delay = calculateRippleDelayMs(origin, { r: 2, c: 2 });
      expect(delay).toBe(0);
    });

    it('computes 40ms delay for immediate orthogonal neighbors (dist 1)', () => {
      const delay = calculateRippleDelayMs(origin, { r: 2, c: 3 }, 40);
      expect(delay).toBe(40);
    });

    it('computes 80ms delay for distance 2 neighbors', () => {
      const delay = calculateRippleDelayMs(origin, { r: 4, c: 2 }, 40);
      expect(delay).toBe(80);
    });

    it('calculates accurate Manhattan distance', () => {
      expect(calculateManhattanDistance({ r: 0, c: 0 }, { r: 3, c: 4 })).toBe(7);
      expect(calculateManhattanDistance({ r: 5, c: 5 }, { r: 5, c: 5 })).toBe(0);
    });
  });

  describe('Fruit Palette Resolution', () => {
    it('returns vivid primary, glow, and particle colors for all fruit types', () => {
      const wm = getFruitJuiceColors('watermelon');
      expect(wm.primary).toBe('#E11D48');
      expect(wm.particle).toBe('#FB7185');

      const org = getFruitJuiceColors('orange');
      expect(org.primary).toBe('#EA580C');

      const straw = getFruitJuiceColors('strawberry');
      expect(straw.particle).toBe('#F43F5E');

      const ban = getFruitJuiceColors('banana');
      expect(ban.primary).toBe('#EAB308');

      const grape = getFruitJuiceColors('grape');
      expect(grape.primary).toBe('#9333EA');
    });
  });
});

