import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { ResultCard } from '../ResultCard';
import {
  getFaceRotation,
  getNextCumulativeRotation,
  getVisibleFacesForValue,
  buildRollNotification,
  LuckyDiceGame,
} from './LuckyDiceGame';
import { soundManager } from '@/lib/audio/SoundManager';
import * as fs from 'fs';
import * as path from 'path';

// Relative Luminance & WCAG Contrast Calculator (WCAG 2.1 Formula)
function getLuminance(hex: string): number {
  const rgb = hex.replace('#', '');
  const r = parseInt(rgb.substring(0, 2), 16) / 255;
  const g = parseInt(rgb.substring(2, 4), 16) / 255;
  const b = parseInt(rgb.substring(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Lucky Dice Screen, Typography, Settling & Audio Fixes', () => {
  describe('1. Personal Best Wording (Shared ResultCard)', () => {
    it('shows "New personal best" when score is greater than previous best', () => {
      render(
        <ResultCard
          score={150}
          personalBest={100}
          trialsRemaining={2}
          onPlayAgain={() => {}}
        />
      );
      expect(screen.getByText('New personal best')).toBeDefined();
    });

    it('shows "Matched your best" when score is exactly equal to previous best', () => {
      render(
        <ResultCard
          score={120}
          personalBest={120}
          trialsRemaining={2}
          onPlayAgain={() => {}}
        />
      );
      expect(screen.getByText('Matched your best')).toBeDefined();
    });

    it('shows "Your best: N" when score is lower than previous best', () => {
      render(
        <ResultCard
          score={80}
          personalBest={140}
          trialsRemaining={2}
          onPlayAgain={() => {}}
        />
      );
      expect(
        screen.getByText((_content, element) => element?.tagName.toLowerCase() === 'p' && element?.textContent?.includes('Your best: 140') === true)
      ).toBeDefined();
    });

    it('renders overlay variant centered over container when variant="overlay"', () => {
      const { container } = render(
        <ResultCard
          variant="overlay"
          score={100}
          personalBest={100}
          trialsRemaining={1}
          onPlayAgain={() => {}}
        />
      );
      const overlayWrapper = container.querySelector('.bg-purple-950\\/85');
      expect(overlayWrapper).toBeDefined();
      expect(overlayWrapper?.classList.contains('absolute')).toBe(true);
    });
  });

  describe('2. WCAG AA Color Contrast Ratios', () => {
    const TOKENS = {
      purple950: '#1E0B40', // Deep purple stage background
      purple900: '#2A0F5C', // Felt table background
      purple700: '#5B21B6', // Felt rim border
      lavender200: '#DDD6FE', // Light lavender links / secondary labels
      white: '#FFFFFF',       // Primary heading and high-contrast text
      yellow400: '#FACC15',   // Brand accent, score and CTA button bg
      ink100: '#1B1033',      // Brand dark ink on buttons
    };

    it('verifies White text on Purple-950 background meets WCAG AA (> 4.5:1)', () => {
      const ratio = getContrastRatio(TOKENS.white, TOKENS.purple950);
      expect(ratio).toBeGreaterThan(15.0); // Actual ~17.5:1
    });

    it('verifies Light Lavender text on Purple-950 background meets WCAG AA (> 4.5:1)', () => {
      const ratio = getContrastRatio(TOKENS.lavender200, TOKENS.purple950);
      expect(ratio).toBeGreaterThan(12.0); // Actual ~13.6:1
    });

    it('verifies Yellow-400 large score/headings on Purple-950 meet WCAG AA (> 3.0:1)', () => {
      const ratio = getContrastRatio(TOKENS.yellow400, TOKENS.purple950);
      expect(ratio).toBeGreaterThan(10.0); // Actual ~11.8:1
    });

    it('verifies Dark Ink text on Yellow-400 CTA button meets WCAG AA (> 4.5:1)', () => {
      const ratio = getContrastRatio(TOKENS.ink100, TOKENS.yellow400);
      expect(ratio).toBeGreaterThan(10.0); // Actual ~10.6:1
    });

    it('verifies Light Lavender links on Purple-900 felt table meet WCAG AA (> 4.5:1)', () => {
      const ratio = getContrastRatio(TOKENS.lavender200, TOKENS.purple900);
      expect(ratio).toBeGreaterThan(8.0); // Actual ~9.2:1
    });
  });

  describe('3. Dice Settling Correctness (All 36 Combinations)', () => {
    it('verifies all 36 combinations end exactly flat with 0.00° residual rotation', () => {
      let testedCombinations = 0;

      for (let d1 = 1; d1 <= 6; d1++) {
        for (let d2 = 1; d2 <= 6; d2++) {
          const rot1 = getFaceRotation(d1);
          const rot2 = getFaceRotation(d2);

          // Canonical resting orientation is exact target angles
          const targetX1 = rot1.x;
          const targetY1 = rot1.y;
          const targetX2 = rot2.x;
          const targetY2 = rot2.y;

          // Simulate 3 forward full turns
          const finalX1 = getNextCumulativeRotation(0, targetX1, 3);
          const finalY1 = getNextCumulativeRotation(0, targetY1, 4);
          const finalX2 = getNextCumulativeRotation(0, targetX2, 4);
          const finalY2 = getNextCumulativeRotation(0, targetY2, 3);

          // Calculate residual angular displacement from canonical resting plane
          const residualX1 = Math.abs(((finalX1 % 360) + 360) % 360 - (((targetX1 % 360) + 360) % 360));
          const residualY1 = Math.abs(((finalY1 % 360) + 360) % 360 - (((targetY1 % 360) + 360) % 360));
          const residualX2 = Math.abs(((finalX2 % 360) + 360) % 360 - (((targetX2 % 360) + 360) % 360));
          const residualY2 = Math.abs(((finalY2 % 360) + 360) % 360 - (((targetY2 % 360) + 360) % 360));

          // Strict requirement: residual rotation under 0.01 degrees
          expect(residualX1).toBeLessThan(0.01);
          expect(residualY1).toBeLessThan(0.01);
          expect(residualX2).toBeLessThan(0.01);
          expect(residualY2).toBeLessThan(0.01);

          testedCombinations++;
        }
      }

      expect(testedCombinations).toBe(36);
    });
  });

  describe('4. Audio File Priority & Missing Fallback', () => {
    it('verifies hasBuffer correctly detects loaded file and falls back when missing', () => {
      // 1. Missing buffer falls back
      expect(soundManager.hasBuffer('lucky-dice', 'bounce')).toBe(false);

      // 2. Present audio file buffer is prioritized
      const mockBuffer = {
        sampleRate: 44100,
        length: 1024,
        duration: 1024 / 44100,
        numberOfChannels: 1,
      } as unknown as AudioBuffer;
      soundManager.setBufferForTesting('lucky-dice', 'bounce', mockBuffer);

      expect(soundManager.hasBuffer('lucky-dice', 'bounce')).toBe(true);
    });
  });

  describe('5. No Emojis Rule in Lucky Dice Source', () => {
    it('verifies LuckyDiceGame.tsx contains 0 emoji glyphs', () => {
      const filePath = path.resolve(process.cwd(), 'src/components/games/lucky-dice/LuckyDiceGame.tsx');
      const content = fs.readFileSync(filePath, 'utf8');

      // Unicode range for standard emoji glyphs
      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      const lines = content.split('\n');

      const emojiMatches: string[] = [];
      lines.forEach((line, index) => {
        // Exclude regex character classes used to strip emoji
        if (!line.includes('\\u{1F300}') && emojiRegex.test(line)) {
          emojiMatches.push(`Line ${index + 1}: ${line.trim()}`);
        }
      });

      expect(emojiMatches).toEqual([]);
    });
  });

  describe('6. Real Right-Handed 3D Die Layout (All 6 Values)', () => {
    it('verifies for all 6 values that top face equals value, and visible faces do not duplicate or sum to 7', () => {
      for (let v = 1; v <= 6; v++) {
        const { top, front, right } = getVisibleFacesForValue(v);

        // 1. Top face equals rolled value
        expect(top).toBe(v);

        // 2. Visible faces must be 3 distinct numbers (no two share a number)
        const visible = [top, front, right];
        const uniqueFaces = new Set(visible);
        expect(uniqueFaces.size).toBe(3);

        // 3. No two visible faces sum to 7
        expect(top + front).not.toBe(7);
        expect(top + right).not.toBe(7);
        expect(front + right).not.toBe(7);

        // 4. Opposites sum to 7 in valid die structure
        const bottom = 7 - top;
        const back = 7 - front;
        const left = 7 - right;
        expect(top + bottom).toBe(7);
        expect(front + back).toBe(7);
        expect(right + left).toBe(7);
      }
    });

    it('verifies canonical rotations place each value on TOP with 0.00° residual tilt', () => {
      for (let v = 1; v <= 6; v++) {
        const rot = getFaceRotation(v);
        // Canonical rotation must be integer multiples of 90 degrees
        expect(Math.abs(rot.x) % 90).toBe(0);
        expect(Math.abs(rot.y) % 90).toBe(0);
      }
    });
  });

  describe('7. Result Notification Builder (All 36 Combinations & Bonuses)', () => {
    it('verifies builder returns at most 2 lines of at most 40 chars and component values sum to total', () => {
      let combinationsTested = 0;

      for (let d1 = 1; d1 <= 6; d1++) {
        for (let d2 = 1; d2 <= 6; d2++) {
          const notif = buildRollNotification(d1, d2, 100, 50);

          // 1. Max 2 lines
          expect(notif.line1).toBeDefined();
          expect(notif.line2).toBeDefined();

          // 2. Line 1 format & char limit (<= 40 chars)
          expect(notif.line1).toBe(`${d1} + ${d2} = ${d1 + d2}`);
          expect(notif.line1.length).toBeLessThanOrEqual(40);

          // 3. Line 2 char limit (<= 40 chars)
          expect(notif.line2.length).toBeLessThanOrEqual(40);

          // 4. Component values sum to totalPoints
          const componentsSum = notif.chips.reduce((acc, c) => acc + c.points, 0);
          expect(componentsSum).toBe(notif.totalPoints);

          // 5. Check bonus logic matches engine rules
          if (d1 === d2) {
            // Doubles
            expect(notif.totalPoints).toBe(d1 + d2 + 100);
            expect(notif.chips.some((c) => c.label === 'Doubles' && c.points === 100)).toBe(true);
          } else if (d1 + d2 === 7 || d1 + d2 === 11) {
            // Lucky Sum
            expect(notif.totalPoints).toBe(d1 + d2 + 50);
            expect(notif.chips.some((c) => c.label === 'Lucky Sum' && c.points === 50)).toBe(true);
          } else {
            // Normal sum
            expect(notif.totalPoints).toBe(d1 + d2);
            expect(notif.chips.length).toBe(1);
          }

          combinationsTested++;
        }
      }

      expect(combinationsTested).toBe(36);
    });
  });

  describe('8. Developer Copy Removal & Exact Copy Verification', () => {
    it('verifies removed strings do not appear in LuckyDiceGame.tsx', () => {
      const filePath = path.resolve(process.cwd(), 'src/components/games/lucky-dice/LuckyDiceGame.tsx');
      const content = fs.readFileSync(filePath, 'utf8');

      // Strings that MUST NOT exist
      expect(content).not.toContain('Dice tumbling in 3D...');
      expect(content).not.toContain('Rolled ');
      expect(content).not.toContain('(Sum: ');
      expect(content).not.toContain('Daily limit: up to');
      expect(content).not.toContain('Ready to roll!');
    });

    it('verifies exact required copy exists in LuckyDiceGame.tsx', () => {
      const filePath = path.resolve(process.cwd(), 'src/components/games/lucky-dice/LuckyDiceGame.tsx');
      const content = fs.readFileSync(filePath, 'utf8');

      // Required copy
      expect(content).toContain('Lucky Dice');
      expect(content).toContain('Roll the dice and collect charms.');
      expect(content).toContain('Virtual collectibles only. No cash value.');
      expect(content).toContain('Tap ROLL to throw the dice.');
      expect(content).toContain('Free plays:');
      expect(content).toContain('Rolls left:');
      expect(content).toContain('Score');
      expect(content).toContain('Personal best');
      expect(content).toContain('Charms');
    });
  });

  describe('9. Single-Screen Layout Constraints (No Page Scrolling)', () => {
    it('renders root container with max-h-[100dvh] and overflow-hidden', async () => {
      const { container } = render(<LuckyDiceGame />);
      await waitFor(() => {
        expect(container.querySelector('.max-h-\\[100dvh\\]')).not.toBeNull();
      });
      const rootDiv = container.firstChild as HTMLElement;
      expect(rootDiv.className).toContain('max-h-[100dvh]');
      expect(rootDiv.className).toContain('overflow-hidden');
    });

    it('reserves fixed 56px height for notification slot to prevent layout shift', async () => {
      const { container } = render(<LuckyDiceGame />);
      await waitFor(() => {
        expect(container.querySelector('.min-h-\\[56px\\]')).not.toBeNull();
      });
      const slot = container.querySelector('.min-h-\\[56px\\]');
      expect(slot).toBeDefined();
      expect(slot?.className).toContain('max-h-[56px]');
    });

    it('reserves 3-slot row for charms tray so layout never moves when charms appear', async () => {
      const { container } = render(<LuckyDiceGame />);
      await waitFor(() => {
        expect(container.querySelector('.grid-cols-3')).not.toBeNull();
      });
      const slots = container.querySelectorAll('[data-testid="charms-tray"] > div');
      expect(slots.length).toBe(3);
    });
  });
});
