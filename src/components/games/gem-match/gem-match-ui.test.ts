import { describe, it, expect } from 'vitest';
import { PitchLadder, PENTATONIC_SCALE_HZ } from '../match3/pitch-ladder';
import { getCascadePraise, FORBIDDEN_PRAISE_WORDS, containsForbiddenPraise } from '../match3/cascade-praise';
import { Match3TracePlayer } from '../match3/Match3TracePlayer';
import { GenericMoveTrace } from '../match3/types';
import { GemMatchEngine, traceMove, GemType } from '@engines/gem-match';
import { GEM_PIECE_TYPES, getGemColor } from './GemPieces';
import fs from 'fs';
import path from 'path';

describe('Gem Match UI & Scoring Unit Tests', () => {
  // ── 1. Pitch Ladder & Crystal Tones ────────────────────────────────────────
  describe('Pitch Ladder & Chimes', () => {
    it('defines an 8-note pentatonic scale and traceMove helper', () => {
      expect(PENTATONIC_SCALE_HZ.length).toBe(8);
      expect(typeof traceMove).toBe('function');
      expect(FORBIDDEN_PRAISE_WORDS.length).toBeGreaterThan(0);
    });

    it('maps steps 1 to 10 to correct pentatonic frequencies and caps after step 8', () => {
      expect(PitchLadder.getBaseFrequency(1)).toBe(523.25);
      expect(PitchLadder.getBaseFrequency(2)).toBe(587.33);
      expect(PitchLadder.getBaseFrequency(3)).toBe(659.25);
      expect(PitchLadder.getBaseFrequency(4)).toBe(783.99);
      expect(PitchLadder.getBaseFrequency(5)).toBe(880.0);
      expect(PitchLadder.getBaseFrequency(6)).toBe(1046.5);
      expect(PitchLadder.getBaseFrequency(7)).toBe(1174.66);
      expect(PitchLadder.getBaseFrequency(8)).toBe(1318.51);
      expect(PitchLadder.getBaseFrequency(9)).toBe(1318.51);
      expect(PitchLadder.getBaseFrequency(10)).toBe(1318.51);
    });

    it('resets per move back to step 1', () => {
      const ladder = new PitchLadder();
      ladder.setStep(6);
      expect(ladder.getStep()).toBe(6);
      ladder.reset();
      expect(ladder.getStep()).toBe(1);
    });
  });

  // ── 2. Cascade Praise Tiers ────────────────────────────────────────────────
  describe('Cascade Praise Tiers', () => {
    it('returns null for step 1 and exact approved tiers for steps 2 to 6+', () => {
      expect(getCascadePraise(1)).toBeNull();
      expect(getCascadePraise(2)?.label).toBe('Nice');
      expect(getCascadePraise(3)?.label).toBe('Great');
      expect(getCascadePraise(4)?.label).toBe('Super');
      expect(getCascadePraise(5)?.label).toBe('Mega');
      expect(getCascadePraise(6)?.label).toBe('Epic');
      expect(getCascadePraise(7)?.label).toBe('Epic');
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

    it('ensures GemMatchGame source does not use forbidden praise words or Candy Boom', () => {
      const gameFilePath = path.resolve(__dirname, './GemMatchGame.tsx');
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

  // ── 4. Jewel Theme & 7 Faceted Gem Cuts ────────────────────────────────────
  describe('Jewel Theme & 7 Faceted Gem Cuts', () => {
    it('defines 7 distinct gem piece types and colors', () => {
      expect(GEM_PIECE_TYPES.length).toBe(7);
      expect(GEM_PIECE_TYPES).toContain('ruby');
      expect(GEM_PIECE_TYPES).toContain('sapphire');
      expect(GEM_PIECE_TYPES).toContain('emerald');
      expect(GEM_PIECE_TYPES).toContain('amethyst');
      expect(GEM_PIECE_TYPES).toContain('topaz');
      expect(GEM_PIECE_TYPES).toContain('diamond');
      expect(GEM_PIECE_TYPES).toContain('heart_gem');

      GEM_PIECE_TYPES.forEach((type) => {
        const color = getGemColor(type);
        expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      });
    });
  });

  // ── 5. Trace Player Input Lock During Cascade ──────────────────────────────
  describe('Match3TracePlayer Input Locking', () => {
    it('locks input during active cascade playback', () => {
      const player = new Match3TracePlayer();
      expect(player.canAcceptInput()).toBe(true);

      const mockTrace: GenericMoveTrace = {
        isValid: true,
        from: { r: 0, c: 2 },
        to: { r: 1, c: 2 },
        steps: [
          {
            step: 1,
            matches: [
              {
                cells: [
                  { r: 0, c: 0 },
                  { r: 0, c: 1 },
                  { r: 0, c: 2 },
                ],
              },
            ],
            removals: [
              { pos: { r: 0, c: 0 }, groupSize: 3 },
              { pos: { r: 0, c: 1 }, groupSize: 3 },
              { pos: { r: 0, c: 2 }, groupSize: 3 },
            ],
            pointsEarned: 30,
            gridAfterStep: [],
          },
        ],
        finalGrid: [],
        totalPoints: 30,
      };

      player.play(
        mockTrace,
        {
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
        },
        getGemColor
      );

      expect(player.canAcceptInput()).toBe(false);
      player.stop();
      expect(player.canAcceptInput()).toBe(true);
    });
  });

  // ── 6. Gem Match Specific Scoring Cases ────────────────────────────────────
  describe('Gem Match Specific Scoring Rules', () => {
    it('awards exactly 30 points for an isolated 3-match', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('test-score-3');
      const state = engine.init(config);

      // Controlled board
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          state.grid[r][c] = ((r + c) % 2 === 0 ? 'ruby' : 'sapphire') as GemType;
        }
      }
      state.grid[0][0] = 'emerald';
      state.grid[0][1] = 'emerald';
      state.grid[0][2] = 'amethyst';
      state.grid[1][2] = 'emerald';

      const next = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 2 },
        to: { r: 1, c: 2 },
        t: 1000,
      });

      expect(next.history[0].cascades[0].pointsEarned).toBe(30);
    });

    it('awards exactly 90 points for a 4-match (40 + 50 bonus)', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('test-score-4');
      const state = engine.init(config);

      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          state.grid[r][c] = ((r + c) % 2 === 0 ? 'ruby' : 'sapphire') as GemType;
        }
      }
      state.grid[0][0] = 'topaz';
      state.grid[0][1] = 'topaz';
      state.grid[0][2] = 'topaz';
      state.grid[0][3] = 'diamond';
      state.grid[1][3] = 'topaz';

      const next = engine.reduce(state, {
        type: 'SWAP',
        from: { r: 0, c: 3 },
        to: { r: 1, c: 3 },
        t: 1000,
      });

      expect(next.history[0].cascades[0].pointsEarned).toBe(90);
    });

    it('awards exactly +50 bonus for 5 unused moves once target is met', () => {
      const engine = new GemMatchEngine();
      const config = engine.createConfig('test-unused-5');
      const state = engine.init(config);

      state.score = 700;
      state.isTargetReached = true;
      state.targetReachedAtMove = 25;
      state.movesUsed = 25;
      state.movesRemaining = 5;

      const finished = engine.finishEarly(state);
      expect(finished.score).toBe(750);
      expect(finished.unusedMoveBonusAwarded).toBe(true);
      expect(finished.isComplete).toBe(true);
    });
  });
});
