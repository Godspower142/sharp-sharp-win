import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { GEM_MATCH_DEFAULTS, RULES_VERSION } from './config';
import {
  CascadeStep,
  CascadeTraceStep,
  FallItem,
  GemMatchAction,
  GemMatchConfig,
  GemMatchState,
  GEM_TYPES,
  GemType,
  GridPos,
  MatchGroup,
  MoveResolution,
  MoveTrace,
  RefillItem,
  RemovalItem,
} from './types';

export * from './types';
export * from './config';

export class GemMatchEngine
  implements GameEngine<GemMatchConfig, GemMatchState, GemMatchAction>
{
  readonly id = 'gem-match';
  readonly rulesVersion = RULES_VERSION;

  /**
   * Creates game config from seed string.
   */
  createConfig(seed: string): GemMatchConfig {
    return {
      seed,
      gridRows: GEM_MATCH_DEFAULTS.gridRows,
      gridCols: GEM_MATCH_DEFAULTS.gridCols,
      maxMoves: GEM_MATCH_DEFAULTS.maxMoves,
      targetScore: GEM_MATCH_DEFAULTS.targetScore,
      pointsPerGem: GEM_MATCH_DEFAULTS.pointsPerGem,
      bonusForGroupOfFourPlus: GEM_MATCH_DEFAULTS.bonusForGroupOfFourPlus,
      bonusPerUnusedMoveAfterTarget:
        GEM_MATCH_DEFAULTS.bonusPerUnusedMoveAfterTarget,
      rulesVersion: this.rulesVersion,
    };
  }

  /**
   * Initializes initial 7x7 grid without pre-existing matches,
   * guaranteeing at least one valid swap move.
   */
  init(config: GemMatchConfig): GemMatchState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    let grid: GemType[][] = [];
    let hasMove = false;

    // Retry loop until a valid playable board is found (deterministic via PRNG)
    for (let attempt = 0; attempt < 50; attempt++) {
      grid = this.generateNoMatchGrid(config.gridRows, config.gridCols, prng);
      if (this.hasAvailableMove(grid)) {
        hasMove = true;
        break;
      }
    }

    // Fallback if needed: ensure at least one guaranteed move by setting a known pattern
    if (!hasMove) {
      grid = this.generateNoMatchGrid(config.gridRows, config.gridCols, prng);
      grid[0][0] = 'ruby';
      grid[0][1] = 'ruby';
      grid[1][2] = 'ruby'; // swapping (0,2) with (1,2) creates 3 rubies
    }

    return {
      config,
      grid,
      movesUsed: 0,
      movesRemaining: config.maxMoves,
      score: 0,
      history: [],
      isTargetReached: false,
      targetReachedAtMove: null,
      unusedMoveBonusAwarded: false,
      isComplete: false,
    };
  }

  /**
   * Generates a grid with 0 matches of 3.
   */
  private generateNoMatchGrid(
    rows: number,
    cols: number,
    prng: () => number
  ): GemType[][] {
    const grid: GemType[][] = Array.from({ length: rows }, () =>
      Array(cols).fill('ruby')
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const forbidden: Set<GemType> = new Set();

        // Check horizontal 2 prior
        if (c >= 2 && grid[r][c - 1] === grid[r][c - 2]) {
          forbidden.add(grid[r][c - 1]);
        }
        // Check vertical 2 prior
        if (r >= 2 && grid[r - 1][c] === grid[r - 2][c]) {
          forbidden.add(grid[r - 1][c]);
        }

        const allowed = GEM_TYPES.filter((g) => !forbidden.has(g));
        const choiceIndex = Math.floor(prng() * allowed.length);
        grid[r][c] = allowed[choiceIndex];
      }
    }

    return grid;
  }

  /**
   * Finds all matches of 3 or more horizontally or vertically.
   */
  findMatches(grid: GemType[][]): MatchGroup[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const matchedCellSets: Set<string>[] = [];
    const matchedGemTypes: GemType[] = [];

    // 1. Horizontal scan
    for (let r = 0; r < rows; r++) {
      let matchLen = 1;
      for (let c = 1; c <= cols; c++) {
        if (c < cols && grid[r][c] === grid[r][c - 1]) {
          matchLen++;
        } else {
          if (matchLen >= 3) {
            const set = new Set<string>();
            for (let k = c - matchLen; k < c; k++) {
              set.add(`${r},${k}`);
            }
            matchedCellSets.push(set);
            matchedGemTypes.push(grid[r][c - 1]);
          }
          matchLen = 1;
        }
      }
    }

    // 2. Vertical scan
    for (let c = 0; c < cols; c++) {
      let matchLen = 1;
      for (let r = 1; r <= rows; r++) {
        if (r < rows && grid[r][c] === grid[r - 1][c]) {
          matchLen++;
        } else {
          if (matchLen >= 3) {
            const set = new Set<string>();
            for (let k = r - matchLen; k < r; k++) {
              set.add(`${k},${c}`);
            }
            matchedCellSets.push(set);
            matchedGemTypes.push(grid[r - 1][c]);
          }
          matchLen = 1;
        }
      }
    }

    if (matchedCellSets.length === 0) return [];

    // Convert sets to MatchGroups
    const groups: MatchGroup[] = matchedCellSets.map((set, idx) => {
      const cells: GridPos[] = Array.from(set).map((key) => {
        const [r, c] = key.split(',').map(Number);
        return { r, c };
      });
      return {
        gemType: matchedGemTypes[idx],
        cells,
      };
    });

    return groups;
  }

  /**
   * Checks whether the grid has at least one valid swap move that creates a match.
   */
  hasAvailableMove(grid: GemType[][]): boolean {
    const rows = grid.length;
    const cols = grid[0].length;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Test swap right
        if (c + 1 < cols) {
          this.swap(grid, { r, c }, { r, c: c + 1 });
          const matches = this.findMatches(grid);
          this.swap(grid, { r, c }, { r, c: c + 1 }); // swap back
          if (matches.length > 0) return true;
        }
        // Test swap down
        if (r + 1 < rows) {
          this.swap(grid, { r, c }, { r: r + 1, c });
          const matches = this.findMatches(grid);
          this.swap(grid, { r, c }, { r: r + 1, c }); // swap back
          if (matches.length > 0) return true;
        }
      }
    }
    return false;
  }

  private swap(grid: GemType[][], p1: GridPos, p2: GridPos): void {
    const temp = grid[p1.r][p1.c];
    grid[p1.r][p1.c] = grid[p2.r][p2.c];
    grid[p2.r][p2.c] = temp;
  }

  /**
   * Pure state transition reducer.
   */
  reduce(state: GemMatchState, action: GemMatchAction): GemMatchState {
    if (state.isComplete || state.movesRemaining <= 0) {
      return state;
    }

    const { from, to } = action;

    // Boundary check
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

    // Must be adjacent (distance = 1)
    const dist = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
    if (dist !== 1) {
      return state;
    }

    // Deep clone grid for simulation
    const grid: GemType[][] = state.grid.map((row) => [...row]);

    // Perform swap
    this.swap(grid, from, to);

    // Check initial match
    const initialMatches = this.findMatches(grid);
    if (initialMatches.length === 0) {
      // Invalid swap: reverses, does NOT consume move
      const failedResolution: MoveResolution = {
        moveIndex: state.movesUsed,
        from,
        to,
        isValid: false,
        cascades: [],
        pointsEarned: 0,
        movesRemaining: state.movesRemaining,
      };
      return {
        ...state,
        history: [...state.history, failedResolution],
      };
    }

    // Valid swap! Deduct move
    const newMovesUsed = state.movesUsed + 1;
    const newMovesRemaining = state.movesRemaining - 1;

    // Use pure traceMove to resolve cascades deterministically
    const trace = traceMove(
      state.grid,
      from,
      to,
      state.config.seed,
      newMovesUsed,
      state.config
    );

    if (!trace.isValid) {
      const failedResolution: MoveResolution = {
        moveIndex: state.movesUsed,
        from,
        to,
        isValid: false,
        cascades: [],
        pointsEarned: 0,
        movesRemaining: state.movesRemaining,
      };
      return {
        ...state,
        history: [...state.history, failedResolution],
      };
    }

    const cascades: CascadeStep[] = trace.steps.map((step) => ({
      matches: step.matches,
      pointsEarned: step.pointsEarned,
    }));
    const movePoints = trace.totalPoints;
    const updatedGrid = trace.finalGrid;

    let updatedScore = state.score + movePoints;
    let isTargetReached = state.isTargetReached;
    let targetReachedAtMove = state.targetReachedAtMove;
    let unusedMoveBonusAwarded = state.unusedMoveBonusAwarded;

    // Check target score (>= 700)
    if (!isTargetReached && updatedScore >= state.config.targetScore) {
      isTargetReached = true;
      targetReachedAtMove = newMovesUsed;
    }

    // Award +10 per unused move if target reached and moves exhausted or round ends
    const isOutOfMoves = newMovesRemaining <= 0;
    if (
      isTargetReached &&
      isOutOfMoves &&
      !unusedMoveBonusAwarded &&
      targetReachedAtMove !== null
    ) {
      const unusedMoves = Math.max(0, state.config.maxMoves - targetReachedAtMove);
      const bonus = unusedMoves * state.config.bonusPerUnusedMoveAfterTarget;
      updatedScore += bonus;
      unusedMoveBonusAwarded = true;
    }

    const resolution: MoveResolution = {
      moveIndex: newMovesUsed,
      from,
      to,
      isValid: true,
      cascades,
      pointsEarned: movePoints,
      movesRemaining: newMovesRemaining,
    };

    return {
      ...state,
      grid: updatedGrid,
      movesUsed: newMovesUsed,
      movesRemaining: newMovesRemaining,
      score: updatedScore,
      history: [...state.history, resolution],
      isTargetReached,
      targetReachedAtMove,
      unusedMoveBonusAwarded,
      isComplete: isOutOfMoves,
    };
  }

  /**
   * Concludes the game early when target is reached if player chooses,
   * awarding the +10 per unused move bonus.
   */
  finishEarly(state: GemMatchState): GemMatchState {
    if (!state.isTargetReached || state.unusedMoveBonusAwarded) {
      return { ...state, isComplete: true };
    }

    const unusedMoves = state.movesRemaining;
    const bonus = unusedMoves * state.config.bonusPerUnusedMoveAfterTarget;

    return {
      ...state,
      score: state.score + bonus,
      unusedMoveBonusAwarded: true,
      isComplete: true,
    };
  }

  isFinished(state: GemMatchState): boolean {
    return state.isComplete || state.movesRemaining <= 0;
  }

  /**
   * Produces verified result per GAMES.md:
   * - Success: score >= 700 within 30 moves
   * - Tiebreak: fewer moves
   */
  result(state: GemMatchState): GameResult {
    const success = state.score >= state.config.targetScore;
    const movesToSuccess = state.targetReachedAtMove ?? state.movesUsed;

    return {
      score: state.score,
      success,
      tiebreak: {
        movesUsed: movesToSuccess,
        movesRemaining: state.movesRemaining,
      },
    };
  }
}

export const gemMatchEngine = new GemMatchEngine();

/**
 * Pure function returning ordered event trace for an individual swap move:
 * - Validity check
 * - Matched cell groups & gem types
 * - Removals
 * - Gravity fall offsets
 * - Top-refill drops
 * - Cascade steps and score per step
 *
 * Guarantees 100% deterministic parity with GemMatchEngine.reduce.
 */
export function traceMove(
  grid: GemType[][],
  from: GridPos,
  to: GridPos,
  seed: string,
  moveIndex: number,
  config?: Partial<GemMatchConfig>
): MoveTrace {
  const rows = config?.gridRows ?? GEM_MATCH_DEFAULTS.gridRows;
  const cols = config?.gridCols ?? GEM_MATCH_DEFAULTS.gridCols;
  const pointsPerGem = config?.pointsPerGem ?? GEM_MATCH_DEFAULTS.pointsPerGem;
  const bonusForGroupOfFourPlus =
    config?.bonusForGroupOfFourPlus ?? GEM_MATCH_DEFAULTS.bonusForGroupOfFourPlus;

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
    };
  }

  // Perform hypothetical swap
  const workingGrid: GemType[][] = grid.map((r) => [...r]);
  const temp = workingGrid[from.r][from.c];
  workingGrid[from.r][from.c] = workingGrid[to.r][to.c];
  workingGrid[to.r][to.c] = temp;

  // Check if initial swap creates match
  const initialMatches = gemMatchEngine.findMatches(workingGrid);
  if (initialMatches.length === 0) {
    return {
      isValid: false,
      from,
      to,
      steps: [],
      finalGrid: grid.map((r) => [...r]),
      totalPoints: 0,
    };
  }

  // PRNG continuation for deterministic refill
  const refillSeedInt = hashStringToSeed(
    `${seed}_refill_move_${moveIndex}`
  );
  const prng = createMulberry32(refillSeedInt);

  const steps: CascadeTraceStep[] = [];
  let totalMovePoints = 0;
  let currentMatches = initialMatches;
  let stepNumber = 1;

  while (currentMatches.length > 0) {
    let cascadePoints = 0;
    const cellsToClear = new Set<string>();
    const cellGroupSizes = new Map<string, number>();

    for (const match of currentMatches) {
      let groupPoints = match.cells.length * pointsPerGem;
      if (match.cells.length >= 4) {
        groupPoints += bonusForGroupOfFourPlus;
      }
      cascadePoints += groupPoints;

      for (const cell of match.cells) {
        const key = `${cell.r},${cell.c}`;
        cellsToClear.add(key);
        const cur = cellGroupSizes.get(key) ?? 0;
        if (match.cells.length > cur) {
          cellGroupSizes.set(key, match.cells.length);
        }
      }
    }

    totalMovePoints += cascadePoints;

    // Ordered removals
    const removals: RemovalItem[] = [];
    for (const key of cellsToClear) {
      const [r, c] = key.split(',').map(Number);
      removals.push({
        pos: { r, c },
        gemType: workingGrid[r][c],
        groupSize: cellGroupSizes.get(key) ?? 3,
      });
      (workingGrid[r] as unknown as (string | null)[])[c] = null;
    }

    // Gravity falls and refills
    const falls: FallItem[] = [];
    const refills: RefillItem[] = [];

    for (let c = 0; c < cols; c++) {
      let writeRow = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (workingGrid[r][c] !== null) {
          if (writeRow !== r) {
            falls.push({
              from: { r, c },
              to: { r: writeRow, c },
              gemType: workingGrid[r][c],
            });
            workingGrid[writeRow][c] = workingGrid[r][c];
            (workingGrid[r] as unknown as (string | null)[])[c] = null;
          }
          writeRow--;
        }
      }

      // Refill null cells at the top using deterministic PRNG
      for (let r = writeRow; r >= 0; r--) {
        const randomIndex = Math.floor(prng() * GEM_TYPES.length);
        const newGem = GEM_TYPES[randomIndex];
        workingGrid[r][c] = newGem;
        refills.push({
          to: { r, c },
          gemType: newGem,
          fromRow: r - (writeRow + 1),
        });
      }
    }

    steps.push({
      step: stepNumber,
      matches: currentMatches,
      removals,
      falls,
      refills,
      pointsEarned: cascadePoints,
      gridAfterStep: workingGrid.map((r) => [...r]),
    });

    stepNumber++;
    currentMatches = gemMatchEngine.findMatches(workingGrid);
  }

  return {
    isValid: true,
    from,
    to,
    steps,
    finalGrid: workingGrid.map((r) => [...r]),
    totalPoints: totalMovePoints,
  };
}

