import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { SWEET_MATCH_DEFAULTS, RULES_VERSION } from './config';
import {
  CANDY_TYPES,
  CandyType,
  CascadeStep,
  GridPos,
  MatchGroup,
  MoveResolution,
  SweetMatchAction,
  SweetMatchConfig,
  SweetMatchState,
} from './types';

export * from './types';
export * from './config';

export class SweetMatchEngine
  implements GameEngine<SweetMatchConfig, SweetMatchState, SweetMatchAction>
{
  readonly id = 'sweet-match';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Creates game config from seed string.
   */
  createConfig(seed: string): SweetMatchConfig {
    return {
      seed,
      gridRows: SWEET_MATCH_DEFAULTS.gridRows,
      gridCols: SWEET_MATCH_DEFAULTS.gridCols,
      roundDurationMs: SWEET_MATCH_DEFAULTS.roundDurationMs,
      targetScore: SWEET_MATCH_DEFAULTS.targetScore,
      pointsPerCandy: SWEET_MATCH_DEFAULTS.pointsPerCandy,
      bonusForGroupOfFourPlus: SWEET_MATCH_DEFAULTS.bonusForGroupOfFourPlus,
      bonusPerComboCascade: SWEET_MATCH_DEFAULTS.bonusPerComboCascade,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes initial 7x7 grid without pre-existing matches,
   * guaranteeing at least one valid swap move. Zero Math.random or Date.now.
   */
  init(config: SweetMatchConfig): SweetMatchState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    let grid: CandyType[][] = [];
    let hasMove = false;

    // Retry loop until a valid playable board is found
    for (let attempt = 0; attempt < 50; attempt++) {
      grid = this.generateNoMatchGrid(config.gridRows, config.gridCols, prng);
      if (this.hasAvailableMove(grid)) {
        hasMove = true;
        break;
      }
    }

    if (!hasMove) {
      grid = this.generateNoMatchGrid(config.gridRows, config.gridCols, prng);
      grid[0][0] = 'lollipop';
      grid[0][1] = 'lollipop';
      grid[1][2] = 'lollipop'; // swapping (0,2) with (1,2) creates 3 lollipops
    }

    return {
      config,
      grid,
      score: 0,
      elapsedMs: 0,
      movesMade: 0,
      history: [],
      isTargetReached: false,
      targetReachedAtMs: null,
      isComplete: false,
      completedAtMs: null,
    };
  }

  /**
   * Generates a grid with 0 matches of 3.
   */
  private generateNoMatchGrid(
    rows: number,
    cols: number,
    prng: () => number
  ): CandyType[][] {
    const grid: CandyType[][] = Array.from({ length: rows }, () =>
      Array(cols).fill('lollipop')
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const forbidden: Set<CandyType> = new Set();

        // Check horizontal predecessor
        if (c >= 2 && grid[r][c - 1] === grid[r][c - 2]) {
          forbidden.add(grid[r][c - 1]);
        }
        // Check vertical predecessor
        if (r >= 2 && grid[r - 1][c] === grid[r - 2][c]) {
          forbidden.add(grid[r - 1][c]);
        }

        const validCandies = CANDY_TYPES.filter((t) => !forbidden.has(t));
        const chosen =
          validCandies[Math.floor(prng() * validCandies.length)] ?? 'lollipop';
        grid[r][c] = chosen;
      }
    }

    return grid;
  }

  /**
   * Checks if grid has at least one valid 3-match swap move.
   */
  hasAvailableMove(grid: CandyType[][]): boolean {
    const rows = grid.length;
    const cols = grid[0].length;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Swap Right
        if (c + 1 < cols) {
          const testGrid = this.cloneGrid(grid);
          testGrid[r][c] = grid[r][c + 1];
          testGrid[r][c + 1] = grid[r][c];
          if (this.findMatches(testGrid).length > 0) return true;
        }
        // Swap Down
        if (r + 1 < rows) {
          const testGrid = this.cloneGrid(grid);
          testGrid[r][c] = grid[r + 1][c];
          testGrid[r + 1][c] = grid[r][c];
          if (this.findMatches(testGrid).length > 0) return true;
        }
      }
    }

    return false;
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: SweetMatchState, action: SweetMatchAction): SweetMatchState {
    if (state.isComplete) {
      return state;
    }

    if (action.type === 'FINISH') {
      const finishTime = Math.min(state.config.roundDurationMs, Math.max(0, action.t));
      return {
        ...state,
        elapsedMs: finishTime,
        isComplete: true,
        completedAtMs: finishTime,
      };
    }

    if (action.type === 'SWAP') {
      const swapTime = Math.min(state.config.roundDurationMs, Math.max(0, action.t));

      // Check if time expired before this swap
      if (swapTime >= state.config.roundDurationMs) {
        return {
          ...state,
          elapsedMs: state.config.roundDurationMs,
          isComplete: true,
          completedAtMs: state.config.roundDurationMs,
        };
      }

      const { from, to } = action;

      // Validate bounds
      if (
        from.r < 0 ||
        from.r >= state.config.gridRows ||
        from.c < 0 ||
        from.c >= state.config.gridCols ||
        to.r < 0 ||
        to.r >= state.config.gridRows ||
        to.c < 0 ||
        to.c >= state.config.gridCols
      ) {
        return state;
      }

      // Validate adjacency (Manhattan distance === 1)
      const dist = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
      if (dist !== 1) {
        return state;
      }

      // Execute hypothetical swap
      const workingGrid = this.cloneGrid(state.grid);
      const temp = workingGrid[from.r][from.c];
      workingGrid[from.r][from.c] = workingGrid[to.r][to.c];
      workingGrid[to.r][to.c] = temp;

      // Check if initial swap creates match
      const initialMatches = this.findMatches(workingGrid);

      if (initialMatches.length === 0) {
        // Invalid move: record failed attempt in history without changing grid or score
        const failedResolution: MoveResolution = {
          moveIndex: state.movesMade + 1,
          from,
          to,
          isValid: false,
          cascades: [],
          pointsEarned: 0,
          comboCount: 0,
        };

        return {
          ...state,
          elapsedMs: swapTime,
          history: [...state.history, failedResolution],
        };
      }

      // Valid move! Resolve cascades deterministically
      const moveIndex = state.movesMade + 1;
      const cascades: CascadeStep[] = [];
      let totalMovePoints = 0;
      let currentMatches = initialMatches;
      let cascadeIndex = 0;

      while (currentMatches.length > 0) {
        // Count total unique cells cleared in this cascade step
        const clearedCells = new Set<string>();
        let stepPoints = 0;

        for (const match of currentMatches) {
          for (const cell of match.cells) {
            clearedCells.add(`${cell.r},${cell.c}`);
          }
          // +20 bonus for groups of 4 or more candies
          if (match.cells.length >= 4) {
            stepPoints += state.config.bonusForGroupOfFourPlus;
          }
        }

        // 10 points per matched candy
        stepPoints += clearedCells.size * state.config.pointsPerCandy;

        // +20 per consecutive combo (cascade step index 1 = +20, step 2 = +40, etc.)
        let comboBonus = 0;
        if (cascadeIndex > 0) {
          comboBonus = cascadeIndex * state.config.bonusPerComboCascade;
          stepPoints += comboBonus;
        }

        totalMovePoints += stepPoints;

        cascades.push({
          matches: currentMatches,
          pointsEarned: stepPoints,
          comboBonusEarned: comboBonus,
        });

        // Clear matched cells
        for (const coordStr of clearedCells) {
          const [rStr, cStr] = coordStr.split(',');
          const r = parseInt(rStr, 10);
          const c = parseInt(cStr, 10);
          workingGrid[r][c] = null as unknown as CandyType;
        }

        // Drop candies down and refill deterministically
        this.applyGravityAndRefill(
          workingGrid,
          state.config.seed,
          moveIndex,
          cascadeIndex
        );

        // Find subsequent matches from gravity fall
        currentMatches = this.findMatches(workingGrid);
        cascadeIndex++;
      }

      const resolution: MoveResolution = {
        moveIndex,
        from,
        to,
        isValid: true,
        cascades,
        pointsEarned: totalMovePoints,
        comboCount: cascades.length > 1 ? cascades.length : 0,
      };

      const newScore = state.score + totalMovePoints;
      const isTargetReached = state.isTargetReached || newScore >= state.config.targetScore;
      const targetReachedAtMs =
        !state.isTargetReached && isTargetReached
          ? swapTime
          : state.targetReachedAtMs;

      return {
        ...state,
        grid: workingGrid,
        score: newScore,
        elapsedMs: swapTime,
        movesMade: moveIndex,
        history: [...state.history, resolution],
        isTargetReached,
        targetReachedAtMs,
      };
    }

    return state;
  }

  /**
   * Applies gravity: candies fall to lowest empty cell in column.
   * Empty top cells are filled from deterministic PRNG.
   */
  private applyGravityAndRefill(
    grid: CandyType[][],
    seed: string,
    moveIndex: number,
    cascadeIndex: number
  ): void {
    const rows = grid.length;
    const cols = grid[0].length;

    // 1. Gravity: shift non-null items down
    for (let c = 0; c < cols; c++) {
      let writeRow = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          if (r !== writeRow) {
            grid[writeRow][c] = grid[r][c];
            grid[r][c] = null as unknown as CandyType;
          }
          writeRow--;
        }
      }
    }

    // 2. Deterministic refill stream for empty top cells
    const refillSeed = hashStringToSeed(
      `${seed}_sweet_refill_m${moveIndex}_c${cascadeIndex}`
    );
    const prng = createMulberry32(refillSeed);

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (grid[r][c] === null) {
          const typeIndex = Math.floor(prng() * CANDY_TYPES.length);
          grid[r][c] = CANDY_TYPES[typeIndex];
        }
      }
    }
  }

  /**
   * Identifies all 3+ matches in horizontal and vertical directions.
   */
  findMatches(grid: CandyType[][]): MatchGroup[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const matchGroups: MatchGroup[] = [];

    // Horizontal scan
    for (let r = 0; r < rows; r++) {
      let matchLen = 1;
      for (let c = 0; c < cols; c++) {
        const isMatch =
          c < cols - 1 &&
          grid[r][c] !== null &&
          grid[r][c] === grid[r][c + 1];

        if (isMatch) {
          matchLen++;
        } else {
          if (matchLen >= 3 && grid[r][c] !== null) {
            const cells: GridPos[] = [];
            for (let i = 0; i < matchLen; i++) {
              cells.push({ r, c: c - i });
            }
            matchGroups.push({
              candyType: grid[r][c],
              cells: cells.reverse(),
            });
          }
          matchLen = 1;
        }
      }
    }

    // Vertical scan
    for (let c = 0; c < cols; c++) {
      let matchLen = 1;
      for (let r = 0; r < rows; r++) {
        const isMatch =
          r < rows - 1 &&
          grid[r][c] !== null &&
          grid[r][c] === grid[r + 1][c];

        if (isMatch) {
          matchLen++;
        } else {
          if (matchLen >= 3 && grid[r][c] !== null) {
            const cells: GridPos[] = [];
            for (let i = 0; i < matchLen; i++) {
              cells.push({ r: r - i, c });
            }
            matchGroups.push({
              candyType: grid[r][c],
              cells: cells.reverse(),
            });
          }
          matchLen = 1;
        }
      }
    }

    return matchGroups;
  }

  /**
   * Deep clones grid.
   */
  private cloneGrid(grid: CandyType[][]): CandyType[][] {
    return grid.map((row) => [...row]);
  }

  /**
   * Evaluates if round is complete.
   */
  isFinished(state: SweetMatchState): boolean {
    return (
      state.isComplete || state.elapsedMs >= state.config.roundDurationMs
    );
  }

  /**
   * Generates authoritative final game result.
   */
  result(state: SweetMatchState): GameResult {
    const success = state.score >= state.config.targetScore;
    const completionTimeMs =
      state.targetReachedAtMs ?? state.completedAtMs ?? state.elapsedMs;

    return {
      score: state.score,
      success,
      tiebreak: {
        completionTimeMs,
        completionTimeSeconds: Math.ceil(completionTimeMs / 1000),
        movesMade: state.movesMade,
        isTargetReached: state.isTargetReached ? 1 : 0,
      },
    };
  }
}

export const sweetMatchEngine = new SweetMatchEngine();

