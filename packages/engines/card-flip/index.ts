import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed, shuffleArray } from '../common/prng';
import { CARD_FLIP_DEFAULTS, RULES_VERSION } from './config';
import {
  CardFlipAction,
  CardFlipConfig,
  CardFlipState,
  CARD_SYMBOLS,
  CardSymbol,
} from './types';

export * from './types';
export * from './config';

export class CardFlipEngine
  implements GameEngine<CardFlipConfig, CardFlipState, CardFlipAction>
{
  readonly id = 'card-flip';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Deterministically generates card order from a seed string.
   * Exactly 8 pairs (16 cards). NO Math.random or Date.now.
   */
  createConfig(seed: string): CardFlipConfig {
    const seedInt = hashStringToSeed(seed);
    const prng = createMulberry32(seedInt);

    // Create 8 pairs (16 cards total)
    const unshuffled: CardSymbol[] = [...CARD_SYMBOLS, ...CARD_SYMBOLS];
    const cards = shuffleArray(unshuffled, prng);

    return {
      seed,
      cards,
      timeLimitMs: CARD_FLIP_DEFAULTS.timeLimitMs,
      pointsPerPair: CARD_FLIP_DEFAULTS.pointsPerPair,
      pointsPerUnusedSecond: CARD_FLIP_DEFAULTS.pointsPerUnusedSecond,
      minFlipIntervalMs: CARD_FLIP_DEFAULTS.minFlipIntervalMs,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes initial game state from config.
   */
  init(config: CardFlipConfig): CardFlipState {
    return {
      config,
      cards: config.cards,
      matchedCardIndices: [],
      openCardIndices: [],
      flips: 0,
      matchedPairs: 0,
      elapsedMs: 0,
      lastFlipTimeMs: -1,
      isComplete: false,
    };
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: CardFlipState, action: CardFlipAction): CardFlipState {
    if (action.type !== 'FLIP') {
      return state;
    }

    // Already completed or all pairs matched
    if (state.isComplete || state.matchedPairs >= CARD_FLIP_DEFAULTS.totalPairs) {
      return state;
    }

    // Past time limit
    if (action.t > state.config.timeLimitMs || action.t < 0) {
      return state;
    }

    // Out of bounds
    if (action.cardIndex < 0 || action.cardIndex >= state.cards.length) {
      return state;
    }

    // Card is already permanently matched
    if (state.matchedCardIndices.includes(action.cardIndex)) {
      return state;
    }

    // Card is already open face-up
    if (state.openCardIndices.includes(action.cardIndex)) {
      return state;
    }

    // Replay anti-cheat check: Reject flips faster than minFlipIntervalMs (150ms)
    if (
      state.lastFlipTimeMs >= 0 &&
      action.t - state.lastFlipTimeMs < state.config.minFlipIntervalMs
    ) {
      return state;
    }

    const elapsedMs = Math.max(state.elapsedMs, action.t);

    // Case 1: Two cards were currently open and mismatched
    // Flipping a third card resets the open pair and opens this new card
    if (state.openCardIndices.length === 2) {
      return {
        ...state,
        openCardIndices: [action.cardIndex],
        flips: state.flips + 1,
        lastFlipTimeMs: action.t,
        elapsedMs,
      };
    }

    // Case 2: One card currently open -> this is the 2nd card of the attempt
    if (state.openCardIndices.length === 1) {
      const firstIndex = state.openCardIndices[0];
      const isMatch = state.cards[firstIndex] === state.cards[action.cardIndex];
      const newFlips = state.flips + 1;

      if (isMatch) {
        const newMatchedIndices = [
          ...state.matchedCardIndices,
          firstIndex,
          action.cardIndex,
        ];
        const newMatchedPairs = state.matchedPairs + 1;
        const isComplete = newMatchedPairs >= CARD_FLIP_DEFAULTS.totalPairs;

        return {
          ...state,
          matchedCardIndices: newMatchedIndices,
          openCardIndices: [],
          matchedPairs: newMatchedPairs,
          flips: newFlips,
          lastFlipTimeMs: action.t,
          elapsedMs,
          isComplete,
        };
      } else {
        // Mismatched: both remain open until next flip or reset
        return {
          ...state,
          openCardIndices: [firstIndex, action.cardIndex],
          flips: newFlips,
          lastFlipTimeMs: action.t,
          elapsedMs,
        };
      }
    }

    // Case 3: Zero cards currently open -> 1st card of attempt
    return {
      ...state,
      openCardIndices: [action.cardIndex],
      flips: state.flips + 1,
      lastFlipTimeMs: action.t,
      elapsedMs,
    };
  }

  /**
   * Checks whether the game has completed (all pairs matched or time elapsed).
   */
  isFinished(state: CardFlipState, tMs: number): boolean {
    return (
      state.isComplete ||
      state.matchedPairs >= CARD_FLIP_DEFAULTS.totalPairs ||
      tMs >= state.config.timeLimitMs
    );
  }

  /**
   * Computes official game result from state.
   */
  result(state: CardFlipState): GameResult {
    const success =
      state.matchedPairs === CARD_FLIP_DEFAULTS.totalPairs &&
      state.elapsedMs <= state.config.timeLimitMs;

    const pairsScore = state.matchedPairs * state.config.pointsPerPair;

    // +1 point per unused whole second ONLY if player successfully cleared all 8 pairs
    const unusedSeconds = success
      ? Math.max(
          0,
          Math.floor((state.config.timeLimitMs - state.elapsedMs) / 1000)
        )
      : 0;

    const totalScore = pairsScore + unusedSeconds * state.config.pointsPerUnusedSecond;

    return {
      score: totalScore,
      success,
      tiebreak: {
        flips: state.flips,
        elapsedMs: state.elapsedMs,
      },
    };
  }
}

export const cardFlipEngine = new CardFlipEngine();

