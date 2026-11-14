import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { SWEET_MATCH_DEFAULTS, RULES_VERSION } from './config';
import {
  CANDY_TYPES,
  CandyType,
  CascadeStep,
  CascadeTraceStep,
  FallItem,
  GridPos,
  MatchGroup,
  MoveResolution,
  MoveTrace,
  RefillItem,
  RemovalItem,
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
      const moveIndex = state.movesMade + 1;
      const trace = traceMove(
        state.grid,
        from,
        to,
        state.config.seed,
        moveIndex,
        state.config
      );

      if (!trace.isValid) {
        // Invalid move: record failed attempt in history without changing grid or score
        const failedResolution: MoveResolution = {
          moveIndex,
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

      const cascades: CascadeStep[] = trace.steps.map((s) => ({
        matches: s.matches,
        pointsEarned: s.pointsEarned,
        comboBonusEarned: s.comboBonusEarned,
      }));

      const resolution: MoveResolution = {
        moveIndex,
        from,
        to,
        isValid: true,
        cascades,
        pointsEarned: trace.totalPoints,
        comboCount: trace.comboCount,
      };

      const newScore = state.score + trace.totalPoints;
      const isTargetReached =
        state.isTargetReached || newScore >= state.config.targetScore;
      const targetReachedAtMs =
        !state.isTargetReached && isTargetReached
          ? swapTime
          : state.targetReachedAtMs;

      return {
        ...state,
        grid: trace.finalGrid,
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

/**
 * Pure function returning the full, ordered event trace for a swap move:
 * - swap verification & coordinates
 * - match groups with candy types, cells, and size
 * - cleared removals
 * - gravity falls with from/to coordinates
 * - refill arrivals from above with fromRow offsets
 * - cascade step indices and points breakdown per step
 *
 * Guarantees 100% deterministic parity with SweetMatchEngine.reduce.
 */
export function traceMove(
  grid: CandyType[][],
  from: GridPos,
  to: GridPos,
  seed: string,
  moveIndex: number,
  config?: Partial<SweetMatchConfig>
): MoveTrace {
  const rows = config?.gridRows ?? SWEET_MATCH_DEFAULTS.gridRows;
  const cols = config?.gridCols ?? SWEET_MATCH_DEFAULTS.gridCols;
  const pointsPerCandy = config?.pointsPerCandy ?? SWEET_MATCH_DEFAULTS.pointsPerCandy;
  const bonusForGroupOfFourPlus =
    config?.bonusForGroupOfFourPlus ?? SWEET_MATCH_DEFAULTS.bonusForGroupOfFourPlus;
  const bonusPerComboCascade =
    config?.bonusPerComboCascade ?? SWEET_MATCH_DEFAULTS.bonusPerComboCascade;

  // Validate bounds
  if (
    from.r < 0 ||
    from.r >= rows ||
    from.c < 0 ||
    from.c >= cols ||
    to.r < 0 ||
    to.r >= rows ||
    to.c < 0 ||
    to.c >= cols
  ) {
    return {
      isValid: false,
      from,
      to,
      steps: [],
      finalGrid: grid.map((r) => [...r]),
      totalPoints: 0,
      comboCount: 0,
    };
  }

  // Validate adjacency (Manhattan distance === 1)
  const dist = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
  if (dist !== 1) {
    return {
      isValid: false,
      from,
      to,
      steps: [],
      finalGrid: grid.map((r) => [...r]),
      totalPoints: 0,
      comboCount: 0,
    };
  }

  // Execute hypothetical swap
  const workingGrid: CandyType[][] = grid.map((r) => [...r]);
  const temp = workingGrid[from.r][from.c];
  workingGrid[from.r][from.c] = workingGrid[to.r][to.c];
  workingGrid[to.r][to.c] = temp;

  // Check if initial swap creates match
  const initialMatches = sweetMatchEngine.findMatches(workingGrid);
  if (initialMatches.length === 0) {
    return {
      isValid: false,
      from,
      to,
      steps: [],
      finalGrid: grid.map((r) => [...r]),
      totalPoints: 0,
      comboCount: 0,
    };
  }

  // Valid move! Resolve cascades deterministically and capture trace
  const steps: CascadeTraceStep[] = [];
  let totalMovePoints = 0;
  let currentMatches = initialMatches;
  let cascadeIndex = 0;

  while (currentMatches.length > 0) {
    const clearedCells = new Set<string>();
    const cellGroupSizes = new Map<string, number>();
    let stepPoints = 0;

    for (const match of currentMatches) {
      for (const cell of match.cells) {
        const key = `${cell.r},${cell.c}`;
        clearedCells.add(key);
        const curSize = cellGroupSizes.get(key) ?? 0;
        if (match.cells.length > curSize) {
          cellGroupSizes.set(key, match.cells.length);
        }
      }
      if (match.cells.length >= 4) {
        stepPoints += bonusForGroupOfFourPlus;
      }
    }

    stepPoints += clearedCells.size * pointsPerCandy;

    let comboBonus = 0;
    if (cascadeIndex > 0) {
      comboBonus = cascadeIndex * bonusPerComboCascade;
      stepPoints += comboBonus;
    }

    totalMovePoints += stepPoints;

    // Build ordered list of removals
    const removals: RemovalItem[] = [];
    for (const coordStr of clearedCells) {
      const [rStr, cStr] = coordStr.split(',');
      const r = parseInt(rStr, 10);
      const c = parseInt(cStr, 10);
      removals.push({
        pos: { r, c },
        candyType: workingGrid[r][c],
        groupSize: cellGroupSizes.get(coordStr) ?? 3,
      });
      workingGrid[r][c] = null as unknown as CandyType;
    }

    // 1. Gravity: shift down non-null items
    const falls: FallItem[] = [];
    for (let c = 0; c < cols; c++) {
      let writeRow = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (workingGrid[r][c] !== null) {
          if (r !== writeRow) {
            falls.push({
              from: { r, c },
              to: { r: writeRow, c },
              candyType: workingGrid[r][c],
            });
            workingGrid[writeRow][c] = workingGrid[r][c];
            workingGrid[r][c] = null as unknown as CandyType;
          }
          writeRow--;
        }
      }
    }

    // 2. Refill stream for empty top cells
    const refills: RefillItem[] = [];
    const refillSeed = hashStringToSeed(
      `${seed}_sweet_refill_m${moveIndex}_c${cascadeIndex}`
    );
    const prng = createMulberry32(refillSeed);

    for (let c = 0; c < cols; c++) {
      let emptyCount = 0;
      for (let r = 0; r < rows; r++) {
        if (workingGrid[r][c] === null) emptyCount++;
      }
      let emptyIdx = 0;
      for (let r = 0; r < rows; r++) {
        if (workingGrid[r][c] === null) {
          const typeIndex = Math.floor(prng() * CANDY_TYPES.length);
          const candy = CANDY_TYPES[typeIndex];
          workingGrid[r][c] = candy;
          refills.push({
            to: { r, c },
            candyType: candy,
            fromRow: -(emptyCount - emptyIdx),
          });
          emptyIdx++;
        }
      }
    }

    steps.push({
      step: cascadeIndex + 1,
      matches: currentMatches,
      removals,
      falls,
      refills,
      pointsEarned: stepPoints,
      comboBonusEarned: comboBonus,
      gridAfterStep: workingGrid.map((row) => [...row]),
    });

    currentMatches = sweetMatchEngine.findMatches(workingGrid);
    cascadeIndex++;
  }

  return {
    isValid: true,
    from,
    to,
    steps,
    finalGrid: workingGrid,
    totalPoints: totalMovePoints,
    comboCount: steps.length > 1 ? steps.length : 0,
  };
}

