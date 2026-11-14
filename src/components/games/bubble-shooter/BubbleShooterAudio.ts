import { soundManager } from '@/lib/audio/SoundManager';

/**
 * Bubble Shooter Audio: Routes all sounds through the single shared SoundManager.
 * Zero duplicate AudioContext instances.
 */
export class BubbleShooterAudioSynthesizer {
  playLaunch(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('shoot', 'bubble-shooter');
  }

  playLand(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('land', 'bubble-shooter');
  }

  playPop(_comboIndex: number, enabled: boolean) {
    if (!enabled) return;
    soundManager.play('pop', 'bubble-shooter');
  }

  playWin(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('win', 'bubble-shooter');
  }
}

export const bubbleAudio = new BubbleShooterAudioSynthesizer();
