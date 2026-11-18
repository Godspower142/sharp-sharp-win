import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  NUM_SLICES,
  SLICE_ANGLE,
  HALF_SLICE_ANGLE,
  getSliceCenterAngle,
  getSliceTargetAngle,
  calculateFinalSpinAngle,
  isSliceUnderPointer,
  calculatePegCrossingTimes,
} from './spin-wheel-math';
import { WHEEL_SLICES, SPIN_AND_WIN_DEFAULTS, SpinAndWinEngine } from '@engines/spin-and-win';
import { GAME_MANIFESTS } from '@/lib/audio/SoundManager';
import { SLICE_COLORS } from './SpinAndWinGame';

describe('Spin & Win Comprehensive UI, Math & Sound Unit Tests', () => {
  const engine = new SpinAndWinEngine();

  // ─────────────────────────────────────────────────────────────────────────
  // 1. ENGINE SPECIFICATION & PRD INTEGRITY
  // ─────────────────────────────────────────────────────────────────────────
  describe('Engine Segments Specification & PRD Integrity', () => {
    it('has exactly 8 official engine slices with exact labels, badges and virtual points', () => {
      expect(WHEEL_SLICES.length).toBe(8);
      expect(NUM_SLICES).toBe(8);
      expect(SLICE_ANGLE).toBe(45);
      expect(HALF_SLICE_ANGLE).toBe(22.5);

      const expectedSlices = [
        { index: 0, label: 'Lucky Star', badge: '🌟', virtualPoints: 50 },
        { index: 1, label: 'Booster', badge: '🔥', virtualPoints: 20 },
        { index: 2, label: 'Lightning', badge: '⚡', virtualPoints: 40 },
        { index: 3, label: 'Gem', badge: '💎', virtualPoints: 100 },
        { index: 4, label: 'Clover', badge: '🍀', virtualPoints: 30 },
        { index: 5, label: 'Crown', badge: '👑', virtualPoints: 150 },
        { index: 6, label: 'Bullseye', badge: '🎯', virtualPoints: 25 },
        { index: 7, label: 'Rocket', badge: '🚀', virtualPoints: 60 },
      ];

      expectedSlices.forEach((exp, idx) => {
        const slice = WHEEL_SLICES[idx];
        expect(slice.index).toBe(exp.index);
        expect(slice.label).toBe(exp.label);
        expect(slice.badge).toBe(exp.badge);
        expect(slice.virtualPoints).toBe(exp.virtualPoints);
      });
    });

    it('requires exactly 3 spins per play session from defaults', () => {
      expect(SPIN_AND_WIN_DEFAULTS.totalSpins).toBe(3);
    });

    it('ensures brand palette alternates around the 8 segments so no neighbours match', () => {
      expect(SLICE_COLORS.length).toBe(8);
      for (let i = 0; i < 8; i++) {
        const current = SLICE_COLORS[i];
        const next = SLICE_COLORS[(i + 1) % 8];
        expect(current).not.toBe(next);
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 2. SEGMENT ANGLES & POINTER ALIGNMENT FOR ALL 8 SEGMENTS
  // ─────────────────────────────────────────────────────────────────────────
  describe('Segment Angles and Pointer Alignment (PRD: index * 360/8 + half segment)', () => {
    it('calculates slice center angles according to PRD formula: index * 360/8 + half a segment', () => {
      for (let i = 0; i < NUM_SLICES; i++) {
        const expectedAngle = i * 45 + 22.5;
        expect(getSliceCenterAngle(i)).toBe(expectedAngle);
      }
    });

    it('guarantees for all 8 segments the final target angle puts that segment center exactly under the pointer (0 deg)', () => {
      for (let i = 0; i < NUM_SLICES; i++) {
        const targetAngle = getSliceTargetAngle(i);
        const sliceCenter = getSliceCenterAngle(i);
        // (sliceCenter + targetAngle) % 360 must land on 0 or 360 (top pointer)
        const pointerPos = (sliceCenter + targetAngle) % 360;
        expect(Math.abs(pointerPos === 0 ? 0 : pointerPos - 360)).toBeLessThan(0.001);
        expect(isSliceUnderPointer(i, targetAngle)).toBe(true);
      }
    });

    it('guarantees that calculateFinalSpinAngle aligns all 8 segments under the pointer from initial 0 deg', () => {
      const initialRotation = 0;
      for (let i = 0; i < NUM_SLICES; i++) {
        const finalAngle = calculateFinalSpinAngle(initialRotation, i, 6);
        // Must rotate forward at least 6 full turns (2160 deg)
        expect(finalAngle).toBeGreaterThanOrEqual(initialRotation + 6 * 360);
        // Must align slice i under the top pointer
        expect(isSliceUnderPointer(i, finalAngle)).toBe(true);
      }
    });

    it('guarantees that calculateFinalSpinAngle aligns all 8 segments from non-zero and arbitrary rotations', () => {
      const arbitraryRotations = [45, 112.5, 237.8, 720, 2430.5];

      arbitraryRotations.forEach((currRot) => {
        for (let i = 0; i < NUM_SLICES; i++) {
          const finalAngle = calculateFinalSpinAngle(currRot, i, 6);
          expect(finalAngle).toBeGreaterThan(currRot);
          expect(isSliceUnderPointer(i, finalAngle)).toBe(true);
        }
      });
    });

    it('maintains exact alignment through 3 consecutive spins of a play round', () => {
      let cumulativeRotation = 0;
      const sequence = [5, 2, 0]; // Crown (5) -> Lightning (2) -> Lucky Star (0)

      sequence.forEach((sliceIdx) => {
        cumulativeRotation = calculateFinalSpinAngle(cumulativeRotation, sliceIdx, 6);
        expect(isSliceUnderPointer(sliceIdx, cumulativeRotation)).toBe(true);
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3. PEG-TICK RATE DECREASES AS SPEED DECREASES
  // ─────────────────────────────────────────────────────────────────────────
  describe('Peg-Tick Rate Deceleration Physics', () => {
    it('verifies the peg-tick rate decreases (intervals lengthen) as speed decreases towards landing', () => {
      const startRot = 0;
      const finalRot = calculateFinalSpinAngle(startRot, 5, 6); // ~2272.5 degrees
      const crossings = calculatePegCrossingTimes(startRot, finalRot, 3800, 300, 2);

      expect(crossings.length).toBeGreaterThan(10);

      // Compute intervals between consecutive peg ticks
      const intervals: number[] = [];
      for (let i = 1; i < crossings.length; i++) {
        intervals.push(crossings[i] - crossings[i - 1]);
      }

      // First few ticks during fast spin should be rapid (< 100ms)
      const earlyInterval = intervals[1];
      // Last tick before landing should be substantially slower due to cubic ease-out deceleration
      const lateInterval = intervals[intervals.length - 1];

      expect(lateInterval).toBeGreaterThan(earlyInterval * 2);

      // Verify general upward trend of intervals during the last half of the deceleration phase
      const halfIndex = Math.floor(intervals.length / 2);
      const midInterval = intervals[halfIndex];
      expect(lateInterval).toBeGreaterThan(midInterval);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4. UI ALWAYS SHOWS THE ENGINE RESULT (DETERMINISTIC SEED REPLAY)
  // ─────────────────────────────────────────────────────────────────────────
  describe('Engine Determinism & UI State Synchronization', () => {
    it('always shows the exact result determined by the engine across 50 seeded rounds', () => {
      for (let s = 1; s <= 50; s++) {
        const seedStr = `test_seed_round_${s}`;
        const config = engine.createConfig(seedStr);
        let state = engine.init(config);

        for (let spin = 1; spin <= 3; spin++) {
          const action = { type: 'SPIN' as const, t: spin * 1000 };
          state = engine.reduce(state, action);

          const lastResult = state.history[state.history.length - 1];
          const expectedSlice = WHEEL_SLICES[lastResult.sliceIndex];

          expect(lastResult.slice.index).toBe(expectedSlice.index);
          expect(lastResult.slice.label).toBe(expectedSlice.label);
          expect(lastResult.slice.virtualPoints).toBe(expectedSlice.virtualPoints);
          expect(state.badgesCollected).toContain(expectedSlice.badge);
        }

        expect(engine.isFinished(state)).toBe(true);
        expect(state.spinsRemaining).toBe(0);
        expect(state.badgesCollected.length).toBe(3);
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 5. NO FORBIDDEN WORDS IN ANY STRING
  // ─────────────────────────────────────────────────────────────────────────
  describe('PRD Compliance & No Forbidden Gambling Words', () => {
    it('contains no forbidden gambling words (cash, coin, money, jackpot, bet, win big) in UI components', () => {
      const filesToCheck = [
        path.join(__dirname, 'SpinAndWinGame.tsx'),
        path.join(__dirname, 'WheelSliceIcons.tsx'),
        path.join(__dirname, 'spin-wheel-math.ts'),
        path.join(__dirname, 'SpinAndWinAudio.ts'),
      ];

      // Forbidden words regex: standalone cash (not non-cash), coins, money, jackpot, bet, win big
      const forbiddenRegex = /\b(coins?|money|jackpot|\bbet\b|win\s+big)\b|(?<!non-)cash\b/i;

      filesToCheck.forEach((filePath) => {
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8');
          const lines = content.split('\n');
          lines.forEach((line, lineNum) => {
            // Skip comments that describe forbidden words rule or tests
            if (line.includes('forbidden') || line.includes('never show cash')) return;
            const match = line.match(forbiddenRegex);
            if (match) {
              throw new Error(
                `Forbidden word "${match[0]}" found in ${path.basename(filePath)} at line ${
                  lineNum + 1
                }: ${line.trim()}`
              );
            }
          });
        }
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 6. SPIN BUTTON'S CENTRE EQUALS THE WHEEL'S CENTRE
  // ─────────────────────────────────────────────────────────────────────────
  describe('SPIN Button Center Alignment', () => {
    it('verifies that the SPIN hub button is styled to sit exactly at the wheel center', () => {
      const gameFilePath = path.join(__dirname, 'SpinAndWinGame.tsx');
      const gameContent = fs.readFileSync(gameFilePath, 'utf-8');

      // Check for absolute centering classes: top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
      expect(gameContent).toContain('top-1/2');
      expect(gameContent).toContain('left-1/2');
      expect(gameContent).toContain('-translate-x-1/2');
      expect(gameContent).toContain('-translate-y-1/2');
      expect(gameContent).toContain('w-[76px]');
      expect(gameContent).toContain('h-[76px]');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 7. SOUND MANIFEST HAS EVERY EVENT
  // ─────────────────────────────────────────────────────────────────────────
  describe('Sound Manifest Integrity', () => {
    it('guarantees the spin-and-win sound manifest contains all required named events', () => {
      const manifest = GAME_MANIFESTS['spin-and-win'];
      expect(manifest).toBeDefined();
      expect(manifest.gameId).toBe('spin-and-win');

      const requiredEvents = [
        'wind-up',
        'peg-tick',
        'landing',
        'reward-badge',
        'reward-points',
        'done',
        'ui-tap',
        // Backwards-compatible aliases
        'spin',
        'tick',
        'land',
        'win',
      ];

      requiredEvents.forEach((evt) => {
        expect(manifest.files[evt]).toBeDefined();
        expect(typeof manifest.files[evt]).toBe('string');
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 8. ENGINE SCORING & REWARD CASES STILL PASS
  // ─────────────────────────────────────────────────────────────────────────
  describe('Engine Scoring & Reward Invariants', () => {
    it('correctly calculates total score and finishes after exactly 3 spins', () => {
      const config = engine.createConfig('official_test_seed');
      let state = engine.init(config);

      expect(state.spinsUsed).toBe(0);
      expect(state.spinsRemaining).toBe(3);
      expect(state.score).toBe(0);

      // Spin 1
      state = engine.reduce(state, { type: 'SPIN', t: 100 });
      expect(state.spinsUsed).toBe(1);
      expect(state.spinsRemaining).toBe(2);
      expect(state.history.length).toBe(1);

      // Spin 2
      state = engine.reduce(state, { type: 'SPIN', t: 200 });
      expect(state.spinsUsed).toBe(2);
      expect(state.spinsRemaining).toBe(1);
      expect(state.history.length).toBe(2);

      // Spin 3
      state = engine.reduce(state, { type: 'SPIN', t: 300 });
      expect(state.spinsUsed).toBe(3);
      expect(state.spinsRemaining).toBe(0);
      expect(state.isComplete).toBe(true);
      expect(engine.isFinished(state)).toBe(true);

      const res = engine.result(state);
      expect(res.score).toBe(state.score);
      expect(res.success).toBe(true);
      expect(res.tiebreak?.spinsUsed).toBe(3);
      expect(res.tiebreak?.badgesCount).toBe(3);
    });
  });
});
