export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestionSeed {
  id: string;
  category: string;
  difficulty: QuizDifficulty;
  text: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  topic?: string;
}

export interface QuizQuestion {
  id: string;
  category: string;
  difficulty: QuizDifficulty;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  topic?: string;
}

export interface PublicQuestion {
  id: string;
  category: string;
  difficulty: QuizDifficulty;
  text: string;
  options: [string, string, string, string];
  topic?: string;
}

export interface QuizAnswerRecord {
  questionIndex: number;
  questionId: string;
  selectedOptionIndex: number; // -1 for timeout
  isCorrect: boolean;
  responseTimeMs: number;
  unusedSeconds: number;
  pointsEarned: number;
}

export interface QuickQuizConfig {
  seed: string;
  questions: QuizQuestion[];
  timePerQuestionMs: number;
  pointsPerCorrect: number;
  pointsPerUnusedSecond: number;
  successThreshold: number;
  rulesVersion: string;
}

export interface QuickQuizState {
  config: QuickQuizConfig;
  currentIndex: number;
  answers: QuizAnswerRecord[];
  currentQuestionStartTimeMs: number;
  score: number;
  correctCount: number;
  totalResponseTimeMs: number;
  isComplete: boolean;
}

export type QuickQuizAction =
  | {
      type: 'ANSWER';
      questionIndex: number;
      selectedOptionIndex: number; // 0..3
      t: number; // client timestamp in ms since question start
    }
  | {
      type: 'TIMEOUT';
      questionIndex: number;
      t: number; // client timestamp in ms (>= timePerQuestionMs)
    };
