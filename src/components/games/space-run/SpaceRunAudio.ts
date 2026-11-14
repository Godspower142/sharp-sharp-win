import { soundManager } from '@/lib/audio/SoundManager';
import { getLanePan, getEngineLoopParameters } from './space-run-math';
import { LaneIndex } from '@engines/space-run/types';

/**
 * SpaceRunAudio — Jet Fighter synthesizer for Space Run.
 * All audio routes through the single shared SoundManager context.
 * Zero new AudioContext instances created here.
 *
 * Engine Loop: 3 layers
 *   Layer 1: Brown noise → lowpass (cutoff rises with elapsed time)
 *   Layer 2: Low sawtooth 55–80 Hz with detune + gentle tremolo
 *   Layer 3: High bandpass noise "air hiss" rising with speed
 * StereoPannerNode follows ship lane (-0.4 / 0 / +0.4) with 150 ms smoothing.
 */

export class SpaceRunAudioEngine {
  // ── Engine Loop nodes ───────────────────────────────────────────────────
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseLowpass: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;

  private sawOsc: OscillatorNode | null = null;
  private sawGain: GainNode | null = null;
  private tremoloOsc: OscillatorNode | null = null;
  private tremoloGain: GainNode | null = null;

  private hissSource: AudioBufferSourceNode | null = null;
  private hissBandpass: BiquadFilterNode | null = null;
  private hissGainNode: GainNode | null = null;

  private enginePanner: StereoPannerNode | null = null;
  private engineMasterGain: GainNode | null = null;

  private isRunning = false;
  private noiseBuffer: AudioBuffer | null = null;

  // ── Music Loop nodes ─────────────────────────────────────────────────────
  private musicKickInterval: ReturnType<typeof setInterval> | null = null;
  private musicBassInterval: ReturnType<typeof setInterval> | null = null;
  private musicBassOsc: OscillatorNode | null = null;
  private musicPadOsc: OscillatorNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private isMusicRunning = false;
  private currentBpm = 105;

  // ─────────────────────────────────────────────────────────────────────────
  // Noise Buffer helpers (shared between engine loop layers)
  // ─────────────────────────────────────────────────────────────────────────
  private buildBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const sampleRate = ctx.sampleRate;
    const buf = ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.5;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private buildWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const buf = ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ENGINE LOOP
  // ─────────────────────────────────────────────────────────────────────────
  async startEngineLoop(sfxEnabled: boolean) {
    if (!sfxEnabled || this.isRunning) return;

    const ctx = await soundManager.initContext();
    const dest = soundManager.getDestination();
    if (!ctx || !dest || this.isRunning) return;

    this.isRunning = true;
    const now = ctx.currentTime;
    const params = getEngineLoopParameters(0);

    // Shared panner + master gain for all engine layers
    this.enginePanner = ctx.createStereoPanner();
    this.enginePanner.pan.setValueAtTime(0, now);
    this.engineMasterGain = ctx.createGain();
    this.engineMasterGain.gain.setValueAtTime(0.001, now);
    this.engineMasterGain.gain.linearRampToValueAtTime(0.55, now + 0.6);
    this.enginePanner.connect(this.engineMasterGain);
    this.engineMasterGain.connect(dest);

    // ── Layer 1: Brown noise → lowpass (turbine rumble) ──────────────────
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.setValueAtTime(0.6, now);
    this.noiseLowpass = ctx.createBiquadFilter();
    this.noiseLowpass.type = 'lowpass';
    this.noiseLowpass.frequency.setValueAtTime(params.cutoffFreq, now);
    this.noiseLowpass.Q.setValueAtTime(0.8, now);
    const noiseBuf = this.buildBrownNoiseBuffer(ctx);
    this.noiseSource = ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuf;
    this.noiseSource.loop = true;
    this.noiseSource.connect(this.noiseLowpass);
    this.noiseLowpass.connect(this.noiseGain);
    this.noiseGain.connect(this.enginePanner);
    this.noiseSource.start(now);

    // ── Layer 2: Low sawtooth with tremolo (jet engine whine) ────────────
    this.sawGain = ctx.createGain();
    this.sawGain.gain.setValueAtTime(0.001, now);
    this.sawGain.gain.linearRampToValueAtTime(0.18, now + 0.9);

    // Tremolo LFO (slight flutter)
    this.tremoloOsc = ctx.createOscillator();
    this.tremoloGain = ctx.createGain();
    this.tremoloOsc.type = 'sine';
    this.tremoloOsc.frequency.setValueAtTime(6.5, now);
    this.tremoloGain.gain.setValueAtTime(0.08, now);
    this.tremoloOsc.connect(this.tremoloGain);
    this.tremoloGain.connect(this.sawGain.gain);
    this.tremoloOsc.start(now);

    this.sawOsc = ctx.createOscillator();
    this.sawOsc.type = 'sawtooth';
    this.sawOsc.frequency.setValueAtTime(params.sawFreq, now);
    this.sawOsc.detune.setValueAtTime(8, now);
    this.sawOsc.connect(this.sawGain);
    this.sawGain.connect(this.enginePanner);
    this.sawOsc.start(now);

    // ── Layer 3: High bandpass noise hiss ───────────────────────────────
    this.hissGainNode = ctx.createGain();
    this.hissGainNode.gain.setValueAtTime(params.hissGain, now);
    this.hissBandpass = ctx.createBiquadFilter();
    this.hissBandpass.type = 'bandpass';
    this.hissBandpass.frequency.setValueAtTime(3800, now);
    this.hissBandpass.Q.setValueAtTime(0.6, now);
    const whiteBuf = this.buildWhiteNoiseBuffer(ctx);
    this.hissSource = ctx.createBufferSource();
    this.hissSource.buffer = whiteBuf;
    this.hissSource.loop = true;
    this.hissSource.connect(this.hissBandpass);
    this.hissBandpass.connect(this.hissGainNode);
    this.hissGainNode.connect(this.enginePanner);
    this.hissSource.start(now);
  }

  updateEngineLoop(elapsedSeconds: number, currentLane: LaneIndex, sfxEnabled: boolean) {
    if (!sfxEnabled || !this.isRunning) return;
    const ctx = soundManager.getContext();
    if (!ctx) return;
    const params = getEngineLoopParameters(elapsedSeconds);
    const now = ctx.currentTime;

    if (this.noiseLowpass) this.noiseLowpass.frequency.setTargetAtTime(params.cutoffFreq, now, 0.3);
    if (this.sawOsc) this.sawOsc.frequency.setTargetAtTime(params.sawFreq, now, 0.4);
    if (this.hissGainNode) this.hissGainNode.gain.setTargetAtTime(params.hissGain, now, 0.3);
    if (this.enginePanner) this.enginePanner.pan.setTargetAtTime(getLanePan(currentLane), now, 0.15);
  }

  stopEngineLoop(pitchDrop = false) {
    if (!this.isRunning) return;
    this.isRunning = false;
    const ctx = soundManager.getContext();
    const now = ctx?.currentTime ?? 0;
    const fadeMs = pitchDrop ? 400 : 150;

    if (pitchDrop && this.sawOsc && ctx) {
      this.sawOsc.frequency.setTargetAtTime(20, now, 0.12);
    }
    if (this.engineMasterGain && ctx) {
      this.engineMasterGain.gain.cancelScheduledValues(now);
      this.engineMasterGain.gain.setValueAtTime(this.engineMasterGain.gain.value, now);
      this.engineMasterGain.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000);
    }

    setTimeout(() => {
      [this.noiseSource, this.hissSource, this.sawOsc, this.tremoloOsc].forEach((n) => {
        try { n?.stop(); n?.disconnect(); } catch { /* already stopped */ }
      });
      [
        this.noiseLowpass, this.noiseGain, this.sawGain, this.tremoloGain,
        this.hissBandpass, this.hissGainNode, this.enginePanner, this.engineMasterGain,
      ].forEach((n) => { try { n?.disconnect(); } catch { /* ok */ } });

      this.noiseSource = null; this.noiseLowpass = null; this.noiseGain = null;
      this.sawOsc = null; this.sawGain = null;
      this.tremoloOsc = null; this.tremoloGain = null;
      this.hissSource = null; this.hissBandpass = null; this.hissGainNode = null;
      this.enginePanner = null; this.engineMasterGain = null;
    }, fadeMs + 50);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SFX EVENT TRIGGERS
  // ─────────────────────────────────────────────────────────────────────────

  playLaneShift(toLane: LaneIndex, sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.playSpatial('lane-shift', 'space-run', getLanePan(toLane));
  }

  playTokenPickup(sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.play('token-pickup', 'space-run');
  }

  playNearMiss(passingLane: LaneIndex, sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.playSpatial('near-miss', 'space-run', getLanePan(passingLane));
  }

  playAsteroidRumble(lane: LaneIndex, sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.playSpatial('asteroid-rumble', 'space-run', getLanePan(lane));
  }

  playGateWarning(lane: LaneIndex, sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.playSpatial('gate-warning', 'space-run', getLanePan(lane));
  }

  playCollision(sfxEnabled: boolean) {
    this.stopEngineLoop(true);
    if (!sfxEnabled) return;
    soundManager.setMuted(false);
    soundManager.play('collision', 'space-run');
  }

  playWin(sfxEnabled: boolean) {
    this.stopEngineLoop(false);
    if (!sfxEnabled) return;
    soundManager.play('win', 'space-run');
  }

  playCountdownTick(sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.play('countdown-tick', 'space-run');
  }

  playCountdownGo(sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.play('countdown-go', 'space-run');
  }

  playSpeedUpWhoosh(sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.play('speed-up', 'space-run');
  }

  playUiTap() {
    soundManager.play('ui-tap', 'space-run');
  }

  playSecondTick(sfxEnabled: boolean) {
    if (!sfxEnabled) return;
    soundManager.play('tick', 'space-run');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MUSIC BUS — 110 BPM driving synth loop
  // Skipped on low device tier.
  // ─────────────────────────────────────────────────────────────────────────
  async startMusic(musicEnabled: boolean) {
    if (!musicEnabled || this.isMusicRunning) return;

    try {
      const { deviceTierManager } = await import('@/lib/perf/deviceTier');
      if (deviceTierManager.getTier() === 'low') return;
    } catch { /* safe default: play music */ }

    const ctx = await soundManager.initContext();
    const musicDest = soundManager.getMusicGain();
    if (!ctx || !musicDest || this.isMusicRunning) return;

    this.isMusicRunning = true;
    this.currentBpm = 105;
    const now = ctx.currentTime;

    this.musicMasterGain = ctx.createGain();
    this.musicMasterGain.gain.setValueAtTime(0.001, now);
    this.musicMasterGain.gain.linearRampToValueAtTime(0.5, now + 1.5);
    this.musicMasterGain.connect(musicDest);

    // Soft pad
    this.musicPadOsc = ctx.createOscillator();
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.25, now);
    this.musicPadOsc.type = 'sine';
    this.musicPadOsc.frequency.setValueAtTime(55, now);
    this.musicPadOsc.connect(padGain);
    padGain.connect(this.musicMasterGain);
    this.musicPadOsc.start(now);

    // Bass
    this.musicBassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassGain.gain.setValueAtTime(0.3, now);
    this.musicBassOsc.type = 'triangle';
    this.musicBassOsc.frequency.setValueAtTime(55, now);
    this.musicBassOsc.connect(bassGain);
    bassGain.connect(this.musicMasterGain);
    this.musicBassOsc.start(now);

    // Start scheduling kick and bass according to initial tempo (105 BPM)
    this.rescheduleMusicTempo(this.currentBpm);
  }

  private rescheduleMusicTempo(bpm: number) {
    if (!this.isMusicRunning) return;
    if (this.musicKickInterval !== null) {
      clearInterval(this.musicKickInterval);
      this.musicKickInterval = null;
    }
    if (this.musicBassInterval !== null) {
      clearInterval(this.musicBassInterval);
      this.musicBassInterval = null;
    }

    const beat = 60 / bpm;
    // Kick pulse every 2 beats
    const fireKick = () => {
      if (!this.isMusicRunning) return;
      const c = soundManager.getContext();
      if (!c || !this.musicMasterGain) return;
      const t = c.currentTime;
      const kick = c.createOscillator();
      const kg = c.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(80, t);
      kick.frequency.exponentialRampToValueAtTime(30, t + 0.08);
      kg.gain.setValueAtTime(0.6, t);
      kg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      kick.connect(kg);
      kg.connect(this.musicMasterGain);
      kick.start(t);
      kick.stop(t + 0.14);
    };
    fireKick();
    this.musicKickInterval = setInterval(fireKick, beat * 2 * 1000);

    // Bass pattern
    const bassNotes = [55, 73.4, 82.4, 55];
    let bassIdx = 0;
    this.musicBassInterval = setInterval(() => {
      if (!this.isMusicRunning || !this.musicBassOsc) {
        if (this.musicBassInterval) clearInterval(this.musicBassInterval);
        return;
      }
      const c = soundManager.getContext();
      if (!c) return;
      bassIdx = (bassIdx + 1) % bassNotes.length;
      this.musicBassOsc.frequency.setTargetAtTime(bassNotes[bassIdx], c.currentTime, 0.05);
    }, beat * 1000);
  }

  /**
   * Subtly ramps up music tempo 1 step per phase:
   * 0-10s: 105 BPM, 10-25s: 115 BPM, 25-40s: 125 BPM, 40-60s: 135 BPM.
   */
  updateMusicTempo(elapsedSeconds: number) {
    if (!this.isMusicRunning) return;
    let targetBpm = 105;
    if (elapsedSeconds >= 40) {
      targetBpm = 135;
    } else if (elapsedSeconds >= 25) {
      targetBpm = 125;
    } else if (elapsedSeconds >= 10) {
      targetBpm = 115;
    }
    if (targetBpm !== this.currentBpm) {
      this.currentBpm = targetBpm;
      this.rescheduleMusicTempo(targetBpm);
    }
  }

  stopMusic(duckFirst = false) {
    if (!this.isMusicRunning) return;
    this.isMusicRunning = false;
    if (this.musicKickInterval !== null) {
      clearInterval(this.musicKickInterval);
      this.musicKickInterval = null;
    }
    if (this.musicBassInterval !== null) {
      clearInterval(this.musicBassInterval);
      this.musicBassInterval = null;
    }
    const ctx = soundManager.getContext();
    if (this.musicMasterGain && ctx) {
      const now = ctx.currentTime;
      const dur = duckFirst ? 0.6 : 0.3;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, now);
      this.musicMasterGain.gain.linearRampToValueAtTime(0.001, now + dur);
    }
    setTimeout(() => {
      try { this.musicBassOsc?.stop(); this.musicBassOsc?.disconnect(); } catch { /* ok */ }
      try { this.musicPadOsc?.stop(); this.musicPadOsc?.disconnect(); } catch { /* ok */ }
      try { this.musicMasterGain?.disconnect(); } catch { /* ok */ }
      this.musicBassOsc = null; this.musicPadOsc = null; this.musicMasterGain = null;
    }, 700);
  }

  // Convenience stop-all (called on unmount)
  stopAll() {
    this.stopEngineLoop(false);
    this.stopMusic(false);
  }
}

export const spaceAudio = new SpaceRunAudioEngine();
