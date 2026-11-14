import { soundManager } from '@/lib/audio/SoundManager';

/**
 * Pure Web Audio API Synthesizer for Word Hunt.
 * Routes all sounds through the single shared SoundManager.
 * Zero duplicate AudioContext instances.
 */
export class WordHuntAudioSynthesizer {
  private isMuted: boolean = true;

  constructor() {
    this.isMuted = true;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playTick(): void {
    if (this.isMuted) return;
    soundManager.play('tick', 'word-hunt');
  }

  public playFound(): void {
    if (this.isMuted) return;
    soundManager.play('match', 'word-hunt');
  }

  public playError(): void {
    if (this.isMuted) return;
    soundManager.play('wrong', 'word-hunt');
  }

  public playVictory(): void {
    if (this.isMuted) return;
    soundManager.play('win', 'word-hunt');
  }
}
