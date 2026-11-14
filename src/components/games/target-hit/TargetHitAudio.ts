import { soundManager } from '@/lib/audio/SoundManager';

/**
 * Synthesised Web Audio API for Target Hit.
 * Routes all sounds through the single shared SoundManager.
 * Zero duplicate AudioContext instances.
 */
export class TargetHitAudioSynthesizer {
  playSpawn(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('tap', 'target-hit');
  }

  playHit(_streak: number, enabled: boolean) {
    if (!enabled) return;
    soundManager.play('match', 'target-hit');
  }

  playMiss(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('wrong', 'target-hit');
  }

  playBomb(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('lose', 'target-hit');
  }

  playCountdown(isFinal: boolean, enabled: boolean) {
    if (!enabled) return;
    soundManager.play(isFinal ? 'countdown-go' : 'countdown', 'target-hit');
  }

  playWin(enabled: boolean) {
    if (!enabled) return;
    soundManager.play('win', 'target-hit');
  }
}

export const targetAudio = new TargetHitAudioSynthesizer();
