/**
 * Target Hit Math and UI Helper Utilities
 */

import { MovingTargetDef } from '@engines/target-hit/types';

/**
 * Calculates accuracy percentage string display.
 * Returns "--" until at least one target has been presented/resolved.
 */
export function calculateAccuracyDisplay(
  hits: number,
  targetsPresented: number
): string {
  if (targetsPresented <= 0) {
    return '--';
  }
  const pct = Math.round((Math.max(0, hits) / targetsPresented) * 100);
  return `${Math.min(100, Math.max(0, pct))}%`;
}

/**
 * Returns streak label text for UI display (e.g., "x3 streak!").
 * Only displays for streaks of 2 or more consecutive hits.
 */
export function getStreakLabel(streak: number): string | null {
  if (streak < 2) return null;
  return `x${streak} streak!`;
}

/**
 * Computes remaining lifetime progress (1.0 at spawn down to 0.0 at despawn)
 * and corresponding ring color (yellow to amber to red).
 */
export function getDespawnRingProgress(
  elapsedMs: number,
  spawnTimeMs: number,
  lifetimeMs: number
): { progress: number; color: string } {
  const activeTime = elapsedMs - spawnTimeMs;
  const remaining = lifetimeMs - activeTime;
  const progress = Math.max(0, Math.min(1, remaining / lifetimeMs));

  // Turns from yellow to amber to red as time runs out
  let color = '#FACC15'; // yellow-400
  if (progress < 0.3) {
    color = '#EF4444'; // red-500
  } else if (progress < 0.6) {
    color = '#F59E0B'; // amber-500
  }

  return { progress, color };
}

/**
 * Smooth 60fps interpolation between engine target position and current render frame.
 * Clamps coordinates within the visible arena bounds [0.08, 0.92].
 */
export function calculateInterpolatedPosition(
  target: MovingTargetDef,
  elapsedMs: number
): { x: number; y: number; isActive: boolean; tiltDeg: number } {
  if (
    elapsedMs < target.spawnTimeMs ||
    elapsedMs > target.spawnTimeMs + target.lifetimeMs
  ) {
    return { x: target.startX, y: target.startY, isActive: false, tiltDeg: 0 };
  }

  const dtSec = (elapsedMs - target.spawnTimeMs) / 1000;
  let x = target.startX + target.vx * dtSec;
  let y = target.startY + target.vy * dtSec;

  x = Math.max(0.08, Math.min(0.92, x));
  y = Math.max(0.08, Math.min(0.92, y));

  // Dynamic 3D tilt based on velocity vector
  const tiltDeg = Math.round(target.vx * 120);

  return { x, y, isActive: true, tiltDeg };
}

/**
 * Computes the pixel radius corresponding to the engine's normalized radius
 * for a given arena width.
 */
export function getPixelHitRadius(radiusPct: number, arenaWidthPx: number): number {
  return Math.round(radiusPct * arenaWidthPx * 10) / 10;
}

