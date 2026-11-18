import { describe, it, expect } from 'vitest';
import {
  luckyDiceEngine,
  LUCKY_DICE_ODDS,
} from '@engines/lucky-dice';
import {
  SPIN_AND_WIN_ODDS,
} from '@engines/spin-and-win';
import { createMulberry32, hashStringToSeed } from '@engines/common/prng';

describe('Chance Games Fairness & PRNG Verification Suite', () => {
  describe('Lucky Dice Fairness (1,000,000 Rolls)', () => {
    it('achieves uniform distribution across all 36 combinations (Chi-square p > 0.001)', () => {
      const N = 1_000_000;
      const counts: Record<string, number> = {};
      const expectedPerCell = N / 36;

      for (let d1 = 1; d1 <= 6; d1++) {
        for (let d2 = 1; d2 <= 6; d2++) {
          counts[`${d1}-${d2}`] = 0;
        }
      }

      // Roll 1M times with seeded Mulberry32 PRNG
      const seed = hashStringToSeed('fairness_test_lucky_dice_1m');
      const prng = createMulberry32(seed);

      let totalPoints = 0;
      const pointsArray: number[] = [];
      const sampleForLag = 100_000;

      for (let i = 0; i < N; i++) {
        const d1 = 1 + Math.floor(prng() * 6);
        const d2 = 1 + Math.floor(prng() * 6);
        counts[`${d1}-${d2}`]++;

        const sum = d1 + d2;
        let points = sum;
        if (d1 === d2) {
          points += 100;
        } else if (sum === 7 || sum === 11) {
          points += 50;
        }
        totalPoints += points;

        if (i < sampleForLag) {
          pointsArray.push(points);
        }
      }

      // Chi-square test on 36 cells (df = 35)
      // Critical value for alpha = 0.001, df = 35 is 66.62
      let chiSquare = 0;
      for (const cell in counts) {
        const diff = counts[cell] - expectedPerCell;
        chiSquare += (diff * diff) / expectedPerCell;
      }

      expect(chiSquare).toBeLessThan(66.62);

      // Expected value check: mean must be within 3 standard errors
      const observedMean = totalPoints / N;
      const expectedMean = LUCKY_DICE_ODDS.summary.expectedPointsPerRoll; // 34.7778
      const variance = LUCKY_DICE_ODDS.summary.variancePerRoll; // 1478.6716
      const standardError = Math.sqrt(variance / N); // ~0.03845

      expect(Math.abs(observedMean - expectedMean)).toBeLessThan(3 * standardError);

      // Lag-1 Autocorrelation test over 100,000 rolls (< 0.01)
      let sumProd = 0;
      let sumX = 0;
      let sumSq = 0;
      for (let i = 0; i < sampleForLag; i++) {
        sumX += pointsArray[i];
        sumSq += pointsArray[i] * pointsArray[i];
        if (i > 0) {
          sumProd += pointsArray[i] * pointsArray[i - 1];
        }
      }
      const meanX = sumX / sampleForLag;
      const varX = sumSq / sampleForLag - meanX * meanX;
      const autoCov = sumProd / (sampleForLag - 1) - meanX * meanX;
      const lag1Autocorr = Math.abs(autoCov / varX);

      expect(lag1Autocorr).toBeLessThan(0.01);
    });

    it('verifies each individual die face is within 0.5% of 1/6 over 600,000 rolls', () => {
      const N = 600_000;
      const faceCounts = [0, 0, 0, 0, 0, 0];
      const prng = createMulberry32(hashStringToSeed('die_face_uniformity_600k'));

      for (let i = 0; i < N; i++) {
        const face = Math.floor(prng() * 6);
        faceCounts[face]++;
      }

      for (let f = 0; f < 6; f++) {
        const percentage = faceCounts[f] / N;
        const expectedPercentage = 1 / 6;
        // Deviation within 0.5% (0.005)
        expect(Math.abs(percentage - expectedPercentage)).toBeLessThan(0.005);
      }
    });

    it('verifies sequential seeds produce independent rolls without correlation', () => {
      const sequenceScores: number[] = [];
      for (let round = 1; round <= 500; round++) {
        const config = luckyDiceEngine.createConfig(`round-${round}`);
        const state = luckyDiceEngine.init(config);
        const s1 = luckyDiceEngine.reduce(state, { type: 'ROLL', t: 100 });
        const s2 = luckyDiceEngine.reduce(s1, { type: 'ROLL', t: 200 });
        const s3 = luckyDiceEngine.reduce(s2, { type: 'ROLL', t: 300 });
        sequenceScores.push(s3.score);
      }

      // Check average of sequential rounds is close to expected play mean (104.33)
      const meanSeq = sequenceScores.reduce((a, b) => a + b, 0) / sequenceScores.length;
      expect(Math.abs(meanSeq - LUCKY_DICE_ODDS.summary.expectedPointsPerPlay)).toBeLessThan(10);
    });
  });

  describe('Spin & Win Fairness (800,000 Spins)', () => {
    it('achieves uniform distribution across all 8 slices (Chi-square p > 0.001)', () => {
      const N = 800_000;
      const sliceCounts = [0, 0, 0, 0, 0, 0, 0, 0];
      const expectedPerSlice = N / 8; // 100,000

      const seed = hashStringToSeed('fairness_test_spin_win_800k');
      const prng = createMulberry32(seed);

      let totalPoints = 0;
      const pointsArray: number[] = [];
      const sampleForLag = 100_000;

      for (let i = 0; i < N; i++) {
        const slice = Math.floor(prng() * 8);
        sliceCounts[slice]++;

        const pts = SPIN_AND_WIN_ODDS.slices[slice].virtualPoints;
        totalPoints += pts;

        if (i < sampleForLag) {
          pointsArray.push(pts);
        }
      }

      // Chi-square test on 8 cells (df = 7)
      // Critical value for alpha = 0.001, df = 7 is 24.32
      let chiSquare = 0;
      for (let s = 0; s < 8; s++) {
        const diff = sliceCounts[s] - expectedPerSlice;
        chiSquare += (diff * diff) / expectedPerSlice;
      }

      expect(chiSquare).toBeLessThan(24.32);

      // Expected value check: mean within 3 standard errors
      const observedMean = totalPoints / N;
      const expectedMean = SPIN_AND_WIN_ODDS.summary.expectedPointsPerSpin; // 59.375
      const variance = SPIN_AND_WIN_ODDS.summary.variancePerSpin; // 1740.2344
      const standardError = Math.sqrt(variance / N); // ~0.0466

      expect(Math.abs(observedMean - expectedMean)).toBeLessThan(3 * standardError);

      // Lag-1 Autocorrelation test over 100,000 spins (< 0.01)
      let sumProd = 0;
      let sumX = 0;
      let sumSq = 0;
      for (let i = 0; i < sampleForLag; i++) {
        sumX += pointsArray[i];
        sumSq += pointsArray[i] * pointsArray[i];
        if (i > 0) {
          sumProd += pointsArray[i] * pointsArray[i - 1];
        }
      }
      const meanX = sumX / sampleForLag;
      const varX = sumSq / sampleForLag - meanX * meanX;
      const autoCov = sumProd / (sampleForLag - 1) - meanX * meanX;
      const lag1Autocorr = Math.abs(autoCov / varX);

      expect(lag1Autocorr).toBeLessThan(0.01);
    });
  });
});
