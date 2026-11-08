export const RULES_VERSION = 'quick-quiz-v1.0';

export const QUICK_QUIZ_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  totalQuestions: 10,
  timePerQuestionMs: 10000, // 10 seconds per question
  pointsPerCorrect: 100, // 100 pts per correct answer
  pointsPerUnusedSecond: 10, // +10 pts per unused whole second on correct answer
  successThreshold: 7, // Success = at least 7 correct out of 10
} as const;

