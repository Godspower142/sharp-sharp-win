import { GameResult } from '../common/types';

export type CardSymbol =
  | 'crown'
  | 'trophy'
  | 'gamepad'
  | 'gem'
  | 'star'
  | 'shield'
  | 'rocket'
  | 'gift';

export const CARD_SYMBOLS: readonly CardSymbol[] = [
  'crown',
  'trophy',
  'gamepad',
  'gem',
  'star',
  'shield',
  'rocket',
  'gift',
] as const;

export interface CardFlipConfig {
  seed: string;
  cards: CardSymbol[];
  timeLimitMs: number;
  pointsPerPair: number;
  pointsPerUnusedSecond: number;
  minFlipIntervalMs: number;
  rulesVersion: string;
}

export interface CardFlipAction {
  type: 'FLIP';
  cardIndex: number;
  t: number; // timestamp in ms from session start
}

export interface CardFlipState {
  config: CardFlipConfig;
  cards: CardSymbol[];
  matchedCardIndices: number[];
  openCardIndices: number[]; // 0, 1, or 2 open indices
  flips: number;
  matchedPairs: number;
  elapsedMs: number;
  lastFlipTimeMs: number;
  isComplete: boolean;
}

export type CardFlipResult = GameResult;

