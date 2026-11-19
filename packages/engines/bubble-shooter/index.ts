import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { BUBBLE_SHOOTER_DEFAULTS, RULES_VERSION } from './config';
import {
  BUBBLE_COLORS,
  BubbleColor,
  BubbleShooterAction,
  BubbleShooterConfig,
  BubbleShooterState,
  GridPos,
  ShotResolution,
} from './types';

export * from './types';
export * from './config';

export class BubbleShooterEngine
  implements
    GameEngine<BubbleShooterConfig, BubbleShooterState, BubbleShooterAction>
{
  readonly id = 'bubble-shooter';
  readonly rulesVersion = RULES_VERSION;

  createConfig(seed: string): BubbleShooterConfig {
    return {
      seed,
      gridRows: BUBBLE_SHOOTER_DEFAULTS.gridRows,
      gridCols: BUBBLE_SHOOTER_DEFAULTS.gridCols,
      initialFilledRows: BUBBLE_SHOOTER_DEFAULTS.initialFilledRows,
      maxShots: BUBBLE_SHOOTER_DEFAULTS.maxShots,
      pointsPerBubble: BUBBLE_SHOOTER_DEFAULTS.pointsPerBubble,
      boardClearBonus: BUBBLE_SHOOTER_DEFAULTS.boardClearBonus,
      rulesVersion: this.rulesVersion,
    };
  }

  init(config: BubbleShooterConfig): BubbleShooterState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    const grid: (BubbleColor | null)[][] = Array.from(
      { length: config.gridRows },
      () => Array(config.gridCols).fill(null)
    );

    for (let r = 0; r < config.initialFilledRows; r++) {
      for (let c = 0; c < config.gridCols; c++) {
        const idx = Math.floor(prng() * BUBBLE_COLORS.length);
        grid[r][c] = BUBBLE_COLORS[idx];
      }
    }

    const currentIdx = Math.floor(prng() * BUBBLE_COLORS.length);
    const nextIdx = Math.floor(prng() * BUBBLE_COLORS.length);

    return {
      config,
      grid,
      currentBubble: BUBBLE_COLORS[currentIdx],
      nextBubble: BUBBLE_COLORS[nextIdx],
      shotsUsed: 0,
      shotsRemaining: config.maxShots,
      score: 0,
      history: [],
      isBoardCleared: false,
      isComplete: false,
      completedAtMs: null,
    };
  }

  reduce(
    state: BubbleShooterState,
    action: BubbleShooterAction
  ): BubbleShooterState {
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

    if (action.type === 'SHOOT') {
      if (state.shotsRemaining <= 0) {
        return { ...state, isComplete: true };
      }

      const targetCol = Math.max(
        0,
        Math.min(state.config.gridCols - 1, action.col)
      );

      // Find landing position: highest available row in targetCol from bottom,
      // or directly under lowest bubble in that column, or attached to ceiling
      const landingPos = this.calculateLandingPosition(state.grid, targetCol);
      if (!landingPos) {
        // Column is completely full
        return state;
      }

      const workingGrid = state.grid.map((row) => [...row]);
      workingGrid[landingPos.r][landingPos.c] = state.currentBubble;

      // Find matching connected cluster (3+ required)
      const matchingCluster = this.findMatchingCluster(
        workingGrid,
        landingPos.r,
        landingPos.c,
        state.currentBubble
      );

      let poppedCount = 0;
      let disconnectedCount = 0;
      let pointsEarned = 0;
      const poppedPositions: GridPos[] = [];

      if (matchingCluster.length >= 3) {
        // Pop matching cluster
        for (const pos of matchingCluster) {
          workingGrid[pos.r][pos.c] = null;
          poppedPositions.push(pos);
        }
        poppedCount = matchingCluster.length;

        // Check for floating disconnected bubbles
        const disconnected = this.findDisconnectedBubbles(workingGrid);
        for (const pos of disconnected) {
          workingGrid[pos.r][pos.c] = null;
          poppedPositions.push(pos);
        }
        disconnectedCount = disconnected.length;

        // 20 points per bubble
        pointsEarned =
          (poppedCount + disconnectedCount) * state.config.pointsPerBubble;
      }

      // Check if board is cleared
      const remainingBubbles = this.countRemainingBubbles(workingGrid);
      const isBoardCleared = remainingBubbles === 0;
      if (isBoardCleared) {
        pointsEarned += state.config.boardClearBonus;
      }

      const newShotsUsed = state.shotsUsed + 1;
      const newShotsRemaining = state.shotsRemaining - 1;
      const isComplete = isBoardCleared || newShotsRemaining <= 0;

      // Next bubbles generated via seed
      const nextPrngSeed = hashStringToSeed(
        `${state.config.seed}_shot_${newShotsUsed}`
      );
      const prng = createMulberry32(nextPrngSeed);
      const upcomingColor =
        BUBBLE_COLORS[Math.floor(prng() * BUBBLE_COLORS.length)];

      const resolution: ShotResolution = {
        shotIndex: newShotsUsed,
        firedColor: state.currentBubble,
        targetCol,
        landingPos,
        poppedCount,
        poppedPositions,
        disconnectedCount,
        pointsEarned,
        isBoardCleared,
      };

      return {
        ...state,
        grid: workingGrid,
        currentBubble: state.nextBubble,
        nextBubble: upcomingColor,
        shotsUsed: newShotsUsed,
        shotsRemaining: newShotsRemaining,
        score: state.score + pointsEarned,
        history: [...state.history, resolution],
        isBoardCleared,
        isComplete,
        completedAtMs: isComplete ? action.t : null,
      };
    }

    return state;
  }

  calculateLandingPosition(
    grid: (BubbleColor | null)[][],
    col: number
  ): GridPos | null {
    const rows = grid.length;

    // Find lowest non-null cell in col (closest to the bottom cannon)
    let lowestOccupiedRow = -1;
    for (let r = rows - 1; r >= 0; r--) {
      if (grid[r][col] !== null) {
        lowestOccupiedRow = r;
        break;
      }
    }

    // If column has no bubbles, bubble travels all the way to ceiling (row 0)
    if (lowestOccupiedRow === -1) {
      return { r: 0, c: col };
    }

    // If lowest occupied bubble is at the very bottom row, column is full
    if (lowestOccupiedRow >= rows - 1) {
      return null;
    }

    // Attach directly under the lowest bubble in the column
    return { r: lowestOccupiedRow + 1, c: col };
  }

  private findMatchingCluster(
    grid: (BubbleColor | null)[][],
    startR: number,
    startC: number,
    targetColor: BubbleColor
  ): GridPos[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const visited = new Set<string>();
    const cluster: GridPos[] = [];
    const queue: GridPos[] = [{ r: startR, c: startC }];
    visited.add(`${startR},${startC}`);

    while (queue.length > 0) {
      const { r, c } = queue.shift()!;
      cluster.push({ r, c });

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
          grid[n.r][n.c] === targetColor
        ) {
          visited.add(`${n.r},${n.c}`);
          queue.push(n);
        }
      }
    }

    return cluster;
  }

  private findDisconnectedBubbles(
    grid: (BubbleColor | null)[][]
  ): GridPos[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const connectedToCeiling = new Set<string>();
    const queue: GridPos[] = [];

    // All bubbles in row 0 are connected to ceiling
    for (let c = 0; c < cols; c++) {
      if (grid[0][c] !== null) {
        connectedToCeiling.add(`0,${c}`);
        queue.push({ r: 0, c });
      }
    }

    // Flood fill to mark all bubbles attached to ceiling
    while (queue.length > 0) {
      const { r, c } = queue.shift()!;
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
          !connectedToCeiling.has(`${n.r},${n.c}`) &&
          grid[n.r][n.c] !== null
        ) {
          connectedToCeiling.add(`${n.r},${n.c}`);
          queue.push(n);
        }
      }
    }

    // Any non-null bubble not in connectedToCeiling is floating/disconnected
    const disconnected: GridPos[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== null && !connectedToCeiling.has(`${r},${c}`)) {
          disconnected.push({ r, c });
        }
      }
    }

    return disconnected;
  }

  private countRemainingBubbles(grid: (BubbleColor | null)[][]): number {
    let count = 0;
    for (const row of grid) {
      for (const cell of row) {
        if (cell !== null) count++;
      }
    }
    return count;
  }

  isFinished(state: BubbleShooterState): boolean {
    return state.isComplete || state.shotsRemaining <= 0;
  }

  result(state: BubbleShooterState): GameResult {
    return {
      score: state.score,
      success: state.isBoardCleared,
      tiebreak: {
        shotsUsed: state.shotsUsed,
        shotsRemaining: state.shotsRemaining,
        isBoardCleared: state.isBoardCleared ? 1 : 0,
      },
    };
  }
}

export const bubbleShooterEngine = new BubbleShooterEngine();

