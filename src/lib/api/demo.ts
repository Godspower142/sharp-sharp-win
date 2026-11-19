'use client';

import { cardFlipEngine } from '@engines/card-flip';
import { CardFlipAction } from '@engines/card-flip/types';
import {
  quickQuizEngine,
  toPublicQuestion,
  PublicQuestion,
  QUESTION_BANK,
} from '@engines/quick-quiz';
import { QuickQuizAction } from '@engines/quick-quiz/types';
import { gemMatchEngine } from '@engines/gem-match';
import { GemMatchAction } from '@engines/gem-match/types';
import { targetHitEngine } from '@engines/target-hit';
import { TargetHitAction } from '@engines/target-hit/types';
import { spaceRunEngine } from '@engines/space-run';
import { SpaceRunAction } from '@engines/space-run/types';
import { sweetMatchEngine } from '@engines/sweet-match';
import { SweetMatchAction } from '@engines/sweet-match/types';
import { fruitSmashEngine } from '@engines/fruit-smash';
import { FruitSmashAction } from '@engines/fruit-smash/types';
import { bubbleShooterEngine } from '@engines/bubble-shooter';
import { BubbleShooterAction } from '@engines/bubble-shooter/types';
import { puzzleFitEngine } from '@engines/puzzle-fit';
import { PuzzleFitAction } from '@engines/puzzle-fit/types';
import { wordHuntEngine } from '@engines/word-hunt';
import { WordHuntAction } from '@engines/word-hunt/types';
import { spinAndWinEngine } from '@engines/spin-and-win';
import { SpinAndWinAction } from '@engines/spin-and-win/types';
import { luckyDiceEngine } from '@engines/lucky-dice';
import { LuckyDiceAction } from '@engines/lucky-dice/types';
import { GameResult } from '@engines/common/types';
import { getPictureFingerprint } from '@/components/games/puzzle-fit/scene-generator';
import { getCutPatternBySeed } from '@/components/games/puzzle-fit/jigsaw-utils';

const STORAGE_KEY_PLAYS = 'ssw_demo_plays';
const STORAGE_KEY_BESTS = 'ssw_demo_personal_bests';
const STORAGE_KEY_WORD_HUNT_LEVEL = 'ssw_demo_word_hunt_level';
const STORAGE_KEY_PUZZLE_FIT_RECENT = 'ssw_demo_puzzle_fit_recent_fingerprints';
const STORAGE_KEY_QUIZ_RECENT = 'ssw_demo_quick_quiz_recent_ids';
// Play Limit Toggle: Set to true / 999 for unlimited testing; set to false / 3 for production pass
export const UNLIMITED_FREE_PLAYS = true;
export const TOTAL_FREE_PLAYS = UNLIMITED_FREE_PLAYS ? 999 : 3;

function getStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = window.localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : fallback;
  } catch {
    return fallback;
  }
}

function setStoredJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export interface DemoGameStatus {
  gameId: string;
  trialsUsed: number;
  trialsRemaining: number;
  personalBest: number | null;
  canPlay: boolean;
}

/**
 * Gets the player's demo status for a specific game (free plays & personal best).
 */
export async function getDemoGameStatus(gameId: string): Promise<DemoGameStatus> {
  const allPlays = getStoredJson<Record<string, number>>(STORAGE_KEY_PLAYS, {});
  const allBests = getStoredJson<Record<string, number>>(STORAGE_KEY_BESTS, {});

  const trialsUsed = allPlays[gameId] ?? 0;
  const trialsRemaining = UNLIMITED_FREE_PLAYS ? 999 : Math.max(0, TOTAL_FREE_PLAYS - trialsUsed);
  const personalBest = allBests[gameId] ?? null;

  return {
    gameId,
    trialsUsed,
    trialsRemaining,
    personalBest,
    canPlay: UNLIMITED_FREE_PLAYS ? true : trialsRemaining > 0,
  };
}

/**
 * Starts a new demo game session. Consumes 1 free play.
 */
export async function startDemoSession(
  gameId: string
): Promise<{ sessionId: string; seed: string; trialsRemaining: number }> {
  const status = await getDemoGameStatus(gameId);

  if (!status.canPlay) {
    throw new Error('PASS_REQUIRED');
  }

  const allPlays = getStoredJson<Record<string, number>>(STORAGE_KEY_PLAYS, {});
  const newTrialsUsed = (allPlays[gameId] ?? 0) + 1;
  allPlays[gameId] = newTrialsUsed;
  setStoredJson(STORAGE_KEY_PLAYS, allPlays);

  const trialsRemaining = UNLIMITED_FREE_PLAYS ? 999 : Math.max(0, TOTAL_FREE_PLAYS - newTrialsUsed);
  const sessionId = `demo_session_${Date.now()}`;
  const levelSuffix =
    gameId === 'word-hunt' ? `_${getWordHuntDifficulty()}` : '';

  let seed = `seed_${gameId}${levelSuffix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  // Puzzle Fit No-Repeats rule: never repeat any of the last 10 picture-and-cut combinations
  if (gameId === 'puzzle-fit') {
    const recentFingerprints = getStoredJson<string[]>(STORAGE_KEY_PUZZLE_FIT_RECENT, []);
    let attempts = 0;
    while (
      recentFingerprints.includes(getPuzzleFitCombinedFingerprint(seed)) &&
      attempts < 50
    ) {
      attempts++;
      seed = `seed_${gameId}_${Date.now()}_${Math.floor(Math.random() * 100000)}_${attempts}`;
    }
    const currentFingerprint = getPuzzleFitCombinedFingerprint(seed);
    const updatedRecent = [...recentFingerprints.slice(-9), currentFingerprint];
    setStoredJson(STORAGE_KEY_PUZZLE_FIT_RECENT, updatedRecent);
  }

  // Quick Quiz No-Repeats rule: exclude last 150 seen question IDs in demo mode
  if (gameId === 'quick-quiz') {
    const recentIds = getStoredJson<string[]>(STORAGE_KEY_QUIZ_RECENT, []);
    const availableUnseen = QUESTION_BANK.filter((q) => !recentIds.includes(q.id));
    if (availableUnseen.length >= 10) {
      let attempts = 0;
      while (attempts < 50) {
        const candidateConfig = quickQuizEngine.createConfig(seed);
        const candidateIds = candidateConfig.questions.map((q) => q.id);
        const hasOverlap = candidateIds.some((id) => recentIds.includes(id));
        if (!hasOverlap) {
          break;
        }
        attempts++;
        seed = `seed_${gameId}_${Date.now()}_${Math.floor(Math.random() * 100000)}_${attempts}`;
      }
    }
    const finalConfig = quickQuizEngine.createConfig(seed);
    const finalIds = finalConfig.questions.map((q) => q.id);
    const updatedRecent = [...recentIds, ...finalIds].slice(-150);
    setStoredJson(STORAGE_KEY_QUIZ_RECENT, updatedRecent);
  }

  return {
    sessionId,
    seed,
    trialsRemaining,
  };
}

export interface DemoFinishResult {
  result: GameResult;
  personalBest: number;
  isNewPersonalBest: boolean;
  trialsRemaining: number;
}

/**
 * Finishes a demo session by replaying actions through the deterministic engine.
 */
export async function finishDemoSession(
  gameId: string,
  seed: string,
  actions:
    | CardFlipAction[]
    | QuickQuizAction[]
    | GemMatchAction[]
    | TargetHitAction[]
    | SpaceRunAction[]
    | SweetMatchAction[]
    | FruitSmashAction[]
    | BubbleShooterAction[]
    | PuzzleFitAction[]
    | WordHuntAction[]
    | SpinAndWinAction[]
    | LuckyDiceAction[]
): Promise<DemoFinishResult> {
  let result: GameResult;

  if (gameId === 'lucky-dice') {
    const config = luckyDiceEngine.createConfig(seed);
    let state = luckyDiceEngine.init(config);
    for (const action of actions as LuckyDiceAction[]) {
      state = luckyDiceEngine.reduce(state, action);
    }
    result = luckyDiceEngine.result(state);
  } else if (gameId === 'spin-and-win') {
    const config = spinAndWinEngine.createConfig(seed);
    let state = spinAndWinEngine.init(config);
    for (const action of actions as SpinAndWinAction[]) {
      state = spinAndWinEngine.reduce(state, action);
    }
    result = spinAndWinEngine.result(state);
  } else if (gameId === 'word-hunt') {
    const config = wordHuntEngine.createConfig(seed);
    let state = wordHuntEngine.init(config);
    for (const action of actions as WordHuntAction[]) {
      state = wordHuntEngine.reduce(state, action);
    }
    result = wordHuntEngine.result(state);
  } else if (gameId === 'puzzle-fit') {
    const config = puzzleFitEngine.createConfig(seed);
    let state = puzzleFitEngine.init(config);
    for (const action of actions as PuzzleFitAction[]) {
      state = puzzleFitEngine.reduce(state, action);
    }
    result = puzzleFitEngine.result(state);
  } else if (gameId === 'bubble-shooter') {
    const config = bubbleShooterEngine.createConfig(seed);
    let state = bubbleShooterEngine.init(config);
    for (const action of actions as BubbleShooterAction[]) {
      state = bubbleShooterEngine.reduce(state, action);
    }
    result = bubbleShooterEngine.result(state);
  } else if (gameId === 'quick-quiz') {
    const config = quickQuizEngine.createConfig(seed);
    let state = quickQuizEngine.init(config);
    for (const action of actions as QuickQuizAction[]) {
      state = quickQuizEngine.reduce(state, action);
    }
    result = quickQuizEngine.result(state);
  } else if (gameId === 'gem-match') {
    const config = gemMatchEngine.createConfig(seed);
    let state = gemMatchEngine.init(config);
    for (const action of actions as GemMatchAction[]) {
      state = gemMatchEngine.reduce(state, action);
    }
    result = gemMatchEngine.result(state);
  } else if (gameId === 'fruit-smash') {
    const config = fruitSmashEngine.createConfig(seed);
    let state = fruitSmashEngine.init(config);
    for (const action of actions as FruitSmashAction[]) {
      state = fruitSmashEngine.reduce(state, action);
    }
    result = fruitSmashEngine.result(state);
  } else if (gameId === 'sweet-match') {
    const config = sweetMatchEngine.createConfig(seed);
    let state = sweetMatchEngine.init(config);
    for (const action of actions as SweetMatchAction[]) {
      state = sweetMatchEngine.reduce(state, action);
    }
    result = sweetMatchEngine.result(state);
  } else if (gameId === 'target-hit') {
    const config = targetHitEngine.createConfig(seed);
    let state = targetHitEngine.init(config);
    for (const action of actions as TargetHitAction[]) {
      state = targetHitEngine.reduce(state, action);
    }
    result = targetHitEngine.result(state);
  } else if (gameId === 'space-run') {
    const config = spaceRunEngine.createConfig(seed);
    let state = spaceRunEngine.init(config);
    for (const action of actions as SpaceRunAction[]) {
      state = spaceRunEngine.reduce(state, action);
    }
    result = spaceRunEngine.result(state);
  } else {
    // Default to card-flip
    const config = cardFlipEngine.createConfig(seed);
    let state = cardFlipEngine.init(config);
    for (const action of actions as CardFlipAction[]) {
      state = cardFlipEngine.reduce(state, action);
    }
    result = cardFlipEngine.result(state);
  }

  // Update personal best in storage
  const allBests = getStoredJson<Record<string, number>>(STORAGE_KEY_BESTS, {});
  const currentBest = allBests[gameId] ?? 0;
  const isNewPersonalBest = result.score > currentBest;
  const newBest = Math.max(currentBest, result.score);

  if (isNewPersonalBest || allBests[gameId] === undefined) {
    allBests[gameId] = newBest;
    setStoredJson(STORAGE_KEY_BESTS, allBests);
  }

  const status = await getDemoGameStatus(gameId);

  return {
    result,
    personalBest: newBest,
    isNewPersonalBest,
    trialsRemaining: status.trialsRemaining,
  };
}

/**
 * Helper to reset demo plays (useful for testing on phone).
 */
export function getPuzzleFitCombinedFingerprint(seed: string): string {
  const picFp = getPictureFingerprint(seed);
  const cutPattern = getCutPatternBySeed(seed);
  return `${picFp}_cuts:${cutPattern.fingerprint}`;
}

export function resetDemoPlays(gameId?: string): void {
  if (gameId) {
    const allPlays = getStoredJson<Record<string, number>>(STORAGE_KEY_PLAYS, {});
    delete allPlays[gameId];
    setStoredJson(STORAGE_KEY_PLAYS, allPlays);
    if (gameId === 'puzzle-fit') {
      setStoredJson(STORAGE_KEY_PUZZLE_FIT_RECENT, []);
    }
  } else {
    setStoredJson(STORAGE_KEY_PLAYS, {});
    setStoredJson(STORAGE_KEY_PUZZLE_FIT_RECENT, []);
  }
}

export type WordHuntLevel = 'easy' | 'medium' | 'hard';

/**
 * Gets the current stored difficulty for Word Hunt in demo mode (default: 'easy').
 */
export function getWordHuntDifficulty(): WordHuntLevel {
  return getStoredJson<WordHuntLevel>(STORAGE_KEY_WORD_HUNT_LEVEL, 'easy');
}

/**
 * Sets the difficulty for Word Hunt in demo mode.
 */
export function setWordHuntDifficulty(level: WordHuntLevel): void {
  setStoredJson(STORAGE_KEY_WORD_HUNT_LEVEL, level);
}

/**
 * Advances or maintains Word Hunt difficulty after a completed round.
 * Win (>= 7 words): advance one level up (easy -> medium -> hard).
 * Loss (< 7 words): stay on same level (minimum easy).
 */
export function advanceWordHuntDifficulty(wordsFound: number): {
  previousLevel: WordHuntLevel;
  newLevel: WordHuntLevel;
  advanced: boolean;
} {
  const current = getWordHuntDifficulty();
  let next = current;
  let advanced = false;

  if (wordsFound >= 7) {
    if (current === 'easy') {
      next = 'medium';
      advanced = true;
    } else if (current === 'medium') {
      next = 'hard';
      advanced = true;
    }
  }

  setWordHuntDifficulty(next);
  return {
    previousLevel: current,
    newLevel: next,
    advanced,
  };
}

export interface QuizAnswerSubmissionResult {
  correct: boolean;
  correctIndex: number;
  pointsEarned: number;
  unusedSeconds: number;
  explanation: string;
}

/**
 * Submits an answer choice for a given question index.
 * The UI calls this to receive the verification result, points, and explanation,
 * ensuring the answer key is never sent to the client before the user answers.
 */
export function submitQuickQuizAnswer(
  seed: string,
  questionIndex: number,
  choiceIndex: number,
  elapsedMs: number
): QuizAnswerSubmissionResult {
  const config = quickQuizEngine.createConfig(seed);
  const q = config.questions[questionIndex];
  if (!q) {
    throw new Error(`Question index ${questionIndex} out of bounds`);
  }

  const responseTimeMs = Math.min(
    config.timePerQuestionMs,
    Math.max(0, Math.round(elapsedMs))
  );
  const unusedSeconds = Math.max(
    0,
    Math.floor((config.timePerQuestionMs - responseTimeMs) / 1000)
  );
  const correct = choiceIndex === q.correctIndex;
  const pointsEarned = correct
    ? config.pointsPerCorrect + unusedSeconds * config.pointsPerUnusedSecond
    : 0;

  return {
    correct,
    correctIndex: q.correctIndex,
    pointsEarned,
    unusedSeconds,
    explanation: q.explanation,
  };
}

/**
 * Handles question timeout on the demo adapter.
 */
export function submitQuickQuizTimeout(
  seed: string,
  questionIndex: number
): QuizAnswerSubmissionResult {
  const config = quickQuizEngine.createConfig(seed);
  const q = config.questions[questionIndex];
  if (!q) {
    throw new Error(`Question index ${questionIndex} out of bounds`);
  }

  return {
    correct: false,
    correctIndex: q.correctIndex,
    pointsEarned: 0,
    unusedSeconds: 0,
    explanation: q.explanation,
  };
}

/**
 * Returns the public question set for a given seed (WITHOUT correctIndex or explanation).
 */
export function getQuickQuizPublicQuestions(seed: string): PublicQuestion[] {
  const config = quickQuizEngine.createConfig(seed);
  return config.questions.map(toPublicQuestion);
}

/**
 * Retrieves the list of recently seen question IDs (up to 150).
 */
export function getRecentQuickQuizQuestionIds(): string[] {
  return getStoredJson<string[]>(STORAGE_KEY_QUIZ_RECENT, []);
}

/**
 * Manually records question IDs as seen in demo mode.
 */
export function recordQuickQuizSeenIds(ids: string[]): void {
  const recent = getStoredJson<string[]>(STORAGE_KEY_QUIZ_RECENT, []);
  const updated = [...recent, ...ids].slice(-150);
  setStoredJson(STORAGE_KEY_QUIZ_RECENT, updated);
}

/**
 * Resets the recently seen question list for demo mode.
 */
export function clearRecentQuickQuizIds(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY_QUIZ_RECENT);
  }
}


