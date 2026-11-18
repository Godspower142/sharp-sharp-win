/**
 * Spin & Win Geometry & Angle Calculation Math
 *
 * 8 equal slices: 360 / 8 = 45 degrees per slice.
 * Pegs are positioned at dividers: 0, 45, 90, 135, 180, 225, 270, 315 degrees.
 * Slice center angle = segment index * (360 / 8) + half a segment (22.5 deg).
 * Pointer is positioned at the top center (12 o'clock / 0 degrees).
 */

export const NUM_SLICES = 8;
export const SLICE_ANGLE = 360 / NUM_SLICES; // 45 degrees
export const HALF_SLICE_ANGLE = SLICE_ANGLE / 2; // 22.5 degrees
export const DEFAULT_FULL_TURNS = 6; // 6 full rotations (2160 deg) for dramatic spin

/**
 * Returns the angular position (in degrees, 0..360) of the center of a given slice.
 * PRD formula: segment index * (360 / 8) + half a segment (22.5 deg).
 *
 * Index 0: 22.5 deg
 * Index 1: 67.5 deg
 * Index 2: 112.5 deg
 * Index 3: 157.5 deg
 * Index 4: 202.5 deg
 * Index 5: 247.5 deg
 * Index 6: 292.5 deg
 * Index 7: 337.5 deg
 */
export function getSliceCenterAngle(sliceIndex: number): number {
  const norm = ((sliceIndex % NUM_SLICES) + NUM_SLICES) % NUM_SLICES;
  return norm * SLICE_ANGLE + HALF_SLICE_ANGLE;
}

/**
 * Calculates the exact target rotation (modulo 360) required to align
 * the given slice's center directly under the top pointer (0 degrees / 12 o'clock).
 *
 * When the wheel is rotated clockwise by R degrees:
 * (sliceCenter + R) % 360 === 0 (or 360)
 */
export function getSliceTargetAngle(sliceIndex: number): number {
  const center = getSliceCenterAngle(sliceIndex);
  return (360 - (center % 360)) % 360;
}

/**
 * Computes the next total rotation angle (in cumulative degrees)
 * including full revolutions, ensuring smooth forward spinning and exact alignment.
 *
 * @param currentRotation Current cumulative rotation of the wheel in degrees
 * @param targetSliceIndex The winning slice index (0..7) chosen by the engine
 * @param fullTurns Number of full revolutions (defaults to 6, 5..8 allowed)
 */
export function calculateFinalSpinAngle(
  currentRotation: number,
  targetSliceIndex: number,
  fullTurns: number = DEFAULT_FULL_TURNS
): number {
  const targetMod = getSliceTargetAngle(targetSliceIndex);
  const currentMod = ((currentRotation % 360) + 360) % 360;

  // Additional degrees needed to reach target modulo
  let delta = targetMod - currentMod;
  if (delta <= 0) {
    delta += 360;
  }

  return currentRotation + fullTurns * 360 + delta;
}

/**
 * Verifies that when the wheel is rotated to rotationDegrees,
 * the center of sliceIndex is exactly at the top pointer (0 deg).
 */
export function isSliceUnderPointer(
  sliceIndex: number,
  rotationDegrees: number,
  tolerance: number = 0.001
): boolean {
  const sliceCenter = getSliceCenterAngle(sliceIndex);
  const pointerAngle = (sliceCenter + rotationDegrees) % 360;
  const normalized = (pointerAngle + 360) % 360;
  return (
    Math.abs(normalized) < tolerance ||
    Math.abs(normalized - 360) < tolerance
  );
}

/**
 * Standard cubic ease-out easing curve for wheel spinning:
 * f(p) = 1 - (1 - p)^3
 */
export function cubicEaseOut(p: number): number {
  const clamped = Math.max(0, Math.min(1, p));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Simulates rotation angle R(t) at timestamp tMs given startRotation,
 * finalRotation, total duration, and windup phase.
 */
export function getSpinAngleAtTime(
  tMs: number,
  startRot: number,
  finalRot: number,
  durationMs: number = 3800,
  windupMs: number = 300,
  windupDegrees: number = 14
): number {
  if (tMs <= 0) return startRot;
  if (tMs >= durationMs) return finalRot;

  // 1. Wind-up phase: small back-turn
  if (tMs < windupMs) {
    const pWind = tMs / windupMs;
    // Smooth sinusoidal dip back and return to start
    const dip = Math.sin(pWind * Math.PI) * windupDegrees;
    return startRot - dip;
  }

  // 2. Main spin phase: smooth ease-out to final angle
  const mainElapsed = tMs - windupMs;
  const mainDuration = durationMs - windupMs;
  const p = mainElapsed / mainDuration;
  const eased = cubicEaseOut(p);

  return startRot + (finalRot - startRot) * eased;
}

/**
 * Calculates timestamps (in ms) of all peg crossings under the top pointer during a spin.
 * Used for testing that peg-tick rate decreases as the wheel decelerates.
 */
export function calculatePegCrossingTimes(
  startRot: number,
  finalRot: number,
  durationMs: number = 3800,
  windupMs: number = 300,
  sampleStepMs: number = 2
): number[] {
  const crossings: number[] = [];
  let prevPegCount = -1;

  for (let t = windupMs; t <= durationMs; t += sampleStepMs) {
    const angle = getSpinAngleAtTime(t, startRot, finalRot, durationMs, windupMs);
    // Pegs are every 45 degrees
    const currentPegCount = Math.floor(angle / SLICE_ANGLE);
    if (prevPegCount !== -1 && currentPegCount > prevPegCount) {
      crossings.push(t);
    }
    prevPegCount = currentPegCount;
  }

  return crossings;
}
