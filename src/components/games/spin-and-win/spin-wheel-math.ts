/**
 * Spin & Win Geometry & Angle Calculation Math
 *
 * 8 equal slices: 360 / 8 = 45 degrees per slice.
 * Pointer is positioned at the top center (12 o'clock / 0 degrees).
 */

export const NUM_SLICES = 8;
export const SLICE_ANGLE = 360 / NUM_SLICES; // 45 degrees
export const DEFAULT_FULL_TURNS = 6; // 6 full rotations (2160 deg) for dramatic spin

/**
 * Returns the angular position (in degrees, 0..360) of the center of a given slice.
 * Slice 0 is centered at 0 deg (12 o'clock).
 */
export function getSliceCenterAngle(sliceIndex: number): number {
  const norm = ((sliceIndex % NUM_SLICES) + NUM_SLICES) % NUM_SLICES;
  return norm * SLICE_ANGLE;
}

/**
 * Calculates the exact target rotation (modulo 360) required to align
 * the given slice's center directly under the top pointer (0 degrees).
 *
 * (sliceCenter + rotation) % 360 === 0
 */
export function getSliceTargetAngle(sliceIndex: number): number {
  const center = getSliceCenterAngle(sliceIndex);
  return (360 - center) % 360;
}

/**
 * Computes the next total rotation angle (in cumulative degrees)
 * including full revolutions, ensuring smooth forward spinning and exact alignment.
 *
 * @param currentRotation Current cumulative rotation of the wheel in degrees
 * @param targetSliceIndex The winning slice index (0..7) chosen by the engine
 * @param fullTurns Number of full revolutions (defaults to 6)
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

