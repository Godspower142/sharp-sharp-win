/**
 * Device Tier & Adaptive Quality System — Sharp Sharp Wins
 *
 * Classifies the device into 'high', 'mid', or 'low' tier based on:
 * - navigator.deviceMemory (RAM in GB)
 * - navigator.hardwareConcurrency (CPU core count)
 * - window.matchMedia('(prefers-reduced-motion: reduce)')
 *
 * Runtime Adaptive Downgrading:
 * - A lightweight requestAnimationFrame monitor computes rolling FPS over 2s intervals.
 * - If average FPS drops below 45 fps, the tier is downgraded one step (high -> mid, mid -> low).
 * - CRITICAL CONSTRAINT: Tier is NEVER upgraded during an active round.
 */

export type DeviceTier = 'high' | 'mid' | 'low';

export interface TierLimits {
  tier: DeviceTier;
  maxParticlesPerBurst: number;
  allowHeavyGlow: boolean;
  allowAnimatedBackground: boolean;
  confettiCount: number;
}

export const TIER_CONFIGS: Record<DeviceTier, TierLimits> = {
  high: {
    tier: 'high',
    maxParticlesPerBurst: 40,
    allowHeavyGlow: true,
    allowAnimatedBackground: true,
    confettiCount: 45,
  },
  mid: {
    tier: 'mid',
    maxParticlesPerBurst: 20,
    allowHeavyGlow: true,
    allowAnimatedBackground: true,
    confettiCount: 25,
  },
  low: {
    tier: 'low',
    maxParticlesPerBurst: 8,
    allowHeavyGlow: false,
    allowAnimatedBackground: false,
    confettiCount: 10,
  },
};

export interface DeviceHardwareHints {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  prefersReducedMotion?: boolean;
}

/**
 * Pure classifier function for testing and initialization.
 */
export function classifyDeviceHardware(hints: DeviceHardwareHints): DeviceTier {
  if (hints.prefersReducedMotion) {
    return 'low';
  }

  // Check device memory (RAM in GB) if exposed by Chromium
  if (typeof hints.deviceMemory === 'number' && !isNaN(hints.deviceMemory)) {
    if (hints.deviceMemory < 3) return 'low';
    if (hints.deviceMemory < 6) return 'mid';
    return 'high';
  }

  // Fallback to CPU core count
  if (typeof hints.hardwareConcurrency === 'number' && !isNaN(hints.hardwareConcurrency)) {
    if (hints.hardwareConcurrency <= 4) return 'low';
    if (hints.hardwareConcurrency < 8) return 'mid';
    return 'high';
  }

  // Safe default when no hardware hints are available
  return 'mid';
}

class DeviceTierManager {
  private currentTier: DeviceTier = 'mid';
  private roundActive = false;
  private currentFps = 60;
  private droppedFrames = 0;
  private monitoringActive = false;
  private stopMonitoringFn: (() => void) | null = null;
  private listeners = new Set<(tier: DeviceTier) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      this.initInitialTier();
    }
  }

  public initInitialTier(): void {
    const nav = typeof navigator !== 'undefined' ? (navigator as unknown as { deviceMemory?: number; hardwareConcurrency?: number }) : {};
    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const initial = classifyDeviceHardware({
      deviceMemory: nav.deviceMemory,
      hardwareConcurrency: nav.hardwareConcurrency,
      prefersReducedMotion: motionQuery ? motionQuery.matches : false,
    });

    this.currentTier = initial;
  }

  public getTier(): DeviceTier {
    return this.currentTier;
  }

  public getLimits(): TierLimits {
    return TIER_CONFIGS[this.currentTier];
  }

  public startRound(): void {
    this.roundActive = true;
  }

  public endRound(): void {
    this.roundActive = false;
  }

  public isRoundActive(): boolean {
    return this.roundActive;
  }

  public getCurrentFps(): number {
    return this.currentFps;
  }

  public getDroppedFrames(): number {
    return this.droppedFrames;
  }

  /**
   * Evaluates FPS and applies downgrade if under 45 FPS.
   * Guarantees NEVER upgrading during an active round.
   */
  public evaluateFpsSample(avgFps: number): boolean {
    this.currentFps = Math.round(avgFps);

    // If fps is under 45, downgrade tier by 1 level
    if (avgFps < 45) {
      this.droppedFrames += Math.round(60 - avgFps);
      if (this.currentTier === 'high') {
        this.setTier('mid');
        return true;
      } else if (this.currentTier === 'mid') {
        this.setTier('low');
        return true;
      }
      return false;
    }

    // Never upgrade during an active round!
    if (this.roundActive) {
      return false;
    }

    // Only allow upgrading when round is not active and performance is high
    if (avgFps >= 56 && this.currentTier === 'low') {
      this.setTier('mid');
      return true;
    }

    return false;
  }

  public setTier(tier: DeviceTier): void {
    if (this.currentTier === tier) return;
    this.currentTier = tier;
    this.listeners.forEach((fn) => fn(tier));
  }

  public subscribe(fn: (tier: DeviceTier) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * Starts a lightweight requestAnimationFrame loop over 2-second windows.
   */
  public startMonitoring(): () => void {
    if (this.monitoringActive || typeof window === 'undefined') {
      return () => {};
    }

    this.monitoringActive = true;
    let frameCount = 0;
    let windowStartTime = performance.now();
    let animId: number;

    const tick = (now: number) => {
      frameCount++;
      const elapsed = now - windowStartTime;

      if (elapsed >= 2000) {
        const fps = (frameCount * 1000) / elapsed;
        this.evaluateFpsSample(fps);
        frameCount = 0;
        windowStartTime = now;
      }

      if (this.monitoringActive) {
        animId = requestAnimationFrame(tick);
      }
    };

    animId = requestAnimationFrame(tick);

    const stop = () => {
      this.monitoringActive = false;
      cancelAnimationFrame(animId);
    };

    this.stopMonitoringFn = stop;
    return stop;
  }

  public stopMonitoring(): void {
    if (this.stopMonitoringFn) {
      this.stopMonitoringFn();
      this.stopMonitoringFn = null;
    }
  }

  public getMemoryUsage(): { usedJSHeapSize?: number; totalJSHeapSize?: number; jsHeapSizeLimit?: number } | null {
    if (typeof window === 'undefined') return null;
    const perf = window.performance as unknown as {
      memory?: {
        usedJSHeapSize: number;
        totalJSHeapSize: number;
        jsHeapSizeLimit: number;
      };
    };
    if (perf && perf.memory) {
      return {
        usedJSHeapSize: Math.round(perf.memory.usedJSHeapSize / (1024 * 1024)),
        totalJSHeapSize: Math.round(perf.memory.totalJSHeapSize / (1024 * 1024)),
        jsHeapSizeLimit: Math.round(perf.memory.jsHeapSizeLimit / (1024 * 1024)),
      };
    }
    return null;
  }

  // Testing helper
  public resetForTesting(tier: DeviceTier = 'mid'): void {
    this.currentTier = tier;
    this.roundActive = false;
    this.currentFps = 60;
    this.droppedFrames = 0;
    this.stopMonitoring();
  }
}

export const deviceTierManager = new DeviceTierManager();

export function getDeviceTier(): DeviceTier {
  return deviceTierManager.getTier();
}

export function getDeviceTierLimits(tier?: DeviceTier): TierLimits {
  return tier ? TIER_CONFIGS[tier] : deviceTierManager.getLimits();
}

