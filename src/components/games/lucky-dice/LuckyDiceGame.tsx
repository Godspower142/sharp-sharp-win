'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { LuckyDiceEngine } from '@engines/lucky-dice';
import {
  LuckyDiceAction,
  LuckyDiceState,
} from '@engines/lucky-dice/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';

interface LuckyDiceGameProps {
  onBackToGames?: () => void;
}

const engine = new LuckyDiceEngine();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

// Target rotations for CSS 3D Cube to display each face
// 1 = Front, 2 = Back, 3 = Right, 4 = Left, 5 = Top, 6 = Bottom
function getFaceRotation(face: number): { x: number; y: number } {
  switch (face) {
    case 1:
      return { x: 0, y: 0 };
    case 2:
      return { x: 0, y: 180 };
    case 3:
      return { x: 0, y: -90 };
    case 4:
      return { x: 0, y: 90 };
    case 5:
      return { x: -90, y: 0 };
    case 6:
      return { x: 90, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

// Synthesised Web Audio API (zero external audio files, OFF by default)
class DiceAudioSynthesizer {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playClatter() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Create 3 short snappy clicks simulating wooden/resin dice rattling
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240 + i * 90 + Math.random() * 60, now + i * 0.08);

        gain.gain.setValueAtTime(0.12, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.05);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.06);
      }
    } catch {
      // Audio autoplay policy fallback
    }
  }

  playLanding(isSpecial: boolean) {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Soft solid thud
      const thudOsc = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(110, now);
      thudOsc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
      thudGain.gain.setValueAtTime(0.2, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      thudOsc.connect(thudGain);
      thudGain.connect(this.ctx.destination);
      thudOsc.start(now);
      thudOsc.stop(now + 0.13);

      // If doubles, lucky 7 or 11: cheerful celebratory chime arpeggio
      if (isSpecial) {
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
          if (!this.ctx) return;
          const chimeOsc = this.ctx.createOscillator();
          const chimeGain = this.ctx.createGain();
          chimeOsc.type = 'sine';
          chimeOsc.frequency.setValueAtTime(freq, now + 0.08 + idx * 0.07);
          chimeGain.gain.setValueAtTime(0.15, now + 0.08 + idx * 0.07);
          chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08 + idx * 0.07 + 0.25);
          chimeOsc.connect(chimeGain);
          chimeGain.connect(this.ctx.destination);
          chimeOsc.start(now + 0.08 + idx * 0.07);
          chimeOsc.stop(now + 0.08 + idx * 0.07 + 0.28);
        });
      }
    } catch {
      // Audio autoplay policy fallback
    }
  }
}

const audioSynth = new DiceAudioSynthesizer();

// Pip rendering for all 6 faces of a standard casino die
function RenderPips({ count }: { count: number }) {
  const pipColor = '#1B1033'; // Brand ink color
  const redPipColor = '#DC2626'; // Red pip for ace / center

  switch (count) {
    case 1:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="20" cy="20" r="5.2" fill={redPipColor} filter="drop-shadow(0 1px 1px rgba(0,0,0,0.15))" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="12" cy="12" r="3.6" fill={pipColor} />
          <circle cx="28" cy="28" r="3.6" fill={pipColor} />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="11" cy="11" r="3.4" fill={pipColor} />
          <circle cx="20" cy="20" r="3.4" fill={redPipColor} />
          <circle cx="29" cy="29" r="3.4" fill={pipColor} />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="12" cy="12" r="3.5" fill={pipColor} />
          <circle cx="28" cy="12" r="3.5" fill={pipColor} />
          <circle cx="12" cy="28" r="3.5" fill={pipColor} />
          <circle cx="28" cy="28" r="3.5" fill={pipColor} />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="11" cy="11" r="3.4" fill={pipColor} />
          <circle cx="29" cy="11" r="3.4" fill={pipColor} />
          <circle cx="20" cy="20" r="3.4" fill={redPipColor} />
          <circle cx="11" cy="29" r="3.4" fill={pipColor} />
          <circle cx="29" cy="29" r="3.4" fill={pipColor} />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
          <circle cx="12" cy="10" r="3.2" fill={pipColor} />
          <circle cx="28" cy="10" r="3.2" fill={pipColor} />
          <circle cx="12" cy="20" r="3.2" fill={pipColor} />
          <circle cx="28" cy="20" r="3.2" fill={pipColor} />
          <circle cx="12" cy="30" r="3.2" fill={pipColor} />
          <circle cx="28" cy="30" r="3.2" fill={pipColor} />
        </svg>
      );
    default:
      return null;
  }
}

function getNextCumulativeRotation(current: number, target: number, fullTurns: number): number {
  const currMod = ((current % 360) + 360) % 360;
  const targetMod = ((target % 360) + 360) % 360;
  let delta = (targetMod - currMod + 360) % 360;
  if (delta < 30) delta += 360;
  return current + fullTurns * 360 + delta;
}

// CSS 3D Cube Component
interface CubeDieProps {
  rotX: number;
  rotY: number;
  isRolling: boolean;
  dieNumber: 1 | 2;
}

function CubeDie({ rotX, rotY, isRolling, dieNumber }: CubeDieProps) {
  const cubeStyle: React.CSSProperties = {
    transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Toss & bounce wrapper (animates vertical toss independently from 3D rotation) */}
      <div className={isRolling ? (dieNumber === 1 ? 'animate-dice-toss-1' : 'animate-dice-toss-2') : ''}>
        {/* Fixed 64px 3D Scene */}
        <div className="dice-scene">
          <div className="dice-cube" style={cubeStyle}>
            {/* 6 Faces of the Cube with authentic directional lighting */}
            <div className="dice-face dice-face-1"><RenderPips count={1} /></div>
            <div className="dice-face dice-face-2"><RenderPips count={2} /></div>
            <div className="dice-face dice-face-3"><RenderPips count={3} /></div>
            <div className="dice-face dice-face-4"><RenderPips count={4} /></div>
            <div className="dice-face dice-face-5"><RenderPips count={5} /></div>
            <div className="dice-face dice-face-6"><RenderPips count={6} /></div>
          </div>
        </div>
      </div>

      {/* Dynamic Ground Shadow */}
      <div
        className={`w-14 h-3.5 rounded-full bg-black/45 mt-3 ${
          isRolling
            ? dieNumber === 1
              ? 'animate-dice-shadow-1'
              : 'animate-dice-shadow-2'
            : 'transition-all duration-300'
        }`}
      />
    </div>
  );
}

export function LuckyDiceGame({ onBackToGames }: LuckyDiceGameProps) {
  const [gameState, setGameState] = useState<'idle' | 'rolling' | 'finished'>('idle');
  const [engineState, setEngineState] = useState<LuckyDiceState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<LuckyDiceAction[]>([]);
  // Continuous cumulative rotation angles (only moves forward, never spins backward)
  const [dieRotations, setDieRotations] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>({
    x1: -24,
    y1: -114,
    x2: -24,
    y2: 114,
  });
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [isSpecialRoll, setIsSpecialRoll] = useState<boolean>(false);
  const [tableGlow, setTableGlow] = useState<boolean>(false);
  const [tableShake, setTableShake] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [animatedScore, setAnimatedScore] = useState<number>(0);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<LuckyDiceAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<LuckyDiceState | null>(null);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('lucky-dice');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Smooth count-up score animation
  useEffect(() => {
    const target = engineState ? engineState.score : 0;
    if (animatedScore === target) return;

    const diff = target - animatedScore;
    const step = Math.ceil(diff / 8);
    const timer = setTimeout(() => {
      setAnimatedScore((prev) => Math.min(target, prev + step));
    }, 40);

    return () => clearTimeout(timer);
  }, [animatedScore, engineState]);

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('lucky-dice');
      const gameSeed = session.seed;
      setSeed(gameSeed);
      const config = engine.createConfig(gameSeed);
      const initial = engine.init(config);

      setEngineState(initial);
      setActions([]);
      setDieRotations({
        x1: -24,
        y1: -24,
        x2: -24,
        y2: 24,
      });
      setLastFeedback(null);
      setIsSpecialRoll(false);
      setAnimatedScore(0);
      setTrialsRemaining(session.trialsRemaining);
      setGameState('idle');
      startTimeRef.current = getNow();
    } catch {
      setShowPaywall(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoll = () => {
    if (gameState === 'rolling') return;
    const current =
      engineState || engine.init(engine.createConfig(seed || `dice_${getNow()}`));
    if (current.rollsRemaining <= 0) return;

    // 1. Engine decides result FIRST
    const t = getElapsedMs(startTimeRef.current);
    const action: LuckyDiceAction = { type: 'ROLL', t };
    const nextState = engine.reduce(current, action);
    const lastResult = nextState.history[nextState.history.length - 1];
    const [die1, die2] = lastResult.dice;

    // 2. Compute exact target face rotations with 3D isometric tilt
    const rot1 = getFaceRotation(die1);
    const rot2 = getFaceRotation(die2);

    const targetX1 = rot1.x - 24;
    const targetY1 = rot1.y - 24;

    const targetX2 = rot2.x - 24;
    const targetY2 = rot2.y + 24;

    // Advance forward by multiple full revolutions
    const nextX1 = getNextCumulativeRotation(dieRotations.x1, targetX1, 3);
    const nextY1 = getNextCumulativeRotation(dieRotations.y1, targetY1, 4);

    const nextX2 = getNextCumulativeRotation(dieRotations.x2, targetX2, 4);
    const nextY2 = getNextCumulativeRotation(dieRotations.y2, targetY2, 3);

    // Apply cumulative forward rotations immediately — they never revert, eliminating second spin
    setDieRotations({ x1: nextX1, y1: nextY1, x2: nextX2, y2: nextY2 });
    setGameState('rolling');
    setLastFeedback(null);
    setIsSpecialRoll(false);

    // Audio rattle
    if (soundEnabled) {
      audioSynth.playClatter();
    }

    // Check if user prefers reduced motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const animationDuration = prefersReducedMotion ? 250 : 1150;

    // Settle animation timing
    setTimeout(() => {
      setEngineState(nextState);
      const nextActions = [...actionsRef.current, action];
      setActions(nextActions);

      const isSpecial = lastResult.isDouble || lastResult.isLuckySum;
      setIsSpecialRoll(isSpecial);

      // Camera shake and glow on landing
      if (!prefersReducedMotion) {
        setTableShake(true);
        setTimeout(() => setTableShake(false), 260);
      }
      setTableGlow(true);
      setTimeout(() => setTableGlow(false), 700);

      // Haptic feedback on mobile if supported
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(isSpecial ? [30, 40, 60] : [25, 20]);
        } catch {}
      }

      // Audio landing and chime
      if (soundEnabled) {
        audioSynth.playLanding(isSpecial);
      }

      // Feedback message
      const doubleBonusText = lastResult.isDouble ? ' • DOUBLES x2!' : '';
      const charmText = lastResult.charmEarned ? ` • ${lastResult.charmEarned}!` : '';
      setLastFeedback(
        `Rolled ${die1} & ${die2} (Sum: ${lastResult.sum}) +${lastResult.pointsEarned} pts${doubleBonusText}${charmText}`
      );

      // Check for round finish
      if (engine.isFinished(nextState)) {
        setTimeout(() => {
          finishGame(nextState, nextActions);
        }, 1500);
      } else {
        setGameState('idle');
      }
    }, animationDuration);
  };

  const finishGame = async (
    _finalState: LuckyDiceState,
    finalActions: LuckyDiceAction[]
  ) => {
    setGameState('finished');
    try {
      const res = await finishDemoSession(
        'lucky-dice',
        seedRef.current,
        finalActions
      );
      setFinishData(res);
      refreshStatus();
    } catch (err) {
      console.error('Failed to submit demo score:', err);
    }
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays();
    await refreshStatus();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[380px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  const rollsLeft = engineState ? engineState.rollsRemaining : 3;

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-2 space-y-3 select-none">
      {/* Header: Two clear counters & audio toggle */}
      <div className="flex items-center justify-between bg-purple-950/80 border border-purple-800/60 rounded-2xl px-4 py-2 text-xs shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            <span className="font-bold text-yellow-400">Free plays:</span>
            <span className="font-extrabold text-white">{trialsRemaining} left</span>
          </div>
          <span className="text-purple-700 font-bold">•</span>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-purple-200">Rolls:</span>
            <span className="font-extrabold text-white">{rollsLeft} / 3</span>
          </div>
        </div>

        {/* Audio Toggle (OFF by default) */}
        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          className={`p-1.5 rounded-lg border text-sm transition-colors ${
            soundEnabled
              ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40'
              : 'bg-purple-900/40 text-purple-400 border-purple-800/40 hover:text-white'
          }`}
        >
          {soundEnabled ? '🔊' : '🔇'}
        </button>
      </div>

      {/* Main Game Table: Purple Felt with Rounded Rim */}
      <div
        className={`relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#2A0F5C] via-[#3B1578] to-[#1E0B40] border-4 border-purple-700/80 p-5 shadow-[inset_0_4px_24px_rgba(0,0,0,0.6),0_10px_35px_rgba(42,15,92,0.45)] text-center transition-all ${
          tableShake ? 'animate-table-shake' : ''
        } ${tableGlow ? 'ring-4 ring-yellow-400/40 shadow-[0_0_35px_rgba(250,204,21,0.35)]' : ''}`}
      >
        {/* Soft Felt Radial Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.35)_0%,transparent_75%)]"
          aria-hidden="true"
        />

        {/* Sparkle Burst for Doubles / Lucky 7 or 11 */}
        {isSpecialRoll && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-30">
            <div className="animate-spark-burst text-3xl">
              ✨🌟🎉🌟✨
            </div>
          </div>
        )}

        {/* Top Info Header */}
        <div className="relative z-10 mb-2">
          <h1 className="text-2xl font-black font-heading text-white tracking-tight drop-shadow-sm">
            Lucky Dice
          </h1>
          <p className="text-[11px] text-purple-200/90 font-medium">
            Virtual non-cash collectibles only.
          </p>
        </div>

        {/* Score & Multiplier HUD */}
        <div className="relative z-10 bg-purple-950/70 border border-purple-700/50 rounded-2xl p-2.5 grid grid-cols-3 gap-2 text-xs mb-3">
          <div>
            <span className="text-[10px] uppercase font-bold text-purple-300 block">Score</span>
            <span className="text-xl font-black text-yellow-400 tabular-nums">
              {animatedScore}
            </span>
          </div>
          <div className="border-x border-purple-800/60">
            <span className="text-[10px] uppercase font-bold text-purple-300 block">Personal Best</span>
            <span className="text-lg font-extrabold text-white tabular-nums">
              {personalBest !== null ? personalBest : '—'}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-purple-300 block">Charms</span>
            <span className="text-lg font-extrabold text-yellow-400">
              {engineState ? engineState.charms.length : 0}
            </span>
          </div>
        </div>

        {/* Dice Arena: 3D CSS Cubes */}
        <div className="relative z-10 py-5 my-1 flex items-center justify-center gap-10 sm:gap-14 min-h-[140px]">
          <CubeDie
            rotX={dieRotations.x1}
            rotY={dieRotations.y1}
            isRolling={gameState === 'rolling'}
            dieNumber={1}
          />
          <CubeDie
            rotX={dieRotations.x2}
            rotY={dieRotations.y2}
            isRolling={gameState === 'rolling'}
            dieNumber={2}
          />
        </div>

        {/* Result Banner: Slides in after roll */}
        <div className="relative z-10 min-h-[30px] flex items-center justify-center mb-3">
          {lastFeedback ? (
            <div className="inline-flex items-center gap-1.5 bg-yellow-400 text-purple-950 font-black text-xs px-3.5 py-1.5 rounded-full shadow-md animate-in fade-in slide-in-from-bottom duration-200">
              <span>{lastFeedback}</span>
            </div>
          ) : (
            <span className="text-xs text-purple-300 font-medium">
              {gameState === 'rolling'
                ? 'Dice tumbling in 3D...'
                : engineState
                ? `Roll ${4 - rollsLeft} of 3`
                : 'Ready to roll!'}
            </span>
          )}
        </div>

        {/* Large Yellow CTA Button */}
        {gameState !== 'finished' && (
          <div className="relative z-10 space-y-2">
            <button
              type="button"
              onClick={gameState === 'idle' && !engineState ? handleStartGame : handleRoll}
              disabled={gameState === 'rolling'}
              className="w-full min-h-[52px] bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500 text-purple-950 font-black text-lg tracking-wider rounded-xl shadow-soft shadow-yellow-500/20 active:scale-[0.97] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span>
                {gameState === 'rolling'
                  ? 'ROLLING...'
                  : !engineState
                  ? 'START ROUND'
                  : 'ROLL DICE!'}
              </span>
            </button>
          </div>
        )}

        {/* Charms Tray */}
        {engineState && engineState.charms.length > 0 && (
          <div className="relative z-10 mt-3 pt-2 border-t border-purple-800/60">
            <span className="text-[10px] uppercase font-bold text-purple-300 block mb-1.5">
              Collected Lucky Charms:
            </span>
            <div className="flex flex-wrap justify-center gap-2">
              {engineState.charms.map((c, idx) => (
                <span
                  key={`charm-${idx}`}
                  className="text-xs bg-yellow-400/15 text-yellow-300 border border-yellow-400/30 px-2.5 py-1 rounded-full font-bold shadow-xs animate-in zoom-in duration-200"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Finished Result Card */}
      {gameState === 'finished' && engineState && (
        <div className="space-y-3">
          <ResultCard
            score={engineState.score}
            personalBest={personalBest ?? engineState.score}
            isNewPersonalBest={
              finishData?.isNewPersonalBest ??
              (personalBest !== null
                ? engineState.score > personalBest
                : true)
            }
            trialsRemaining={trialsRemaining}
            onPlayAgain={handleStartGame}
          />
        </div>
      )}

      {/* Back to games link */}
      <div className="text-center pt-1">
        {onBackToGames ? (
          <button
            type="button"
            onClick={onBackToGames}
            className="text-xs font-semibold text-purple-700 hover:text-purple-900 py-1"
          >
            ← Back to All Games
          </button>
        ) : (
          <Link
            href="/games"
            className="inline-block text-xs font-semibold text-purple-700 hover:text-purple-900 py-1"
          >
            ← Back to All Games
          </Link>
        )}
      </div>

      {/* Muted Demo Row: Small & Stays Visible */}
      <div className="flex items-center justify-center gap-3 pt-1 text-2xs text-slate-400 border-t border-purple-100/60">
        <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">
          Demo build
        </span>
        <button
          type="button"
          onClick={handleResetFreePlays}
          className="text-slate-500 hover:text-purple-900 underline underline-offset-2"
        >
          Reset Demo Free Plays
        </button>
      </div>

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Lucky Dice"
      />
    </div>
  );
}
