import { soundManager } from '@/lib/audio/SoundManager';
import { PitchLadder } from '../match3/pitch-ladder';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * SweetMatchAudioEngine — Audio manager for Sweet Match.
 * Routes 100% of sound through the single shared SoundManager context.
 * Features pitch ladder C-major pentatonic pops, cascade stingers, and 105 BPM marimba music.
 */
export class SweetMatchAudioEngine {
  private lastLandTime = 0;
  private isMusicRunning = false;
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  private musicBassInterval: ReturnType<typeof setInterval> | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicBassOsc: OscillatorNode | null = null;
  private musicMelodyOsc: OscillatorNode | null = null;

  private cachedShBuf: AudioBuffer | null = null;

  // ─────────────────────────────────────────────────────────────────────────
  // SFX TRIGGERS
  // ─────────────────────────────────────────────────────────────────────────

  playSwap(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('swap', 'sweet-match');
  }

  playInvalidSwap(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('invalid-swap', 'sweet-match');
  }

  playMatchPop(step: number, pieceIndexInGroup = 0, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    // Use synthesized glass chime at exact pitch ladder frequency
    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('match-pop', 'sweet-match');
      return;
    }

    const t0 = ctx.currentTime;
    const freq = PitchLadder.getPopFrequency(step, pieceIndexInGroup);

    // Bubble pop body
    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(380, t0);
    pop.frequency.exponentialRampToValueAtTime(750, t0 + 0.035);
    pg.gain.setValueAtTime(0.28, t0);
    pg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
    pop.connect(pg);
    pg.connect(dest);
    pop.start(t0);
    pop.stop(t0 + 0.045);

    // Glass-chime partial on pentatonic ladder
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(freq, t0);
    cg.gain.setValueAtTime(0.22, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
    chime.connect(cg);
    cg.connect(dest);
    chime.start(t0);
    chime.stop(t0 + 0.17);
  }

  playGroup4(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('group-4', 'sweet-match');
  }

  playCascadeTier(step: number, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    // Duck music 6 dB under big cascade stingers
    this.duckMusic(0.5, 0.2);
    const tier = Math.min(6, Math.max(2, step));
    soundManager.play(`cascade-tier-${tier}`, 'sweet-match');
    setTimeout(() => this.unduckMusic(0.3), 480);
  }

  playGravityLand(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    // Rate limit landing ticks to max 1 per 55ms
    const now = performance.now();
    if (now - this.lastLandTime < 55) return;
    this.lastLandTime = now;
    soundManager.play('gravity-land', 'sweet-match');
  }

  playGoalReached(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(0.4, 0.3);
    soundManager.play('goal-reached', 'sweet-match');
    setTimeout(() => this.unduckMusic(0.4), 1300);
  }

  playTimeWarning(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('time-warning', 'sweet-match');
  }

  playWin(sfxEnabled = true): void {
    this.stopMusic(0.4);
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('win', 'sweet-match');
  }

  playLose(sfxEnabled = true): void {
    this.stopMusic(0.4);
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('lose', 'sweet-match');
  }

  playCountdownTick(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('countdown-tick', 'sweet-match');
  }

  playCountdownGo(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('countdown-go', 'sweet-match');
  }

  playUiTap(): void {
    if (soundManager.isMuted()) return;
    soundManager.play('ui-tap', 'sweet-match');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MUSIC BUS — 105 BPM Upbeat C-Major Pentatonic Marimba & Shaker
  // Skipped on low device tier.
  // ─────────────────────────────────────────────────────────────────────────

  async startMusic(musicEnabled = true): Promise<void> {
    if (!musicEnabled || soundManager.isMusicMuted() || this.isMusicRunning) return;

    // Skip music on low device tier
    if (deviceTierManager.getTier() === 'low') return;

    const ctx = await soundManager.initContext();
    const musicDest = soundManager.getMusicGain();
    if (!ctx || !musicDest || this.isMusicRunning) return;

    this.isMusicRunning = true;
    const now = ctx.currentTime;
    const beat = 60 / 105; // ~0.571s per beat at 105 BPM

    this.musicMasterGain = ctx.createGain();
    this.musicMasterGain.gain.setValueAtTime(0.001, now);
    this.musicMasterGain.gain.linearRampToValueAtTime(0.35, now + 1.2);
    this.musicMasterGain.connect(musicDest);

    // Warm marimba pluck melody in C major pentatonic (C4, D4, E4, G4, A4)
    const melodyNotes = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63];
    let melodyIdx = 0;

    const firePluck = () => {
      if (!this.isMusicRunning) return;
      const c = soundManager.getContext();
      if (!c || !this.musicMasterGain) return;
      const t = c.currentTime;

      // Soft marimba-like triangle pluck
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(melodyNotes[melodyIdx], t);
      melodyIdx = (melodyIdx + 1) % melodyNotes.length;

      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.musicMasterGain);
      osc.start(t);
      osc.stop(t + 0.24);

      // Gentle shaker pulse every second beat
      if (melodyIdx % 2 === 0) {
        if (!this.cachedShBuf) {
          const sampleCount = Math.ceil(c.sampleRate * 0.04);
          this.cachedShBuf = c.createBuffer(1, sampleCount, c.sampleRate);
          const shData = this.cachedShBuf.getChannelData(0);
          for (let i = 0; i < shData.length; i++) shData[i] = Math.random() * 2 - 1;
        }
        const shSrc = c.createBufferSource();
        shSrc.buffer = this.cachedShBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'highpass';
        bp.frequency.setValueAtTime(5000, t);
        const shG = c.createGain();
        shG.gain.setValueAtTime(0.04, t);
        shG.gain.linearRampToValueAtTime(0.001, t + 0.038);
        shSrc.connect(bp);
        bp.connect(shG);
        shG.connect(this.musicMasterGain);
        shSrc.start(t);
        shSrc.stop(t + 0.04);
      }
    };

    firePluck();
    this.musicInterval = setInterval(firePluck, (beat / 2) * 1000);

    // Simple bass notes on downbeats (C3, G2, A2, F2)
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

      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.musicMasterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    };

    fireBass();
    this.musicBassInterval = setInterval(fireBass, beat * 2 * 1000);
  }

  duckMusic(duckLevel = 0.5, fadeDuration = 0.2): void {
    soundManager.duckMusic(duckLevel, fadeDuration);
  }

  unduckMusic(fadeDuration = 0.3): void {
    soundManager.unduckMusic(fadeDuration);
  }

  stopMusic(fadeDuration = 0.4): void {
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

    const ctx = soundManager.getContext();
    if (this.musicMasterGain && ctx) {
      const now = ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.001, now + fadeDuration);
    }

    setTimeout(() => {
      try { this.musicBassOsc?.stop(); this.musicBassOsc?.disconnect(); } catch { /* ok */ }
      try { this.musicMelodyOsc?.stop(); this.musicMelodyOsc?.disconnect(); } catch { /* ok */ }
      try { this.musicMasterGain?.disconnect(); } catch { /* ok */ }
      this.musicBassOsc = null;
      this.musicMelodyOsc = null;
      this.musicMasterGain = null;
    }, fadeDuration * 1000 + 50);
  }

  stopAll(): void {
    this.stopMusic(0.2);
  }
}

export const sweetAudio = new SweetMatchAudioEngine();
