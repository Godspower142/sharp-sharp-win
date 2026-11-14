/**
 * Space Run 3D Perspective Projection, Interpolation & Physics Math
 */

import React from 'react';
import { LaneIndex } from '@engines/space-run/types';
import { getSpeedMultiplierAt } from '@engines/space-run/config';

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
 * Banking is permanently disabled per PRD design overhaul.
 * Ship stays strictly upright at all times with 0 rotation, tilt, or skew.
 */
export function calculateBankAngle(..._args: unknown[]): number {
  void _args;
  return 0;
}

/**
 * Returns pure horizontal translateX string for the ship.
 * Uses CSS container query units (cqi) relative to the runway arena:
 * - Lane 0: -36cqi (left lane center at 14%)
 * - Lane 1: 0cqi (center lane at 50%)
 * - Lane 2: +36cqi (right lane center at 86%)
 * Strictly guarantees NO rotate, skew, or scale.
 */
export function getShipTransform(lane: LaneIndex): string {
  const offset = lane === 0 ? '-36cqi' : lane === 2 ? '36cqi' : '0cqi';
  return `translateX(calc(-50% + ${offset})) translateY(-50%)`;
}

/**
 * Returns ship styling with pure translateX slide transition:
 * 140ms ease-out, zero overshoot, zero bounce.
 */
export function getShipStyle(lane: LaneIndex): React.CSSProperties {
  return {
    left: '50%',
    top: '82%',
    transform: getShipTransform(lane),
    transition: 'transform 140ms ease-out',
    willChange: 'transform',
  };
}

/**
 * Audio Panning for StereoPannerNode:
 * Left lane (-0.4), Center lane (0.0), Right lane (+0.4)
 */
export function getLanePan(lane: LaneIndex): number {
  if (lane === 0) return -0.4;
  if (lane === 2) return 0.4;
  return 0;
}

export interface EngineLoopParams {
  cutoffFreq: number; // Hz: increases monotonically with flight time
  hissGain: number;   // amplitude: increases monotonically
  sawFreq: number;    // Hz: increases monotonically
}

/**
 * Calculates continuous engine loop audio parameters based on elapsed flight time.
 * Engine loop pitch (sawFreq) and filter cutoff rise monotonically with speed.
 */
export function getEngineLoopParameters(elapsedSeconds: number): EngineLoopParams {
  const t = Math.max(0, Math.min(60, elapsedSeconds));
  const mult = getSpeedMultiplierAt(t * 1000);
  const ratio = Math.max(0, Math.min(1, (mult - 1.0) / 1.0)); // 0.0 at 1.0x (0s), 1.0 at 2.0x (60s)
  return {
    cutoffFreq: 250 + ratio * 1550, // 250 Hz -> 1800 Hz
    hissGain: 0.02 + ratio * 0.06,  // 0.02 -> 0.08
    sawFreq: 55 + ratio * 35,       // 55 Hz -> 90 Hz
  };
}

/**
 * Keyboard input mapper for lane change.
 * Ignores key auto-repeat while held.
 */
export function mapKeyboardLaneChange(
  key: string,
  currentLane: LaneIndex,
  repeat: boolean
): LaneIndex | null {
  if (repeat) return null;
  if (key === 'ArrowLeft' || key === 'Left' || key === 'a' || key === 'A') {
    return Math.max(0, currentLane - 1) as LaneIndex;
  }
  if (key === 'ArrowRight' || key === 'Right' || key === 'd' || key === 'D') {
    return Math.min(2, currentLane + 1) as LaneIndex;
  }
  return null;
}

/**
 * Touch / gesture input mapper for lane change.
 */
export function mapTouchLaneChange(
  gesture: 'tap-left' | 'tap-right' | 'swipe-left' | 'swipe-right',
  currentLane: LaneIndex
): LaneIndex {
  if (gesture === 'tap-left' || gesture === 'swipe-left') {
    return Math.max(0, currentLane - 1) as LaneIndex;
  }
  return Math.min(2, currentLane + 1) as LaneIndex;
}

/**
 * Checks if an obstacle passing by constitutes a "near miss".
 */
export function isNearMiss(
  playerLane: LaneIndex,
  obstacleLanes: LaneIndex[],
  progress: number
): boolean {
  if (progress < 0.88 || progress > 1.04) return false;
  if (obstacleLanes.includes(playerLane)) return false;
  return obstacleLanes.some((l) => Math.abs(l - playerLane) === 1);
}

/**
 * Calculates star streak stretch factor as speed ramps up.
 */
export function calculateStarStretch(elapsedMs: number): number {
  const mult = getSpeedMultiplierAt(elapsedMs);
  return 1 + (mult - 1.0) * 1.4;
}
