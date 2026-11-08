import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed, shuffleArray } from '../common/prng';
import { QUICK_QUIZ_DEFAULTS, RULES_VERSION } from './config';
import { QUESTION_BANK } from './questions';
import {
  PublicQuestion,
  QuickQuizAction,
  QuickQuizConfig,
  QuickQuizState,
  QuizAnswerRecord,
  QuizQuestion,
  QuizQuestionSeed,
} from './types';

export * from './types';
export * from './config';
export * from './questions';

/**
 * Converts internal engine question (with correctIndex/explanation) into a
 * safe public question object for the UI without any answers.
 */
export function toPublicQuestion(q: QuizQuestion | QuizQuestionSeed): PublicQuestion {
  return {
    id: q.id,
    category: q.category,
    topic: q.category,
    difficulty: q.difficulty,
    text: q.text,
    options: [...q.options] as [string, string, string, string],
  };
}

/**
 * Deterministically selects 10 questions for a round:
 * - 4 easy, 4 medium, 2 hard (ordered easiest to hardest: 0..3 easy, 4..7 med, 8..9 hard)
 * - Never two consecutive questions from the same category
 * - Fully deterministic given PRNG
 */
export function selectRoundQuestions(
  bank: QuizQuestionSeed[],
  prng: () => number
): QuizQuestionSeed[] {
  const easyPool = shuffleArray(
    bank.filter((q) => q.difficulty === 'easy'),
    prng
  );
  const mediumPool = shuffleArray(
    bank.filter((q) => q.difficulty === 'medium'),
    prng
  );
  const hardPool = shuffleArray(
    bank.filter((q) => q.difficulty === 'hard'),
    prng
  );

  const selected: QuizQuestionSeed[] = [];
  const usedIds = new Set<string>();

  function pickNext(
    pool: QuizQuestionSeed[],
    prevCategory?: string
  ): QuizQuestionSeed {
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      if (!usedIds.has(candidate.id) && candidate.category !== prevCategory) {
        usedIds.add(candidate.id);
        return candidate;
      }
    }
    // Fallback if every remaining question in pool shares category
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      if (!usedIds.has(candidate.id)) {
        usedIds.add(candidate.id);
        return candidate;
      }
    }
    return pool[0];
  }

  // 1. Pick 4 Easy questions (indices 0..3)
  for (let i = 0; i < 4; i++) {
    const prevCat = selected.length > 0 ? selected[selected.length - 1].category : undefined;
    selected.push(pickNext(easyPool, prevCat));
  }

  // 2. Pick 4 Medium questions (indices 4..7)
  for (let i = 0; i < 4; i++) {
    const prevCat = selected[selected.length - 1].category;
    selected.push(pickNext(mediumPool, prevCat));
  }

  // 3. Pick 2 Hard questions (indices 8..9)
  for (let i = 0; i < 2; i++) {
    const prevCat = selected[selected.length - 1].category;
    selected.push(pickNext(hardPool, prevCat));
  }

  return selected;
}

export class QuickQuizEngine
  implements GameEngine<QuickQuizConfig, QuickQuizState, QuickQuizAction>
{
  readonly id = 'quick-quiz';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Deterministically selects and prepares 10 questions from a seed string.
   * Shuffles options deterministically. Zero Math.random or Date.now.
   */
  createConfig(seed: string): QuickQuizConfig {
    const seedInt = hashStringToSeed(seed);
    const prng = createMulberry32(seedInt);

    // Deterministically pick 4 easy, 4 medium, 2 hard with alternating categories
    const selectedSeeds = selectRoundQuestions(QUESTION_BANK, prng);

    const questions: QuizQuestion[] = selectedSeeds.map((seedItem) => {
      // Deterministically shuffle the 4 options
      const shuffledOptions = shuffleArray([...seedItem.options], prng) as [
        string,
        string,
        string,
        string,
      ];
      const correctIndex = shuffledOptions.indexOf(seedItem.correctAnswer);

      return {
        id: seedItem.id,
        category: seedItem.category,
        topic: seedItem.category,
        difficulty: seedItem.difficulty,
        text: seedItem.text,
        options: shuffledOptions,
        correctIndex,
        explanation: seedItem.explanation,
      };
    });

    return {
      seed,
      questions,
      timePerQuestionMs: QUICK_QUIZ_DEFAULTS.timePerQuestionMs,
      pointsPerCorrect: QUICK_QUIZ_DEFAULTS.pointsPerCorrect,
      pointsPerUnusedSecond: QUICK_QUIZ_DEFAULTS.pointsPerUnusedSecond,
      successThreshold: QUICK_QUIZ_DEFAULTS.successThreshold,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes state from config.
   */
  init(config: QuickQuizConfig): QuickQuizState {
    return {
      config,
      currentIndex: 0,
      answers: [],
      currentQuestionStartTimeMs: 0,
      score: 0,
      correctCount: 0,
      totalResponseTimeMs: 0,
      isComplete: false,
    };
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: QuickQuizState, action: QuickQuizAction): QuickQuizState {
    if (state.isComplete) {
      return state;
    }

    // Replay integrity check: action must correspond to current question index
    if (action.questionIndex !== state.currentIndex) {
      return state;
    }

    const currentQuestion = state.config.questions[state.currentIndex];
    if (!currentQuestion) {
      return { ...state, isComplete: true };
    }

    let isCorrect = false;
    let pointsEarned = 0;
    let unusedSeconds = 0;
    let responseTimeMs = 0;

    if (action.type === 'ANSWER') {
      responseTimeMs = Math.min(
        state.config.timePerQuestionMs,
        Math.max(0, Math.round(action.t))
      );
      unusedSeconds = Math.max(
        0,
        Math.floor((state.config.timePerQuestionMs - responseTimeMs) / 1000)
      );

      isCorrect = action.selectedOptionIndex === currentQuestion.correctIndex;
      if (isCorrect) {
        pointsEarned =
          state.config.pointsPerCorrect +
          unusedSeconds * state.config.pointsPerUnusedSecond;
      }
    } else if (action.type === 'TIMEOUT') {
      responseTimeMs = state.config.timePerQuestionMs;
      unusedSeconds = 0;
      isCorrect = false;
      pointsEarned = 0;
    }

    const answerRecord: QuizAnswerRecord = {
      questionIndex: state.currentIndex,
      questionId: currentQuestion.id,
      selectedOptionIndex:
        action.type === 'ANSWER' ? action.selectedOptionIndex : -1,
      isCorrect,
      responseTimeMs,
      unusedSeconds,
      pointsEarned,
    };

    const nextIndex = state.currentIndex + 1;
    const isComplete = nextIndex >= state.config.questions.length;

    return {
      ...state,
      currentIndex: nextIndex,
      answers: [...state.answers, answerRecord],
      score: state.score + pointsEarned,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalResponseTimeMs: state.totalResponseTimeMs + responseTimeMs,
      isComplete,
    };
  }

  /**
   * Checks whether the quiz has reached conclusion.
   */
  isFinished(state: QuickQuizState): boolean {
    return state.isComplete || state.currentIndex >= state.config.questions.length;
  }

  /**
   * Produces verified game result according to GAMES.md rules:
   * - Success: at least 7 correct answers out of 10
   * - Tiebreak: 1st by correct count (higher), 2nd by total response time (lower)
   */
  result(state: QuickQuizState): GameResult {
    const success = state.correctCount >= state.config.successThreshold;

    return {
      score: state.score,
      success,
      tiebreak: {
        correctCount: state.correctCount,
        totalResponseTimeMs: state.totalResponseTimeMs,
      },
    };
  }
}

export const quickQuizEngine = new QuickQuizEngine();
