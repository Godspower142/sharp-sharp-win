import { soundManager } from '@/lib/audio/SoundManager';
import { PitchLadder } from '../match3/pitch-ladder';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * GemMatchAudioEngine — Audio manager for Gem Match.
 * Routes 100% of audio through the single shared SoundManager context.
 * Distinct crystalline identity:
 * - Chime & glass tones on the pentatonic pitch ladder
 * - Soft crystal shatter on matches
 * - Deeper resonant singing-bowl stingers for cascades
 * - Calm ambient pad + light glass arpeggio music loop
 * - Rising crystalline tick for the unused-moves finale
 */
export class GemMatchAudioEngine {
  private lastLandTime = 0;
  private isMusicRunning = false;
  private musicPadOsc1: OscillatorNode | null = null;
  private musicPadOsc2: OscillatorNode | null = null;
  private musicPadFilter: BiquadFilterNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicArpInterval: ReturnType<typeof setInterval> | null = null;

  // ─────────────────────────────────────────────────────────────────────────
  // SFX TRIGGERS
  // ─────────────────────────────────────────────────────────────────────────

  playSwap(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    soundManager.play('gem-swap', 'gem-match');
  }

  playInvalidSwap(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    soundManager.play('invalid-swap', 'gem-match');
  }

  playCrystalShatter(step: number, pieceIndexInGroup = 0, sfxEnabled: boolean): void {
    if (!sfxEnabled) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('crystal-shatter', 'gem-match');
      return;
    }

    const t0 = ctx.currentTime;
    const freq = PitchLadder.getPopFrequency(step, pieceIndexInGroup);

    // 1. Crisp high glass ping on exact pentatonic scale
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(freq, t0);
    cg.gain.setValueAtTime(0.24, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
    chime.connect(cg);
    cg.connect(dest);
    chime.start(t0);
    chime.stop(t0 + 0.19);

    // 2. High harmonic crystal overtone (2.76x non-harmonic glass mode)
    const overtone = ctx.createOscillator();
    const og = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.76, t0);
    og.gain.setValueAtTime(0.12, t0);
    og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
    overtone.connect(og);
    og.connect(dest);
    overtone.start(t0);
    overtone.stop(t0 + 0.13);

    // 3. Subtle delicate crystal shatter transient
    const shatter = ctx.createOscillator();
    const sg = ctx.createGain();
    shatter.type = 'sawtooth';
    shatter.frequency.setValueAtTime(2400, t0);
    shatter.frequency.exponentialRampToValueAtTime(900, t0 + 0.025);
    sg.gain.setValueAtTime(0.14, t0);
    sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.028);
    shatter.connect(sg);
    sg.connect(dest);
    shatter.start(t0);
    shatter.stop(t0 + 0.035);
  }

  playGroup4(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    soundManager.play('group-4', 'gem-match');
  }

  playCascadeTier(step: number, sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    this.duckMusic(0.5, 0.2);

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    const tier = Math.min(6, Math.max(2, step));

    if (ctx && dest) {
      // Deeper resonant singing-bowl / gong stinger
      const t0 = ctx.currentTime;
      const baseFreq = 220 * Math.pow(1.12, tier - 2);

      [baseFreq, baseFreq * 1.5, baseFreq * 2.76].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.25 - idx * 0.06, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
        osc.connect(g);
        g.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.48);
      });
    } else {
      soundManager.play(`cascade-tier-${tier}`, 'gem-match');
    }

    setTimeout(() => this.unduckMusic(0.3), 500);
  }

  playGravityLand(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    const now = performance.now();
    if (now - this.lastLandTime < 55) return;
    this.lastLandTime = now;
    soundManager.play('gravity-land', 'gem-match');
  }

  playTargetReached(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    this.duckMusic(0.4, 0.3);
    soundManager.play('target-reached', 'gem-match');
    setTimeout(() => this.unduckMusic(0.4), 1300);
  }

  playUnusedMoveTick(tickIndex: number, sfxEnabled: boolean): void {
    if (!sfxEnabled) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('unused-move-tick', 'gem-match');
      return;
    }

    // Rising pitch per unused move tick: 659Hz (E5) ascending upwards
    const t0 = ctx.currentTime;
    const risingFreq = 659.25 * Math.pow(1.055, Math.min(25, tickIndex));

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(risingFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(risingFreq * 1.02, t0 + 0.08);

    g.gain.setValueAtTime(0.24, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);

    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + 0.15);
  }

  playCountdownTick(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    soundManager.play('countdown-tick', 'gem-match');
  }

  playCountdownGo(sfxEnabled: boolean): void {
    if (!sfxEnabled) return;
    soundManager.play('countdown-go', 'gem-match');
  }

  playUiTap(): void {
    soundManager.play('ui-tap', 'gem-match');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MUSIC BUS — Calm ambient crystal pad + light arpeggio loop
  // Skipped on low device tier.
  // ─────────────────────────────────────────────────────────────────────────

  async startMusic(musicEnabled: boolean): Promise<void> {
    if (!musicEnabled || this.isMusicRunning) return;
    if (deviceTierManager.getTier() === 'low') return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) return;

    try {
      this.isMusicRunning = true;
      const t0 = ctx.currentTime;

      // Master Gain for Music Bus
      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(0.001, t0);
      this.musicMasterGain.gain.exponentialRampToValueAtTime(0.12, t0 + 1.2);
      this.musicMasterGain.connect(dest);

      // Lowpass filter for warm glassy ambient pad
      this.musicPadFilter = ctx.createBiquadFilter();
      this.musicPadFilter.type = 'lowpass';
      this.musicPadFilter.frequency.setValueAtTime(450, t0);
      this.musicPadFilter.connect(this.musicMasterGain);

      // 1. Lush Dual Pad Oscillators (D3 = 146.83 Hz, A3 = 220 Hz)
      this.musicPadOsc1 = ctx.createOscillator();
      this.musicPadOsc1.type = 'sine';
      this.musicPadOsc1.frequency.setValueAtTime(146.83, t0);
      this.musicPadOsc1.connect(this.musicPadFilter);
      this.musicPadOsc1.start(t0);

      this.musicPadOsc2 = ctx.createOscillator();
      this.musicPadOsc2.type = 'triangle';
      this.musicPadOsc2.frequency.setValueAtTime(220.0, t0);
      this.musicPadOsc2.connect(this.musicPadFilter);
      this.musicPadOsc2.start(t0);

      // 2. Light Pentatonic Glass Arpeggio (D5, F5, G5, A5, C6)
      const arpNotes = [587.33, 698.46, 783.99, 880.0, 1046.5, 880.0, 783.99, 698.46];
      let stepIndex = 0;

      this.musicArpInterval = setInterval(() => {
        if (!this.isMusicRunning || !this.musicMasterGain) return;
        const noteFreq = arpNotes[stepIndex % arpNotes.length];
        stepIndex++;

        const now = ctx.currentTime;
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(noteFreq, now);

        bg.gain.setValueAtTime(0.08, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        bell.connect(bg);
        bg.connect(this.musicMasterGain);
        bell.start(now);
        bell.stop(now + 0.4);
      }, 520);
    } catch {
      this.isMusicRunning = false;
    }
  }

  stopMusic(): void {
    if (!this.isMusicRunning) return;
    this.isMusicRunning = false;

    if (this.musicArpInterval) {
      clearInterval(this.musicArpInterval);
      this.musicArpInterval = null;
    }

    const ctx = soundManager.getContext();
    if (ctx && this.musicMasterGain) {
      try {
        const t0 = ctx.currentTime;
        this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, t0);
        this.musicMasterGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
        setTimeout(() => {
          try {
            this.musicPadOsc1?.stop();
            this.musicPadOsc1?.disconnect();
            this.musicPadOsc2?.stop();
            this.musicPadOsc2?.disconnect();
            this.musicMasterGain?.disconnect();
          } catch {
            // Ignore teardown race
          }
          this.musicPadOsc1 = null;
          this.musicPadOsc2 = null;
          this.musicMasterGain = null;
          this.musicPadFilter = null;
        }, 420);
      } catch {
        // Safe exit
      }
    }
  }

  private duckMusic(duckLevel = 0.5, fadeTimeSec = 0.15): void {
    if (!this.isMusicRunning || !this.musicMasterGain) return;
    const ctx = soundManager.getContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    try {
      this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, t0);
      this.musicMasterGain.gain.exponentialRampToValueAtTime(0.12 * duckLevel, t0 + fadeTimeSec);
    } catch {
      // Safe exit
    }
  }

  private unduckMusic(fadeTimeSec = 0.3): void {
    if (!this.isMusicRunning || !this.musicMasterGain) return;
    const ctx = soundManager.getContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    try {
      this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, t0);
      this.musicMasterGain.gain.exponentialRampToValueAtTime(0.12, t0 + fadeTimeSec);
    } catch {
      // Safe exit
    }
  }
}

export const gemAudio = new GemMatchAudioEngine();
