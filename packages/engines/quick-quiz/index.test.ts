import { describe, it, expect } from 'vitest';
import { QuickQuizEngine, quickQuizEngine } from './index';

describe('QuickQuizEngine Unit Tests', () => {
  it('generates exactly 10 questions and valid configs deterministically', () => {
    const config1 = quickQuizEngine.createConfig('seed-gp-12345');
    const config2 = quickQuizEngine.createConfig('seed-gp-12345');

    expect(config1.questions.length).toBe(10);
    expect(config2.questions.length).toBe(10);

    // Identical question IDs in the exact same sequence
    expect(config1.questions.map((q) => q.id)).toEqual(
      config2.questions.map((q) => q.id)
    );

    // Identical options and correctIndex
    for (let i = 0; i < 10; i++) {
      expect(config1.questions[i].options).toEqual(config2.questions[i].options);
      expect(config1.questions[i].correctIndex).toBe(config2.questions[i].correctIndex);
      // Correct option text must match
      const correctOption = config1.questions[i].options[config1.questions[i].correctIndex];
      expect(correctOption).toBeTruthy();
    }
  });

  it('different seeds produce different question orders or sets', () => {
    const configA = quickQuizEngine.createConfig('seed-alpha-999');
    const configB = quickQuizEngine.createConfig('seed-beta-888');

    const idsA = configA.questions.map((q) => q.id).join(',');
    const idsB = configB.questions.map((q) => q.id).join(',');

    expect(idsA).not.toBe(idsB);
  });

  it('scores correct answers with +100 base and +10 per unused whole second', () => {
    const config = quickQuizEngine.createConfig('seed-scoring-test');
    let state = quickQuizEngine.init(config);

    const q0 = config.questions[0];
    // Answer correctly after 2500ms (7.5 seconds left -> 7 whole unused seconds)
    // Points = 100 + (7 * 10) = 170
    state = quickQuizEngine.reduce(state, {
      type: 'ANSWER',
      questionIndex: 0,
      selectedOptionIndex: q0.correctIndex,
      t: 2500,
    });

    expect(state.score).toBe(170);
    expect(state.correctCount).toBe(1);
    expect(state.answers[0].unusedSeconds).toBe(7);
    expect(state.answers[0].pointsEarned).toBe(170);
  });

  it('scores incorrect answers with 0 points', () => {
    const config = quickQuizEngine.createConfig('seed-scoring-test');
    let state = quickQuizEngine.init(config);

    const q0 = config.questions[0];
    const wrongIndex = (q0.correctIndex + 1) % 4;

    state = quickQuizEngine.reduce(state, {
      type: 'ANSWER',
      questionIndex: 0,
      selectedOptionIndex: wrongIndex,
      t: 1200,
    });

    expect(state.score).toBe(0);
    expect(state.correctCount).toBe(0);
    expect(state.answers[0].isCorrect).toBe(false);
    expect(state.answers[0].pointsEarned).toBe(0);
  });

  it('handles timeout with 0 points and full 10s response time', () => {
    const config = quickQuizEngine.createConfig('seed-timeout-test');
    let state = quickQuizEngine.init(config);

    state = quickQuizEngine.reduce(state, {
      type: 'TIMEOUT',
      questionIndex: 0,
      t: 10000,
    });

    expect(state.score).toBe(0);
    expect(state.correctCount).toBe(0);
    expect(state.answers[0].isCorrect).toBe(false);
    expect(state.answers[0].responseTimeMs).toBe(10000);
    expect(state.answers[0].selectedOptionIndex).toBe(-1);
  });

  it('verifies success condition requires at least 7 correct answers', () => {
    const config = quickQuizEngine.createConfig('seed-threshold-test');
    let state = quickQuizEngine.init(config);

    // Answer 6 correct, 4 wrong (6/10 -> success false)
    for (let i = 0; i < 10; i++) {
      const q = config.questions[i];
      const opt = i < 6 ? q.correctIndex : (q.correctIndex + 1) % 4;
      state = quickQuizEngine.reduce(state, {
        type: 'ANSWER',
        questionIndex: i,
        selectedOptionIndex: opt,
        t: 3000,
      });
    }

    expect(state.isComplete).toBe(true);
    expect(state.correctCount).toBe(6);
    const result6 = quickQuizEngine.result(state);
    expect(result6.success).toBe(false);

    // Now test 7 correct (7/10 -> success true)
    let state7 = quickQuizEngine.init(config);
    for (let i = 0; i < 10; i++) {
      const q = config.questions[i];
      const opt = i < 7 ? q.correctIndex : (q.correctIndex + 1) % 4;
      state7 = quickQuizEngine.reduce(state7, {
        type: 'ANSWER',
        questionIndex: i,
        selectedOptionIndex: opt,
        t: 3000,
      });
    }

    expect(state7.correctCount).toBe(7);
    const result7 = quickQuizEngine.result(state7);
    expect(result7.success).toBe(true);
  });

  it('golden replay test: deterministic replay matches verified score and tiebreak', () => {
    const engine = new QuickQuizEngine();
    const config = engine.createConfig('seed-golden-replay-2026');
    let state = engine.init(config);

    // 10 answers with mixed timings and 8 correct
    const replayActions = [
      { t: 1500, correct: true }, // 100 + 80 = 180
      { t: 3200, correct: true }, // 100 + 60 = 160
      { t: 4100, correct: false }, // 0
      { t: 2000, correct: true }, // 100 + 80 = 180
      { t: 5500, correct: true }, // 100 + 40 = 140
      { t: 1000, correct: true }, // 100 + 90 = 190
      { t: 8000, correct: false }, // 0
      { t: 2900, correct: true }, // 100 + 70 = 170
      { t: 1200, correct: true }, // 100 + 80 = 180
      { t: 3400, correct: true }, // 100 + 60 = 160
    ];

    for (let i = 0; i < 10; i++) {
      const q = config.questions[i];
      const selectedOptionIndex = replayActions[i].correct
        ? q.correctIndex
        : (q.correctIndex + 1) % 4;

      state = engine.reduce(state, {
        type: 'ANSWER',
        questionIndex: i,
        selectedOptionIndex,
        t: replayActions[i].t,
      });
    }

    const expectedScore = 180 + 160 + 0 + 180 + 140 + 190 + 0 + 170 + 180 + 160; // 1360
    const expectedTime = 1500 + 3200 + 4100 + 2000 + 5500 + 1000 + 8000 + 2900 + 1200 + 3400; // 32800

    expect(state.score).toBe(expectedScore);
    expect(state.correctCount).toBe(8);
    expect(state.totalResponseTimeMs).toBe(expectedTime);

    const result = engine.result(state);
    expect(result.score).toBe(1360);
    expect(result.success).toBe(true);
    expect(result.tiebreak.correctCount).toBe(8);
    expect(result.tiebreak.totalResponseTimeMs).toBe(32800);
  });

  it('rejects tampered or out-of-order question indices', () => {
    const config = quickQuizEngine.createConfig('seed-tamper-check');
    let state = quickQuizEngine.init(config);

    // Attempt to answer question 3 when on question 0
    state = quickQuizEngine.reduce(state, {
      type: 'ANSWER',
      questionIndex: 3,
      selectedOptionIndex: 0,
      t: 1000,
    });

    // State remains untouched at index 0
    expect(state.currentIndex).toBe(0);
    expect(state.score).toBe(0);
    expect(state.answers.length).toBe(0);
  });
});

