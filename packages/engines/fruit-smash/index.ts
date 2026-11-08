import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { FRUIT_SMASH_DEFAULTS, RULES_VERSION } from './config';
import {
  FRUIT_TYPES,
  FruitSmashAction,
  FruitSmashConfig,
  FruitSmashState,
  FruitType,
  GridPos,
  TapResolution,
} from './types';

export * from './types';
export * from './config';

export class FruitSmashEngine
  implements GameEngine<FruitSmashConfig, FruitSmashState, FruitSmashAction>
{
  readonly id = 'fruit-smash';
  readonly rulesVersion = RULES_VERSION;

  createConfig(seed: string): FruitSmashConfig {
    return {
      seed,
      gridRows: FRUIT_SMASH_DEFAULTS.gridRows,
      gridCols: FRUIT_SMASH_DEFAULTS.gridCols,
      roundDurationMs: FRUIT_SMASH_DEFAULTS.roundDurationMs,
      targetScore: FRUIT_SMASH_DEFAULTS.targetScore,
      pointsPerFruit: FRUIT_SMASH_DEFAULTS.pointsPerFruit,
      bonusForGroupOfFivePlus: FRUIT_SMASH_DEFAULTS.bonusForGroupOfFivePlus,
      minGroupSize: FRUIT_SMASH_DEFAULTS.minGroupSize,
      rulesVersion: this.rulesVersion,
    };
  }

  init(config: FruitSmashConfig): FruitSmashState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    const grid: FruitType[][] = Array.from({ length: config.gridRows }, () =>
      Array(config.gridCols).fill('watermelon')
    );

    for (let r = 0; r < config.gridRows; r++) {
      for (let c = 0; c < config.gridCols; c++) {
        const idx = Math.floor(prng() * FRUIT_TYPES.length);
        grid[r][c] = FRUIT_TYPES[idx];
      }
    }

    return {
      config,
      grid,
      score: 0,
      elapsedMs: 0,
      tapsMade: 0,
      history: [],
      isTargetReached: false,
      targetReachedAtMs: null,
      isComplete: false,
      completedAtMs: null,
    };
  }

  /**
   * Finds all orthogonally connected fruits of the same type via flood-fill.
   */
  findConnectedGroup(
    grid: FruitType[][],
    startR: number,
    startC: number
  ): GridPos[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const targetType = grid[startR]?.[startC];
    if (!targetType) return [];

    const visited = new Set<string>();
    const queue: GridPos[] = [{ r: startR, c: startC }];
    visited.add(`${startR},${startC}`);
    const group: GridPos[] = [];

    while (queue.length > 0) {
      const { r, c } = queue.shift()!;
      group.push({ r, c });

      const neighbors: GridPos[] = [
        { r: r - 1, c },
        { r: r + 1, c },
        { r, c: c - 1 },
        { r, c: c + 1 },
      ];

      for (const n of neighbors) {
        if (
          n.r >= 0 &&
          n.r < rows &&
          n.c >= 0 &&
          n.c < cols &&
          !visited.has(`${n.r},${n.c}`) &&
          grid[n.r][n.c] === targetType
        ) {
          visited.add(`${n.r},${n.c}`);
          queue.push(n);
        }
      }
    }

    return group;
  }

  reduce(state: FruitSmashState, action: FruitSmashAction): FruitSmashState {
    if (state.isComplete) {
      return state;
    }

    if (action.type === 'FINISH') {
      const finishTime = Math.min(
        state.config.roundDurationMs,
        Math.max(0, action.t)
      );
      return {
        ...state,
        elapsedMs: finishTime,
        isComplete: true,
        completedAtMs: finishTime,
      };
    }

    if (action.type === 'TAP') {
      const tapTime = Math.min(
        state.config.roundDurationMs,
        Math.max(0, action.t)
      );

      if (tapTime >= state.config.roundDurationMs) {
        return {
          ...state,
          elapsedMs: state.config.roundDurationMs,
          isComplete: true,
          completedAtMs: state.config.roundDurationMs,
        };
      }

      const { r, c } = action;
      if (
        r < 0 ||
        r >= state.config.gridRows ||
        c < 0 ||
        c >= state.config.gridCols
      ) {
        return state;
      }

      const fruitType = state.grid[r][c];
      const group = this.findConnectedGroup(state.grid, r, c);
      const tapIndex = state.tapsMade + 1;

      // Must be at least minGroupSize (2)
      if (group.length < state.config.minGroupSize) {
        const invalidResolution: TapResolution = {
          tapIndex,
          tappedPos: { r, c },
          fruitType,
          clearedCount: 0,
          clearedCells: [],
          pointsEarned: 0,
          bonusEarned: 0,
          isValid: false,
        };

        return {
          ...state,
          elapsedMs: tapTime,
          history: [...state.history, invalidResolution],
        };
      }

      // Valid smash!
      const clearedCount = group.length;
      let pointsEarned = clearedCount * state.config.pointsPerFruit;
      let bonusEarned = 0;

      // +50 bonus for 5 or more
      if (clearedCount >= 5) {
        bonusEarned = state.config.bonusForGroupOfFivePlus;
        pointsEarned += bonusEarned;
      }

      // Clone grid and clear cells
      const workingGrid = state.grid.map((row) => [...row]);
      for (const cell of group) {
        workingGrid[cell.r][cell.c] = null as unknown as FruitType;
      }

      // Apply gravity and refill
      this.applyGravityAndRefill(workingGrid, state.config.seed, tapIndex);

      const resolution: TapResolution = {
        tapIndex,
        tappedPos: { r, c },
        fruitType,
        clearedCount,
        clearedCells: group,
        pointsEarned,
        bonusEarned,
        isValid: true,
      };

      const newScore = state.score + pointsEarned;
      const isTargetReached =
        state.isTargetReached || newScore >= state.config.targetScore;
      const targetReachedAtMs =
        !state.isTargetReached && isTargetReached
          ? tapTime
          : state.targetReachedAtMs;

      return {
        ...state,
        grid: workingGrid,
        score: newScore,
        elapsedMs: tapTime,
        tapsMade: tapIndex,
        history: [...state.history, resolution],
        isTargetReached,
        targetReachedAtMs,
      };
    }

    return state;
  }

  private applyGravityAndRefill(
    grid: FruitType[][],
    seed: string,
    tapIndex: number
  ): void {
    const rows = grid.length;
    const cols = grid[0].length;

    // Gravity: shift non-null items down
    for (let c = 0; c < cols; c++) {
      let writeRow = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          if (r !== writeRow) {
            grid[writeRow][c] = grid[r][c];
            grid[r][c] = null as unknown as FruitType;
          }
          writeRow--;
        }
      }
    }

    // Deterministic refill for empty top cells
    const refillSeed = hashStringToSeed(`${seed}_fruit_refill_t${tapIndex}`);
    const prng = createMulberry32(refillSeed);

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (grid[r][c] === null) {
          const typeIndex = Math.floor(prng() * FRUIT_TYPES.length);
          grid[r][c] = FRUIT_TYPES[typeIndex];
        }
      }
    }
  }

  isFinished(state: FruitSmashState): boolean {
    return (
      state.isComplete || state.elapsedMs >= state.config.roundDurationMs
    );
  }

  result(state: FruitSmashState): GameResult {
    const success = state.score >= state.config.targetScore;
    const completionTimeMs =
      state.targetReachedAtMs ?? state.completedAtMs ?? state.elapsedMs;

    return {
      score: state.score,
      success,
      tiebreak: {
        completionTimeMs,
        completionTimeSeconds: Math.ceil(completionTimeMs / 1000),
        tapsMade: state.tapsMade,
        isTargetReached: state.isTargetReached ? 1 : 0,
      },
    };
  }
}

export const fruitSmashEngine = new FruitSmashEngine();

