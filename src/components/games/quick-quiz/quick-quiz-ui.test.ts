import { describe, it, expect, beforeEach } from 'vitest';
import {
  QUESTION_BANK,
  quickQuizEngine,
  toPublicQuestion,
} from '@engines/quick-quiz';
import {
  submitQuickQuizAnswer,
  submitQuickQuizTimeout,
  getQuickQuizPublicQuestions,
  getRecentQuickQuizQuestionIds,
  recordQuickQuizSeenIds,
  clearRecentQuickQuizIds,
} from '@/lib/api/demo';

describe('Quick Quiz Comprehensive Unit Tests', () => {
  beforeEach(() => {
    clearRecentQuickQuizIds();
  });

  describe('1. Question Data Integrity & Bank Rules', () => {
    it('has at least 150 questions in the question bank', () => {
      expect(QUESTION_BANK.length).toBeGreaterThanOrEqual(150);
    });

    it('every question id is unique', () => {
      const ids = QUESTION_BANK.map((q) => q.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(QUESTION_BANK.length);
    });

    it('no duplicate question text exists in the bank', () => {
      const texts = QUESTION_BANK.map((q) => q.text.trim().toLowerCase());
      const uniqueTexts = new Set(texts);
      expect(uniqueTexts.size).toBe(QUESTION_BANK.length);
    });

    it('every question has exactly 4 distinct, non-empty options and exactly one valid correctAnswer', () => {
      for (const q of QUESTION_BANK) {
        expect(q.options).toBeDefined();
        expect(q.options.length).toBe(4);

        // All 4 options are non-empty strings
        for (const opt of q.options) {
          expect(typeof opt).toBe('string');
          expect(opt.trim().length).toBeGreaterThan(0);
        }

        // All 4 options are distinct
        const distinctOpts = new Set(q.options.map((o) => o.trim().toLowerCase()));
        expect(distinctOpts.size).toBe(4);

        // correctAnswer exists in options
        expect(q.options).toContain(q.correctAnswer);
      }
    });

    it('every question has category, difficulty and explanation', () => {
      const validDifficulties = ['easy', 'medium', 'hard'];
      for (const q of QUESTION_BANK) {
        expect(q.category).toBeTruthy();
        expect(typeof q.category).toBe('string');

        expect(validDifficulties).toContain(q.difficulty);

        expect(q.explanation).toBeTruthy();
        expect(typeof q.explanation).toBe('string');
        expect(q.explanation.trim().length).toBeGreaterThan(5);
      }
    });

    it('no question text is longer than 140 characters', () => {
      for (const q of QUESTION_BANK) {
        expect(q.text.length).toBeLessThanOrEqual(140);
      }
    });

    it('easy/medium/hard split meets the target: at least 40% easy, 40% medium, 20% hard', () => {
      const total = QUESTION_BANK.length;
      const easyCount = QUESTION_BANK.filter((q) => q.difficulty === 'easy').length;
      const medCount = QUESTION_BANK.filter((q) => q.difficulty === 'medium').length;
      const hardCount = QUESTION_BANK.filter((q) => q.difficulty === 'hard').length;

      const easyRatio = easyCount / total;
      const medRatio = medCount / total;
      const hardRatio = hardCount / total;

      expect(easyRatio).toBeGreaterThanOrEqual(0.4);
      expect(medRatio).toBeGreaterThanOrEqual(0.4);
      expect(hardRatio).toBeGreaterThanOrEqual(0.2);
    });
  });

  describe('2. Deterministic Selection & Round Composition', () => {
    it('same seed gives the same 10 questions and option order', () => {
      const seed = 'test-seed-determ-quick-quiz-456';
      const configA = quickQuizEngine.createConfig(seed);
      const configB = quickQuizEngine.createConfig(seed);

      expect(configA.questions.length).toBe(10);
      expect(configB.questions.length).toBe(10);

      for (let i = 0; i < 10; i++) {
        expect(configA.questions[i].id).toBe(configB.questions[i].id);
        expect(configA.questions[i].options).toEqual(configB.questions[i].options);
        expect(configA.questions[i].correctIndex).toBe(configB.questions[i].correctIndex);
      }
    });

    it('over 200 seeds: no seed repeats a question inside its round, 4/4/2 difficulty split holds, and no two consecutive questions share category', () => {
      const optionPositionCounts = [0, 0, 0, 0];
      const totalQuestionsChecked = 200 * 10;

      for (let s = 0; s < 200; s++) {
        const seed = `batch-seed-validation-${s}`;
        const config = quickQuizEngine.createConfig(seed);
        const qs = config.questions;

        expect(qs.length).toBe(10);

        // No seed repeats a question inside its round
        const roundIds = qs.map((q) => q.id);
        const uniqueRoundIds = new Set(roundIds);
        expect(uniqueRoundIds.size).toBe(10);

        // 4/4/2 difficulty split ordered easiest to hardest
        for (let i = 0; i < 4; i++) {
          expect(qs[i].difficulty).toBe('easy');
        }
        for (let i = 4; i < 8; i++) {
          expect(qs[i].difficulty).toBe('medium');
        }
        for (let i = 8; i < 10; i++) {
          expect(qs[i].difficulty).toBe('hard');
        }

        // No two consecutive questions share a category
        for (let i = 1; i < 10; i++) {
          expect(qs[i].category).not.toBe(qs[i - 1].category);
        }

        // Tally option positions
        for (let i = 0; i < 10; i++) {
          optionPositionCounts[qs[i].correctIndex]++;
        }
      }

      // Correct answer lands on each of A to D at least 15% of the time (min 15% of 2000 = 300)
      for (let optIdx = 0; optIdx < 4; optIdx++) {
        const percentage = optionPositionCounts[optIdx] / totalQuestionsChecked;
        expect(percentage).toBeGreaterThanOrEqual(0.15);
      }
    });

    it('two different seeds share fewer than 4 questions on average', () => {
      let totalShared = 0;
      const numPairs = 100;

      for (let i = 0; i < numPairs; i++) {
        const seedA = `seed-pair-A-${i * 2}`;
        const seedB = `seed-pair-B-${i * 2 + 1}`;

        const setA = new Set(quickQuizEngine.createConfig(seedA).questions.map((q) => q.id));
        const setB = new Set(quickQuizEngine.createConfig(seedB).questions.map((q) => q.id));

        let sharedCount = 0;
        for (const id of setA) {
          if (setB.has(id)) sharedCount++;
        }
        totalShared += sharedCount;
      }

      const averageShared = totalShared / numPairs;
      expect(averageShared).toBeLessThan(4);
    });
  });

  describe('3. UI / API Security & Answer Key Privacy', () => {
    it('PublicQuestion never contains correctIndex or explanation', () => {
      const seed = 'test-security-seed-789';
      const publicQuestions = getQuickQuizPublicQuestions(seed);

      expect(publicQuestions.length).toBe(10);
      for (const pq of publicQuestions) {
        expect((pq as unknown as { correctIndex?: number }).correctIndex).toBeUndefined();
        expect((pq as unknown as { explanation?: string }).explanation).toBeUndefined();
        expect((pq as unknown as { correctAnswer?: string }).correctAnswer).toBeUndefined();
        expect(pq.options.length).toBe(4);
        expect(pq.text).toBeTruthy();
        expect(pq.category).toBeTruthy();
        expect(pq.difficulty).toBeTruthy();
      }

      const sampleConverted = toPublicQuestion(QUESTION_BANK[0]);
      expect((sampleConverted as unknown as { correctIndex?: number }).correctIndex).toBeUndefined();
      expect((sampleConverted as unknown as { correctAnswer?: string }).correctAnswer).toBeUndefined();
    });

    it('the no-repeat memory correctly records and remembers up to 150 seen question ids', () => {
      expect(getRecentQuickQuizQuestionIds()).toEqual([]);

      const sampleBatch1 = QUESTION_BANK.slice(0, 10).map((q) => q.id);
      recordQuickQuizSeenIds(sampleBatch1);
      expect(getRecentQuickQuizQuestionIds().length).toBe(10);
      expect(getRecentQuickQuizQuestionIds()).toEqual(sampleBatch1);

      // Record up to 160 IDs, should keep at most 150
      const allIds = QUESTION_BANK.map((q) => q.id);
      recordQuickQuizSeenIds(allIds);
      const stored = getRecentQuickQuizQuestionIds();
      expect(stored.length).toBe(150);

      clearRecentQuickQuizIds();
      expect(getRecentQuickQuizQuestionIds()).toEqual([]);
    });
  });

  describe('4. PRD Scoring Rules Verification', () => {
    it('scores 10 correct each with 6 unused whole seconds = 1600 points', () => {
      const seed = 'score-case-1600';
      const config = quickQuizEngine.createConfig(seed);
      let state = quickQuizEngine.init(config);

      // 6 unused whole seconds means elapsed is e.g. 3400ms (10000 - 3400 = 6600ms -> floor(6.6) = 6s)
      for (let i = 0; i < 10; i++) {
        const q = config.questions[i];
        state = quickQuizEngine.reduce(state, {
          type: 'ANSWER',
          questionIndex: i,
          selectedOptionIndex: q.correctIndex,
          t: 3400,
        });
      }

      expect(state.isComplete).toBe(true);
      expect(state.correctCount).toBe(10);
      expect(state.score).toBe(1600);
      const res = quickQuizEngine.result(state);
      expect(res.score).toBe(1600);
      expect(res.success).toBe(true);
    });

    it('scores 7 correct with 0 unused seconds = 700 points and results in success', () => {
      const seed = 'score-case-700-success';
      const config = quickQuizEngine.createConfig(seed);
      let state = quickQuizEngine.init(config);

      // 7 correct with 0 unused seconds (elapsed = 9500ms -> 10000 - 9500 = 500ms -> 0 unused)
      // 3 wrong (elapsed = 4000ms -> 0 points)
      for (let i = 0; i < 10; i++) {
        const q = config.questions[i];
        const isCorrect = i < 7;
        const selectedOpt = isCorrect ? q.correctIndex : (q.correctIndex + 1) % 4;
        state = quickQuizEngine.reduce(state, {
          type: 'ANSWER',
          questionIndex: i,
          selectedOptionIndex: selectedOpt,
          t: 9500,
        });
      }

      expect(state.isComplete).toBe(true);
      expect(state.correctCount).toBe(7);
      expect(state.score).toBe(700);
      const res = quickQuizEngine.result(state);
      expect(res.score).toBe(700);
      expect(res.success).toBe(true);
    });

    it('scores 6 correct = failure (below the 7/10 success threshold)', () => {
      const seed = 'score-case-6-failure';
      const config = quickQuizEngine.createConfig(seed);
      let state = quickQuizEngine.init(config);

      for (let i = 0; i < 10; i++) {
        const q = config.questions[i];
        const isCorrect = i < 6;
        const selectedOpt = isCorrect ? q.correctIndex : (q.correctIndex + 1) % 4;
        state = quickQuizEngine.reduce(state, {
          type: 'ANSWER',
          questionIndex: i,
          selectedOptionIndex: selectedOpt,
          t: 2000,
        });
      }

      expect(state.isComplete).toBe(true);
      expect(state.correctCount).toBe(6);
      const res = quickQuizEngine.result(state);
      expect(res.success).toBe(false);
    });

    it('handles submitQuickQuizAnswer and submitQuickQuizTimeout API verification correctly', () => {
      const seed = 'api-submission-test-seed';
      const config = quickQuizEngine.createConfig(seed);
      const q0 = config.questions[0];

      // Submit correct answer at 3400ms -> 6 unused whole seconds -> 100 + 60 = 160 pts
      const resCorrect = submitQuickQuizAnswer(seed, 0, q0.correctIndex, 3400);
      expect(resCorrect.correct).toBe(true);
      expect(resCorrect.correctIndex).toBe(q0.correctIndex);
      expect(resCorrect.unusedSeconds).toBe(6);
      expect(resCorrect.pointsEarned).toBe(160);
      expect(resCorrect.explanation).toBe(q0.explanation);

      // Submit wrong answer
      const wrongOpt = (q0.correctIndex + 1) % 4;
      const resWrong = submitQuickQuizAnswer(seed, 0, wrongOpt, 3400);
      expect(resWrong.correct).toBe(false);
      expect(resWrong.correctIndex).toBe(q0.correctIndex);
      expect(resWrong.pointsEarned).toBe(0);

      // Submit timeout
      const resTimeout = submitQuickQuizTimeout(seed, 0);
      expect(resTimeout.correct).toBe(false);
      expect(resTimeout.correctIndex).toBe(q0.correctIndex);
      expect(resTimeout.pointsEarned).toBe(0);
      expect(resTimeout.unusedSeconds).toBe(0);
    });
  });
});
