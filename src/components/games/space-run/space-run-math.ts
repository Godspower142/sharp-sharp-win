/**
 * Space Run 3D Perspective Projection, Interpolation & Physics Math
 */

import { LaneIndex } from '@engines/space-run/types';

export const TOTAL_LANES = 3;
export const COURSE_DURATION_MS = 60000;
export const TRAVEL_TIME_MS = 1800; // Time for obstacle/token to travel from horizon to player

/**
 * Calculates non-linear perspective progress curve.
 * Objects stay smaller near the distant horizon and expand rapidly as they near camera.
 */
export function calculatePerspectiveScale(progress: number): number {
  const p = Math.max(0, Math.min(1.2, progress));
  // Power curve gives authentic arcade rail-shooter depth
  const nonLinear = Math.pow(p, 1.55);
  // Scale from 0.18 at horizon to 1.05 at collision line
  return 0.18 + nonLinear * 0.87;
}

/**
 * Calculates screen Y percentage (0% to 100%) from progress (0 to 1).
 * Horizon starts at ~22% from top, player collision line sits at ~82%.
 */
export function calculatePerspectiveY(progress: number): number {
  const p = Math.max(0, Math.min(1.2, progress));
  const horizonY = 22;
  const collisionY = 82;
  // Non-linear acceleration downward
  const curve = Math.pow(p, 1.45);
  return horizonY + (collisionY - horizonY) * curve;
}

/**
 * Calculates horizontal X percentage (0% to 100%) for a given lane and progress.
 * Lanes converge toward center at horizon and fan out at bottom.
 *
 * Lane 0 = Left (-1 offset)
 * Lane 1 = Center (0 offset)
 * Lane 2 = Right (+1 offset)
 */
export function calculatePerspectiveX(lane: LaneIndex, progress: number): number {
  const p = Math.max(0, Math.min(1.2, progress));
  const centerX = 50;
  const laneOffset = lane === 0 ? -1 : lane === 1 ? 0 : 1;

  // Narrow spread at horizon (14% each side), wide spread at player (36% each side)
  const horizonSpread = 14;
  const bottomSpread = 36;
  const spread = horizonSpread + (bottomSpread - horizonSpread) * Math.pow(p, 1.4);

  return centerX + laneOffset * spread;
}

/**
 * Calculates smooth banking tilt angle (in degrees) when the ship transitions between lanes.
 * Negative angle = banking left; positive angle = banking right.
 */
export function calculateBankAngle(currentPos: number, targetLane: LaneIndex): number {
  const diff = targetLane - currentPos;
  // Max bank angle is 20 degrees
  const angle = diff * 20;
  return Math.max(-20, Math.min(20, angle));
}

/**
 * Checks if an obstacle passing by constitutes a "near miss".
 * A near miss occurs when an obstacle crosses the player collision zone without hitting the player,
 * and passes within 1 adjacent lane distance.
 */
export function isNearMiss(
  playerLane: LaneIndex,
  obstacleLanes: LaneIndex[],
  progress: number
): boolean {
  // Check if obstacle is right in the near-miss passing window (0.88 to 1.02)
  if (progress < 0.88 || progress > 1.04) return false;

  // If player was hit, it's a crash, not a near miss
  if (obstacleLanes.includes(playerLane)) return false;

  // Check if any obstacle lane is adjacent to the player's lane (distance === 1)
  return obstacleLanes.some((l) => Math.abs(l - playerLane) === 1);
}

/**
 * Calculates star streak stretch factor as speed ramps up.
 */
export function calculateStarStretch(elapsedMs: number): number {
  const speedRatio = Math.min(1, elapsedMs / COURSE_DURATION_MS);
  // 1x at start up to 2.4x at final 60s warp speed
  return 1 + speedRatio * 1.4;
}

