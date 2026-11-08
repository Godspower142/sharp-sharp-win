import { describe, it, expect, beforeEach } from 'vitest';
import {
  getWordHuntDifficulty,
  setWordHuntDifficulty,
  advanceWordHuntDifficulty,
} from '@/lib/api/demo';
import {
  getSnappedLine,
  getWordFromPositions,
} from './word-hunt-math';
import { WordHuntAudioSynthesizer } from './WordHuntAudio';

describe('Word Hunt UI & Progression Unit Tests', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  describe('Level Progression Logic', () => {
    it('starts on easy difficulty by default', () => {
      expect(getWordHuntDifficulty()).toBe('easy');
    });

    it('advances from easy to medium after a round with >= 7 words found', () => {
      setWordHuntDifficulty('easy');
      const res = advanceWordHuntDifficulty(7);
      expect(res.previousLevel).toBe('easy');
      expect(res.newLevel).toBe('medium');
      expect(res.advanced).toBe(true);
      expect(getWordHuntDifficulty()).toBe('medium');
    });

    it('advances from medium to hard after another round with >= 7 words found', () => {
      setWordHuntDifficulty('medium');
      const res = advanceWordHuntDifficulty(8);
      expect(res.previousLevel).toBe('medium');
      expect(res.newLevel).toBe('hard');
      expect(res.advanced).toBe(true);
      expect(getWordHuntDifficulty()).toBe('hard');
    });

    it('remains at hard after finding >= 7 words (cap at hard)', () => {
      setWordHuntDifficulty('hard');
      const res = advanceWordHuntDifficulty(10);
      expect(res.previousLevel).toBe('hard');
      expect(res.newLevel).toBe('hard');
      expect(res.advanced).toBe(false);
      expect(getWordHuntDifficulty()).toBe('hard');
    });

    it('stays on the same level after a failed round (< 7 words found)', () => {
      setWordHuntDifficulty('medium');
      const res = advanceWordHuntDifficulty(5);
      expect(res.previousLevel).toBe('medium');
      expect(res.newLevel).toBe('medium');
      expect(res.advanced).toBe(false);
      expect(getWordHuntDifficulty()).toBe('medium');

      setWordHuntDifficulty('easy');
      const resEasy = advanceWordHuntDifficulty(6);
      expect(resEasy.previousLevel).toBe('easy');
      expect(resEasy.newLevel).toBe('easy');
      expect(resEasy.advanced).toBe(false);
      expect(getWordHuntDifficulty()).toBe('easy');
    });
  });

  describe('Straight-Line Snapping in all 8 directions', () => {
    it('snaps accurately across horizontal directions', () => {
      const right = getSnappedLine({ r: 4, c: 2 }, { r: 4, c: 7 });
      expect(right.length).toBe(6);
      expect(right[right.length - 1]).toEqual({ r: 4, c: 7 });

      const left = getSnappedLine({ r: 4, c: 7 }, { r: 4, c: 2 });
      expect(left.length).toBe(6);
      expect(left[left.length - 1]).toEqual({ r: 4, c: 2 });
    });

    it('snaps accurately across vertical directions', () => {
      const down = getSnappedLine({ r: 1, c: 5 }, { r: 6, c: 5 });
      expect(down.length).toBe(6);
      expect(down[down.length - 1]).toEqual({ r: 6, c: 5 });

      const up = getSnappedLine({ r: 6, c: 5 }, { r: 1, c: 5 });
      expect(up.length).toBe(6);
      expect(up[up.length - 1]).toEqual({ r: 1, c: 5 });
    });

    it('snaps accurately across forward and backward diagonals', () => {
      const downRight = getSnappedLine({ r: 1, c: 1 }, { r: 5, c: 5 });
      expect(downRight.length).toBe(5);

      const upRight = getSnappedLine({ r: 5, c: 1 }, { r: 1, c: 5 });
      expect(upRight.length).toBe(5);

      const upLeft = getSnappedLine({ r: 6, c: 6 }, { r: 2, c: 2 });
      expect(upLeft.length).toBe(5);

      const downLeft = getSnappedLine({ r: 2, c: 6 }, { r: 6, c: 2 });
      expect(downLeft.length).toBe(5);
    });

    it('extracts word correctly from positions list', () => {
      const sampleGrid = [
        ['N', 'A', 'I', 'R', 'A'],
        ['E', 'W', 'A', 'X', 'Y'],
        ['K', 'A', 'N', 'O', 'Z'],
      ];
      const positions = [
        { r: 0, c: 0 },
        { r: 0, c: 1 },
        { r: 0, c: 2 },
        { r: 0, c: 3 },
        { r: 0, c: 4 },
      ];
      expect(getWordFromPositions(sampleGrid, positions)).toBe('NAIRA');
    });
  });

  describe('Audio Synthesizer Mute State', () => {
    it('is muted by default and toggles cleanly', () => {
      const audio = new WordHuntAudioSynthesizer();
      expect(audio.getMuted()).toBe(true);
      audio.setMuted(false);
      expect(audio.getMuted()).toBe(false);
      audio.setMuted(true);
      expect(audio.getMuted()).toBe(true);
    });
  });
});
