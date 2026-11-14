import { describe, it, expect, beforeEach } from 'vitest';
import {
  classifyDeviceHardware,
  deviceTierManager,
  TIER_CONFIGS,
} from './deviceTier';

describe('deviceTier System', () => {
  beforeEach(() => {
    deviceTierManager.resetForTesting('mid');
  });

  describe('Hardware classification (missing and extreme values)', () => {
    it('defaults to mid tier when all hardware hints are missing or undefined', () => {
      expect(classifyDeviceHardware({})).toBe('mid');
      expect(
        classifyDeviceHardware({
          deviceMemory: undefined,
          hardwareConcurrency: undefined,
        })
      ).toBe('mid');
    });

    it('classifies low-end memory (RAM < 3GB) as low tier', () => {
      expect(classifyDeviceHardware({ deviceMemory: 1 })).toBe('low');
      expect(classifyDeviceHardware({ deviceMemory: 2 })).toBe('low');
      expect(classifyDeviceHardware({ deviceMemory: 0.5 })).toBe('low');
    });

    it('classifies mid-range memory (3GB to 5.9GB) as mid tier', () => {
      expect(classifyDeviceHardware({ deviceMemory: 3 })).toBe('mid');
      expect(classifyDeviceHardware({ deviceMemory: 4 })).toBe('mid');
    });

    it('classifies high-end memory (RAM >= 6GB) as high tier', () => {
      expect(classifyDeviceHardware({ deviceMemory: 6 })).toBe('high');
      expect(classifyDeviceHardware({ deviceMemory: 8 })).toBe('high');
      expect(classifyDeviceHardware({ deviceMemory: 32 })).toBe('high');
    });

    it('falls back to CPU core concurrency when deviceMemory is absent', () => {
      expect(classifyDeviceHardware({ hardwareConcurrency: 2 })).toBe('low');
      expect(classifyDeviceHardware({ hardwareConcurrency: 4 })).toBe('low');
      expect(classifyDeviceHardware({ hardwareConcurrency: 6 })).toBe('mid');
      expect(classifyDeviceHardware({ hardwareConcurrency: 8 })).toBe('high');
      expect(classifyDeviceHardware({ hardwareConcurrency: 16 })).toBe('high');
    });

    it('overrides to low tier when prefersReducedMotion is true', () => {
      expect(
        classifyDeviceHardware({
          deviceMemory: 16,
          hardwareConcurrency: 16,
          prefersReducedMotion: true,
        })
      ).toBe('low');
    });
  });

  describe('FPS Downgrade Logic & Mid-Round Invariant', () => {
    it('downgrades tier when average FPS drops below 45 fps', () => {
      deviceTierManager.resetForTesting('high');
      expect(deviceTierManager.getTier()).toBe('high');

      // Sample under 45 fps
      const changed = deviceTierManager.evaluateFpsSample(38);
      expect(changed).toBe(true);
      expect(deviceTierManager.getTier()).toBe('mid');

      // Another sample under 45 fps downgrades to low
      const changedAgain = deviceTierManager.evaluateFpsSample(30);
      expect(changedAgain).toBe(true);
      expect(deviceTierManager.getTier()).toBe('low');
    });

    it('NEVER upgrades tier during an active round', () => {
      deviceTierManager.resetForTesting('low');
      deviceTierManager.startRound();
      expect(deviceTierManager.isRoundActive()).toBe(true);

      // High FPS sample during active round
      const upgraded = deviceTierManager.evaluateFpsSample(60);
      expect(upgraded).toBe(false);
      // Invariant: Must remain low throughout the round
      expect(deviceTierManager.getTier()).toBe('low');

      // End round -> now allows upgrade recovery
      deviceTierManager.endRound();
      expect(deviceTierManager.isRoundActive()).toBe(false);

      const recovered = deviceTierManager.evaluateFpsSample(60);
      expect(recovered).toBe(true);
      expect(deviceTierManager.getTier()).toBe('mid');
    });
  });

  describe('Particle & Visual caps per tier', () => {
    it('enforces maximum particles per burst per tier specification', () => {
      expect(TIER_CONFIGS.high.maxParticlesPerBurst).toBe(40);
      expect(TIER_CONFIGS.mid.maxParticlesPerBurst).toBe(20);
      expect(TIER_CONFIGS.low.maxParticlesPerBurst).toBe(8);
    });

    it('disables heavy glow and animated background on low tier', () => {
      expect(TIER_CONFIGS.low.allowHeavyGlow).toBe(false);
      expect(TIER_CONFIGS.low.allowAnimatedBackground).toBe(false);
      expect(TIER_CONFIGS.high.allowHeavyGlow).toBe(true);
      expect(TIER_CONFIGS.high.allowAnimatedBackground).toBe(true);
    });

    it('enforces confetti limits per tier', () => {
      expect(TIER_CONFIGS.high.confettiCount).toBe(45);
      expect(TIER_CONFIGS.mid.confettiCount).toBe(25);
      expect(TIER_CONFIGS.low.confettiCount).toBe(10);
    });
  });
});

