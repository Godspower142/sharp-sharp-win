/**
 * Haptics System — Unified Vibration Feedback for Sharp Sharp Wins
 *
 * Wraps navigator.vibrate with named, tactile patterns:
 * - 'tap': Crisp, subtle 15ms tick for card selection, button taps, and cell clicks.
 * - 'success': Pleasant two-beat confirmation [30, 50, 60]ms for matches and correct answers.
 * - 'fail': Double buzz [80, 50, 80]ms for mistakes, wrong drops, or misses.
 * - 'big win': Celebratory multi-pulse crescendo for round completion and high scores.
 *
 * Persists user preference ('ssw_haptics_enabled') in localStorage.
 */

export type HapticPatternName = 'tap' | 'success' | 'fail' | 'big win';

export const HAPTIC_PATTERNS: Record<HapticPatternName, number | number[]> = {
  tap: 15,
  success: [30, 50, 60],
  fail: [80, 50, 80],
  'big win': [50, 50, 100, 50, 150, 50, 200],
};

const STORAGE_KEY_HAPTICS = 'ssw_haptics_enabled';

export class HapticsManager {
  private enabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_HAPTICS);
        if (saved !== null) {
          this.enabled = saved === 'true';
        }
      } catch {
        // Storage restricted
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_HAPTICS, String(enabled));
      }
    } catch {
      // Storage restricted
    }
  }

  public toggle(): boolean {
    const next = !this.enabled;
    this.setEnabled(next);
    return next;
  }

  public vibrate(pattern: HapticPatternName): boolean {
    if (!this.enabled) return false;
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) {
      return false;
    }

    const value = HAPTIC_PATTERNS[pattern];
    if (!value) return false;

    try {
      return navigator.vibrate(value);
    } catch {
      return false;
    }
  }
}

export const haptics = new HapticsManager();

export function vibrate(pattern: HapticPatternName): boolean {
  return haptics.vibrate(pattern);
}

