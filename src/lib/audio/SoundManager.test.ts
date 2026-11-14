import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SoundManager } from './SoundManager';

describe('SoundManager', () => {
  let manager: SoundManager;

  beforeEach(() => {
    localStorage.clear();
    manager = new SoundManager();
  });

  describe('Mute persistence', () => {
    it('initializes unmuted by default', () => {
      expect(manager.isMuted()).toBe(false);
    });

    it('sets and persists mute state in localStorage', () => {
      manager.setMuted(true);
      expect(manager.isMuted()).toBe(true);
      expect(localStorage.getItem('ssw_sound_muted')).toBe('true');

      // New instance should read persisted state
      const nextManager = new SoundManager();
      expect(nextManager.isMuted()).toBe(true);
    });

    it('toggles mute state correctly', () => {
      expect(manager.isMuted()).toBe(false);
      const firstToggle = manager.toggleMute();
      expect(firstToggle).toBe(true);
      expect(manager.isMuted()).toBe(true);

      const secondToggle = manager.toggleMute();
      expect(secondToggle).toBe(false);
      expect(manager.isMuted()).toBe(false);
    });
  });

  describe('Volume controls', () => {
    it('sets and clamps master volume between 0 and 1', () => {
      manager.setMasterVolume(0.5);
      expect(manager.getMasterVolume()).toBe(0.5);
      expect(localStorage.getItem('ssw_sound_volume')).toBe('0.5');

      // Upper bound clamp
      manager.setMasterVolume(1.8);
      expect(manager.getMasterVolume()).toBe(1.0);

      // Lower bound clamp
      manager.setMasterVolume(-0.4);
      expect(manager.getMasterVolume()).toBe(0.0);
    });
  });

  describe('Fallback when audio file is missing', () => {
    it('gracefully handles missing audio files during preload without throwing', async () => {
      // Mock fetch returning 404
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      } as unknown as Response);

      await expect(manager.preloadGameAudio('card-flip')).resolves.not.toThrow();
    });

    it('plays synthesized fallback when buffer is missing', () => {
      // Audio playback when muted is a no-op
      manager.setMuted(true);
      expect(() => manager.play('tap', 'card-flip')).not.toThrow();

      // Audio playback unmuted safely executes
      manager.setMuted(false);
      expect(() => manager.play('tap', 'card-flip')).not.toThrow();
      expect(() => manager.play('match', 'card-flip')).not.toThrow();
      expect(() => manager.play('win', 'card-flip')).not.toThrow();
      expect(() => manager.play('lose', 'card-flip')).not.toThrow();
    });
  });

  describe('Ducking and unducking', () => {
    it('executes duckMusic and unduckMusic safely without active Web Audio crash', () => {
      expect(() => manager.duckMusic()).not.toThrow();
      expect(() => manager.unduckMusic()).not.toThrow();
    });
  });

  describe('Voice concurrency cap', () => {
    it('enforces a maximum voice cap of 8 simultaneous voices on Android', () => {
      expect(manager.getMaxVoices()).toBe(8);
      expect(manager.getActiveVoiceCount()).toBe(0);

      // Play up to and beyond voice cap
      for (let i = 0; i < 12; i++) {
        manager.play('tap');
      }

      // Concurrency count never exceeds the 8-voice limit
      expect(manager.getActiveVoiceCount()).toBeLessThanOrEqual(8);
    });
  });

  describe('Single shared AudioContext across games', () => {
    it('creates exactly one AudioContext instance however many times games initialize or load', async () => {
      let constructorCallCount = 0;
      class MockAudioContext {
        state = 'running';
        currentTime = 0;
        destination = {};
        createGain() {
          return {
            gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
            connect: vi.fn(),
            disconnect: vi.fn(),
          };
        }
        createOscillator() {
          return {
            frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
            connect: vi.fn(),
            start: vi.fn(),
            stop: vi.fn(),
            disconnect: vi.fn(),
          };
        }
        resume = vi.fn().mockResolvedValue(undefined);
        suspend = vi.fn().mockResolvedValue(undefined);
        decodeAudioData = vi.fn().mockResolvedValue({});
        constructor() {
          constructorCallCount++;
        }
      }

      const origAudioContext = window.AudioContext;
      // @ts-expect-error Mocking window.AudioContext
      window.AudioContext = MockAudioContext;

      const singleManager = new SoundManager();
      // Initialize multiple times (e.g. simulating 12 different games loading)
      const ctx1 = await singleManager.initContext();
      const ctx2 = await singleManager.initContext();
      const ctx3 = await singleManager.initContext();

      expect(ctx1).toBe(ctx2);
      expect(ctx2).toBe(ctx3);
      expect(constructorCallCount).toBe(1);

      window.AudioContext = origAudioContext;
    });
  });
});

