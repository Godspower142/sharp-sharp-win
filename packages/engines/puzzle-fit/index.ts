import { GameEngine, GameResult } from '../common/types';
import { createMulberry32, hashStringToSeed } from '../common/prng';
import { PUZZLE_FIT_DEFAULTS, RULES_VERSION } from './config';
import {
  PlacementAttempt,
  PuzzleFitAction,
  PuzzleFitConfig,
  PuzzleFitState,
  PuzzlePiece,
  SHAPE_TYPES,
} from './types';

export * from './types';
export * from './config';

const SHAPE_COLORS = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#84CC16', // Lime
  '#E11D48', // Rose
];

export class PuzzleFitEngine
  implements GameEngine<PuzzleFitConfig, PuzzleFitState, PuzzleFitAction>
{
  readonly id = 'puzzle-fit';
  readonly rulesVersion = RULES_VERSION;

  createConfig(seed: string): PuzzleFitConfig {
    return {
      seed,
      totalPieces: PUZZLE_FIT_DEFAULTS.totalPieces,
      roundTimerSeconds: PUZZLE_FIT_DEFAULTS.roundTimerSeconds,
      pointsPerCorrectPiece: PUZZLE_FIT_DEFAULTS.pointsPerCorrectPiece,
      penaltyPerWrongPlacement: PUZZLE_FIT_DEFAULTS.penaltyPerWrongPlacement,
      pointsPerUnusedSecond: PUZZLE_FIT_DEFAULTS.pointsPerUnusedSecond,
      rulesVersion: this.rulesVersion,
    };
  }

  init(config: PuzzleFitConfig): PuzzleFitState {
    const seedInt = hashStringToSeed(config.seed);
    const prng = createMulberry32(seedInt);

    // Create 12 pieces with fixed 1:1 mapping to target slots
    const pieces: PuzzlePiece[] = Array.from({ length: config.totalPieces }, (_, i) => ({
      id: i,
      shape: SHAPE_TYPES[i % SHAPE_TYPES.length],
      color: SHAPE_COLORS[i % SHAPE_COLORS.length],
      targetSlot: i,
      label: `Piece #${i + 1}`,
    }));

    // Deterministically shuffle the pieces in tray using PRNG
    const trayPieceIds = pieces.map((p) => p.id);
    for (let i = trayPieceIds.length - 1; i > 0; i--) {
      const j = Math.floor(prng() * (i + 1));
      const temp = trayPieceIds[i];
      trayPieceIds[i] = trayPieceIds[j];
      trayPieceIds[j] = temp;
    }

    const slots = Array(config.totalPieces).fill(null);

    return {
      config,
      pieces,
      trayPieceIds,
      slots,
      correctPlacedCount: 0,
      wrongPlacementsCount: 0,
      score: 0,
      history: [],
      isComplete: false,
      completionTimeMs: null,
      unusedSecondsBonus: 0,
    };
  }

  reduce(state: PuzzleFitState, action: PuzzleFitAction): PuzzleFitState {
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

    if (action.type === 'PLACE') {
      const { pieceId, targetSlot, t } = action;

      // Validate that piece is in the tray and target slot is within bounds
      if (
        !state.trayPieceIds.includes(pieceId) ||
        targetSlot < 0 ||
        targetSlot >= state.config.totalPieces ||
        state.slots[targetSlot] !== null
      ) {
        return state;
      }

      const piece = state.pieces[pieceId];
      const isCorrect = piece.targetSlot === targetSlot;

      if (isCorrect) {
        const newCorrectCount = state.correctPlacedCount + 1;
        const newSlots = [...state.slots];
        newSlots[targetSlot] = pieceId;

        const newTrayPieceIds = state.trayPieceIds.filter((id) => id !== pieceId);
        const isAllPlaced = newCorrectCount === state.config.totalPieces;

        let bonus = 0;
        let completionTimeMs: number | null = null;
        if (isAllPlaced) {
          completionTimeMs = Math.max(0, t);
          const elapsedSeconds = Math.floor(completionTimeMs / 1000);
          const unusedSeconds = Math.max(
            0,
            state.config.roundTimerSeconds - elapsedSeconds
          );
          bonus = unusedSeconds * state.config.pointsPerUnusedSecond;
        }

        const pointsEarned = state.config.pointsPerCorrectPiece + bonus;
        const attempt: PlacementAttempt = {
          attemptIndex: state.history.length + 1,
          pieceId,
          targetSlot,
          isCorrect: true,
          pointsDelta: state.config.pointsPerCorrectPiece,
          t,
        };

        return {
          ...state,
          slots: newSlots,
          trayPieceIds: newTrayPieceIds,
          correctPlacedCount: newCorrectCount,
          score: state.score + pointsEarned,
          history: [...state.history, attempt],
          isComplete: isAllPlaced,
          completionTimeMs,
          unusedSecondsBonus: bonus,
        };
      } else {
        // Wrong placement: -5 penalty, piece remains in tray
        const penalty = state.config.penaltyPerWrongPlacement;
        const newScore = Math.max(0, state.score - penalty);
        const attempt: PlacementAttempt = {
          attemptIndex: state.history.length + 1,
          pieceId,
          targetSlot,
          isCorrect: false,
          pointsDelta: -penalty,
          t,
        };

        return {
          ...state,
          wrongPlacementsCount: state.wrongPlacementsCount + 1,
          score: newScore,
          history: [...state.history, attempt],
        };
      }
    }

    return state;
  }

  isFinished(state: PuzzleFitState): boolean {
    return state.isComplete;
  }

  result(state: PuzzleFitState): GameResult {
    const isSuccess = state.correctPlacedCount === state.config.totalPieces;
    return {
      score: state.score,
      success: isSuccess,
      tiebreak: {
        completionTimeMs: state.completionTimeMs ?? 999999,
        wrongPlacements: state.wrongPlacementsCount,
        piecesPlaced: state.correctPlacedCount,
      },
    };
  }
}

export const puzzleFitEngine = new PuzzleFitEngine();

