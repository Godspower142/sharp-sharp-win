/**
 * Match-3 Cascade Praise Tiers
 *
 * Strict originality rule:
 * Only the approved praise tiers: Nice, Great, Super, Mega, Epic.
 * Forbidden words: Sweet, Tasty, Delicious, Divine, Sugar Crush, Candy Boom.
 */

export const FORBIDDEN_PRAISE_WORDS = [
  'sweet',
  'tasty',
  'delicious',
  'divine',
  'sugar crush',
  'candy boom',
] as const;

export interface PraiseTierInfo {
  step: number;
  label: 'Nice' | 'Great' | 'Super' | 'Mega' | 'Epic';
  tierKey: 'nice' | 'great' | 'super' | 'mega' | 'epic';
  colorClass: string;
  shakePx: number;
  glowColor: string;
}

/**
 * Returns the praise tier information for a given cascade step (step >= 2).
 * Step 1 has no praise label.
 */
export function getCascadePraise(step: number): PraiseTierInfo | null {
  if (step < 2) return null;

  switch (step) {
    case 2:
      return {
        step: 2,
        label: 'Nice',
        tierKey: 'nice',
        colorClass: 'text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]',
        shakePx: 1.5,
        glowColor: 'rgba(251,191,36,0.4)',
      };
    case 3:
      return {
        step: 3,
        label: 'Great',
        tierKey: 'great',
        colorClass: 'text-emerald-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.85)]',
        shakePx: 2.5,
        glowColor: 'rgba(52,211,153,0.45)',
      };
    case 4:
      return {
        step: 4,
        label: 'Super',
        tierKey: 'super',
        colorClass: 'text-cyan-300 drop-shadow-[0_0_16px_rgba(34,211,238,0.9)]',
        shakePx: 3.5,
        glowColor: 'rgba(34,211,238,0.5)',
      };
    case 5:
      return {
        step: 5,
        label: 'Mega',
        tierKey: 'mega',
        colorClass: 'text-fuchsia-300 drop-shadow-[0_0_18px_rgba(232,121,249,0.95)]',
        shakePx: 4.8,
        glowColor: 'rgba(232,121,249,0.6)',
      };
    default:
      // Step 6 and above: Epic
      return {
        step,
        label: 'Epic',
        tierKey: 'epic',
        colorClass: 'text-yellow-200 drop-shadow-[0_0_22px_rgba(250,204,21,1)]',
        shakePx: 6.0,
        glowColor: 'rgba(250,204,21,0.7)',
      };
  }
}

/**
 * Validates that an arbitrary string does NOT contain any forbidden praise words.
 */
export function containsForbiddenPraise(text: string): boolean {
  const lower = text.toLowerCase();
  return FORBIDDEN_PRAISE_WORDS.some((forbidden) => lower.includes(forbidden));
}

