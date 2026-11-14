import { describe, it, expect } from 'vitest';
import { PitchLadder, PENTATONIC_SCALE_HZ } from './pitch-ladder';
import { getCascadePraise, FORBIDDEN_PRAISE_WORDS, containsForbiddenPraise } from './cascade-praise';
import { Match3TracePlayer } from './Match3TracePlayer';
import { SweetMatchEngine, traceMove } from '@engines/sweet-match';
import fs from 'fs';
import path from 'path';

describe('Match-3 Shared Layer & Sweet Match Tests', () => {
  // ── 1. Pitch Ladder ────────────────────────────────────────────────────────
  describe('Pitch Ladder', () => {
    it('defines an 8-note pentatonic scale and traceMove helper', () => {
      expect(PENTATONIC_SCALE_HZ.length).toBe(8);
      expect(typeof traceMove).toBe('function');
      expect(FORBIDDEN_PRAISE_WORDS.length).toBeGreaterThan(0);
    });

    it('maps steps 1 to 10 to the right notes and caps after step 8', () => {
      // Step 1: C5
      expect(PitchLadder.getBaseFrequency(1)).toBe(523.25);
      // Step 2: D5
      expect(PitchLadder.getBaseFrequency(2)).toBe(587.33);
      // Step 3: E5
      expect(PitchLadder.getBaseFrequency(3)).toBe(659.25);
      // Step 4: G5
      expect(PitchLadder.getBaseFrequency(4)).toBe(783.99);
      // Step 5: A5
      expect(PitchLadder.getBaseFrequency(5)).toBe(880.0);
      // Step 6: C6
      expect(PitchLadder.getBaseFrequency(6)).toBe(1046.5);
      // Step 7: D6
      expect(PitchLadder.getBaseFrequency(7)).toBe(1174.66);
      // Step 8: E6
      expect(PitchLadder.getBaseFrequency(8)).toBe(1318.51);
      // Step 9 and 10: Cap at Step 8 (E6)
      expect(PitchLadder.getBaseFrequency(9)).toBe(1318.51);
      expect(PitchLadder.getBaseFrequency(10)).toBe(1318.51);
    });

    it('resets per move back to step 1', () => {
      const ladder = new PitchLadder();
      ladder.setStep(5);
      expect(ladder.getStep()).toBe(5);
      ladder.reset();
      expect(ladder.getStep()).toBe(1);
    });

    it('calculates ascending frequencies within group and clamps detune to +/- 2%', () => {
      const f0 = PitchLadder.getPopFrequency(1, 0, 0);
      const f1 = PitchLadder.getPopFrequency(1, 1, 0);
      const f2 = PitchLadder.getPopFrequency(1, 2, 0);

      expect(f1).toBeGreaterThan(f0);
      expect(f2).toBeGreaterThan(f1);

      // Verify detune bounds (+/- 2%)
      const fMax = PitchLadder.getPopFrequency(1, 0, 0.05); // Should clamp to +0.02
      const fMin = PitchLadder.getPopFrequency(1, 0, -0.05); // Should clamp to -0.02
      expect(fMax).toBeCloseTo(523.25 * 1.02, 1);
      expect(fMin).toBeCloseTo(523.25 * 0.98, 1);
    });
  });

  // ── 2. Cascade Praise Tiers ────────────────────────────────────────────────
  describe('Cascade Praise Tiers', () => {
    it('returns null for step 1 and correct praise labels for steps 2 to 6+', () => {
      expect(getCascadePraise(1)).toBeNull();
      expect(getCascadePraise(2)?.label).toBe('Nice');
      expect(getCascadePraise(3)?.label).toBe('Great');
      expect(getCascadePraise(4)?.label).toBe('Super');
      expect(getCascadePraise(5)?.label).toBe('Mega');
      expect(getCascadePraise(6)?.label).toBe('Epic');
      expect(getCascadePraise(7)?.label).toBe('Epic');
      expect(getCascadePraise(10)?.label).toBe('Epic');
    });

    it('scales screen shake with cascade step up to 6 px', () => {
      const p2 = getCascadePraise(2)!;
      const p3 = getCascadePraise(3)!;
      const p4 = getCascadePraise(4)!;
      const p5 = getCascadePraise(5)!;
      const p6 = getCascadePraise(6)!;

      expect(p2.shakePx).toBeLessThan(p3.shakePx);
      expect(p3.shakePx).toBeLessThan(p4.shakePx);
      expect(p4.shakePx).toBeLessThan(p5.shakePx);
      expect(p5.shakePx).toBeLessThanOrEqual(p6.shakePx);
      expect(p6.shakePx).toBeLessThanOrEqual(6.0);
    });
  });

  // ── 3. Originality & Forbidden Praise Words Scan ───────────────────────────
  describe('Originality Rule & Forbidden Words Scanner', () => {
    it('containsForbiddenPraise identifies forbidden praise words', () => {
      expect(containsForbiddenPraise('Tasty!')).toBe(true);
      expect(containsForbiddenPraise('Delicious match')).toBe(true);
      expect(containsForbiddenPraise('Divine combo')).toBe(true);
      expect(containsForbiddenPraise('Sugar Crush')).toBe(true);
      expect(containsForbiddenPraise('Candy Boom')).toBe(true);
      expect(containsForbiddenPraise('Super! Nice Epic')).toBe(false);
    });

    it('ensures SweetMatchGame source does not use forbidden praise words or Candy Boom', () => {
      const gameFilePath = path.resolve(__dirname, '../sweet-match/SweetMatchGame.tsx');
      const content = fs.readFileSync(gameFilePath, 'utf8');

      // Ensure "Candy Boom" never appears
      expect(content).not.toMatch(/Candy\s*Boom/i);

      // Ensure forbidden praise words do not appear in UI strings
      expect(content).not.toMatch(/["']\s*Tasty!?\s*["']/i);
      expect(content).not.toMatch(/["']\s*Delicious!?\s*["']/i);
      expect(content).not.toMatch(/["']\s*Divine!?\s*["']/i);
      expect(content).not.toMatch(/["']\s*Sugar\s*Crush!?\s*["']/i);
    });
  });

  // ── 4. Trace Player Input Lock During Cascade ──────────────────────────────
  describe('Match3TracePlayer Input Locking', () => {
    it('never accepts input during an active cascade animation', () => {
      const player = new Match3TracePlayer();
      expect(player.canAcceptInput()).toBe(true);

      const mockTrace = {
        isValid: true,
        from: { r: 0, c: 2 },
        to: { r: 1, c: 2 },
        steps: [
          {
            step: 1,
            matches: [
              {
                candyType: 'lollipop' as const,
                cells: [
                  { r: 0, c: 0 },
                  { r: 0, c: 1 },
                  { r: 0, c: 2 },
                ],
              },
            ],
            removals: [
              { pos: { r: 0, c: 0 }, candyType: 'lollipop' as const, groupSize: 3 },
              { pos: { r: 0, c: 1 }, candyType: 'lollipop' as const, groupSize: 3 },
              { pos: { r: 0, c: 2 }, candyType: 'lollipop' as const, groupSize: 3 },
            ],
            falls: [],
            refills: [],
            pointsEarned: 30,
            comboBonusEarned: 0,
            gridAfterStep: [],
          },
        ],
        finalGrid: [],
        totalPoints: 30,
        comboCount: 0,
      };

      const callbacks = {
        onSwapStart: () => {},
        onSwapRevert: () => {},
        onSquashPieces: () => {},
        onClearPieces: () => {},
        onGravityAndRefill: () => {},
        onStepScore: () => {},
        onSpawnParticles: () => {},
        onSpawnFloatingScores: () => {},
        onStarSweep: () => {},
        onPlaySound: () => {},
        onComplete: () => {},
      };

      player.play(mockTrace, callbacks, () => '#F43F5E');

      // While playing, input MUST be strictly locked
      expect(player.canAcceptInput()).toBe(false);
      expect(player.isBusy()).toBe(true);

      player.stop();
      expect(player.canAcceptInput()).toBe(true);
    });
  });

  // ── 5. Sweet Match Scoring Invariants ──────────────────────────────────────
  describe('Sweet Match Scoring Rules Verification', () => {
    it('scores a 3-match as exactly 30 points (3 * 10)', () => {
      const engine = new SweetMatchEngine();
      const config = engine.createConfig('score-test-3match');
      let state = engine.init(config);

      state.grid[0][0] = 'lollipop';
      state.grid[0][1] = 'lollipop';
      state.grid[0][2] = 'chocolate';
      state.grid[1][2] = 'lollipop';

      state = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 2 },
        to: { r: 1, c: 2 },
        t: 1000,
      });

      // Exactly 30 points for the 3-match (plus any gravity cascades)
      expect(state.history[0].cascades[0].pointsEarned).toBe(30);
    });

    it('scores a 4-match as 60 points (4 * 10 + 20 group bonus)', () => {
      const engine = new SweetMatchEngine();
      const config = engine.createConfig('score-test-4match');
      let state = engine.init(config);

      state.grid[0][0] = 'gummy_bear';
      state.grid[0][1] = 'gummy_bear';
      state.grid[0][2] = 'gummy_bear';
      state.grid[0][3] = 'chocolate';
      state.grid[1][3] = 'gummy_bear';

      state = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 3 },
        to: { r: 1, c: 3 },
        t: 1000,
      });

      // 4 candies * 10 = 40 + 20 bonus = 60
      expect(state.history[0].cascades[0].pointsEarned).toBe(60);
    });
  });
});
