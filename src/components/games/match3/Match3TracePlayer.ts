import { GridPos } from '@engines/sweet-match/types';
import { deviceTierManager } from '@/lib/perf/deviceTier';
import { getCascadePraise, PraiseTierInfo } from './cascade-praise';
import { BurstParticle, FloatingScore, GenericMoveTrace, GenericCascadeStep } from './types';

export interface TracePlayerCallbacks {
  onSwapStart: (from: GridPos, to: GridPos) => void;
  onSwapRevert: (from: GridPos, to: GridPos) => void;
  onSquashPieces: (positions: GridPos[]) => void;
  onClearPieces: (positions: GridPos[]) => void;
  onGravityAndRefill: (step: GenericCascadeStep) => void;
  onStepScore: (points: number, praise: PraiseTierInfo | null, shakePx: number) => void;
  onSpawnParticles: (particles: BurstParticle[]) => void;
  onSpawnFloatingScores: (scores: FloatingScore[]) => void;
  onStarSweep: (points: { x: number; y: number }[]) => void;
  onPlaySound: (event: string, meta?: { step?: number; groupIndex?: number }) => void;
  onComplete: (finalGrid: string[][], totalPoints: number) => void;
}

/**
 * Match3TracePlayer — Pure animation sequencer for Match-3 event traces.
 *
 * Strict guarantees:
 * - isLocked is TRUE during animation; canAcceptInput() strictly returns FALSE during any cascade
 * - Dispatches timed visual and audio events according to PRD motion specs
 * - Never blocks the round countdown timer
 */
export class Match3TracePlayer {
  private isLocked = false;
  private activeTimeouts: ReturnType<typeof setTimeout>[] = [];

  public canAcceptInput(): boolean {
    return !this.isLocked;
  }

  public isBusy(): boolean {
    return this.isLocked;
  }

  public stop(): void {
    this.activeTimeouts.forEach((t) => clearTimeout(t));
    this.activeTimeouts = [];
    this.isLocked = false;
  }

  private schedule(fn: () => void, delayMs: number): void {
    const t = setTimeout(() => {
      fn();
      this.activeTimeouts = this.activeTimeouts.filter((item) => item !== t);
    }, delayMs);
    this.activeTimeouts.push(t);
  }

  /**
   * Executes the full sequence of events described in a MoveTrace.
   */
  public play(
    trace: GenericMoveTrace,
    callbacks: TracePlayerCallbacks,
    getColorForType: (type: string) => string
  ): void {
    if (this.isLocked) return;
    this.isLocked = true;

    const { from, to } = trace;
    callbacks.onSwapStart(from, to);
    callbacks.onPlaySound('swap');

    // ── Case A: Invalid Swap (140 ms slide -> 140 ms revert + bounce) ────────
    if (!trace.isValid) {
      this.schedule(() => {
        callbacks.onSwapRevert(from, to);
        callbacks.onPlaySound('invalid-swap');

        this.schedule(() => {
          this.isLocked = false;
          callbacks.onComplete(trace.finalGrid as string[][], 0);
        }, 160);
      }, 140);
      return;
    }

    // ── Case B: Valid Swap -> Resolve Cascades sequentially ──────────────────
    this.schedule(() => {
      this.playCascadeSteps(trace, 0, callbacks, getColorForType);
    }, 140);
  }

  private playCascadeSteps(
    trace: GenericMoveTrace,
    stepIndex: number,
    callbacks: TracePlayerCallbacks,
    getColorForType: (type: string) => string
  ): void {
    if (stepIndex >= trace.steps.length) {
      // All cascades complete: unlock input and deliver authoritative state
      this.isLocked = false;
      callbacks.onComplete(trace.finalGrid as string[][], trace.totalPoints);
      return;
    }

    const currentStep = trace.steps[stepIndex];
    const stepNumber = currentStep.step;
    const tier = deviceTierManager.getTier();
    const maxParticles = tier === 'high' ? 36 : tier === 'mid' ? 18 : 8;

    // 1. Squash & Glow on matched cells (80 ms)
    const matchedPositions = currentStep.removals.map((r) => r.pos);
    callbacks.onSquashPieces(matchedPositions);

    // Staggered piece pops ascending in pitch ladder
    currentStep.matches.forEach((match) => {
      match.cells.forEach((_, cIdx) => {
        this.schedule(() => {
          callbacks.onPlaySound('match-pop', { step: stepNumber, groupIndex: cIdx });
        }, cIdx * 40);
      });

      // Group of 4+ bonuses
      if (match.cells.length >= 4) {
        callbacks.onPlaySound('group-4');
        const sweepPoints = match.cells.map((c) => ({
          x: ((c.c + 0.5) / 7) * 100,
          y: ((c.r + 0.5) / 7) * 100,
        }));
        callbacks.onStarSweep(sweepPoints);
      }
    });

    // Cascade Praise & Stinger
    const praise = getCascadePraise(stepNumber);
    const shakePx = praise ? Math.min(6, praise.shakePx) : 0;
    if (stepNumber >= 2) {
      callbacks.onPlaySound(`cascade-tier-${Math.min(6, stepNumber)}`, { step: stepNumber });
    }
    callbacks.onStepScore(currentStep.pointsEarned, praise, shakePx);

    // Spawn Particles & Floating Score
    const newParticles: BurstParticle[] = [];
    currentStep.removals.forEach((rem, idx) => {
      const centerX = ((rem.pos.c + 0.5) / 7) * 100;
      const centerY = ((rem.pos.r + 0.5) / 7) * 100;
      const pieceType = rem.pieceType ?? rem.candyType ?? rem.gemType ?? '';
      const color = getColorForType(pieceType);

      const count = Math.min(6, Math.floor(maxParticles / currentStep.removals.length) + 2);
      for (let p = 0; p < count; p++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 3.5;
        newParticles.push({
          id: `p-${stepNumber}-${idx}-${p}-${Date.now()}`,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          size: 4 + Math.random() * 4,
        });
      }
    });
    callbacks.onSpawnParticles(newParticles);

    // Floating +10 / +20 tags
    const floatingScores: FloatingScore[] = currentStep.matches.map((m, mIdx) => {
      const centerCell = m.cells[Math.floor(m.cells.length / 2)];
      const isBonus = m.cells.length >= 4;
      const pts = m.cells.length * 10 + (isBonus ? 20 : 0);
      return {
        id: `score-${stepNumber}-${mIdx}-${Date.now()}`,
        text: `+${pts}`,
        x: ((centerCell.c + 0.5) / 7) * 100,
        y: ((centerCell.r + 0.5) / 7) * 100,
        isBonus,
      };
    });
    callbacks.onSpawnFloatingScores(floatingScores);

    // 2. Clear pieces after 80ms squash & apply gravity falls + refills
    this.schedule(() => {
      callbacks.onClearPieces(matchedPositions);
      callbacks.onGravityAndRefill(currentStep);

      // Play soft wooden landing tick
      this.schedule(() => {
        callbacks.onPlaySound('gravity-land');
      }, 150);

      // Wait for column-staggered fall animations to settle (~260 ms)
      this.schedule(() => {
        this.playCascadeSteps(trace, stepIndex + 1, callbacks, getColorForType);
      }, 260);
    }, 80);
  }
}
