/**
 * Match-3 Pitch Ladder Helper
 *
 * Implements the C-major pentatonic scale ladder:
 * - C5 (523.25 Hz), D5 (587.33 Hz), E5 (659.25 Hz), G5 (783.99 Hz), A5 (880.00 Hz),
 *   C6 (1046.50 Hz), D6 (1174.66 Hz), E6 (1318.51 Hz)
 *
 * Rules:
 * - Each cascade step raises the chime one note up the scale
 * - Caps after 8 steps (index 7)
 * - Resets on the next move
 * - Slight (+/- 2%) random detune per piece so repeats never sound identical
 * - Pops in one group ascend within the group
 */

export const PENTATONIC_SCALE_HZ = [
  523.25, // C5 (Step 1)
  587.33, // D5 (Step 2)
  659.25, // E5 (Step 3)
  783.99, // G5 (Step 4)
  880.0,  // A5 (Step 5)
  1046.5, // C6 (Step 6)
  1174.66,// D6 (Step 7)
  1318.51,// E6 (Step 8+)
] as const;

export class PitchLadder {
  private currentStep = 1;

  /**
   * Resets the pitch ladder to step 1 (called at start of every move).
   */
  public reset(): void {
    this.currentStep = 1;
  }

  /**
   * Sets the current cascade step (1-indexed).
   */
  public setStep(step: number): void {
    this.currentStep = Math.max(1, step);
  }

  /**
   * Advances the ladder by 1 step.
   */
  public nextStep(): number {
    this.currentStep++;
    return this.currentStep;
  }

  /**
   * Gets the current step number.
   */
  public getStep(): number {
    return this.currentStep;
  }

  /**
   * Returns base frequency for a cascade step, clamped to 8 steps max.
   */
  public static getBaseFrequency(step: number): number {
    const s = Math.max(1, step);
    const index = Math.min(s - 1, PENTATONIC_SCALE_HZ.length - 1);
    return PENTATONIC_SCALE_HZ[index];
  }

  /**
   * Calculates the exact frequency for a piece pop:
   * - Base pentatonic note from cascade step
   * - Slight ascending offset per piece index within the group (+3% per piece)
   * - Random detune (+/- 2%)
   */
  public static getPopFrequency(
    step: number,
    pieceIndexInGroup = 0,
    detuneFactor?: number
  ): number {
    const baseFreq = PitchLadder.getBaseFrequency(step);
    // Ascend slightly within the group (3% per piece)
    const withinGroupMultiplier = 1 + pieceIndexInGroup * 0.035;
    // +/- 2% detune: if not provided, pick pseudo-random between -0.02 and +0.02
    const detune =
      detuneFactor !== undefined
        ? Math.max(-0.02, Math.min(0.02, detuneFactor))
        : (Math.random() * 0.04 - 0.02);

    return Number((baseFreq * withinGroupMultiplier * (1 + detune)).toFixed(2));
  }
}

export const pitchLadder = new PitchLadder();

