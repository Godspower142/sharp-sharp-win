import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { RULES_VERSION, WORD_HUNT_DEFAULTS } from './config';
import { PUZZLE_SETS } from './words';
import {
  FoundWord,
  WordHuntAction,
  WordHuntConfig,
  WordHuntState,
} from './types';

export * from './types';
export * from './config';
export * from './words';

export class WordHuntEngine
  implements GameEngine<WordHuntConfig, WordHuntState, WordHuntAction>
{
  readonly id = 'word-hunt';
  readonly rulesVersion = RULES_VERSION;

  createConfig(
    seed: string,
    difficulty?: 'easy' | 'medium' | 'hard'
  ): WordHuntConfig {
    let diff: 'easy' | 'medium' | 'hard' = difficulty ?? 'easy';
    if (!difficulty) {
      if (seed.includes(':easy:') || seed.startsWith('easy:') || seed.includes('_easy_')) diff = 'easy';
      else if (seed.includes(':medium:') || seed.startsWith('medium:') || seed.includes('_medium_')) diff = 'medium';
      else if (seed.includes(':hard:') || seed.startsWith('hard:') || seed.includes('_hard_')) diff = 'hard';
    }

    return {
      seed,
      roundTimerSeconds: WORD_HUNT_DEFAULTS.roundTimerSeconds,
      totalTargets: WORD_HUNT_DEFAULTS.totalTargets,
      successMinimumWords: WORD_HUNT_DEFAULTS.successMinimumWords,
      pointsPerLetter: WORD_HUNT_DEFAULTS.pointsPerLetter,
      allTargetsBonus: WORD_HUNT_DEFAULTS.allTargetsBonus,
      rulesVersion: this.rulesVersion,
      difficulty: diff,
    };
  }

  init(config: WordHuntConfig): WordHuntState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    const targetDifficulty = config.difficulty ?? 'easy';
    const matchingPuzzles = PUZZLE_SETS.filter(
      (p) => p.difficulty === targetDifficulty
    );
    const pool = matchingPuzzles.length > 0 ? matchingPuzzles : PUZZLE_SETS;

    // Pick puzzle deterministically from pool
    const puzzleIndex = Math.floor(prng() * pool.length);
    const chosen = pool[puzzleIndex];
    const puzzle = {
      ...chosen,
      grid: chosen.grid.map((row) => [...row]),
      targets: [...chosen.targets],
      placements: chosen.placements ? [...chosen.placements] : [],
    };

    return {
      config,
      puzzle,
      foundWords: [],
      foundWordKeys: [],
      score: 0,
      isComplete: false,
      completionTimeMs: null,
    };
  }

  reduce(state: WordHuntState, action: WordHuntAction): WordHuntState {
    if (state.isComplete) {
      return state;
    }

    if (action.type === 'FINISH') {
      return {
        ...state,
        isComplete: true,
        completionTimeMs: Math.max(0, action.t),
      };
    }

    if (action.type === 'SELECT_WORD') {
      const normalizedWord = action.word.trim().toUpperCase();

      // Check if word is already found
      if (state.foundWordKeys.includes(normalizedWord)) {
        return state;
      }

      // Check if word is in targets
      const isTarget = state.puzzle.targets.some(
        (target) => target.toUpperCase() === normalizedWord
      );
      if (!isTarget) {
        return state;
      }

      // Validate letter positions in the grid
      if (!action.positions || action.positions.length !== normalizedWord.length) {
        return state;
      }

      const grid = state.puzzle.grid;
      let gridWord = '';
      for (const pos of action.positions) {
        if (
          pos.r < 0 ||
          pos.r >= state.puzzle.rows ||
          pos.c < 0 ||
          pos.c >= state.puzzle.cols
        ) {
          return state;
        }
        gridWord += grid[pos.r][pos.c];
      }

      // Check forward or reverse match
      const reversedWord = normalizedWord.split('').reverse().join('');
      if (gridWord !== normalizedWord && gridWord !== reversedWord) {
        return state;
      }

      // Valid target word found! 20 pts per letter
      const letterPoints =
        normalizedWord.length * state.config.pointsPerLetter;
      const newFoundCount = state.foundWords.length + 1;
      const isAllFound = newFoundCount === state.puzzle.targets.length;
      const bonus = isAllFound ? state.config.allTargetsBonus : 0;
      const totalEarned = letterPoints + bonus;

      const foundWord: FoundWord = {
        word: normalizedWord,
        positions: action.positions,
        pointsEarned: totalEarned,
        t: action.t,
      };

      return {
        ...state,
        foundWords: [...state.foundWords, foundWord],
        foundWordKeys: [...state.foundWordKeys, normalizedWord],
        score: state.score + totalEarned,
        isComplete: isAllFound,
        completionTimeMs: isAllFound ? action.t : null,
      };
    }

    return state;
  }

  isFinished(state: WordHuntState): boolean {
    return state.isComplete;
  }

  result(state: WordHuntState): GameResult {
    const isSuccess =
      state.foundWords.length >= state.config.successMinimumWords;
    return {
      score: state.score,
      success: isSuccess,
      tiebreak: {
        wordsFound: state.foundWords.length,
        completionTimeMs: state.completionTimeMs ?? 999999,
      },
    };
  }
}

export const wordHuntEngine = new WordHuntEngine();

