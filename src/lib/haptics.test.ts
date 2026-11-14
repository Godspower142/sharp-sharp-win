import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HapticsManager, HAPTIC_PATTERNS } from './haptics';

describe('HapticsManager', () => {
  let manager: HapticsManager;

  beforeEach(() => {
    localStorage.clear();
    manager = new HapticsManager();
  });

  describe('Named patterns', () => {
    it('defines distinct tactile patterns for tap, success, fail, and big win', () => {
      expect(HAPTIC_PATTERNS.tap).toBe(15);
      expect(HAPTIC_PATTERNS.success).toEqual([30, 50, 60]);
      expect(HAPTIC_PATTERNS.fail).toEqual([80, 50, 80]);
      expect(HAPTIC_PATTERNS['big win']).toEqual([50, 50, 100, 50, 150, 50, 200]);
    });
  });

  describe('Setting persistence', () => {
    it('is enabled by default', () => {
      expect(manager.isEnabled()).toBe(true);
    });

    it('persists enabled setting to localStorage', () => {
      manager.setEnabled(false);
      expect(manager.isEnabled()).toBe(false);
      expect(localStorage.getItem('ssw_haptics_enabled')).toBe('false');

      // New instance should read persisted state
      const nextManager = new HapticsManager();
      expect(nextManager.isEnabled()).toBe(false);
    });

    it('toggles setting correctly', () => {
      expect(manager.isEnabled()).toBe(true);
      const first = manager.toggle();
      expect(first).toBe(false);
      expect(manager.isEnabled()).toBe(false);

      const second = manager.toggle();
      expect(second).toBe(true);
      expect(manager.isEnabled()).toBe(true);
    });
  });

  describe('vibrate execution', () => {
    it('returns false when disabled', () => {
      manager.setEnabled(false);
      expect(manager.vibrate('tap')).toBe(false);
    });

    it('calls navigator.vibrate with pattern when enabled', () => {
      const mockVibrate = vi.fn().mockReturnValue(true);
      Object.defineProperty(navigator, 'vibrate', {
        value: mockVibrate,
        configurable: true,
        writable: true,
      });

      manager.setEnabled(true);
      const res = manager.vibrate('success');
      expect(res).toBe(true);
      expect(mockVibrate).toHaveBeenCalledWith([30, 50, 60]);
    });
  });
});

