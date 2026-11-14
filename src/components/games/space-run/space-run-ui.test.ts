import { describe, it, expect } from 'vitest';
import {
  calculatePerspectiveScale,
  calculatePerspectiveY,
  calculatePerspectiveX,
  calculateBankAngle,
  getShipStyle,
  getShipTransform,
  getLanePan,
  getEngineLoopParameters,
  mapKeyboardLaneChange,
  mapTouchLaneChange,
  isNearMiss,
  calculateStarStretch,
  COURSE_DURATION_MS,
} from './space-run-math';
import { LaneIndex } from '@engines/space-run/types';

// ── 1. Ship transform: NO rotate / skew / scale at any lane ─────────────────
describe('Ship transform — no rotate / skew / scale', () => {
  const lanes: LaneIndex[] = [0, 1, 2];
  it.each(lanes)('lane %i: transform contains only translateX and translateY', (lane) => {
    const style = getShipStyle(lane);
    const t = style.transform as string;
    expect(t).not.toMatch(/rotate/i);
    expect(t).not.toMatch(/skew/i);
    // "scale" may not appear at all, or only inside translateX — ensure no standalone scale(...)
    expect(t).not.toMatch(/(?<![a-zA-Z])scale\s*\(/);
    expect(t).toMatch(/translateX/);
  });

  it('getShipTransform returns no rotate/skew at all three lanes', () => {
    const transforms = [getShipTransform(0), getShipTransform(1), getShipTransform(2)];
    transforms.forEach((t) => {
      expect(t).not.toMatch(/rotate/i);
      expect(t).not.toMatch(/skew/i);
    });
  });

  it('calculateBankAngle always returns 0', () => {
    expect(calculateBankAngle(0, 1)).toBe(0);
    expect(calculateBankAngle(1, 0)).toBe(0);
    expect(calculateBankAngle(1, 2)).toBe(0);
    expect(calculateBankAngle(1.5, 1)).toBe(0);
  });
});

// ── 2. Lane change input mapping ─────────────────────────────────────────────
describe('Lane change input mapping', () => {
  describe('mapKeyboardLaneChange — arrows and A/D', () => {
    it('ArrowLeft moves left', () => expect(mapKeyboardLaneChange('ArrowLeft', 2, false)).toBe(1));
    it('ArrowRight moves right', () => expect(mapKeyboardLaneChange('ArrowRight', 0, false)).toBe(1));
    it('a moves left', () => expect(mapKeyboardLaneChange('a', 1, false)).toBe(0));
    it('A moves left', () => expect(mapKeyboardLaneChange('A', 1, false)).toBe(0));
    it('d moves right', () => expect(mapKeyboardLaneChange('d', 1, false)).toBe(2));
    it('D moves right', () => expect(mapKeyboardLaneChange('D', 1, false)).toBe(2));
    it('clamps at lane 0 on left press', () => expect(mapKeyboardLaneChange('ArrowLeft', 0, false)).toBe(0));
    it('clamps at lane 2 on right press', () => expect(mapKeyboardLaneChange('ArrowRight', 2, false)).toBe(2));
    it('ignores auto-repeat', () => {
      expect(mapKeyboardLaneChange('ArrowLeft', 1, true)).toBeNull();
      expect(mapKeyboardLaneChange('ArrowRight', 1, true)).toBeNull();
    });
    it('returns null for unrelated keys', () => expect(mapKeyboardLaneChange('Space', 1, false)).toBeNull());
  });

  describe('mapTouchLaneChange — tap and swipe', () => {
    it('tap-left moves left from center', () => expect(mapTouchLaneChange('tap-left', 1)).toBe(0));
    it('tap-right moves right from center', () => expect(mapTouchLaneChange('tap-right', 1)).toBe(2));
    it('swipe-left moves left', () => expect(mapTouchLaneChange('swipe-left', 2)).toBe(1));
    it('swipe-right moves right', () => expect(mapTouchLaneChange('swipe-right', 0)).toBe(1));
    it('clamps tap-left at lane 0', () => expect(mapTouchLaneChange('tap-left', 0)).toBe(0));
    it('clamps tap-right at lane 2', () => expect(mapTouchLaneChange('tap-right', 2)).toBe(2));
  });
});

// ── 3. Engine loop parameters change monotonically 0→60 s ───────────────────
describe('getEngineLoopParameters — monotonically increasing', () => {
  it('cutoffFreq rises monotonically', () => {
    const vals = [0, 10, 20, 30, 40, 50, 60].map((t) => getEngineLoopParameters(t).cutoffFreq);
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThanOrEqual(vals[i - 1]);
  });
  it('hissGain rises monotonically', () => {
    const vals = [0, 15, 30, 45, 60].map((t) => getEngineLoopParameters(t).hissGain);
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThanOrEqual(vals[i - 1]);
  });
  it('sawFreq rises monotonically', () => {
    const vals = [0, 20, 40, 60].map((t) => getEngineLoopParameters(t).sawFreq);
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThanOrEqual(vals[i - 1]);
  });
});

// ── 4. Lane stereo panning returns exact values ──────────────────────────────
describe('getLanePan — stereo panning', () => {
  it('lane 0 (left) → -0.4', () => expect(getLanePan(0)).toBe(-0.4));
  it('lane 1 (center) → 0', () => expect(getLanePan(1)).toBe(0));
  it('lane 2 (right) → +0.4', () => expect(getLanePan(2)).toBe(0.4));
});

// ── 5. Missing audio file falls back to synthesis (no crash) ─────────────────
describe('SoundManager fallback when audio file is missing', () => {
  it('play() with uncached gameId does not throw', async () => {
    // Dynamically import to stay isolated
    const { soundManager } = await import('@/lib/audio/SoundManager');
    expect(() => soundManager.play('token-pickup', 'space-run')).not.toThrow();
  });

  it('playSpatial() with uncached gameId does not throw', async () => {
    const { soundManager } = await import('@/lib/audio/SoundManager');
    expect(() => soundManager.playSpatial('near-miss', 'space-run', -0.4)).not.toThrow();
  });
});

// ── 6. On-screen buttons and LEFT/CENTER/RIGHT strings are not rendered ─────
describe('On-screen control buttons removal', () => {
  it('SpaceRunGame source does not contain on-screen lane buttons or LEFT/CENTER/RIGHT strings', async () => {
    const fs = await import('fs');
    const path = await import('path');
    const gameFilePath = path.resolve(__dirname, 'SpaceRunGame.tsx');
    const content = fs.readFileSync(gameFilePath, 'utf8');

    expect(content).not.toMatch(/aria-label=["']Steer Left["']/i);
    expect(content).not.toMatch(/aria-label=["']Steer Center["']/i);
    expect(content).not.toMatch(/aria-label=["']Steer Right["']/i);
    expect(content).not.toMatch(/<span>Left<\/span>/);
    expect(content).not.toMatch(/<span>Center<\/span>/);
    expect(content).not.toMatch(/<span>Right<\/span>/);
  });
});

// ── Existing perspective / near-miss / starfield tests ───────────────────────
describe('Space Run — Perspective Projection & Flight Math', () => {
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
    expect(calculatePerspectiveY(0)).toBe(22);
    expect(calculatePerspectiveY(0.5)).toBeGreaterThan(22);
    expect(calculatePerspectiveY(0.5)).toBeLessThan(82);
    expect(calculatePerspectiveY(1.0)).toBe(82);
  });

  it('perspective X spreads lanes outwards as they approach the camera', () => {
    expect(calculatePerspectiveX(1, 0)).toBe(50);
    expect(calculatePerspectiveX(1, 1)).toBe(50);
    const leftHorizon = calculatePerspectiveX(0, 0);
    const rightHorizon = calculatePerspectiveX(2, 0);
    const leftBottom = calculatePerspectiveX(0, 1);
    const rightBottom = calculatePerspectiveX(2, 1);
    expect(leftHorizon).toBeGreaterThan(leftBottom);
    expect(rightHorizon).toBeLessThan(rightBottom);
    expect(rightBottom - leftBottom).toBeGreaterThan((rightHorizon - leftHorizon) * 2);
  });

  it('correctly detects near-misses on adjacent lanes without collision', () => {
    const p: LaneIndex = 1;
    expect(isNearMiss(p, [0], 0.95)).toBe(true);
    expect(isNearMiss(p, [2], 0.95)).toBe(true);
    expect(isNearMiss(p, [1], 0.95)).toBe(false);
    expect(isNearMiss(p, [0, 1], 0.95)).toBe(false);
    expect(isNearMiss(p, [0], 0.3)).toBe(false);
  });

  it('starfield stretch increases with elapsed flight time', () => {
    const s0 = calculateStarStretch(0);
    const s30 = calculateStarStretch(30000);
    const s60 = calculateStarStretch(COURSE_DURATION_MS);
    expect(s0).toBe(1.0);
    expect(s30).toBeGreaterThan(s0);
    expect(s60).toBeGreaterThan(s30);
    expect(s60).toBeCloseTo(2.4, 1);
  });
});
