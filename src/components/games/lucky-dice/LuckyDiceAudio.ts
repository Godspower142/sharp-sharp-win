import { soundManager } from '@/lib/audio/SoundManager';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * LuckyDiceAudioEngine — Procedural audio synthesizer and sound dispatcher for Lucky Dice.
 * Strictly adheres to the sound identity defined in docs/SOUND_IDENTITIES.md:
 * - Instrument Family: Wooden dice in leather cup, felt-table thumps, shaker, upright bass
 * - Key / Scale: Ab Major (Ab2=103.83, C3=130.81, Eb3=155.56, F3=174.61, G3=196.00, Ab3=207.65, Bb3=233.08, C4=261.63, Db4=277.18, Eb4=311.13, F4=349.23, G4=392.00, Ab4=415.30, C5=523.25, Eb5=622.25)
 * - Tempo: 96 BPM, medium swing (swing shuffle rhythm)
 * - Rhythm Feel: Cool lounge jazz club, tactile wooden dice
 * - Signature Effect: Multi-bounce hollow wood dice rattle settling into soft felt thump
 */
export class LuckyDiceAudioEngine {
  private isMusicRunning = false;
  private musicStepInterval: ReturnType<typeof setInterval> | null = null;
  private musicMasterGain: GainNode | null = null;
  private duckTimeout: ReturnType<typeof setTimeout> | null = null;

  // Cup shake looping state
  private isShaking = false;
  private shakeInterval: ReturnType<typeof setInterval> | null = null;

  // 150ms Felt-table ambience impulse response buffer
  private feltImpulseBuffer: AudioBuffer | null = null;

  private getFeltImpulse(ctx: AudioContext): AudioBuffer {
    if (this.feltImpulseBuffer && this.feltImpulseBuffer.sampleRate === ctx.sampleRate) {
      return this.feltImpulseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.15); // 150ms felt-table ambience
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.exp(-i / (ctx.sampleRate * 0.035)); // rapid felt high-freq damping
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    this.feltImpulseBuffer = buffer;
    return buffer;
  }

  /**
   * Routes an audio node through a dry path and a low wet-level 150ms felt-table ConvolverNode.
   */
  private routeThroughFeltAmbience(ctx: AudioContext, node: AudioNode, dest: AudioNode, wetLevel = 0.18): void {
    const dry = ctx.createGain();
    dry.gain.setValueAtTime(1 - wetLevel, ctx.currentTime);
    node.connect(dry);
    dry.connect(dest);

    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = this.getFeltImpulse(ctx);
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(wetLevel, ctx.currentTime);
      node.connect(convolver);
      convolver.connect(wet);
      wet.connect(dest);
    } catch {
      // In environments where Convolver is unsupported, dry path provides clean output
    }
  }

  // Ab Major scale pitch ladder (Hz)
  public static readonly AB_SCALE = {
    Ab1: 51.91,
    Eb2: 77.78,
    Ab2: 103.83,
    C3: 130.81,
    Db3: 138.59,
    Eb3: 155.56,
    F3: 174.61,
    G3: 196.00,
    Ab3: 207.65,
    Bb3: 233.08,
    C4: 261.63,
    Db4: 277.18,
    Eb4: 311.13,
    F4: 349.23,
    G4: 392.00,
    Ab4: 415.30,
    Bb4: 466.16,
    C5: 523.25,
    Db5: 554.37,
    Eb5: 622.25,
    F5: 698.46,
    Ab5: 830.61,
    C6: 1046.50,
  } as const;

  // ─────────────────────────────────────────────────────────────────────────
  // 1. SOUND FX DISPATCHERS & PROCEDURAL SYNTHESIS
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Cup shake: Dry wooden rattle built from short noise grains with random pitch and timing,
   * bandpassed around wood resonances (780 - 1400 Hz), with slow stereo movement and felt ambience.
   */
  startCupShake(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted() || this.isShaking) return;
    this.isShaking = true;

    if (soundManager.hasBuffer('lucky-dice', 'cup-shake')) {
      soundManager.play('cup-shake', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) return;

    let panAngle = 0;
    this.shakeInterval = setInterval(() => {
      if (!this.isShaking) return;
      const t = ctx.currentTime;

      try {
        panAngle += 0.35;
        const panValue = Math.sin(panAngle) * 0.45; // Slow stereo movement
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(panValue, t);

        // Multiple short noise grains (5-12ms) bandpassed around wood resonances
        const grainCount = 3 + Math.floor(Math.random() * 3);
        for (let gIdx = 0; gIdx < grainCount; gIdx++) {
          const grainOffset = Math.random() * 0.045;
          const grainDur = 0.007 + Math.random() * 0.008; // 7-15ms short grain
          const sampleCount = Math.max(32, Math.floor(ctx.sampleRate * grainDur));
          const grainBuf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
          const data = grainBuf.getChannelData(0);
          for (let s = 0; s < sampleCount; s++) {
            data[s] = (Math.random() * 2 - 1) * Math.sin((Math.PI * s) / sampleCount); // hanning window
          }

          const grainSrc = ctx.createBufferSource();
          grainSrc.buffer = grainBuf;

          const woodFilter = ctx.createBiquadFilter();
          woodFilter.type = 'bandpass';
          const woodResonances = [780, 940, 1160, 1380];
          const resonance = woodResonances[gIdx % woodResonances.length] * (1 + (Math.random() * 0.12 - 0.06));
          woodFilter.frequency.setValueAtTime(resonance, t + grainOffset);
          woodFilter.Q.setValueAtTime(4.2, t + grainOffset);

          const grainGain = ctx.createGain();
          const amp = 0.09 + Math.random() * 0.08;
          grainGain.gain.setValueAtTime(amp, t + grainOffset);
          grainGain.gain.exponentialRampToValueAtTime(0.001, t + grainOffset + grainDur);

          grainSrc.connect(woodFilter);
          woodFilter.connect(grainGain);
          grainGain.connect(panner);
          this.routeThroughFeltAmbience(ctx, panner, dest, 0.16);

          grainSrc.start(t + grainOffset);
          grainSrc.stop(t + grainOffset + grainDur);
        }
      } catch {
        // Safe procedural fallback
      }
    }, 75);
  }

  stopCupShake(): void {
    this.isShaking = false;
    if (this.shakeInterval) {
      clearInterval(this.shakeInterval);
      this.shakeInterval = null;
    }
  }

  /**
   * Throw: Short air whoosh and leather slap on release.
   */
  playThrow(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.stopCupShake();

    if (soundManager.hasBuffer('lucky-dice', 'throw')) {
      soundManager.play('throw', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('throw', 'lucky-dice');
      return;
    }

    try {
      const t = ctx.currentTime;

      // 1. Air whoosh (bandpass filtered noise)
      const sampleRate = ctx.sampleRate;
      const bufSize = Math.ceil(sampleRate * 0.15);
      const buf = ctx.createBuffer(1, bufSize, sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(800, t);
      bp.frequency.exponentialRampToValueAtTime(320, t + 0.14);
      bp.Q.setValueAtTime(3, t);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.25, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      noiseSrc.connect(bp);
      bp.connect(noiseGain);
      this.routeThroughFeltAmbience(ctx, noiseGain, dest, 0.15);
      noiseSrc.start(t);
      noiseSrc.stop(t + 0.15);

      // 2. Leather cup slap
      const slapOsc = ctx.createOscillator();
      const slapGain = ctx.createGain();
      slapOsc.type = 'sine';
      slapOsc.frequency.setValueAtTime(190, t);
      slapOsc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
      slapGain.gain.setValueAtTime(0.3, t);
      slapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      slapOsc.connect(slapGain);
      slapGain.connect(dest);
      slapOsc.start(t);
      slapOsc.stop(t + 0.09);
    } catch {
      soundManager.play('throw', 'lucky-dice');
    }
  }

  /**
   * Bounce: One wooden clack on felt table PER ACTUAL BOUNCE in the animation.
   * Short noise burst through lowpass + decaying sine knock at 180 to 320 Hz,
   * amplitude proportional to bounce height, panned per die, with small random pitch and gain variation.
   */
  playBounce(dieNum: 1 | 2, bounceIndex: 1 | 2 | 3, sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    // Check if loaded audio file buffer exists first (audio file priority)
    if (soundManager.hasBuffer('lucky-dice', 'bounce')) {
      soundManager.play('bounce', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('bounce', 'lucky-dice');
      return;
    }

    try {
      const t = ctx.currentTime;
      const panner = ctx.createStereoPanner();
      // Die 1 panned left (-0.35), Die 2 panned right (+0.35)
      panner.pan.setValueAtTime(dieNum === 1 ? -0.35 : 0.35, t);

      // Amplitude proportional to bounce height in animation:
      // Bounce 1 (apex drop ~75px): amplitude 0.38, knock freq 280-320Hz
      // Bounce 2 (rebound ~20px): amplitude 0.22, knock freq 220-250Hz
      // Bounce 3 (settle tap ~4px): amplitude 0.12, knock freq 180-200Hz
      const bounceConfig = [
        { knockBaseFreq: 300, endFreq: 120, amp: 0.38, dur: 0.045 },
        { knockBaseFreq: 240, endFreq: 95, amp: 0.22, dur: 0.035 },
        { knockBaseFreq: 190, endFreq: 75, amp: 0.12, dur: 0.025 },
      ][bounceIndex - 1] ?? { knockBaseFreq: 220, endFreq: 85, amp: 0.18, dur: 0.03 };

      // Small random pitch (±4%) and gain (±5%) variation so no two bounces are identical
      const pitchJitter = 1 + (Math.random() * 0.08 - 0.04);
      const gainJitter = 1 + (Math.random() * 0.1 - 0.05);

      const knockFreq = Math.min(320, Math.max(180, bounceConfig.knockBaseFreq * pitchJitter));
      const effectiveAmp = bounceConfig.amp * gainJitter;

      // 1. Decaying sine "knock" at 180 to 320 Hz
      const knockOsc = ctx.createOscillator();
      const knockGain = ctx.createGain();
      knockOsc.type = 'sine';
      knockOsc.frequency.setValueAtTime(knockFreq, t);
      knockOsc.frequency.exponentialRampToValueAtTime(bounceConfig.endFreq * pitchJitter, t + bounceConfig.dur);
      knockGain.gain.setValueAtTime(effectiveAmp, t);
      knockGain.gain.exponentialRampToValueAtTime(0.001, t + bounceConfig.dur);
      knockOsc.connect(knockGain);

      // 2. Short noise burst through lowpass
      const noiseDur = 0.018;
      const noiseSamples = Math.floor(ctx.sampleRate * noiseDur);
      const noiseBuf = ctx.createBuffer(1, noiseSamples, ctx.sampleRate);
      const nData = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseSamples; i++) {
        nData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseSamples * 0.3));
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100 * pitchJitter, t);
      lp.frequency.exponentialRampToValueAtTime(350, t + noiseDur);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(effectiveAmp * 0.45, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, t + noiseDur);

      noiseSrc.connect(lp);
      lp.connect(noiseGain);

      // Mix knock + noise through panner & felt-table ConvolverNode ambience
      const mixGain = ctx.createGain();
      knockGain.connect(mixGain);
      noiseGain.connect(mixGain);
      mixGain.connect(panner);

      this.routeThroughFeltAmbience(ctx, panner, dest, 0.16);

      knockOsc.start(t);
      knockOsc.stop(t + bounceConfig.dur + 0.01);
      noiseSrc.start(t);
      noiseSrc.stop(t + noiseDur);
    } catch {
      soundManager.play('bounce', 'lucky-dice');
    }
  }

  /**
   * Settle: Soft felt table thump as dice come to a complete rest.
   */
  playSettle(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    if (soundManager.hasBuffer('lucky-dice', 'settle')) {
      soundManager.play('settle', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('settle', 'lucky-dice');
      return;
    }

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      // Warm, deep felt impact (75Hz down to 35Hz)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(75, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + 0.08);

      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

      osc.connect(g);
      this.routeThroughFeltAmbience(ctx, g, dest, 0.20);
      osc.start(t);
      osc.stop(t + 0.09);
    } catch {
      soundManager.play('settle', 'lucky-dice');
    }
  }

  /**
   * Result tick for count-up score evaluation.
   */
  /**
   * Result tick for count-up score evaluation.
   */
  playResultTick(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    if (soundManager.hasBuffer('lucky-dice', 'result-tick')) {
      soundManager.play('result-tick', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('result-tick', 'lucky-dice');
      return;
    }

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.02);

      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.025);
    } catch {
      soundManager.play('result-tick', 'lucky-dice');
    }
  }

  /**
   * Double roll celebration: Piano chord and shaker flourish in Ab major.
   */
  playDouble(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(750);

    if (soundManager.hasBuffer('lucky-dice', 'double')) {
      soundManager.play('double', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('double', 'lucky-dice');
      return;
    }

    try {
      const t0 = ctx.currentTime;

      // 1. Piano triad flourish in Ab major (Ab3, C4, Eb4, Ab4)
      [
        LuckyDiceAudioEngine.AB_SCALE.Ab3,
        LuckyDiceAudioEngine.AB_SCALE.C4,
        LuckyDiceAudioEngine.AB_SCALE.Eb4,
        LuckyDiceAudioEngine.AB_SCALE.Ab4,
      ].forEach((freq, idx) => {
        const delay = idx * 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0 + delay);

        g.gain.setValueAtTime(0.24, t0 + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.42);

        osc.connect(g);
        g.connect(dest);
        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.45);
      });

      // 2. Shaker whisper burst
      const sampleRate = ctx.sampleRate;
      const bufSize = Math.ceil(sampleRate * 0.18);
      const buf = ctx.createBuffer(1, bufSize, sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;

      const nSrc = ctx.createBufferSource();
      nSrc.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3800, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);

      nSrc.connect(hp);
      hp.connect(g);
      g.connect(dest);
      nSrc.start(t0);
      nSrc.stop(t0 + 0.2);
    } catch {
      soundManager.play('double', 'lucky-dice');
    }
  }

  /**
   * Lucky 7 or 11 roll stinger: Acoustic walking-bass lick in Ab major.
   */
  playLucky7Or11(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(650);

    if (soundManager.hasBuffer('lucky-dice', 'lucky-7-or-11')) {
      soundManager.play('lucky-7-or-11', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('lucky-7-or-11', 'lucky-dice');
      return;
    }

    try {
      const t0 = ctx.currentTime;
      // Walking bass lick: Ab2 -> C3 -> Eb3 -> F3
      const bassNotes = [
        LuckyDiceAudioEngine.AB_SCALE.Ab2,
        LuckyDiceAudioEngine.AB_SCALE.C3,
        LuckyDiceAudioEngine.AB_SCALE.Eb3,
        LuckyDiceAudioEngine.AB_SCALE.F3,
      ];

      bassNotes.forEach((freq, idx) => {
        const delay = idx * 0.11;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0 + delay);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(380, t0 + delay);

        g.gain.setValueAtTime(0.35, t0 + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.18);

        osc.connect(lp);
        lp.connect(g);
        g.connect(dest);

        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.2);
      });
    } catch {
      soundManager.play('lucky-7-or-11', 'lucky-dice');
    }
  }

  /**
   * Charm collected: Warm vibraphone ting in Ab major.
   */
  playCharmCollected(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(550);

    if (soundManager.hasBuffer('lucky-dice', 'charm-collected')) {
      soundManager.play('charm-collected', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('charm-collected', 'lucky-dice');
      return;
    }

    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      // Vibraphone tone (Ab5 / 830.61 Hz with gentle tremolo)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(LuckyDiceAudioEngine.AB_SCALE.Ab5, t0);

      g.gain.setValueAtTime(0.28, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);

      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    } catch {
      soundManager.play('charm-collected', 'lucky-dice');
    }
  }

  /**
   * Points counting finale: Soft swing tick ladder.
   */
  playPointsCount(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;

    if (soundManager.hasBuffer('lucky-dice', 'points-count')) {
      soundManager.play('points-count', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('points-count', 'lucky-dice');
      return;
    }

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.025);

      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.03);
    } catch {
      soundManager.play('points-count', 'lucky-dice');
    }
  }

  /**
   * Round complete stinger: Celebratory swing horn lick in Ab major.
   */
  playDone(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    this.duckMusic(1100);

    if (soundManager.hasBuffer('lucky-dice', 'done')) {
      soundManager.play('done', 'lucky-dice');
      return;
    }

    const ctx = soundManager.getContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest) {
      soundManager.play('done', 'lucky-dice');
      return;
    }

    try {
      const t0 = ctx.currentTime;
      // Horn triad stabs: Eb4 -> F4 -> Ab4
      const hornNotes = [
        LuckyDiceAudioEngine.AB_SCALE.Eb4,
        LuckyDiceAudioEngine.AB_SCALE.F4,
        LuckyDiceAudioEngine.AB_SCALE.Ab4,
      ];

      hornNotes.forEach((freq, idx) => {
        const delay = idx * 0.12;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0 + delay);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(800, t0 + delay);
        lp.frequency.exponentialRampToValueAtTime(450, t0 + delay + 0.22);

        g.gain.setValueAtTime(0.25, t0 + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.22);

        osc.connect(lp);
        lp.connect(g);
        g.connect(dest);
        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.24);
      });
    } catch {
      soundManager.play('done', 'lucky-dice');
    }
  }

  /**
   * UI tap sound.
   */
  playUiTap(sfxEnabled = true): void {
    if (!sfxEnabled || soundManager.isMuted()) return;
    soundManager.play('ui-tap', 'lucky-dice');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 2. 96 BPM AB-MAJOR MEDIUM SWING BACKGROUND MUSIC LOOP
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Starts procedural 96 BPM Ab-major medium swing background music loop.
   * Upright walking bass + brushed snare rhythm + electric piano comping.
   * Skipped on low device tier.
   */
  async startMusic(musicEnabled = true): Promise<void> {
    if (!musicEnabled || soundManager.isMusicMuted() || this.isMusicRunning) return;

    if (deviceTierManager.getTier() === 'low') {
      return;
    }

    const ctx = await soundManager.initContext();
    const musicDest = soundManager.getMusicGain() || soundManager.getDestination();
    if (!ctx || !musicDest) return;

    try {
      this.isMusicRunning = true;
      const bpm = 96;
      const beatDurationSec = 60 / bpm; // 0.625s per beat

      // Master music bus with soft limiter
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.8);
      masterGain.connect(musicDest);
      this.musicMasterGain = masterGain;

      // 4-bar walking bassline in Ab major:
      // Bar 1: Ab2 -> C3 -> Eb3 -> F3
      // Bar 2: Ab2 -> Bb2 -> C3 -> Eb3
      // Bar 3: Db3 -> F3 -> Ab3 -> G3
      // Bar 4: Eb3 -> G3 -> Bb3 -> Eb2
      const bassPattern = [
        LuckyDiceAudioEngine.AB_SCALE.Ab2,
        LuckyDiceAudioEngine.AB_SCALE.C3,
        LuckyDiceAudioEngine.AB_SCALE.Eb3,
        LuckyDiceAudioEngine.AB_SCALE.F3,
        LuckyDiceAudioEngine.AB_SCALE.Ab2,
        LuckyDiceAudioEngine.AB_SCALE.Bb3,
        LuckyDiceAudioEngine.AB_SCALE.C3,
        LuckyDiceAudioEngine.AB_SCALE.Eb3,
        LuckyDiceAudioEngine.AB_SCALE.Db3,
        LuckyDiceAudioEngine.AB_SCALE.F3,
        LuckyDiceAudioEngine.AB_SCALE.Ab3,
        LuckyDiceAudioEngine.AB_SCALE.G3,
        LuckyDiceAudioEngine.AB_SCALE.Eb3,
        LuckyDiceAudioEngine.AB_SCALE.G3,
        LuckyDiceAudioEngine.AB_SCALE.Bb3,
        LuckyDiceAudioEngine.AB_SCALE.Eb2,
      ];

      // Electric piano comping chords (on beat 2 and 4 swing)
      const epChords = [
        null,
        [LuckyDiceAudioEngine.AB_SCALE.C4, LuckyDiceAudioEngine.AB_SCALE.Eb4, LuckyDiceAudioEngine.AB_SCALE.Ab4],
        null,
        [LuckyDiceAudioEngine.AB_SCALE.C4, LuckyDiceAudioEngine.AB_SCALE.Eb4, LuckyDiceAudioEngine.AB_SCALE.G4],
      ];

      let beatStep = 0;

      this.musicStepInterval = setInterval(() => {
        if (!this.isMusicRunning || !this.musicMasterGain) return;
        const now = ctx.currentTime;

        // 1. Play Upright Walking Bass note
        const bassFreq = bassPattern[beatStep % bassPattern.length];
        if (bassFreq) {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, now);

          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(340, now);

          g.gain.setValueAtTime(0.38, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + beatDurationSec * 0.85);

          osc.connect(lp);
          lp.connect(g);
          g.connect(this.musicMasterGain);
          osc.start(now);
          osc.stop(now + beatDurationSec * 0.9);
        }

        // 2. Play Electric Piano Comping
        const chord = epChords[beatStep % 4];
        if (chord) {
          chord.forEach((freq) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

            osc.connect(g);
            g.connect(this.musicMasterGain!);
            osc.start(now);
            osc.stop(now + 0.32);
          });
        }

        // 3. Brushed snare tap on beats 2 and 4
        if (beatStep % 2 === 1) {
          const sampleRate = ctx.sampleRate;
          const bufSize = Math.ceil(sampleRate * 0.08);
          const buf = ctx.createBuffer(1, bufSize, sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;

          const nSrc = ctx.createBufferSource();
          nSrc.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2600, now);
          bp.Q.setValueAtTime(1.5, now);

          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.12, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

          nSrc.connect(bp);
          bp.connect(sg);
          sg.connect(this.musicMasterGain);
          nSrc.start(now);
          nSrc.stop(now + 0.08);
        }

        beatStep++;
      }, beatDurationSec * 1000);
    } catch {
      this.isMusicRunning = false;
    }
  }

  /**
   * Duck music under sound stingers.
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
      this.musicMasterGain.gain.setValueAtTime(0.05, t);

      this.duckTimeout = setTimeout(() => {
        if (this.musicMasterGain && this.isMusicRunning) {
          const tNow = ctx.currentTime;
          this.musicMasterGain.gain.setValueAtTime(0.05, tNow);
          this.musicMasterGain.gain.linearRampToValueAtTime(0.28, tNow + 0.3);
        }
      }, durationMs);
    } catch {
      // Audio node disconnected
    }
  }

  /**
   * Stops background music.
   */
  stopMusic(fadeTimeSec = 0.2): void {
    this.isMusicRunning = false;
    this.stopCupShake();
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

export const luckyDiceAudio = new LuckyDiceAudioEngine();
