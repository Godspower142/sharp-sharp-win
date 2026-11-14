import React from 'react';

export type CascadePraiseTier = 'nice' | 'great' | 'super' | 'mega' | 'epic';

export interface GridCoord {
  r: number;
  c: number;
}

export interface GenericCascadeStep {
  step: number;
  matches: { cells: GridCoord[] }[];
  removals: { pos: GridCoord; pieceType?: string; candyType?: string; gemType?: string; groupSize?: number }[];
  pointsEarned: number;
  gridAfterStep: string[][];
  comboBonusEarned?: number;
}

export interface GenericMoveTrace {
  isValid: boolean;
  from: GridCoord;
  to: GridCoord;
  steps: GenericCascadeStep[];
  finalGrid: string[][];
  totalPoints: number;
  comboCount?: number;
}

export interface Match3PieceTheme {
  renderPiece: (type: string, isSparkling?: boolean, sizePx?: number) => React.ReactNode;
  getPieceColor: (type: string) => string;
  pieceTypes: readonly string[];
}

export interface Match3Theme extends Match3PieceTheme {
  themeId: string;
  displayName: string;
  boardBgClass: string;
  boardFrameClass: string;
  cellBgClass: string;
  accentColor: string;
}

export interface AnimatedPiece {
  id: string;
  r: number;
  c: number;
  type: string;
  renderX: number; // percentage (0 to 100) or px
  renderY: number; // percentage (0 to 100) or px
  scale: number;
  opacity: number;
  isSquashing?: boolean;
  isSparkling?: boolean;
}

export interface FloatingScore {
  id: string;
  text: string;
  x: number; // percentage
  y: number; // percentage
  isBonus?: boolean;
}

export interface BurstParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}
