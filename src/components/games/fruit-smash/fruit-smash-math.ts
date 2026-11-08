import { FruitType, GridPos } from '@engines/fruit-smash/types';
import { FRUIT_SMASH_DEFAULTS } from '@engines/fruit-smash/config';

export interface GroupScorePreview {
  groupSize: number;
  basePoints: number;
  bonus: number;
  totalPoints: number;
  isEligible: boolean;
  previewText: string;
}

export interface ScoringConfig {
  pointsPerFruit: number;
  bonusForGroupOfFivePlus: number;
  minGroupSize: number;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  pointsPerFruit: FRUIT_SMASH_DEFAULTS.pointsPerFruit,
  bonusForGroupOfFivePlus: FRUIT_SMASH_DEFAULTS.bonusForGroupOfFivePlus,
  minGroupSize: FRUIT_SMASH_DEFAULTS.minGroupSize,
};

/**
 * Calculates score preview for a connected group using engine config values.
 */
export function calculateGroupScorePreview(
  groupSize: number,
  config: ScoringConfig = DEFAULT_SCORING_CONFIG
): GroupScorePreview {
  if (groupSize < config.minGroupSize) {
    return {
      groupSize,
      basePoints: 0,
      bonus: 0,
      totalPoints: 0,
      isEligible: false,
      previewText: groupSize === 1 ? 'Need 2+ to match' : '',
    };
  }

  const basePoints = groupSize * config.pointsPerFruit;
  const bonus = groupSize >= 5 ? config.bonusForGroupOfFivePlus : 0;
  const totalPoints = basePoints + bonus;

  const previewText =
    bonus > 0
      ? `${groupSize} fruits, +${totalPoints} (+${bonus} bonus!)`
      : `${groupSize} fruits, +${totalPoints}`;

  return {
    groupSize,
    basePoints,
    bonus,
    totalPoints,
    isEligible: true,
    previewText,
  };
}

/**
 * Checks if a given row/col coordinate is contained inside a group.
 */
export function isPosInGroup(pos: GridPos | null, group: GridPos[] | null): boolean {
  if (!pos || !group || group.length === 0) return false;
  return group.some((p) => p.r === pos.r && p.c === pos.c);
}

/**
 * Calculates the Manhattan distance between two grid cells.
 */
export function calculateManhattanDistance(p1: GridPos, p2: GridPos): number {
  return Math.abs(p1.r - p2.r) + Math.abs(p1.c - p2.c);
}

/**
 * Calculates staggered delay in milliseconds for a ripple popping effect
 * emanating outward from the tapped origin tile.
 */
export function calculateRippleDelayMs(
  origin: GridPos,
  target: GridPos,
  stepMs: number = 40
): number {
  const dist = calculateManhattanDistance(origin, target);
  return dist * stepMs;
}

/**
 * Returns juice droplet and sparkle color palette for a given fruit.
 */
export function getFruitJuiceColors(fruit: FruitType): {
  primary: string;
  glow: string;
  particle: string;
} {
  switch (fruit) {
    case 'watermelon':
      return { primary: '#E11D48', glow: 'rgba(225, 29, 72, 0.4)', particle: '#FB7185' };
    case 'orange':
      return { primary: '#EA580C', glow: 'rgba(234, 88, 12, 0.4)', particle: '#FDBA74' };
    case 'strawberry':
      return { primary: '#E11D48', glow: 'rgba(225, 29, 72, 0.4)', particle: '#F43F5E' };
    case 'banana':
      return { primary: '#EAB308', glow: 'rgba(234, 179, 8, 0.4)', particle: '#FEF08A' };
    case 'grape':
      return { primary: '#9333EA', glow: 'rgba(147, 51, 234, 0.4)', particle: '#C084FC' };
    default:
      return { primary: '#FACC15', glow: 'rgba(250, 204, 21, 0.4)', particle: '#FEF08A' };
  }
}

/**
 * Evaluates whether a release or pointer movement should cancel the active smash.
 */
export function shouldCancelRelease(
  currentPos: GridPos | null,
  activeGroup: GridPos[] | null
): boolean {
  if (!currentPos || !activeGroup) return true;
  return !isPosInGroup(currentPos, activeGroup);
}

