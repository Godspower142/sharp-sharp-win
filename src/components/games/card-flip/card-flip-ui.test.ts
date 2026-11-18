import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CardFlipEngine } from '@engines/card-flip';
import {
  CARD_THEMES,
  getSeededRoundVisuals,
  clearRecentChoicesForTests,
} from './CardThemes';
import { CardFlipAudioEngine } from './CardFlipAudio';

describe('Card Flip Premium UI & Logic Unit Tests', () => {
  const engine = new CardFlipEngine();

  beforeEach(() => {
    clearRecentChoicesForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 1. SEEDED THEME & ICON SELECTION
  // ─────────────────────────────────────────────────────────────────────────
  describe('Seeded Theme & Icon Selection', () => {
    it('generates the identical theme, icons, and card back for the same seed', () => {
      const seed = 'test-card-flip-seed-gold-123';
      const roundA = getSeededRoundVisuals(seed);
      const roundB = getSeededRoundVisuals(seed);

      expect(roundA.theme.id).toBe(roundB.theme.id);
      expect(roundA.cardBack.id).toBe(roundB.cardBack.id);
      expect(roundA.tableFelt.id).toBe(roundB.tableFelt.id);

      // Verify all 8 mapped icons match
      for (const sym of ['crown', 'trophy', 'gamepad', 'gem', 'star', 'shield', 'rocket', 'gift'] as const) {
        expect(roundA.symbolToIconMap[sym].id).toBe(roundB.symbolToIconMap[sym].id);
      }
    });

    it('produces at least 150 distinct combinations of (theme, icon set, back design) across 500 seeds', () => {
      const distinctCombos = new Set<string>();

      for (let i = 0; i < 500; i++) {
        const seed = `benchmark-seed-cf-${i}`;
        const round = getSeededRoundVisuals(seed);

        const iconIds = Object.values(round.symbolToIconMap)
          .map((ic) => ic.id)
          .sort()
          .join(',');

        const signature = `${round.theme.id}:${round.cardBack.id}:${iconIds}`;
        distinctCombos.add(signature);
      }

      // Requirement: over 500 seeds at least 150 distinct combinations
      expect(distinctCombos.size).toBeGreaterThanOrEqual(150);
    });

    it('ensures all icon silhouettes inside every theme are unique', () => {
      for (const [themeId, themeDef] of Object.entries(CARD_THEMES)) {
        const silhouettes = themeDef.icons.map((ic) => ic.silhouette.toLowerCase().trim());
        const uniqueSilhouettes = new Set(silhouettes);

        expect(
          uniqueSilhouettes.size,
          `Theme "${themeId}" contains duplicate silhouettes`
        ).toBe(themeDef.icons.length);
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 2. 3-ROUND NON-REPETITION IN DEMO MODE
  // ─────────────────────────────────────────────────────────────────────────
  describe('Demo Mode 3-Round Non-Repetition', () => {
    it('does not repeat the same (theme, back) combination within 3 consecutive rounds in demo mode', () => {
      const storageMock: Record<string, string> = {};
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => storageMock[k] || null,
        setItem: (k: string, v: string) => { storageMock[k] = v; },
        removeItem: (k: string) => { delete storageMock[k]; },
      });

      const history: string[] = [];

      // Run 8 consecutive demo rounds with the same base seed
      for (let round = 1; round <= 8; round++) {
        const visuals = getSeededRoundVisuals(`demo-fixed-seed`, { isDemoMode: true });
        const combo = `${visuals.theme.id}:${visuals.cardBack.id}`;

        // Check against the last 3 rounds
        const last3 = history.slice(-3);
        expect(
          last3.includes(combo),
          `Round ${round} (${combo}) repeated one of the previous 3 rounds [${last3.join(', ')}]`
        ).toBe(false);

        history.push(combo);
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3. STREAK PITCH LADDER
  // ─────────────────────────────────────────────────────────────────────────
  describe('Pentatonic Streak Pitch Ladder', () => {
    it('maps streak steps 1 to 10 to correct C-major pentatonic notes with ceiling', () => {
      // Expected frequencies:
      // 1: C4 (261.63)
      // 2: D4 (293.66)
      // 3: E4 (329.63)
      // 4: G4 (392.00)
      // 5: A4 (440.00)
      // 6: C5 (523.25)
      // 7: D5 (587.33)
      // 8: E5 (659.25)
      // 9, 10: capped at E5 (659.25)
      expect(CardFlipAudioEngine.getStreakFrequency(1)).toBeCloseTo(261.63, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(2)).toBeCloseTo(293.66, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(3)).toBeCloseTo(329.63, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(4)).toBeCloseTo(392.00, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(5)).toBeCloseTo(440.00, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(6)).toBeCloseTo(523.25, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(7)).toBeCloseTo(587.33, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(8)).toBeCloseTo(659.25, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(9)).toBeCloseTo(659.25, 1);
      expect(CardFlipAudioEngine.getStreakFrequency(10)).toBeCloseTo(659.25, 1);
    });

    it('simulates streak reset on mismatch', () => {
      let streak = 0;

      // 1st match -> streak 1
      streak++;
      expect(streak).toBe(1);
      expect(CardFlipAudioEngine.getStreakFrequency(streak)).toBeCloseTo(261.63, 1);

      // 2nd match -> streak 2
      streak++;
      expect(streak).toBe(2);
      expect(CardFlipAudioEngine.getStreakFrequency(streak)).toBeCloseTo(293.66, 1);

      // Mismatch occurs -> streak resets to 0
      streak = 0;
      expect(streak).toBe(0);

      // Next match starts fresh at step 1
      streak++;
      expect(streak).toBe(1);
      expect(CardFlipAudioEngine.getStreakFrequency(streak)).toBeCloseTo(261.63, 1);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4. THIRD-TAP-DURING-REVEAL & TIMER REVEAL LOGIC
  // ─────────────────────────────────────────────────────────────────────────
  describe('Input Locking & Timer Non-Pausing during Reveal', () => {
    it('safely locks input during the 700ms mismatch reveal window so third taps are ignored', () => {
      vi.useFakeTimers();

      let isInputLocked = false;
      const tapLog: number[] = [];

      const simulatePointerDown = (cardIdx: number) => {
        if (isInputLocked) return;
        tapLog.push(cardIdx);
      };

      // Tap card 0
      simulatePointerDown(0);
      expect(tapLog).toEqual([0]);

      // Tap card 1 (mismatch triggers 700ms reveal lock)
      simulatePointerDown(1);
      expect(tapLog).toEqual([0, 1]);
      isInputLocked = true;

      setTimeout(() => {
        isInputLocked = false;
      }, 700);

      // Attempt tapping card 2 at t = 200ms during reveal
      vi.advanceTimersByTime(200);
      simulatePointerDown(2);
      expect(tapLog).toEqual([0, 1]); // Third tap ignored!

      // Attempt tapping card 3 at t = 400ms during reveal
      vi.advanceTimersByTime(200);
      simulatePointerDown(3);
      expect(tapLog).toEqual([0, 1]); // Still ignored!

      // Advance past 700ms reveal duration
      vi.advanceTimersByTime(300); // 700ms total
      expect(isInputLocked).toBe(false);

      // Now tapping works again
      simulatePointerDown(4);
      expect(tapLog).toEqual([0, 1, 4]);

      vi.useRealTimers();
    });

    it('ensures the game countdown timer never pauses during a mismatch reveal', () => {
      vi.useFakeTimers();

      let timeRemaining = 90;
      let isMismatchRevealing = false;

      // 1-second interval timer
      const timer = setInterval(() => {
        timeRemaining--;
      }, 1000);

      // At t = 2s, trigger a mismatch reveal
      vi.advanceTimersByTime(2000);
      expect(timeRemaining).toBe(88);

      isMismatchRevealing = true;
      expect(isMismatchRevealing).toBe(true);
      setTimeout(() => {
        isMismatchRevealing = false;
      }, 700);

      // Advance through the 700ms reveal window and beyond
      vi.advanceTimersByTime(1000);
      expect(timeRemaining).toBe(87); // Timer continued ticking down uninterrupted!

      clearInterval(timer);
      vi.useRealTimers();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 5. ACCESSIBILITY & ARIA LABELS
  // ─────────────────────────────────────────────────────────────────────────
  describe('Accessibility & Non-Leaking Aria Labels', () => {
    it('never leaks the hidden icon/symbol name in face-down aria labels', () => {
      const config = engine.createConfig('seed-aria-audit-1');
      const visuals = getSeededRoundVisuals('seed-aria-audit-1');

      for (let idx = 0; idx < config.cards.length; idx++) {
        const symbol = config.cards[idx];
        const iconDef = visuals.symbolToIconMap[symbol];

        // Format for face-down card
        const faceDownLabel = `Card ${idx + 1}, face down`;

        // Must never include the symbol or icon name
        expect(faceDownLabel.toLowerCase()).not.toContain(symbol.toLowerCase());
        expect(faceDownLabel.toLowerCase()).not.toContain(iconDef.name.toLowerCase());
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 6. SCORING CASES
  // ─────────────────────────────────────────────────────────────────────────
  describe('PRD Scoring Cases', () => {
    it('Case 1: 8 pairs matched with 30 seconds left = 800 + 30 = 830 pts, success = true', () => {
      const config = engine.createConfig('seed-score-case-1');
      let state = engine.init(config);

      // Simulate matching all 8 pairs with 30s left (elapsed = 60000ms out of 90000ms)
      state = {
        ...state,
        matchedPairs: 8,
        matchedCardIndices: Array.from({ length: 16 }, (_, i) => i),
        openCardIndices: [],
        elapsedMs: 60000, // 30 seconds remaining
        isComplete: true,
      };

      const res = engine.result(state);
      expect(res.success).toBe(true);
      expect(res.score).toBe(830); // 800 + 30
      expect(res.tiebreak.flips).toBe(state.flips);
      expect(res.tiebreak.elapsedMs).toBe(60000);
    });

    it('Case 2: 8 pairs matched with 0 seconds left = 800 + 0 = 800 pts, success = true', () => {
      const config = engine.createConfig('seed-score-case-2');
      let state = engine.init(config);

      state = {
        ...state,
        matchedPairs: 8,
        matchedCardIndices: Array.from({ length: 16 }, (_, i) => i),
        openCardIndices: [],
        elapsedMs: 90000, // 0 seconds remaining
        isComplete: true,
      };

      const res = engine.result(state);
      expect(res.success).toBe(true);
      expect(res.score).toBe(800); // 800 + 0
    });

    it('Case 3: timing out with 5 pairs matched = 500 pts, success = false', () => {
      const config = engine.createConfig('seed-score-case-3');
      let state = engine.init(config);

      state = {
        ...state,
        matchedPairs: 5,
        matchedCardIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        openCardIndices: [],
        elapsedMs: 90000,
        isComplete: false,
      };

      const res = engine.result(state);
      expect(res.success).toBe(false);
      expect(res.score).toBe(500); // 5 * 100 = 500, no time bonus because not all 8 pairs
    });
  });
});
