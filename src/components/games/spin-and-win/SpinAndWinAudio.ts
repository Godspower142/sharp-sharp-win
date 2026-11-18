import { soundManager } from '@/lib/audio/SoundManager';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * SpinAndWinAudioEngine — Custom procedural audio synthesizer and sound dispatcher for Spin & Win.
 * Strictly adheres to the sound identity defined in docs/SOUND_IDENTITIES.md:
 * - Instrument Family: Prize-wheel ratchet clicks, brass fanfare stabs, glockenspiel
 * - Key / Scale: Bb Major (Bb3, D4, F4, Bb4, D5, F5, Bb5, D6)
 * - Tempo: 100 BPM
 * - Rhythm Feel: Festive carnival, suspenseful decelerating ratchet
 * - Signature Effect: Real-time peg ratchet clicks tracking wheel speed + glockenspiel reward run
 */
export class SpinAndWinAudioEngine {
  private isMusicRunning = false;
  private musicStepInterval: ReturnType<typeof setInterval> | null = null;
  private musicMasterGain: GainNode | null = null;
  private duckTimeout: ReturnType<typeof setTimeout> | null = null;

  // Bb major scale frequencies
  public static readonly BB_SCALE = {
    Bb2: 116.54,
    F3: 174.61,
    Bb3: 233.08,
    D4: 293.66,
    Eb4: 311.13,
    F4: 349.23,
    G4: 392.00,
    Bb4: 466.16,
    C5: 523.25,
    D5: 587.33,
    Eb5: 622.25,
    F5: 698.46,
    G5: 783.99,
    Bb5: 932.33,
    D6: 1174.66,
    F6: 1396.91,
    Bb6: 1864.66,
  } as const;

  // ─────────────────────────────────────────────────────────────────────────
  // 1. SFX TRIGGERS (Route through SoundManager / Web Audio API)
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Wind-up ratchet sound: Rising pitch and click rate as wheel is tensioned backwards
   */
  playWindUp(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('wind-up', 'spin-and-win');
  }

  /**
   * Peg tick sound: Wooden-plastic click per peg.
   * Pitch is slightly jittered (±3%) so consecutive clicks sound organic and mechanical.
   */
  playPegTick(sfxEnabled = true, angularSpeedRatio = 1.0): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('peg-tick', 'spin-and-win');
      return;
    }

    try {
      const t0 = ctx.currentTime;
      // High-frequency tactile plastic snap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Subtle jitter to emulate physical peg variations
      const jitter = 1 + (Math.random() * 0.06 - 0.03);
      const baseFreq = 1400 * jitter;
      const endFreq = 480 * jitter;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 0.012);

      const vol = Math.min(0.24, Math.max(0.12, 0.16 * angularSpeedRatio));
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.012);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.015);
    } catch {
      soundManager.play('peg-tick', 'spin-and-win');
    }
  }

  /**
   * Landing sound: Heavier final wooden click + resonant Bb major bell
   */
  playLanding(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(600);
    soundManager.play('landing', 'spin-and-win');
  }

  /**
   * Reward badge sound: 3-note bright glockenspiel motif in Bb major
   */
  playRewardBadge(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(500);
    soundManager.play('reward-badge', 'spin-and-win');
  }

  /**
   * Reward points sound: Brass stab + ascending glockenspiel run proportional to value
   */
  playRewardPoints(points: number, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(700);

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('reward-points', 'spin-and-win');
      return;
    }

    try {
      const t0 = ctx.currentTime;

      // 1. Warm muted brass stab (Bb4 chord: Bb3, D4, F4)
      [
        SpinAndWinAudioEngine.BB_SCALE.Bb3,
        SpinAndWinAudioEngine.BB_SCALE.D4,
        SpinAndWinAudioEngine.BB_SCALE.F4,
      ].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(500, t0);
        filter.frequency.exponentialRampToValueAtTime(1800, t0 + 0.06);
        filter.frequency.exponentialRampToValueAtTime(300, t0 + 0.22);

        gain.gain.setValueAtTime(0.12, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });

      // 2. Rising glockenspiel run proportional to virtual points
      const glockRun: number[] =
        points >= 100
          ? [
              SpinAndWinAudioEngine.BB_SCALE.F5,
              SpinAndWinAudioEngine.BB_SCALE.Bb5,
              SpinAndWinAudioEngine.BB_SCALE.D6,
              SpinAndWinAudioEngine.BB_SCALE.F6,
              SpinAndWinAudioEngine.BB_SCALE.Bb6,
            ]
          : points >= 40
          ? [
              SpinAndWinAudioEngine.BB_SCALE.Bb5,
              SpinAndWinAudioEngine.BB_SCALE.D6,
              SpinAndWinAudioEngine.BB_SCALE.F6,
            ]
          : [
              SpinAndWinAudioEngine.BB_SCALE.Bb5,
              SpinAndWinAudioEngine.BB_SCALE.D6,
            ];

      glockRun.forEach((freq, idx) => {
        const noteDelay = 0.12 + idx * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0 + noteDelay);

        gain.gain.setValueAtTime(0.2, t0 + noteDelay);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + noteDelay + 0.18);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0 + noteDelay);
        osc.stop(t0 + noteDelay + 0.2);
      });
    } catch {
      soundManager.play('reward-points', 'spin-and-win');
    }
  }

  /**
   * Final round completion fanfare: Celebratory Bb major brass stabs
   */
  playDone(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(1200);
    soundManager.play('done', 'spin-and-win');
  }

  /**
   * UI button tap sound
   */
  playUiTap(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('ui-tap', 'spin-and-win');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 2. 100 BPM BB-MAJOR BACKGROUND MUSIC LOOP
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Starts procedural 100 BPM Bb-major carnival background music loop.
   * Skipped entirely on low device tier.
   */
  async startMusic(musicEnabled = true): Promise<void> {
    if (!musicEnabled || soundManager.isMusicMuted() || this.isMusicRunning) return;

    // PRD: Skip music generation on low device tier for CPU efficiency
    if (deviceTierManager.getTier() === 'low') {
      return;
    }

    const ctx = await soundManager.initContext();
    const dest = soundManager.getMusicGain() || soundManager.getDestination();
    if (!ctx || !dest) return;

    try {
      this.isMusicRunning = true;
      const bpm = 100;
      const beatDurationSec = 60 / bpm; // 0.60 seconds per beat
      const sixteenthSec = beatDurationSec / 4; // 0.15s per 16th

      // Master music bus with soft limiter
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.8);
      masterGain.connect(dest);
      this.musicMasterGain = masterGain;

      // 16-step pattern (4 bars at 100 BPM)
      // Muted brass bassline & glockenspiel accents
      const bassPattern = [
        SpinAndWinAudioEngine.BB_SCALE.Bb2, null, SpinAndWinAudioEngine.BB_SCALE.F3, null,
        SpinAndWinAudioEngine.BB_SCALE.Bb2, null, SpinAndWinAudioEngine.BB_SCALE.D4, null,
        SpinAndWinAudioEngine.BB_SCALE.Eb4, null, SpinAndWinAudioEngine.BB_SCALE.Bb3, null,
        SpinAndWinAudioEngine.BB_SCALE.F3, null, SpinAndWinAudioEngine.BB_SCALE.F3, null,
      ];

      const glockPattern = [
        null, null, SpinAndWinAudioEngine.BB_SCALE.D5, null,
        null, SpinAndWinAudioEngine.BB_SCALE.F5, null, SpinAndWinAudioEngine.BB_SCALE.Bb5,
        null, null, SpinAndWinAudioEngine.BB_SCALE.G5, null,
        SpinAndWinAudioEngine.BB_SCALE.F5, null, SpinAndWinAudioEngine.BB_SCALE.D5, null,
      ];

      let step = 0;

      this.musicStepInterval = setInterval(() => {
        if (!this.isMusicRunning || !this.musicMasterGain) return;
        const now = ctx.currentTime;

        // Play bass note
        const bassFreq = bassPattern[step % bassPattern.length];
        if (bassFreq) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(450, now);

          g.gain.setValueAtTime(0.42, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + sixteenthSec * 1.8);

          osc.connect(filter);
          filter.connect(g);
          g.connect(this.musicMasterGain);
          osc.start(now);
          osc.stop(now + sixteenthSec * 2);
        }

        // Play glockenspiel note
        const glockFreq = glockPattern[step % glockPattern.length];
        if (glockFreq) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(glockFreq, now);

          g.gain.setValueAtTime(0.26, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + sixteenthSec * 2.2);

          osc.connect(g);
          g.connect(this.musicMasterGain);
          osc.start(now);
          osc.stop(now + sixteenthSec * 2.5);
        }

        step++;
      }, sixteenthSec * 1000);
    } catch {
      this.isMusicRunning = false;
    }
  }

  /**
   * Duck music temporarily under sound stingers / fanfares
   */
  duckMusic(durationMs = 600): void {
    if (!this.isMusicRunning || !this.musicMasterGain) return;
    const ctx = soundManager.getContext();
    if (!ctx) return;

    if (this.duckTimeout) {
      clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }

    try {
      const t = ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(t);
      this.musicMasterGain.gain.setValueAtTime(0.06, t);

      this.duckTimeout = setTimeout(() => {
        if (this.musicMasterGain && this.isMusicRunning) {
          const tNow = ctx.currentTime;
          this.musicMasterGain.gain.setValueAtTime(0.06, tNow);
          this.musicMasterGain.gain.linearRampToValueAtTime(0.32, tNow + 0.3);
        }
      }, durationMs);
    } catch {
      // Audio node disconnected
    }
  }

  /**
   * Stops background music and cleans up intervals
   */
  stopMusic(fadeTimeSec = 0.2): void {
    this.isMusicRunning = false;
    if (this.musicStepInterval) {
      clearInterval(this.musicStepInterval);
      this.musicStepInterval = null;
    }
    if (this.duckTimeout) {
      clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
    const gainNode = this.musicMasterGain;
    const ctx = soundManager.getContext();
    if (gainNode && ctx) {
      try {
        const t = ctx.currentTime;
        gainNode.gain.cancelScheduledValues(t);
        gainNode.gain.setValueAtTime(gainNode.gain.value, t);
        gainNode.gain.linearRampToValueAtTime(0.001, t + fadeTimeSec);
        setTimeout(() => {
          try {
            gainNode.disconnect();
          } catch {
            // Disconnect safe
          }
        }, fadeTimeSec * 1000 + 50);
      } catch {
        // Disconnect safe
      }
    }
    this.musicMasterGain = null;
  }
}

export const spinAndWinAudio = new SpinAndWinAudioEngine();
