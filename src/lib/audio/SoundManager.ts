/**
 * SoundManager — Unified Audio System for Blizzplay
 *
 * Android & Mobile Optimizations:
 * - Single shared AudioContext with { latencyHint: 'interactive' } for ultra-low latency.
 * - Resumes on first user gesture and re-resumes on tab visibility restore.
 * - Suspends AudioContext and pauses background music when tab is hidden (saving battery and CPU).
 * - Caps simultaneous voices at 8 (prevents voice explosion / audio glitching on low-end Android).
 * - 100% Web Audio AudioBuffer & oscillator playback (zero HTMLAudioElement).
 * - Safe on iOS (silently degrades when vibration / Web Audio quirks present).
 */

export type SoundEvent =
  | 'tap'
  | 'flip'
  | 'match'
  | 'pop'
  | 'win'
  | 'lose'
  | 'tick'
  | 'bonus'
  | 'countdown'
  | 'countdown-go'
  | 'spin'
  | 'land'
  | 'roll'
  | 'shoot'
  | 'ambient-loop'
  | string;

export interface GameSoundManifest {
  gameId: string;
  files: Record<string, string>;
  hasMusic?: boolean;
  musicTrack?: string;
}

const STORAGE_KEY_MUTED = 'ssw_sound_muted';
const STORAGE_KEY_VOLUME = 'ssw_sound_volume';
const STORAGE_KEY_MUSIC_MUTED = 'ssw_music_muted';

export const GAME_MANIFESTS: Record<string, GameSoundManifest> = {
  'card-flip': {
    gameId: 'card-flip',
    files: {
      deal: 'deal.mp3',
      'flip-up': 'flip-up.mp3',
      'flip-back': 'flip-back.mp3',
      match: 'match.mp3',
      mismatch: 'mismatch.mp3',
      'match-streak': 'match-streak.mp3',
      'time-warning-tick': 'time-warning-tick.mp3',
      'countdown-tick': 'countdown-tick.mp3',
      'countdown-go': 'countdown-go.mp3',
      win: 'win.mp3',
      'time-up': 'time-up.mp3',
      tap: 'tap.mp3',
      bonus: 'bonus.mp3',
    },
    hasMusic: true,
  },
  'quick-quiz': {
    gameId: 'quick-quiz',
    files: {
      tap: 'tap.mp3',
      match: 'correct.mp3',
      wrong: 'wrong.mp3',
      win: 'win.mp3',
      lose: 'lose.mp3',
      tick: 'tick.mp3',
      bonus: 'streak.mp3',
    },
  },
  'target-hit': {
    gameId: 'target-hit',
    files: {
      tap: 'hit.mp3',
      shoot: 'hit.mp3',
      match: 'hit.mp3',
      wrong: 'miss.mp3',
      win: 'win.mp3',
      tick: 'tick.mp3',
      bonus: 'streak.mp3',
    },
  },
  'space-run': {
    gameId: 'space-run',
    files: {
      'engine-loop': 'engine-loop.ogg',
      'lane-shift': 'lane-shift.ogg',
      'token-pickup': 'token-pickup.ogg',
      'near-miss': 'near-miss.ogg',
      'gate-warning': 'gate-warning.ogg',
      'asteroid-rumble': 'asteroid-rumble.ogg',
      'collision': 'collision.ogg',
      'win': 'win.ogg',
      'countdown-tick': 'countdown-tick.ogg',
      'countdown-go': 'countdown-go.ogg',
      'ui-tap': 'ui-tap.ogg',
      'speed-up': 'speed-up.ogg',
      // Backwards-compatible aliases
      tap: 'lane-shift.ogg',
      shoot: 'lane-shift.ogg',
      match: 'token-pickup.ogg',
      wrong: 'collision.ogg',
      bonus: 'token-pickup.ogg',
    },
  },
  'gem-match': {
    gameId: 'gem-match',
    files: {
      'swap': 'gem-swap.mp3',
      'gem-swap': 'gem-swap.mp3',
      'invalid-swap': 'invalid-swap.mp3',
      'crystal-shatter': 'crystal-shatter.mp3',
      'match-pop': 'crystal-shatter.mp3',
      'group-4': 'group-4.mp3',
      'cascade-tier-2': 'cascade-tier-2.mp3',
      'cascade-tier-3': 'cascade-tier-3.mp3',
      'cascade-tier-4': 'cascade-tier-4.mp3',
      'cascade-tier-5': 'cascade-tier-5.mp3',
      'cascade-tier-6': 'cascade-tier-6.mp3',
      'unused-move-tick': 'unused-move-tick.mp3',
      'target-reached': 'target-reached.mp3',
      'goal-reached': 'target-reached.mp3',
      'gravity-land': 'gravity-land.mp3',
      'win': 'win.mp3',
      'lose': 'lose.mp3',
      'countdown-tick': 'countdown-tick.mp3',
      'countdown-go': 'countdown-go.mp3',
      'ui-tap': 'ui-tap.mp3',
      // Backwards-compatible aliases
      tap: 'gem-swap.mp3',
      match: 'crystal-shatter.mp3',
      pop: 'crystal-shatter.mp3',
      bonus: 'group-4.mp3',
    },
  },
  'sweet-match': {
    gameId: 'sweet-match',
    files: {
      'swap': 'swap.mp3',
      'invalid-swap': 'invalid-swap.mp3',
      'match-pop': 'match-pop.mp3',
      'group-4': 'group-4.mp3',
      'cascade-tier-2': 'cascade-tier-2.mp3',
      'cascade-tier-3': 'cascade-tier-3.mp3',
      'cascade-tier-4': 'cascade-tier-4.mp3',
      'cascade-tier-5': 'cascade-tier-5.mp3',
      'cascade-tier-6': 'cascade-tier-6.mp3',
      'gravity-land': 'gravity-land.mp3',
      'goal-reached': 'goal-reached.mp3',
      'time-warning': 'time-warning.mp3',
      'win': 'win.mp3',
      'lose': 'lose.mp3',
      'countdown-tick': 'countdown-tick.mp3',
      'countdown-go': 'countdown-go.mp3',
      'ui-tap': 'ui-tap.mp3',
      // Backwards-compatible aliases
      tap: 'swap.mp3',
      match: 'match-pop.mp3',
      pop: 'match-pop.mp3',
      bonus: 'group-4.mp3',
    },
  },
  'fruit-smash': {
    gameId: 'fruit-smash',
    files: {
      tap: 'tap.mp3',
      pop: 'fruit-pop.mp3',
      match: 'fruit-match.mp3',
      win: 'win.mp3',
      bonus: 'combo.mp3',
      land: 'thud.mp3',
    },
  },
  'bubble-shooter': {
    gameId: 'bubble-shooter',
    files: {
      tap: 'launch.mp3',
      shoot: 'launch.mp3',
      pop: 'bubble-pop.mp3',
      land: 'bubble-land.mp3',
      win: 'win.mp3',
      bonus: 'combo.mp3',
    },
  },
  'puzzle-fit': {
    gameId: 'puzzle-fit',
    files: {
      tap: 'pickup.mp3',
      land: 'snap.mp3',
      wrong: 'wrong.mp3',
      win: 'win.mp3',
      bonus: 'combo.mp3',
    },
  },
  'word-hunt': {
    gameId: 'word-hunt',
    files: {
      tap: 'select.mp3',
      match: 'word-found.mp3',
      wrong: 'word-error.mp3',
      win: 'win.mp3',
      tick: 'tick.mp3',
    },
  },
  'spin-and-win': {
    gameId: 'spin-and-win',
    files: {
      'wind-up': 'wind-up.mp3',
      'peg-tick': 'peg-tick.mp3',
      landing: 'landing.mp3',
      'reward-badge': 'reward-badge.mp3',
      'reward-points': 'reward-points.mp3',
      done: 'done.mp3',
      'ui-tap': 'ui-tap.mp3',
      // Backwards-compatible aliases
      spin: 'wheel-spin.mp3',
      tick: 'flapper-tick.mp3',
      land: 'wheel-land.mp3',
      win: 'win.mp3',
    },
    hasMusic: true,
  },
  'lucky-dice': {
    gameId: 'lucky-dice',
    files: {
      'cup-shake': 'cup-shake.mp3',
      throw: 'throw.mp3',
      bounce: 'bounce.mp3',
      settle: 'settle.mp3',
      'result-tick': 'result-tick.mp3',
      double: 'double.mp3',
      'lucky-7-or-11': 'lucky-7-or-11.mp3',
      'charm-collected': 'charm-collected.mp3',
      'points-count': 'points-count.mp3',
      done: 'done.mp3',
      'ui-tap': 'ui-tap.mp3',
      roll: 'dice-roll.mp3',
      land: 'dice-land.mp3',
      win: 'win.mp3',
      bonus: 'big-win.mp3',
    },
    hasMusic: true,
    musicTrack: 'music.mp3',
  },
};

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private isMutedState = false;
  private isMusicMutedState = false;
  private masterVolume = 0.85;
  private sfxVolume = 1.0;
  private musicVolume = 0.45;

  private bufferCache = new Map<string, AudioBuffer>();
  private loadedGames = new Set<string>();
  private activeMusicSource: AudioBufferSourceNode | null = null;
  private activeMusicGain: GainNode | null = null;

  // Android Optimization: Voice concurrency cap (max 8 simultaneous voices)
  private activeVoiceCount = 0;
  private readonly MAX_VOICES = 8;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadSettings();
      this.setupVisibilityLifecycle();
    }
  }

  /**
   * Initializes or resumes the shared Web Audio context with interactive latency.
   */
  public async initContext(): Promise<AudioContext | null> {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!AudioCtx) return null;

      try {
        // Android Optimization: latencyHint 'interactive'
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });

        // Master Gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMutedState ? 0 : this.masterVolume, this.ctx.currentTime);

        // Master Dynamics Compressor & Limiter to prevent clipping
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
          comp.knee.setValueAtTime(30, this.ctx.currentTime);
          comp.ratio.setValueAtTime(12, this.ctx.currentTime);
          comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
          comp.release.setValueAtTime(0.25, this.ctx.currentTime);
          this.masterGain.connect(comp);
          comp.connect(this.ctx.destination);
        } else {
          this.masterGain.connect(this.ctx.destination);
        }

        // SFX Bus
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        // Music Bus
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(this.isMusicMutedState ? 0 : this.musicVolume, this.ctx.currentTime);
        this.musicGain.connect(this.masterGain);
      } catch {
        return null;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Autoplay policy or browser constraint
      }
    }

    return this.ctx;
  }

  /**
   * Handles Android/Mobile backgrounding: suspends AudioContext and pauses music when hidden.
   */
  private setupVisibilityLifecycle(): void {
    if (typeof document === 'undefined') return;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (document.visibilityState === 'visible') {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    });
  }

  private loadSettings(): void {
    try {
      const savedMuted = localStorage.getItem(STORAGE_KEY_MUTED);
      if (savedMuted !== null) {
        this.isMutedState = savedMuted === 'true';
      }
      const savedMusicMuted = localStorage.getItem(STORAGE_KEY_MUSIC_MUTED);
      if (savedMusicMuted !== null) {
        this.isMusicMutedState = savedMusicMuted === 'true';
      }
      const savedVol = localStorage.getItem(STORAGE_KEY_VOLUME);
      if (savedVol !== null) {
        const v = parseFloat(savedVol);
        if (!isNaN(v) && v >= 0 && v <= 1) {
          this.masterVolume = v;
        }
      }
    } catch {
      // LocalStorage access restricted in private browsing
    }
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public getDestination(): GainNode | null {
    return this.sfxGain;
  }

  /**
   * Returns true if a decoded audio file is present in the cache for this event.
   */
  public hasBuffer(gameId: string, event: SoundEvent): boolean {
    return this.bufferCache.has(`${gameId}:${event}`);
  }

  /**
   * Test helper to insert an AudioBuffer into cache for verification.
   */
  public setBufferForTesting(gameId: string, event: SoundEvent, buffer: AudioBuffer): void {
    this.bufferCache.set(`${gameId}:${event}`, buffer);
  }

  public getMusicGain(): GainNode | null {
    return this.musicGain;
  }

  public isMuted(): boolean {
    return this.isMutedState;
  }

  public isMusicMuted(): boolean {
    return this.isMusicMutedState;
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public getActiveVoiceCount(): number {
    return this.activeVoiceCount;
  }

  public getMaxVoices(): number {
    return this.MAX_VOICES;
  }

  public setMuted(muted: boolean): void {
    this.isMutedState = muted;
    try {
      localStorage.setItem(STORAGE_KEY_MUTED, String(muted));
    } catch {
      // Storage restricted
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ssw:sound-mute-change', { detail: { muted } }));
    }
  }

  public toggleMute(): boolean {
    const next = !this.isMutedState;
    this.setMuted(next);
    return next;
  }

  public setMusicMuted(muted: boolean): void {
    this.isMusicMutedState = muted;
    try {
      localStorage.setItem(STORAGE_KEY_MUSIC_MUTED, String(muted));
    } catch {
      // Storage restricted
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(muted ? 0 : this.musicVolume, this.ctx.currentTime);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ssw:music-mute-change', { detail: { muted } }));
    }
  }

  public toggleMusicMute(): boolean {
    const next = !this.isMusicMutedState;
    this.setMusicMuted(next);
    return next;
  }

  public setMasterVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.masterVolume = clamped;
    try {
      localStorage.setItem(STORAGE_KEY_VOLUME, String(clamped));
    } catch {
      // Storage restricted
    }

    if (this.masterGain && this.ctx && !this.isMutedState) {
      this.masterGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  /**
   * Preload audio files for a specific game based on its manifest.
   */
  public async preloadGameAudio(gameId: string): Promise<void> {
    if (this.loadedGames.has(gameId)) return;
    this.loadedGames.add(gameId);

    const manifest = GAME_MANIFESTS[gameId];
    if (!manifest) return;

    await this.initContext();
    if (!this.ctx) return;

    const promises = Object.entries(manifest.files).map(async ([event, fileName]) => {
      const url = `/audio/${gameId}/${fileName}`;
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arrayBuf = await res.arrayBuffer();
        if (!this.ctx) return;
        const audioBuf = await this.ctx.decodeAudioData(arrayBuf);
        this.bufferCache.set(`${gameId}:${event}`, audioBuf);
      } catch {
        // Missing audio file is completely normal; SoundManager seamlessly uses synthesized sound
      }
    });

    await Promise.allSettled(promises);
  }

  /**
   * Plays a spatially-panned game event sound (for Space Run lane audio).
   * Routes through a temporary StereoPannerNode before the sfxGain bus.
   */
  public playSpatial(event: SoundEvent, gameId: string, pan: number): void {
    if (this.isMutedState) return;
    if (this.activeVoiceCount >= this.MAX_VOICES) return;

    void this.initContext().then((ctx) => {
      if (!ctx || !this.sfxGain) return;
      this.activeVoiceCount++;
      const releaseVoice = () => {
        this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      };

      // Create a one-shot panner insert
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
      panner.connect(this.sfxGain);

      // Panner acts as the destination for this voice
      const pannerAsGain = panner as unknown as GainNode;

      const cached = this.bufferCache.get(`${gameId}:${event}`);
      if (cached) {
        try {
          const src = ctx.createBufferSource();
          src.buffer = cached;
          src.connect(panner);
          src.onended = () => { panner.disconnect(); releaseVoice(); };
          src.start();
          return;
        } catch { /* fall through */ }
      }

      this.playSynthesized(event, ctx, pannerAsGain, () => {
        setTimeout(() => { try { panner.disconnect(); } catch { /* ok */ } }, 500);
        releaseVoice();
      });
    });
  }

  /**
   * Plays a game event sound.
   * Priority: AudioBuffer -> Synthesizer Fallback.
   * Enforces 8-voice concurrency cap.
   */
  public play(event: SoundEvent, gameId?: string): void {
    if (this.isMutedState) return;

    // Concurrency limit: cap simultaneous voices at 8 on Android
    if (this.activeVoiceCount >= this.MAX_VOICES) {
      return;
    }

    void this.initContext().then((ctx) => {
      if (!ctx || !this.sfxGain) return;

      this.activeVoiceCount++;
      const releaseVoice = () => {
        this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      };

      // Check cache for loaded AudioBuffer
      if (gameId) {
        const cached = this.bufferCache.get(`${gameId}:${event}`);
        if (cached) {
          try {
            const src = ctx.createBufferSource();
            src.buffer = cached;
            src.connect(this.sfxGain);
            src.onended = releaseVoice;
            src.start();
            return;
          } catch {
            // Buffer playback issue, continue to fallback
          }
        }
      }

      // Procedural Web Audio API Synthesized fallback
      this.playSynthesized(event, ctx, this.sfxGain, releaseVoice);
    });
  }

  /**
   * Procedural Audio Synthesizer:
   * Built-in oscillator sound synthesis for 100% reliable offline / fallback audio.
   */
  private playSynthesized(
    event: SoundEvent,
    ctx: AudioContext,
    destination: GainNode,
    onEnded?: () => void
  ): void {
    const t0 = ctx.currentTime;
    let maxDuration = 0.08; // default under 100ms

    switch (event) {
      case 'tap':
      case 'click':
      case 'spawn':
      case 'ui-tap': {
        maxDuration = 0.026;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(700, t0);
        osc.frequency.exponentialRampToValueAtTime(320, t0 + 0.025);
        g.gain.setValueAtTime(0.3, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.025);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'flip':
      case 'flip-up': {
        maxDuration = 0.046;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, t0);
        osc.frequency.exponentialRampToValueAtTime(540, t0 + 0.045);
        g.gain.setValueAtTime(0.25, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'flip-back': {
        maxDuration = 0.06;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, t0);
        osc.frequency.exponentialRampToValueAtTime(120, t0 + 0.05);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'deal': {
        maxDuration = 0.05;
        const bufLen = Math.ceil(ctx.sampleRate * 0.05);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1500, t0);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.12, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.048);
        src.connect(filter);
        filter.connect(g);
        g.connect(destination);
        src.start(t0);
        src.stop(t0 + maxDuration);
        break;
      }

      case 'mismatch': {
        maxDuration = 0.09;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, t0);
        osc.frequency.exponentialRampToValueAtTime(80, t0 + 0.08);
        g.gain.setValueAtTime(0.22, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.088);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'time-warning-tick': {
        maxDuration = 0.04;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980, t0);
        osc.frequency.exponentialRampToValueAtTime(620, t0 + 0.035);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.038);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'time-up': {
        maxDuration = 0.45;
        [523.25, 392.0, 329.63, 261.63].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.09;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.2, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.15);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.16);
        });
        break;
      }

      case 'match':
      case 'correct': {
        maxDuration = 0.15;
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.035;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.22, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.12);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.13);
        });
        break;
      }

      case 'pop': {
        maxDuration = 0.036;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t0);
        osc.frequency.exponentialRampToValueAtTime(950, t0 + 0.035);
        g.gain.setValueAtTime(0.35, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.035);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'win':
      case 'victory': {
        maxDuration = 0.35;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.08;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.28, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.28);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.29);
        });
        break;
      }

      case 'lose':
      case 'wrong':
      case 'miss':
      case 'crash':
      case 'bomb': {
        maxDuration = 0.22;
        const notes = [440, 370, 311];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.08;
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.2, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.18);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.19);
        });
        break;
      }

      case 'tick':
      case 'countdown': {
        maxDuration = 0.022;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t0);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'countdown-go': {
        maxDuration = 0.19;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1046.5, t0);
        g.gain.setValueAtTime(0.35, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'bonus': {
        maxDuration = 0.22;
        const freqs = [659.25, 783.99, 987.77, 1318.5];
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.045;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.24, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.18);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.19);
        });
        break;
      }

      case 'wind-up': {
        maxDuration = 0.28;
        // Rising ratchet: 5 ascending clicks
        const clicks = [350, 420, 500, 600, 720];
        clicks.forEach((freq, idx) => {
          const delay = idx * 0.05;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t0 + delay + 0.012);
          g.gain.setValueAtTime(0.18, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.012);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.015);
        });
        break;
      }

      case 'peg-tick': {
        maxDuration = 0.016;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1400, t0);
        osc.frequency.exponentialRampToValueAtTime(450, t0 + 0.012);
        g.gain.setValueAtTime(0.2, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.012);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'landing': {
        maxDuration = 0.45;
        // Heavy final thud
        const thudOsc = ctx.createOscillator();
        const thudGain = ctx.createGain();
        thudOsc.type = 'sine';
        thudOsc.frequency.setValueAtTime(240, t0);
        thudOsc.frequency.exponentialRampToValueAtTime(70, t0 + 0.05);
        thudGain.gain.setValueAtTime(0.35, t0);
        thudGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
        thudOsc.connect(thudGain);
        thudGain.connect(destination);
        thudOsc.start(t0);
        thudOsc.stop(t0 + 0.055);

        // Resonant bell in Bb major (D6 / 1174.66 Hz)
        const bellOsc = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bellOsc.type = 'sine';
        bellOsc.frequency.setValueAtTime(1174.66, t0 + 0.02);
        bellGain.gain.setValueAtTime(0.22, t0 + 0.02);
        bellGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
        bellOsc.connect(bellGain);
        bellGain.connect(destination);
        bellOsc.start(t0 + 0.02);
        bellOsc.stop(t0 + maxDuration);
        break;
      }

      case 'reward-badge': {
        maxDuration = 0.35;
        // Glockenspiel motif: Bb5 -> D6 -> F6
        const glockNotes = [932.33, 1174.66, 1396.91];
        glockNotes.forEach((freq, idx) => {
          const delay = idx * 0.08;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.24, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.16);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.17);
        });
        break;
      }

      case 'reward-points': {
        maxDuration = 0.55;
        // Warm Bb major brass stab chord
        [233.08, 293.66, 349.23].forEach((freq) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.12, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0);
          osc.stop(t0 + 0.23);
        });
        // Rising glockenspiel run
        [932.33, 1174.66, 1396.91, 1864.66].forEach((freq, idx) => {
          const delay = 0.12 + idx * 0.07;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.18, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.15);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.16);
        });
        break;
      }

      case 'done': {
        maxDuration = 0.75;
        // Short brass fanfare stabs in Bb major
        const fanfareChords = [
          { delay: 0.0, freqs: [233.08, 293.66, 349.23], dur: 0.14 },
          { delay: 0.15, freqs: [293.66, 349.23, 466.16], dur: 0.14 },
          { delay: 0.32, freqs: [466.16, 587.33, 698.46, 932.33], dur: 0.38 },
        ];
        fanfareChords.forEach(({ delay, freqs, dur }) => {
          freqs.forEach((freq) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, t0 + delay);
            g.gain.setValueAtTime(0.1, t0 + delay);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + dur);
            osc.connect(g);
            g.connect(destination);
            osc.start(t0 + delay);
            osc.stop(t0 + delay + dur + 0.01);
          });
        });
        break;
      }

      case 'spin': {
        maxDuration = 0.014;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1200, t0);
        osc.frequency.exponentialRampToValueAtTime(300, t0 + 0.012);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.012);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'land': {
        maxDuration = 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, t0);
        osc.frequency.exponentialRampToValueAtTime(80, t0 + 0.04);
        g.gain.setValueAtTime(0.3, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      // ── Lucky Dice Procedural Audio Events ───────────────────────────────

      case 'cup-shake': {
        maxDuration = 0.06;
        [280, 420].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.02;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          osc.frequency.exponentialRampToValueAtTime(140, t0 + delay + 0.025);
          g.gain.setValueAtTime(0.18, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.025);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.03);
        });
        break;
      }

      case 'throw': {
        maxDuration = 0.12;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, t0);
        osc.frequency.exponentialRampToValueAtTime(60, t0 + 0.08);
        g.gain.setValueAtTime(0.3, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + 0.09);
        break;
      }

      case 'bounce': {
        maxDuration = 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, t0);
        osc.frequency.exponentialRampToValueAtTime(95, t0 + 0.035);
        g.gain.setValueAtTime(0.3, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.035);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'settle': {
        maxDuration = 0.09;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(75, t0);
        osc.frequency.exponentialRampToValueAtTime(35, t0 + 0.08);
        g.gain.setValueAtTime(0.32, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'result-tick': {
        maxDuration = 0.025;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, t0);
        osc.frequency.exponentialRampToValueAtTime(280, t0 + 0.02);
        g.gain.setValueAtTime(0.15, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'double': {
        maxDuration = 0.45;
        [207.65, 261.63, 311.13, 415.3].forEach((freq, idx) => {
          const delay = idx * 0.045;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.24, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.35);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.38);
        });
        break;
      }

      case 'lucky-7-or-11': {
        maxDuration = 0.45;
        [103.83, 130.81, 155.56, 174.61].forEach((freq, idx) => {
          const delay = idx * 0.1;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.25, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.16);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.18);
        });
        break;
      }

      case 'charm-collected': {
        maxDuration = 0.55;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(830.61, t0);
        g.gain.setValueAtTime(0.28, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'points-count': {
        maxDuration = 0.03;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, t0);
        osc.frequency.exponentialRampToValueAtTime(380, t0 + 0.025);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.025);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      case 'roll': {
        maxDuration = 0.04;
        [180, 240, 160].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.025;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.2, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.035);
          osc.connect(g);
          g.connect(destination);
          osc.start(t0 + delay);
          osc.stop(t0 + delay + 0.04);
        });
        break;
      }

      case 'shoot': {
        maxDuration = 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1100, t0);
        osc.frequency.exponentialRampToValueAtTime(240, t0 + 0.06);
        g.gain.setValueAtTime(0.25, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
        break;
      }

      // ── Space Run Jet Fighter SFX ─────────────────────────────────────────

      case 'lane-shift': {
        // Short bandpass noise whoosh sweeping up then down, ~180 ms
        maxDuration = 0.19;
        const sampleRate = ctx.sampleRate;
        const nBuf = ctx.createBuffer(1, Math.ceil(sampleRate * 0.2), sampleRate);
        const nd = nBuf.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = nBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(400, t0);
        bp.frequency.linearRampToValueAtTime(2200, t0 + 0.09);
        bp.frequency.linearRampToValueAtTime(600, t0 + 0.18);
        bp.Q.setValueAtTime(2, t0);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.55, t0);
        wg.gain.linearRampToValueAtTime(0.001, t0 + 0.18);
        nSrc.connect(bp);
        bp.connect(wg);
        wg.connect(destination);
        nSrc.start(t0);
        nSrc.stop(t0 + 0.19);
        break;
      }

      case 'token-pickup': {
        // Two stacked sines a fifth apart sweeping upward, ~250 ms, slight random pitch
        maxDuration = 0.26;
        const jitter = 1 + (Math.random() - 0.5) * 0.06;
        const freqPairs: [number, number][] = [[660, 990], [880, 1320]];
        freqPairs.forEach(([f1, f2], idx) => {
          const delay = idx * 0.055;
          [f1 * jitter, f2 * jitter].forEach((freq) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = idx === 0 ? 'sine' : 'triangle';
            o.frequency.setValueAtTime(freq, t0 + delay);
            o.frequency.exponentialRampToValueAtTime(freq * 1.35, t0 + delay + 0.22);
            g.gain.setValueAtTime(0.18, t0 + delay);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.24);
            o.connect(g);
            g.connect(destination);
            o.start(t0 + delay);
            o.stop(t0 + delay + 0.25);
          });
        });
        break;
      }

      case 'near-miss': {
        // Fast doppler whoosh, noise bandpass sweeping high to low ~300 ms
        maxDuration = 0.31;
        const sampleRate2 = ctx.sampleRate;
        const nBuf2 = ctx.createBuffer(1, Math.ceil(sampleRate2 * 0.32), sampleRate2);
        const nd2 = nBuf2.getChannelData(0);
        for (let i = 0; i < nd2.length; i++) nd2[i] = Math.random() * 2 - 1;
        const nSrc2 = ctx.createBufferSource();
        nSrc2.buffer = nBuf2;
        const bp2 = ctx.createBiquadFilter();
        bp2.type = 'bandpass';
        bp2.frequency.setValueAtTime(3500, t0);
        bp2.frequency.exponentialRampToValueAtTime(180, t0 + 0.3);
        bp2.Q.setValueAtTime(1.5, t0);
        const nmg = ctx.createGain();
        nmg.gain.setValueAtTime(0.6, t0);
        nmg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
        nSrc2.connect(bp2);
        bp2.connect(nmg);
        nmg.connect(destination);
        nSrc2.start(t0);
        nSrc2.stop(t0 + 0.31);
        break;
      }

      case 'gate-warning': {
        // Quiet sonar-like double ping
        maxDuration = 0.22;
        [0, 0.1].forEach((delay) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(1760, t0 + delay);
          o.frequency.exponentialRampToValueAtTime(880, t0 + delay + 0.08);
          g.gain.setValueAtTime(0.14, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.1);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.11);
        });
        break;
      }

      case 'asteroid-rumble': {
        // Short low rumble
        maxDuration = 0.2;
        const sampleRateR = ctx.sampleRate;
        const rBuf = ctx.createBuffer(1, Math.ceil(sampleRateR * 0.22), sampleRateR);
        const rd = rBuf.getChannelData(0);
        for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
        const rSrc = ctx.createBufferSource();
        rSrc.buffer = rBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, t0);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.45, t0);
        rg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
        rSrc.connect(lp);
        lp.connect(rg);
        rg.connect(destination);
        rSrc.start(t0);
        rSrc.stop(t0 + 0.21);
        break;
      }

      case 'collision': {
        // Layered explosion: metal crunch + sub thump + noise blast + crackle, ~1.2s
        maxDuration = 1.25;
        const sampleRateC = ctx.sampleRate;

        // 1. Metal crunch / impact punch (sawtooth 280Hz -> 35Hz drop with saturation)
        const crunch = ctx.createOscillator();
        const crunchGain = ctx.createGain();
        crunch.type = 'sawtooth';
        crunch.frequency.setValueAtTime(280, t0);
        crunch.frequency.exponentialRampToValueAtTime(35, t0 + 0.35);
        crunchGain.gain.setValueAtTime(0.7, t0);
        crunchGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
        crunch.connect(crunchGain);
        crunchGain.connect(destination);
        crunch.start(t0);
        crunch.stop(t0 + 0.4);

        // 2. Heavy sub thump (sine 110Hz -> 25Hz)
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(110, t0);
        sub.frequency.exponentialRampToValueAtTime(25, t0 + 0.5);
        sg.gain.setValueAtTime(1.0, t0);
        sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
        sub.connect(sg);
        sg.connect(destination);
        sub.start(t0);
        sub.stop(t0 + 0.58);

        // 3. Main explosive blast through sweeping lowpass filter
        const cBuf = ctx.createBuffer(1, Math.ceil(sampleRateC * 1.3), sampleRateC);
        const cd = cBuf.getChannelData(0);
        for (let i = 0; i < cd.length; i++) cd[i] = Math.random() * 2 - 1;
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = cBuf;
        const clp = ctx.createBiquadFilter();
        clp.type = 'lowpass';
        clp.frequency.setValueAtTime(4500, t0);
        clp.frequency.exponentialRampToValueAtTime(80, t0 + 0.7);
        clp.Q.setValueAtTime(2.0, t0);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.9, t0);
        cg.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1);
        cSrc.connect(clp);
        clp.connect(cg);
        cg.connect(destination);
        cSrc.start(t0);
        cSrc.stop(t0 + 1.2);

        // 4. Debris crackle grains
        for (let g = 0; g < 8; g++) {
          const delay = g * 0.04 + Math.random() * 0.04;
          const sBuf = ctx.createBuffer(1, Math.ceil(sampleRateC * 0.03), sampleRateC);
          const sData = sBuf.getChannelData(0);
          for (let i = 0; i < sData.length; i++) sData[i] = Math.random() * 2 - 1;
          const sSrc = ctx.createBufferSource();
          sSrc.buffer = sBuf;
          const sg2 = ctx.createGain();
          sg2.gain.setValueAtTime(0.35, t0 + delay);
          sg2.gain.linearRampToValueAtTime(0.001, t0 + delay + 0.03);
          sSrc.connect(sg2);
          sg2.connect(destination);
          sSrc.start(t0 + delay);
          sSrc.stop(t0 + delay + 0.035);
        }
        break;
      }

      case 'countdown-tick': {
        // Radar-style ping (short sine)
        maxDuration = 0.055;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(1200, t0);
        o.frequency.exponentialRampToValueAtTime(900, t0 + 0.05);
        g.gain.setValueAtTime(0.25, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + 0.055);
        break;
      }

      case 'speed-up': {
        // Quiet rising energetic whoosh for difficulty ramp phase transitions
        maxDuration = 0.35;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(320, t0);
        o.frequency.exponentialRampToValueAtTime(1180, t0 + 0.3);
        g.gain.setValueAtTime(0.01, t0);
        g.gain.linearRampToValueAtTime(0.22, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'swap': {
        // Soft airy tick: 24ms bandpass noise sweep 1400Hz -> 900Hz
        maxDuration = 0.035;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(1400, t0);
        o.frequency.exponentialRampToValueAtTime(750, t0 + 0.024);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.025);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'invalid-swap': {
        // Low rounded "bonk": sine 190Hz -> 85Hz with gentle decay (90ms)
        maxDuration = 0.11;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(190, t0);
        o.frequency.exponentialRampToValueAtTime(85, t0 + 0.09);
        g.gain.setValueAtTime(0.28, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'match-pop': {
        // Soft bubble pop (sine 400Hz -> 900Hz) plus short glass-chime partial
        maxDuration = 0.18;
        const popOsc = ctx.createOscillator();
        const popG = ctx.createGain();
        popOsc.type = 'sine';
        popOsc.frequency.setValueAtTime(420, t0);
        popOsc.frequency.exponentialRampToValueAtTime(920, t0 + 0.035);
        popG.gain.setValueAtTime(0.32, t0);
        popG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
        popOsc.connect(popG);
        popG.connect(destination);
        popOsc.start(t0);
        popOsc.stop(t0 + 0.045);

        const chimeOsc = ctx.createOscillator();
        const chimeG = ctx.createGain();
        chimeOsc.type = 'triangle';
        chimeOsc.frequency.setValueAtTime(1046.5, t0);
        chimeG.gain.setValueAtTime(0.22, t0);
        chimeG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        chimeOsc.connect(chimeG);
        chimeG.connect(destination);
        chimeOsc.start(t0);
        chimeOsc.stop(t0 + maxDuration);
        break;
      }

      case 'group-4': {
        // Sparkle arpeggio (four rising notes: C5, E5, G5, C6)
        maxDuration = 0.28;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.04;
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.24, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.14);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.15);
        });
        break;
      }

      case 'cascade-tier-2':
      case 'cascade-tier-3':
      case 'cascade-tier-4':
      case 'cascade-tier-5':
      case 'cascade-tier-6': {
        // Short stinger per tier, brighter each time
        maxDuration = 0.45;
        const tierNum = parseInt(event.slice(-1), 10) || 2;
        const baseRoot = 440 * Math.pow(1.15, tierNum - 2);
        [baseRoot, baseRoot * 1.5, baseRoot * 2].forEach((freq, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.025;
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.22 + tierNum * 0.02, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.3);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.32);
        });

        if (tierNum >= 4) {
          const sub = ctx.createOscillator();
          const subG = ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(65, t0);
          sub.frequency.exponentialRampToValueAtTime(32, t0 + 0.18);
          subG.gain.setValueAtTime(0.4, t0);
          subG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
          sub.connect(subG);
          subG.connect(destination);
          sub.start(t0);
          sub.stop(t0 + 0.22);
        }
        break;
      }

      case 'gravity-land': {
        // Very quiet wooden "tick" per landing (20ms)
        maxDuration = 0.025;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(480, t0);
        o.frequency.exponentialRampToValueAtTime(140, t0 + 0.02);
        g.gain.setValueAtTime(0.12, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'goal-reached':
      case 'target-reached': {
        // Bright rising shimmer & fanfare, 1.2s
        maxDuration = 1.25;
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.09;
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, t0 + delay);
          g.gain.setValueAtTime(0.3, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.55);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.58);
        });
        break;
      }

      case 'gem-swap': {
        // Crisp stone / glass slide click: 20ms sine 1800Hz -> 820Hz with fast chime
        maxDuration = 0.035;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(1800, t0);
        o.frequency.exponentialRampToValueAtTime(820, t0 + 0.02);
        g.gain.setValueAtTime(0.2, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.022);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'crystal-shatter': {
        // Soft crystal shatter: crisp glassy harmonic chime + short noise crunch
        maxDuration = 0.22;
        [1568, 2093, 2637].forEach((freq, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const delay = idx * 0.012;
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, t0 + delay);
          o.frequency.exponentialRampToValueAtTime(freq * 0.7, t0 + delay + 0.14);
          g.gain.setValueAtTime(0.18, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.16);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.18);
        });
        break;
      }

      case 'unused-move-tick': {
        // High crystalline rising tick for unused move bonus
        maxDuration = 0.15;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(1046.5, t0);
        o.frequency.exponentialRampToValueAtTime(1318.5, t0 + 0.06);
        g.gain.setValueAtTime(0.25, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
        o.connect(g);
        g.connect(destination);
        o.start(t0);
        o.stop(t0 + maxDuration);
        break;
      }

      case 'time-warning': {
        // Soft wooden double tick for last 10s
        maxDuration = 0.08;
        [0, 0.035].forEach((delay) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(980, t0 + delay);
          o.frequency.exponentialRampToValueAtTime(500, t0 + delay + 0.025);
          g.gain.setValueAtTime(0.2, t0 + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.03);
          o.connect(g);
          g.connect(destination);
          o.start(t0 + delay);
          o.stop(t0 + delay + 0.035);
        });
        break;
      }

      default: {
        maxDuration = 0.025;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, t0);
        g.gain.setValueAtTime(0.2, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02);
        osc.connect(g);
        g.connect(destination);
        osc.start(t0);
        osc.stop(t0 + maxDuration);
      }
    }

    if (onEnded) {
      setTimeout(onEnded, maxDuration * 1000 + 20);
    }
  }

  /**
   * Ducks background music during result screens (reduces music volume with smooth fade).
   */
  public duckMusic(duckLevel = 0.15, fadeDuration = 0.4): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(
      this.isMusicMutedState ? 0 : this.musicVolume * duckLevel,
      now + fadeDuration
    );
  }

  /**
   * Restores background music to normal volume after result screen.
   */
  public unduckMusic(fadeDuration = 0.4): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(
      this.isMusicMutedState ? 0 : this.musicVolume,
      now + fadeDuration
    );
  }

  /**
   * Looping ambient music player with crossfade.
   */
  public playLoopingMusic(gameId: string, trackUrl?: string): void {
    if (this.isMutedState || this.isMusicMutedState) return;

    void this.initContext().then(async (ctx) => {
      if (!ctx || !this.musicGain) return;

      this.stopMusic(0.3);

      if (trackUrl) {
        try {
          const res = await fetch(trackUrl);
          if (res.ok) {
            const arrayBuf = await res.arrayBuffer();
            const audioBuf = await ctx.decodeAudioData(arrayBuf);
            const src = ctx.createBufferSource();
            const gain = ctx.createGain();
            src.buffer = audioBuf;
            src.loop = true;

            const now = ctx.currentTime;
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(1, now + 0.5);

            src.connect(gain);
            gain.connect(this.musicGain);
            src.start();

            this.activeMusicSource = src;
            this.activeMusicGain = gain;
            return;
          }
        } catch {
          // Graceful fallback
        }
      }
    });
  }

  public stopMusic(fadeDuration = 0.2): void {
    if (this.activeMusicSource && this.activeMusicGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.activeMusicGain.gain.cancelScheduledValues(now);
      this.activeMusicGain.gain.setValueAtTime(this.activeMusicGain.gain.value, now);
      this.activeMusicGain.gain.linearRampToValueAtTime(0.001, now + fadeDuration);

      const src = this.activeMusicSource;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // Already stopped
        }
      }, fadeDuration * 1000 + 50);

      this.activeMusicSource = null;
      this.activeMusicGain = null;
    }
  }
}

export const soundManager = new SoundManager();
