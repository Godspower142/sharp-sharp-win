import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { LUCKY_DICE_DEFAULTS, RULES_VERSION } from './config';
import {
  LuckyDiceAction,
  LuckyDiceConfig,
  LuckyDiceState,
  RollResult,
} from './types';

export * from './types';
export * from './config';

export class LuckyDiceEngine
  implements GameEngine<LuckyDiceConfig, LuckyDiceState, LuckyDiceAction>
{
  readonly id = 'lucky-dice';
  readonly rulesVersion = RULES_VERSION;

  createConfig(seed: string): LuckyDiceConfig {
    return {
      seed,
      totalRolls: LUCKY_DICE_DEFAULTS.totalRolls,
      doubleBonus: LUCKY_DICE_DEFAULTS.doubleBonus,
      luckySumBonus: LUCKY_DICE_DEFAULTS.luckySumBonus,
      rulesVersion: this.rulesVersion,
    };
  }

  init(config: LuckyDiceConfig): LuckyDiceState {
    return {
      config,
      rollsUsed: 0,
      rollsRemaining: config.totalRolls,
      score: 0,
      charms: [],
      history: [],
      lastDice: null,
      isComplete: false,
      completedAtMs: null,
    };
  }

  reduce(state: LuckyDiceState, action: LuckyDiceAction): LuckyDiceState {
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

    if (action.type === 'ROLL') {
      if (state.rollsRemaining <= 0) {
        return { ...state, isComplete: true };
      }

      const nextRollIndex = state.rollsUsed + 1;
      const rollSeed = hashStringToSeed(
        `${state.config.seed}_roll_${nextRollIndex}`
      );
      const prng = createMulberry32(rollSeed);

      // Roll two dice: 1..6
      const die1 = 1 + Math.floor(prng() * 6);
      const die2 = 1 + Math.floor(prng() * 6);
      const sum = die1 + die2;
      const isDouble = die1 === die2;
      const isLuckySum = sum === 7 || sum === 11;

      let points = sum;
      let charm: string | null = null;

      if (isDouble) {
        points += state.config.doubleBonus;
        charm = '✨ Double Charm';
      } else if (isLuckySum) {
        points += state.config.luckySumBonus;
        charm = '🍀 Lucky Roll';
      }

      const rollResult: RollResult = {
        rollIndex: nextRollIndex,
        dice: [die1, die2],
        sum,
        isDouble,
        isLuckySum,
        pointsEarned: points,
        charmEarned: charm,
        t: action.t,
      };

      const newRollsRemaining = state.rollsRemaining - 1;
      const isComplete = newRollsRemaining <= 0;

      return {
        ...state,
        rollsUsed: nextRollIndex,
        rollsRemaining: newRollsRemaining,
        score: state.score + points,
        charms: charm ? [...state.charms, charm] : state.charms,
        history: [...state.history, rollResult],
        lastDice: [die1, die2],
        isComplete,
        completedAtMs: isComplete ? action.t : null,
      };
    }

    return state;
  }

  isFinished(state: LuckyDiceState): boolean {
    return state.isComplete || state.rollsRemaining <= 0;
  }

  result(state: LuckyDiceState): GameResult {
    return {
      score: state.score,
      success: true, // casual chance mini-game
      tiebreak: {
        rollsUsed: state.rollsUsed,
        charmsCount: state.charms.length,
        completionTimeMs: state.completedAtMs ?? 999999,
      },
    };
  }
}

export const luckyDiceEngine = new LuckyDiceEngine();

