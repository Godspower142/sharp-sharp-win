import { soundManager } from '@/lib/audio/SoundManager';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * CardFlipAudioEngine — Custom procedural audio synthesizer and sound dispatcher for Card Flip.
 * Routes 100% of sound through the shared SoundManager Web Audio context.
 * Features:
 * - Pentatonic streak ladder (C4, D4, E4, G4, A4, C5, D5, E5) with ±2% detune
 * - Paper slide deal, snap flip-up, soft thud flip-back
 * - 100 BPM marimba/pluck background music loop
 */
export class CardFlipAudioEngine {
  private isMusicRunning = false;
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  private musicBassInterval: ReturnType<typeof setInterval> | null = null;
  private musicMasterGain: GainNode | null = null;

  // C-major pentatonic ladder frequencies for consecutive matches (1 to 8)
  private static readonly STREAK_FREQUENCIES = [
    261.63, // 1: C4
    293.66, // 2: D4
    329.63, // 3: E4
    392.0,  // 4: G4
    440.0,  // 5: A4
    523.25, // 6: C5
    587.33, // 7: D5
    659.25, // 8: E5
  ];

  public static getStreakFrequency(streak: number): number {
    const clampedIndex = Math.max(0, Math.min(CardFlipAudioEngine.STREAK_FREQUENCIES.length - 1, streak - 1));
    return CardFlipAudioEngine.STREAK_FREQUENCIES[clampedIndex];
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SFX TRIGGERS
  // ─────────────────────────────────────────────────────────────────────────

  playDeal(cardIndex = 0, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('deal', 'card-flip');
      return;
    }

    // Soft paper slide sound: high-pass filtered white noise burst with gentle pitch envelope
    const t0 = ctx.currentTime;
    const bufLen = Math.ceil(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + (cardIndex % 4) * 120, t0);
    filter.Q.setValueAtTime(1.8, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.048);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(t0);
    src.stop(t0 + 0.05);
  }

  playFlipUp(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('flip-up', 'card-flip');
      return;
    }

    // Light crisp snap: quick triangle frequency ramp
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t0);
    osc.frequency.exponentialRampToValueAtTime(680, t0 + 0.038);

    g.gain.setValueAtTime(0.24, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);

    osc.connect(g);
    g.connect(dest);

    osc.start(t0);
    osc.stop(t0 + 0.042);
  }

  playFlipBack(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('flip-back', 'card-flip');
      return;
    }

    // Softer felt thud
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t0);
    osc.frequency.exponentialRampToValueAtTime(120, t0 + 0.05);

    g.gain.setValueAtTime(0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055);

    osc.connect(g);
    g.connect(dest);

    osc.start(t0);
    osc.stop(t0 + 0.06);
  }

  playMatch(streak = 1, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('match', 'card-flip');
      return;
    }

    const t0 = ctx.currentTime;
    const baseFreq = CardFlipAudioEngine.getStreakFrequency(streak);
    // Subtle ±2% detune
    const detuneFactor = 1 + (Math.random() * 0.04 - 0.02);
    const finalFreq = baseFreq * detuneFactor;

    // Harmonic bell chime
    [finalFreq, finalFreq * 1.5, finalFreq * 2.76].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);

      const amp = idx === 0 ? 0.28 : 0.14 - idx * 0.04;
      g.gain.setValueAtTime(amp, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);

      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });

    // Duck music briefly
    this.duckMusic(0.5, 0.15);
    setTimeout(() => this.unduckMusic(0.2), 350);
  }

  playMismatch(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('mismatch', 'card-flip');
      return;
    }

    // Low soft thud (damped downward triangle)
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t0);
    osc.frequency.exponentialRampToValueAtTime(80, t0 + 0.08);

    g.gain.setValueAtTime(0.22, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);

    osc.connect(g);
    g.connect(dest);

    osc.start(t0);
    osc.stop(t0 + 0.095);
  }

  playTimeWarningTick(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('time-warning-tick', 'card-flip');
      return;
    }

    // Crisp high woodblock tick
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, t0);
    osc.frequency.exponentialRampToValueAtTime(620, t0 + 0.035);

    g.gain.setValueAtTime(0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.038);

    osc.connect(g);
    g.connect(dest);

    osc.start(t0);
    osc.stop(t0 + 0.04);
  }

  playTimeBonusTick(stepIndex: number, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) return;

    // Rising tick pitch ladder
    const t0 = ctx.currentTime;
    const freq = 440 * Math.pow(1.025, Math.min(40, stepIndex));

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    g.gain.setValueAtTime(0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);

    osc.connect(g);
    g.connect(dest);

    osc.start(t0);
    osc.stop(t0 + 0.05);
  }

  playCountdownTick(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('countdown-tick', 'card-flip');
  }

  playCountdownGo(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('countdown-go', 'card-flip');
  }

  playWin(sfxEnabled = true): void {
    this.stopMusic(0.3);
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('win', 'card-flip');
  }

  playTimeUp(sfxEnabled = true): void {
    this.stopMusic(0.3);
    if (!sfxEnabled || soundManager.isMuted()) return;

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('time-up', 'card-flip');
      return;
    }

    // Gentle descending mellow chime (C5 -> G4 -> E4 -> C4)
    const notes = [523.25, 392.0, 329.63, 261.63];
    const t0 = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const startTime = t0 + idx * 0.1;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      g.gain.setValueAtTime(0.2, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);

      osc.connect(g);
      g.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + 0.18);
    });
  }

  playUiTap(): void {
    if (soundManager.isMuted()) return;
    soundManager.play('tap', 'card-flip');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MUSIC BUS — 100 BPM Light Upbeat Pluck & Marimba Loop
  // Skipped on low device tier.
  // ─────────────────────────────────────────────────────────────────────────

  async startMusic(musicEnabled = true): Promise<void> {
    if (!musicEnabled || soundManager.isMusicMuted() || this.isMusicRunning) return;
    if (deviceTierManager.getTier() === 'low') return;

    const ctx = soundManager.getContext();
    const musicDest = soundManager.getMusicGain();
    if (!ctx || !musicDest) return;

    try {
      this.isMusicRunning = true;
      const now = ctx.currentTime;
      const beat = 60 / 100; // 0.6s per beat at 100 BPM

      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(0.001, now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.28, now + 1.2);
      this.musicMasterGain.connect(musicDest);

      // Light cheerful marimba pluck in C major pentatonic
      const melodyNotes = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];
      let melodyIdx = 0;

      const firePluck = () => {
        if (!this.isMusicRunning) return;
        const c = soundManager.getContext();
        if (!c || !this.musicMasterGain) return;
        const t = c.currentTime;

        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(melodyNotes[melodyIdx], t);
        melodyIdx = (melodyIdx + 1) % melodyNotes.length;

        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(g);
        g.connect(this.musicMasterGain);
        osc.start(t);
        osc.stop(t + 0.22);
      };

      firePluck();
      this.musicInterval = setInterval(firePluck, (beat / 2) * 1000);

      // Gentle downbeat bass
      const bassNotes = [130.81, 98.0, 110.0, 87.31];
      let bassIdx = 0;

      const fireBass = () => {
        if (!this.isMusicRunning) return;
        const c = soundManager.getContext();
        if (!c || !this.musicMasterGain) return;
        const t = c.currentTime;

        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bassNotes[bassIdx], t);
        bassIdx = (bassIdx + 1) % bassNotes.length;

        g.gain.setValueAtTime(0.2, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(g);
        g.connect(this.musicMasterGain);
        osc.start(t);
        osc.stop(t + 0.42);
      };

      fireBass();
      this.musicBassInterval = setInterval(fireBass, beat * 2 * 1000);
    } catch {
      this.isMusicRunning = false;
    }
  }

  duckMusic(duckLevel = 0.5, fadeDuration = 0.2): void {
    soundManager.duckMusic(duckLevel, fadeDuration);
  }

  unduckMusic(fadeDuration = 0.3): void {
    soundManager.unduckMusic(fadeDuration);
  }

  stopMusic(fadeDuration = 0.3): void {
    if (!this.isMusicRunning) return;
    this.isMusicRunning = false;

    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.musicBassInterval !== null) {
      clearInterval(this.musicBassInterval);
      this.musicBassInterval = null;
    }

    if (this.musicMasterGain) {
      try {
        const ctx = soundManager.getContext();
        if (ctx) {
          const t = ctx.currentTime;
          this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, t);
          this.musicMasterGain.gain.linearRampToValueAtTime(0.001, t + fadeDuration);
        }
      } catch {
        // ok
      }
      setTimeout(() => {
        try {
          this.musicMasterGain?.disconnect();
        } catch {
          // ok
        }
        this.musicMasterGain = null;
      }, (fadeDuration + 0.05) * 1000);
    }
  }

  stopAll(): void {
    this.stopMusic(0.1);
  }
}

export const cardFlipAudio = new CardFlipAudioEngine();
