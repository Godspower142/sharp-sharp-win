import { describe, it, expect } from 'vitest';
import { calculateStageScale } from './game-stage-math';

describe('calculateStageScale', () => {
  describe('Mobile phone layout (< 768px)', () => {
    it('preserves native 100% width on 360px phones with scale 1.0', () => {
      const res = calculateStageScale(360, 640);
      expect(res.isScaled).toBe(false);
      expect(res.scale).toBe(1);
      expect(res.width).toBe(360);
      expect(res.height).toBe(640 - 48); // 48px top bar
    });

    it('preserves native width on 414px devices with scale 1.0', () => {
      const res = calculateStageScale(414, 896);
      expect(res.isScaled).toBe(false);
      expect(res.scale).toBe(1);
      expect(res.width).toBe(414);
      expect(res.height).toBe(896 - 48);
    });
  });

  describe('Tablet & Desktop scaling (>= 768px)', () => {
    it('scales up container on 768px tablet preserving aspect ratio', () => {
      const res = calculateStageScale(768, 1024, {
        baseWidth: 420,
        baseHeight: 680,
        topBarHeight: 48,
      });

      expect(res.isScaled).toBe(true);
      expect(res.scale).toBeGreaterThan(1);
      expect(res.width).toBeGreaterThan(420);
      expect(res.width).toBeLessThanOrEqual(1100);
      expect(res.height).toBeGreaterThan(680);
    });

    it('scales up container on 1920x1080 desktop capped at maxDesktopWidth 1100px', () => {
      const res = calculateStageScale(1920, 1080, {
        baseWidth: 420,
        baseHeight: 680,
        maxDesktopWidth: 1100,
      });

      expect(res.isScaled).toBe(true);
      expect(res.width).toBeLessThanOrEqual(1100);
      expect(res.scale).toBeGreaterThan(1);
    });

    it('respects custom maxDesktopWidth constraint', () => {
      const customMax = 800;
      const res = calculateStageScale(1440, 900, {
        baseWidth: 420,
        baseHeight: 680,
        maxDesktopWidth: customMax,
      });

      expect(res.width).toBeLessThanOrEqual(customMax);
    });
  });
});

