import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { RULES_VERSION, SPIN_AND_WIN_DEFAULTS, WHEEL_SLICES } from './config';
import {
  SpinAndWinAction,
  SpinAndWinConfig,
  SpinAndWinState,
  SpinResult,
} from './types';

export * from './types';
export * from './config';

export class SpinAndWinEngine
  implements GameEngine<SpinAndWinConfig, SpinAndWinState, SpinAndWinAction>
{
  readonly id = 'spin-and-win';
  readonly rulesVersion = RULES_VERSION;

  createConfig(seed: string): SpinAndWinConfig {
    return {
      seed,
      totalSpins: SPIN_AND_WIN_DEFAULTS.totalSpins,
      rulesVersion: this.rulesVersion,
    };
  }

  init(config: SpinAndWinConfig): SpinAndWinState {
    return {
      config,
      spinsUsed: 0,
      spinsRemaining: config.totalSpins,
      score: 0,
      badgesCollected: [],
      history: [],
      lastSliceIndex: null,
      isComplete: false,
      completedAtMs: null,
    };
  }

  reduce(state: SpinAndWinState, action: SpinAndWinAction): SpinAndWinState {
    if (state.isComplete) {
      return state;
    }

    if (action.type === 'FINISH') {
      return {
        ...state,
        isComplete: true,
        completedAtMs: Math.max(0, action.t),
      };
    }

    if (action.type === 'SPIN') {
      if (state.spinsRemaining <= 0) {
        return { ...state, isComplete: true };
      }

      const nextSpinIndex = state.spinsUsed + 1;
      const spinSeed = hashStringToSeed(
        `${state.config.seed}_spin_${nextSpinIndex}`
      );
      const prng = createMulberry32(spinSeed);

      // Deterministically pick slice 0..7
      const sliceIndex = Math.floor(prng() * WHEEL_SLICES.length);
      const slice = WHEEL_SLICES[sliceIndex];

      const spinResult: SpinResult = {
        spinIndex: nextSpinIndex,
        sliceIndex,
        slice,
        t: action.t,
      };

      const newSpinsRemaining = state.spinsRemaining - 1;
      const isComplete = newSpinsRemaining <= 0;

      return {
        ...state,
        spinsUsed: nextSpinIndex,
        spinsRemaining: newSpinsRemaining,
        score: state.score + slice.virtualPoints,
        badgesCollected: [...state.badgesCollected, slice.badge],
        history: [...state.history, spinResult],
        lastSliceIndex: sliceIndex,
        isComplete,
        completedAtMs: isComplete ? action.t : null,
      };
    }

    return state;
  }

  isFinished(state: SpinAndWinState): boolean {
    return state.isComplete || state.spinsRemaining <= 0;
  }

  result(state: SpinAndWinState): GameResult {
    return {
      score: state.score,
      success: true, // casual chance mini-game always rewards collectible
      tiebreak: {
        spinsUsed: state.spinsUsed,
        badgesCount: state.badgesCollected.length,
        completionTimeMs: state.completedAtMs ?? 999999,
      },
    };
  }
}

export const spinAndWinEngine = new SpinAndWinEngine();

