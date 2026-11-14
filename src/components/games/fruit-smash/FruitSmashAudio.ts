import { soundManager } from '@/lib/audio/SoundManager';

/**
 * Fruit Smash Audio: Routes all sounds through the single shared SoundManager.
 * Zero duplicate AudioContext instances.
 */
export class FruitSmashAudioSynthesizer {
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

  public playTap(): void {
    if (this.isMuted) return;
    soundManager.play('tap', 'fruit-smash');
  }

  public playPop(_groupSize?: number): void {
    void _groupSize;
    if (this.isMuted) return;
    soundManager.play('pop', 'fruit-smash');
  }

  public playBonus(): void {
    if (this.isMuted) return;
    soundManager.play('bonus', 'fruit-smash');
  }

  public playThud(): void {
    if (this.isMuted) return;
    soundManager.play('land', 'fruit-smash');
  }

  public playCountdown(_count?: number): void {
    void _count;
    if (this.isMuted) return;
    soundManager.play('tick', 'fruit-smash');
  }

  public playWin(): void {
    if (this.isMuted) return;
    soundManager.play('win', 'fruit-smash');
  }
}

export const fruitAudio = new FruitSmashAudioSynthesizer();
