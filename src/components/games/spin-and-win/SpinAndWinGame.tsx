'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { SpinAndWinEngine, WHEEL_SLICES, WheelSlice } from '@engines/spin-and-win';
import {
  SpinAndWinAction,
  SpinAndWinState,
} from '@engines/spin-and-win/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { WheelSliceIcon } from './WheelSliceIcons';
import {
  calculateFinalSpinAngle,
} from './spin-wheel-math';

interface SpinAndWinGameProps {
  onBackToGames?: () => void;
}

const engine = new SpinAndWinEngine();

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

// Alternating 4-color brand palette around the 8 segments:
// purple-600, yellow-400, pink-500, sky-500, repeated
const SLICE_COLORS = [
  '#9333EA', // 0: Lucky Star (purple-600)
  '#FACC15', // 1: Booster (yellow-400)
  '#EC4899', // 2: Lightning (pink-500)
  '#0EA5E9', // 3: Gem (sky-500)
  '#9333EA', // 4: Clover (purple-600)
  '#FACC15', // 5: Crown (yellow-400)
  '#EC4899', // 6: Bullseye (pink-500)
  '#0EA5E9', // 7: Rocket (sky-500)
];

// Web Audio API Synthesizer (OFF by default on first load)
class WheelAudioSynthesizer {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTick() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
    } catch {}
  }

  playLanding() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Cheerful chime chord
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.14, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.32);
      });
    } catch {}
  }
}

const audioSynth = new WheelAudioSynthesizer();

export function SpinAndWinGame({ onBackToGames }: SpinAndWinGameProps) {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'spinning' | 'finished'>('idle');
  const [engineState, setEngineState] = useState<SpinAndWinState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<SpinAndWinAction[]>([]);
  const [rotationDegrees, setRotationDegrees] = useState<number>(0);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [winningSliceIdx, setWinningSliceIdx] = useState<number | null>(null);
  const [rewardCard, setRewardCard] = useState<WheelSlice | null>(null);
  const [showSparkles, setShowSparkles] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [animatedScore, setAnimatedScore] = useState<number>(0);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<SpinAndWinAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<SpinAndWinState | null>(null);
  const spinInProgressRef = useRef<boolean>(false);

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
      const status = await getDemoGameStatus('spin-and-win');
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
    const step = Math.max(1, Math.ceil(Math.abs(diff) / 10));
    const timer = setTimeout(() => {
      setAnimatedScore((prev) => {
        if (prev < target) return Math.min(target, prev + step);
        if (prev > target) return Math.max(target, prev - step);
        return target;
      });
    }, 25);

    return () => clearTimeout(timer);
  }, [animatedScore, engineState]);

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      const session = await startDemoSession('spin-and-win');
      setSeed(session.seed);
      const config = engine.createConfig(session.seed);
      const initial = engine.init(config);
      setEngineState(initial);
      setActions([]);
      setRotationDegrees(0);
      setIsTransitioning(false);
      setWinningSliceIdx(null);
      setRewardCard(null);
      setShowSparkles(false);
      setAnimatedScore(0);
      startTimeRef.current = Date.now();
      setGameState('playing');
      await refreshStatus();
    } catch (err) {
      console.error('Failed to start spin session:', err);
    }
  };

  const handleSpin = () => {
    // Ignore double taps while spinning or when finished
    if (spinInProgressRef.current) return;
    if (gameState !== 'playing' || !engineState) return;
    if (engineState.spinsRemaining <= 0) return;

    spinInProgressRef.current = true;
    setGameState('spinning');
    setWinningSliceIdx(null);
    setRewardCard(null);
    setShowSparkles(false);

    // Call engine FIRST to determine the winning slice
    const t = getElapsedMs(startTimeRef.current);
    const action: SpinAndWinAction = { type: 'SPIN', t };
    const nextState = engine.reduce(engineState, action);
    const nextActions = [...actions, action];
    const lastResult = nextState.history[nextState.history.length - 1];
    const targetSliceIndex = lastResult.sliceIndex;

    // Check if user prefers reduced motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Calculate exact final angle so targetSliceIndex is centered under the pointer (0 deg)
    const turns = prefersReducedMotion ? 1 : 6;
    const finalAngle = calculateFinalSpinAngle(rotationDegrees, targetSliceIndex, turns);

    // Start rotation transition
    setIsTransitioning(true);
    setRotationDegrees(finalAngle);

    // Peg ticking sound intervals while spinning
    if (soundEnabled && !prefersReducedMotion) {
      const totalDuration = 3400;
      const numTicks = 24;
      for (let i = 0; i < numTicks; i++) {
        // Exponential slowdown for realistic wheel decay
        const delay = Math.pow(i / numTicks, 2) * totalDuration;
        setTimeout(() => {
          if (spinInProgressRef.current) {
            audioSynth.playTick();
          }
        }, delay);
      }
    }

    const spinDuration = prefersReducedMotion ? 400 : 3500;

    // On spin landing
    setTimeout(() => {
      spinInProgressRef.current = false;
      setIsTransitioning(false);
      setWinningSliceIdx(targetSliceIndex);
      setRewardCard(lastResult.slice);
      setShowSparkles(true);

      if (soundEnabled) {
        audioSynth.playLanding();
      }

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 30, 60]);
      }

      setEngineState(nextState);
      setActions(nextActions);

      // Dismiss sparkles after 1s
      setTimeout(() => {
        setShowSparkles(false);
      }, 1000);

      // Check if session is complete (after 3rd spin)
      if (engine.isFinished(nextState)) {
        setTimeout(() => {
          finishGame(nextState, nextActions);
        }, 1800);
      } else {
        setGameState('playing');
      }
    }, spinDuration);
  };

  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    if (!engineState) return;
    const t = getElapsedMs(startTimeRef.current);
    const finishAction: SpinAndWinAction = { type: 'FINISH', t };
    const finalState = engine.reduce(engineState, finishAction);
    setEngineState(finalState);
    const finalActions = [...actions, finishAction];
    setActions(finalActions);
    finishGame(finalState, finalActions);
  };

  const finishGame = async (
    _finalState: SpinAndWinState,
    finalActions: SpinAndWinAction[]
  ) => {
    setGameState('finished');
    try {
      const res = await finishDemoSession(
        'spin-and-win',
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

  const spinsLeft = engineState ? engineState.spinsRemaining : 3;
  const isSpinning = gameState === 'spinning';

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-2 space-y-2.5 select-none">
      {/* HUD Header Bar: Points, Personal Best, Badges in One Row */}
      <div className="bg-purple-950/80 border border-purple-800/60 rounded-2xl p-2.5 grid grid-cols-3 gap-2 text-xs shadow-sm">
        <div className="text-left pl-1">
          <span className="text-[10px] uppercase font-bold text-purple-300 block tracking-wider">
            Points
          </span>
          <span className="text-xl font-black text-yellow-400 tabular-nums">
            {animatedScore}
          </span>
        </div>
        <div className="text-center border-x border-purple-800/60">
          <span className="text-[10px] uppercase font-bold text-purple-300 block tracking-wider">
            Personal Best
          </span>
          <span className="text-lg font-extrabold text-white tabular-nums">
            {personalBest !== null ? personalBest : '—'}
          </span>
        </div>
        <div className="text-right pr-1">
          <span className="text-[10px] uppercase font-bold text-purple-300 block tracking-wider">
            Badges
          </span>
          <span className="text-lg font-extrabold text-yellow-400">
            {engineState ? engineState.badgesCollected.length : 0}
          </span>
        </div>
      </div>

      {/* Counters & Sound Toggle Row: Free plays left & Spins left */}
      <div className="flex items-center justify-between bg-purple-950/60 border border-purple-800/40 rounded-xl px-3 py-1.5 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            <span className="font-semibold text-purple-300">Free plays:</span>
            <span className="font-extrabold text-yellow-400">{trialsRemaining} left</span>
          </div>
          <span className="text-purple-700 font-bold">•</span>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-purple-300">Spins:</span>
            <span className="font-extrabold text-white">
              {engineState ? `${engineState.spinsUsed} / 3` : '0 / 3'}
            </span>
          </div>
        </div>

        {/* Audio Toggle (OFF by default on first load) */}
        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          className={`p-1 rounded-lg border text-xs transition-colors ${
            soundEnabled
              ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40'
              : 'bg-purple-900/40 text-purple-400 border-purple-800/40 hover:text-white'
          }`}
        >
          {soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF'}
        </button>
      </div>

      {/* HOW TO PLAY PANEL: Shown before Start */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-purple-900 via-purple-950 to-purple-900 border-2 border-purple-700/80 rounded-3xl p-4 sm:p-5 shadow-xl text-center space-y-3.5">
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl">🎡</span>
            <h2 className="text-lg font-black font-heading text-white">
              How to Play Spin & Win
            </h2>
          </div>

          <div className="bg-purple-950/70 border border-purple-800/60 rounded-2xl p-3 text-left space-y-2 text-xs text-purple-200">
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>3 Free Plays:</strong> Start with 3 free plays available.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>3 Spins per Play:</strong> Each round gives you 3 wheel spins.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>Virtual Rewards Only:</strong> Collect virtual badges and non-cash points. Points never appear on skill game leaderboards.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>No Helpers:</strong> No boosts, extra spins, re-spins or hints.</span>
            </div>
          </div>

          <div className="text-[11px] text-purple-300 font-medium italic">
            Virtual non-cash collectibles only. Quitting counts as a play.
          </div>

          <button
            type="button"
            onClick={handleStartGame}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-purple-950 font-black text-base shadow-lg shadow-yellow-400/25 active:scale-[0.98] transition-all"
          >
            Start Round (3 Free Plays Available)
          </button>
        </div>
      )}

      {/* ACTIVE PLAYING / SPINNING WHEEL STAGE */}
      {(gameState === 'playing' || gameState === 'spinning') && (
        <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#2A0F5C] via-[#3B1578] to-[#1E0B40] border-4 border-purple-700/80 p-3 sm:p-4 shadow-[0_10px_35px_rgba(42,15,92,0.45)] text-center">
          {/* Soft Spotlight Glow behind Wheel */}
          <div
            className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(circle_at_50%_45%,rgba(250,204,21,0.22)_0%,rgba(168,85,247,0.3)_45%,transparent_75%)]"
            aria-hidden="true"
          />

          {/* Subtitle Warning */}
          <div className="relative z-10 mb-1">
            <p className="text-[11px] text-purple-200/90 font-medium">
              Virtual non-cash collectibles only
            </p>
          </div>

          {/* 300px Wheel Container (Flat 3D tilt-free style) */}
          <div className="relative w-[300px] h-[300px] mx-auto my-2 select-none">
            {/* Top Pointer: Flapper clearly outside the rim, about 28px wide */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <div
                className={`w-7 h-9 transition-transform origin-top ${
                  isSpinning ? 'animate-flapper-flick' : ''
                }`}
              >
                <svg viewBox="0 0 28 36" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)]">
                  {/* Flapper Body */}
                  <path
                    d="M 5 4 L 23 4 L 16 32 A 2.5 2.5 0 0 1 12 32 Z"
                    fill="#FACC15"
                    stroke="#3B0764"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {/* Flapper Top Pivot Pin */}
                  <circle cx="14" cy="6" r="4.5" fill="#3B0764" />
                  <circle cx="14" cy="6" r="2.5" fill="#FACC15" />
                  {/* Flapper Highlight */}
                  <path d="M 8 7 L 12 7 L 12.5 22 L 10 22 Z" fill="#FFFFFF" opacity="0.6" />
                </svg>
              </div>
            </div>

            {/* Sparkle Burst on Landing (CSS only) */}
            {showSparkles && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-40">
                <div className="animate-spark-burst text-3xl">
                  ✨🌟🎉🌟✨
                </div>
              </div>
            )}

            {/* Rotating Wheel Disc: Flat tilt-free with soft drop shadow */}
            <div
              className="w-full h-full rounded-full relative shadow-[0_12px_30px_rgba(0,0,0,0.5)]"
              style={{
                transform: `rotate(${rotationDegrees}deg)`,
                transition: isTransitioning
                  ? 'transform 3.5s cubic-bezier(0.12, 0.9, 0.22, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" className="w-full h-full overflow-visible">
                {/* 8 Slices */}
                {WHEEL_SLICES.map((slice, i) => {
                  const isWinning = winningSliceIdx === i;
                  const sliceColor = SLICE_COLORS[i];
                  const isYellowSegment = sliceColor === '#FACC15';

                  return (
                    <g
                      key={`slice-${i}`}
                      transform={`rotate(${i * 45} 150 150)`}
                      className={isWinning ? 'animate-pulse' : ''}
                      opacity={winningSliceIdx !== null && !isWinning ? 0.6 : 1}
                    >
                      {/* Wedge from -22.5 to +22.5 degrees */}
                      <path
                        d="M 150 150 L 95.66 18.81 A 142 142 0 0 1 204.34 18.81 Z"
                        fill={sliceColor}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />

                      {/* Custom SVG Icon (about 28% wheel radius, centered at 150, 48) */}
                      <g transform="translate(130, 28)">
                        <WheelSliceIcon index={i} size={40} />
                      </g>

                      {/* Main Points Label (+50) horizontal and bold */}
                      <text
                        x="150"
                        y="84"
                        fill={isYellowSegment ? '#3B0764' : '#FFFFFF'}
                        stroke={isYellowSegment ? 'none' : '#3B0764'}
                        strokeWidth={isYellowSegment ? 0 : 3}
                        style={{ paintOrder: 'stroke fill' }}
                        fontSize="14"
                        fontWeight="900"
                        textAnchor="middle"
                        fontFamily="var(--font-heading)"
                      >
                        +{slice.virtualPoints}
                      </text>

                      {/* Slice Display Name (Lucky Star) */}
                      <text
                        x="150"
                        y="97"
                        fill={isYellowSegment ? '#3B0764' : '#FFFFFF'}
                        stroke={isYellowSegment ? 'none' : '#3B0764'}
                        strokeWidth={isYellowSegment ? 0 : 2}
                        style={{ paintOrder: 'stroke fill' }}
                        fontSize="9.5"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        {slice.label}
                      </text>

                      {/* Small Metallic Peg at divider */}
                      <circle
                        cx="204.34"
                        cy="18.81"
                        r="3.2"
                        fill="#E2E8F0"
                        stroke="#3B0764"
                        strokeWidth="1.2"
                      />
                    </g>
                  );
                })}

                {/* 16 Chasing Light Bulbs around Outer Rim */}
                {Array.from({ length: 16 }).map((_, bulbIdx) => {
                  const angle = bulbIdx * (360 / 16) * (Math.PI / 180);
                  const bx = 150 + 144 * Math.cos(angle);
                  const by = 150 + 144 * Math.sin(angle);
                  return (
                    <circle
                      key={`bulb-${bulbIdx}`}
                      cx={bx}
                      cy={by}
                      r="3.2"
                      fill="#FACC15"
                      stroke="#78350F"
                      strokeWidth="0.8"
                      className={isSpinning ? 'animate-bulb-fast' : 'animate-bulb-slow'}
                      style={{ animationDelay: `${bulbIdx * 70}ms` }}
                    />
                  );
                })}

                {/* Thick Gold Outer Rim (no dark center hole) */}
                <circle
                  cx="150"
                  cy="150"
                  r="146"
                  fill="none"
                  stroke="#EAB308"
                  strokeWidth="5"
                />
              </svg>
            </div>

            {/* EXACT WHEEL CENTRE: Glossy Yellow SPIN Hub Button (76px) */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || spinsLeft <= 0}
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-[76px] h-[76px] rounded-full font-black text-purple-950 font-heading text-base tracking-wider flex items-center justify-center transition-all ${
                isSpinning
                  ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 opacity-90 cursor-not-allowed scale-95 shadow-inner'
                  : spinsLeft <= 0
                  ? 'bg-gradient-to-b from-purple-200 to-purple-300 text-purple-950 cursor-default opacity-85'
                  : 'bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 hover:from-yellow-200 hover:to-yellow-400 active:scale-95 shadow-[0_4px_14px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(255,255,255,0.8)]'
              } border-4 border-yellow-100 ring-4 ring-purple-950/70`}
              aria-label={isSpinning ? 'Spinning wheel...' : spinsLeft <= 0 ? 'All spins complete' : 'Spin wheel'}
            >
              <span className="leading-tight drop-shadow-xs font-black">
                {isSpinning ? '...' : spinsLeft <= 0 ? 'DONE' : 'SPIN'}
              </span>
            </button>
          </div>

          {/* Reward Pop-up Card on Landing */}
          {rewardCard && (
            <div className="relative z-20 my-2 bg-purple-950/90 border-2 border-yellow-400/80 rounded-2xl p-2.5 max-w-[260px] mx-auto shadow-xl animate-fade-in">
              <div className="flex items-center justify-center gap-3">
                <WheelSliceIcon index={rewardCard.index} size={34} />
                <div className="text-left">
                  <div className="text-xs font-extrabold text-white">
                    {rewardCard.label}
                  </div>
                  <div className="text-sm font-black text-yellow-400">
                    +{rewardCard.virtualPoints} pts
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Collected Badges Tray */}
          <div className="relative z-10 bg-purple-950/70 border border-purple-800/60 rounded-2xl p-2 mt-2">
            <span className="text-[10px] text-purple-300 uppercase font-bold block mb-1 text-left pl-1">
              Collected Badges
            </span>
            <div className="flex items-center justify-center gap-2 min-h-[36px]">
              {engineState && engineState.badgesCollected.length > 0 ? (
                engineState.badgesCollected.map((b, idx) => (
                  <span
                    key={`b-${idx}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-yellow-400/20 border border-yellow-400/50 text-base animate-badge-pop"
                    title={`Badge ${idx + 1}`}
                  >
                    {b}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-purple-400 font-medium italic">
                  Spin to collect virtual badges
                </span>
              )}
            </div>
          </div>

          {/* Quit Round Action */}
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowQuitModal(true)}
              className="text-[11px] text-rose-400 hover:text-rose-300 underline font-medium transition-colors"
            >
              Quit Round
            </button>
          </div>
        </div>
      )}

      {/* FINISHED STATE: ResultCard */}
      {gameState === 'finished' && engineState && (
        <div className="space-y-4">
          <ResultCard
            score={engineState.score}
            personalBest={personalBest ?? engineState.score}
            isNewPersonalBest={
              finishData?.isNewPersonalBest ??
              (personalBest !== null ? engineState.score > personalBest : true)
            }
            trialsRemaining={trialsRemaining}
            onPlayAgain={handleStartGame}
          />
        </div>
      )}

      {/* Small Muted Footer: Demo build & Reset Demo Free Plays */}
      <div className="flex items-center justify-between text-[11px] text-purple-400 px-1 pt-1 border-t border-purple-800/30">
        <span className="font-semibold">Demo build</span>
        <button
          onClick={handleResetFreePlays}
          className="text-yellow-400 hover:text-yellow-300 underline font-semibold transition-colors"
        >
          Reset Demo Free Plays
        </button>
      </div>

      {/* Back to Games link */}
      <div className="text-center pt-0.5">
        {onBackToGames ? (
          <button
            onClick={onBackToGames}
            className="text-xs font-semibold text-purple-400 hover:text-white transition-colors"
          >
            ← Back to Games
          </button>
        ) : (
          <Link
            href="/games"
            className="text-xs font-semibold text-purple-400 hover:text-white transition-colors"
          >
            ← Back to All Games
          </Link>
        )}
      </div>

      {/* QUIT CONFIRMATION MODAL: Quitting counts as a play */}
      {showQuitModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-purple-950 border-2 border-purple-700 rounded-3xl p-5 max-w-xs w-full text-center space-y-4 shadow-2xl">
            <div className="text-3xl">⚠️</div>
            <h3 className="text-base font-black text-white">Quit this round?</h3>
            <p className="text-xs text-purple-200">
              It still counts as a play. Your remaining spins will be forfeited.
            </p>
            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowQuitModal(false)}
                className="flex-1 py-2 rounded-xl bg-purple-800 hover:bg-purple-700 text-white font-bold text-xs transition-colors"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={handleConfirmQuit}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors"
              >
                Yes, Quit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Spin & Win"
      />
    </div>
  );
}
