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
import { soundManager } from '@/lib/audio/SoundManager';
import { spinAndWinAudio } from './SpinAndWinAudio';
import { ParticleBurst } from '@/components/effects/ParticleBurst';
import { WheelSliceIcon } from './WheelSliceIcons';
import {
  calculateFinalSpinAngle,
  getSliceCenterAngle,
  getSpinAngleAtTime,
  SLICE_ANGLE,
} from './spin-wheel-math';
import { vibrate } from '@/lib/haptics';
import { deviceTierManager } from '@/lib/perf/deviceTier';

interface SpinAndWinGameProps {
  onBackToGames?: () => void;
}

const engine = new SpinAndWinEngine();

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

// Brand palette alternating around the wheel so no neighbours match:
// purple-600, yellow-400, pink-500, sky-500
export const SLICE_COLORS = [
  '#9333EA', // 0: Lucky Star (purple-600)
  '#FACC15', // 1: Booster (yellow-400)
  '#EC4899', // 2: Lightning (pink-500)
  '#0EA5E9', // 3: Gem (sky-500)
  '#9333EA', // 4: Clover (purple-600)
  '#FACC15', // 5: Crown (yellow-400)
  '#EC4899', // 6: Bullseye (pink-500)
  '#0EA5E9', // 7: Rocket (sky-500)
];

export function SpinAndWinGame({ onBackToGames }: SpinAndWinGameProps) {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'spinning' | 'finished'>('idle');
  const [engineState, setEngineState] = useState<SpinAndWinState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<SpinAndWinAction[]>([]);
  const [rotationDegrees, setRotationDegrees] = useState<number>(0);
  const [flapperAngle, setFlapperAngle] = useState<number>(0);
  const [winningSliceIdx, setWinningSliceIdx] = useState<number | null>(null);
  const [rewardCard, setRewardCard] = useState<WheelSlice | null>(null);
  const [showSparkles, setShowSparkles] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => !soundManager.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => !soundManager.isMusicMuted());
  const [animatedScore, setAnimatedScore] = useState<number>(0);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isLowTier = deviceTierManager.getTier() === 'low';

  // Accessibility & reduced motion
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<SpinAndWinAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<SpinAndWinState | null>(null);
  const spinInProgressRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const sfxEnabledRef = useRef<boolean>(!soundManager.isMuted());
  const musicEnabledRef = useRef<boolean>(!soundManager.isMusicMuted());

  useEffect(() => {
    sfxEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  // Reduced motion media listener
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  // Listen for global audio mute events
  useEffect(() => {
    const handleSfxMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = custom.detail ? !custom.detail.muted : !soundManager.isMuted();
      setSoundEnabled(enabled);
      sfxEnabledRef.current = enabled;
    };
    const handleMusicMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = custom.detail ? !custom.detail.muted : !soundManager.isMusicMuted();
      setMusicEnabled(enabled);
      musicEnabledRef.current = enabled;
      if (!enabled) {
        spinAndWinAudio.stopMusic();
      } else if (gameState === 'playing' || gameState === 'spinning') {
        void spinAndWinAudio.startMusic(true);
      }
    };

    window.addEventListener('ssw:sound-mute-change', handleSfxMute);
    window.addEventListener('ssw:music-mute-change', handleMusicMute);
    return () => {
      window.removeEventListener('ssw:sound-mute-change', handleSfxMute);
      window.removeEventListener('ssw:music-mute-change', handleMusicMute);
    };
  }, [gameState]);

  // Clean up animation and audio on component unmount only
  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      spinAndWinAudio.stopMusic();
    };
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('spin-and-win');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } catch (err) {
      console.error('Failed to load demo status:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    getDemoGameStatus('spin-and-win')
      .then((status) => {
        if (!mounted) return;
        setTrialsRemaining(status.trialsRemaining);
        setPersonalBest(status.personalBest);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load demo status:', err);
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Score rolling animation
  useEffect(() => {
    if (!engineState) return;
    const target = engineState.score;
    if (animatedScore === target) return;

    const diff = target - animatedScore;
    const step = Math.max(1, Math.round(diff / 10));
    const timer = setTimeout(() => {
      setAnimatedScore((prev) => {
        const next = prev + step;
        return next >= target ? target : next;
      });
    }, 40);

    return () => clearTimeout(timer);
  }, [engineState, animatedScore]);

  // Sound & Music Toggles with audio feedback and sync
  const handleToggleSound = async () => {
    await soundManager.initContext();
    const next = !soundEnabled;
    setSoundEnabled(next);
    sfxEnabledRef.current = next;
    soundManager.setMuted(!next);
    if (next) {
      spinAndWinAudio.playUiTap(true);
    }
  };

  const handleToggleMusic = async () => {
    await soundManager.initContext();
    const next = !musicEnabled;
    setMusicEnabled(next);
    musicEnabledRef.current = next;
    soundManager.setMusicMuted(!next);
    if (soundEnabled) {
      spinAndWinAudio.playUiTap(true);
    }
    if (next) {
      void spinAndWinAudio.startMusic(true);
    } else {
      spinAndWinAudio.stopMusic();
    }
  };

  // Start round
  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      await soundManager.initContext();
      const session = await startDemoSession('spin-and-win');
      setSeed(session.seed);
      setTrialsRemaining(session.trialsRemaining);

      const config = engine.createConfig(session.seed);
      const initial = engine.init(config);
      setEngineState(initial);
      setActions([]);
      setRotationDegrees(0);
      setWinningSliceIdx(null);
      setRewardCard(null);
      setShowSparkles(false);
      setFinishData(null);
      startTimeRef.current = Date.now();
      setGameState('playing');

      if (musicEnabledRef.current) {
        void spinAndWinAudio.startMusic(true);
      }
    } catch (err) {
      console.error('Failed to start demo session:', err);
      setShowPaywall(true);
    }
  };

  // Perform spin with 60fps requestAnimationFrame physics
  const handleSpin = async () => {
    if (spinInProgressRef.current || !engineState || gameState === 'spinning') return;
    if (engineState.spinsRemaining <= 0) return;

    await soundManager.initContext();
    spinInProgressRef.current = true;
    setGameState('spinning');
    setRewardCard(null);
    setWinningSliceIdx(null);
    vibrate('tap');

    const elapsed = getElapsedMs(startTimeRef.current);
    const spinAction: SpinAndWinAction = { type: 'SPIN', t: elapsed };
    const nextState = engine.reduce(engineState, spinAction);
    const nextActions = [...actions, spinAction];

    const lastResult = nextState.history[nextState.history.length - 1];
    const targetSliceIndex = lastResult.sliceIndex;

    // PRD: 5 to 8 full turns (default 6), ending with slice center exactly under pointer
    const fullTurns = 6;
    const currentRot = rotationDegrees;
    const finalRot = calculateFinalSpinAngle(currentRot, targetSliceIndex, fullTurns);

    // Audio: Wind-up sound
    spinAndWinAudio.playWindUp(sfxEnabledRef.current);
    spinAndWinAudio.duckMusic(4000);

    if (reducedMotion) {
      // Immediate resolution for reduced motion accessibility
      setRotationDegrees(finalRot);
      spinInProgressRef.current = false;
      finalizeSpin(targetSliceIndex, lastResult.slice, nextState, nextActions);
      return;
    }

    // 60fps smooth physics loop
    const totalDurationMs = 3800;
    const windupMs = 300;
    let startAnimTime: number | null = null;
    let prevPegCrossing = Math.floor(currentRot / SLICE_ANGLE);

    const animateWheel = (now: number) => {
      if (startAnimTime === null) {
        startAnimTime = now;
      }
      const tMs = now - startAnimTime;

      if (tMs >= totalDurationMs) {
        setRotationDegrees(finalRot);
        setFlapperAngle(0);
        spinInProgressRef.current = false;
        finalizeSpin(targetSliceIndex, lastResult.slice, nextState, nextActions);
        return;
      }

      const angle = getSpinAngleAtTime(tMs, currentRot, finalRot, totalDurationMs, windupMs, 14);
      setRotationDegrees(angle);

      // Check peg crossing for flapper tick
      if (tMs >= windupMs) {
        const currentPegCrossing = Math.floor(angle / SLICE_ANGLE);
        if (currentPegCrossing > prevPegCrossing) {
          prevPegCrossing = currentPegCrossing;
          const speedRatio = Math.max(0.2, 1 - (tMs - windupMs) / (totalDurationMs - windupMs));
          spinAndWinAudio.playPegTick(sfxEnabledRef.current, speedRatio);

          // Flick flapper
          setFlapperAngle(-18);
          setTimeout(() => setFlapperAngle(0), 45);
        }
      }

      animFrameRef.current = requestAnimationFrame(animateWheel);
    };

    animFrameRef.current = requestAnimationFrame(animateWheel);
  };

  // Finalize spin landing and reveal rewards
  const finalizeSpin = (
    winningIndex: number,
    slice: WheelSlice,
    nextState: SpinAndWinState,
    nextActions: SpinAndWinAction[]
  ) => {
    setWinningSliceIdx(winningIndex);
    setRewardCard(slice);
    setShowSparkles(true);

    // Audio: Landing click + resonant bell
    spinAndWinAudio.playLanding(sfxEnabledRef.current);
    vibrate('success');

    // Trigger reward sound
    setTimeout(() => {
      if (slice.virtualPoints > 0) {
        spinAndWinAudio.playRewardPoints(slice.virtualPoints, sfxEnabledRef.current);
      }
      spinAndWinAudio.playRewardBadge(sfxEnabledRef.current);
    }, 250);

    setEngineState(nextState);
    setActions(nextActions);

    setTimeout(() => {
      setShowSparkles(false);
    }, 1200);

    const isComplete = engine.isFinished(nextState);
    if (isComplete) {
      setTimeout(() => {
        spinAndWinAudio.playDone(sfxEnabledRef.current);
      }, 700);

      setTimeout(() => {
        finishGame(nextState, nextActions);
      }, 2200);
    } else {
      setGameState('playing');
    }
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
    spinAndWinAudio.stopMusic();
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
    <div className="w-full max-w-[420px] mx-auto px-2 sm:px-4 py-2 space-y-3 select-none flex flex-col items-center">
      {/* ── ROW 1: Points, Personal Best, Badges ── */}
      <div className="w-full bg-purple-950/85 border border-purple-800/70 rounded-2xl p-2.5 grid grid-cols-3 gap-2 text-xs shadow-md">
        <div className="text-left pl-2">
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
        <div className="text-right pr-2">
          <span className="text-[10px] uppercase font-bold text-purple-300 block tracking-wider">
            Badges
          </span>
          <span className="text-lg font-extrabold text-yellow-400">
            {engineState ? engineState.badgesCollected.length : 0}
          </span>
        </div>
      </div>

      {/* ── ROW 2: Counters "Free plays: X left" and "Spins: X / 3" + Audio Controls ── */}
      <div className="w-full flex items-center justify-between bg-purple-950/70 border border-purple-800/50 rounded-xl px-3 py-1.5 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          <span className="font-semibold text-purple-200">Free plays:</span>
          <span className="font-extrabold text-yellow-400">{trialsRemaining} left</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-purple-200">Spins:</span>
          <span className="font-extrabold text-white">
            {engineState ? `${engineState.spinsUsed} / ${engineState.config.totalSpins}` : '0 / 3'}
          </span>
        </div>
        <div className="flex items-center gap-1 border-l border-purple-800/60 pl-2">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
              soundEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/60 text-purple-400 border-purple-800/50 hover:text-white'
            }`}
          >
            {soundEnabled ? '🔊 ON' : '🔇 OFF'}
          </button>
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={musicEnabled ? 'Mute music' : 'Enable music'}
            title={musicEnabled ? 'Mute music' : 'Enable music'}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
              musicEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/60 text-purple-400 border-purple-800/50 hover:text-white'
            }`}
          >
            🎵 {musicEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* ── HOW TO PLAY PANEL: Shown before Start ── */}
      {gameState === 'idle' && (
        <div className="w-full bg-gradient-to-b from-[#2A084E] via-[#200540] to-[#140228] border-2 border-purple-600/70 rounded-3xl p-5 shadow-2xl text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-yellow-400 via-amber-400 to-purple-600 p-1 shadow-lg flex items-center justify-center">
            <div className="w-full h-full rounded-2xl bg-purple-950 flex items-center justify-center border border-yellow-400/50">
              <span className="text-3xl">🎡</span>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-black font-heading text-white">
              How to Play Spin & Win
            </h2>
            <p className="text-xs text-purple-200 mt-1">
              Virtual non-cash collectibles only
            </p>
          </div>

          <div className="bg-purple-950/80 border border-purple-800/70 rounded-2xl p-3.5 text-left space-y-2.5 text-xs text-purple-200">
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>3 Free Plays:</strong> 3 free plays available.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>3 Spins per Play:</strong> Spin the prize wheel to collect virtual badges and points.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>Virtual Rewards Only:</strong> Virtual non-cash collectibles only. Points and badges never appear on skill-game leaderboards or personal bests and never count toward any championship.</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-yellow-400 font-bold">•</span>
              <span><strong>No Boosts:</strong> No extra spins, re-spins or boosts.</span>
            </div>
          </div>

          <div className="text-[11px] text-purple-300 font-medium italic">
            Quitting counts as a play, so confirm if leaving early.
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

      {/* ── ACTIVE PLAYING / SPINNING WHEEL STAGE ── */}
      {(gameState === 'playing' || gameState === 'spinning') && (
        <div className="w-full relative overflow-hidden rounded-[28px] bg-gradient-to-b from-[#2A0F5C] via-[#381270] to-[#1A0A38] border-4 border-purple-700/80 p-3 sm:p-5 shadow-[0_12px_40px_rgba(42,15,92,0.5)] text-center flex flex-col items-center">
          {/* Spotlight Glow behind the Wheel (static on low tier) */}
          <div
            className={`absolute inset-0 pointer-events-none ${
              isLowTier ? 'opacity-30' : 'opacity-45 animate-pulse'
            } bg-[radial-gradient(circle_at_50%_45%,rgba(250,204,21,0.25)_0%,rgba(168,85,247,0.35)_45%,transparent_75%)]`}
            aria-hidden="true"
          />

          <div className="relative z-10 mb-2">
            <span className="text-[11px] text-purple-200/90 font-medium block">
              Virtual non-cash collectibles only
            </span>
          </div>

          {/* ── WHEEL STAGE CONTAINER: 300px min, scales on larger screens ── */}
          <div className="relative w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] my-1 select-none flex items-center justify-center">
            {/* 1. TOP POINTER: Glossy Flapper (~28px wide) overlapping rim */}
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 z-40 w-7 h-10 pointer-events-none"
              style={{
                transformOrigin: 'top center',
                transform: `rotate(${flapperAngle}deg)`,
                transition: 'transform 60ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              <svg viewBox="0 0 28 38" className="w-full h-full drop-shadow-[0_4px_6px_rgba(0,0,0,0.7)]">
                {/* Flapper Blade pointing down onto rim */}
                <path
                  d="M 4 4 L 24 4 L 16 34 A 2.5 2.5 0 0 1 12 34 Z"
                  fill="#FACC15"
                  stroke="#3B0764"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* Metallic pivot collar */}
                <circle cx="14" cy="7" r="5" fill="#3B0764" />
                <circle cx="14" cy="7" r="3" fill="#FACC15" />
                {/* Specular highlight stripe */}
                <path d="M 8 7 L 12 7 L 13 24 L 10 24 Z" fill="#FFFFFF" opacity="0.65" />
              </svg>
            </div>

            {/* Sparkle Burst on Landing */}
            {showSparkles && (
              <ParticleBurst
                active={showSparkles}
                color="#FACC15"
                x={50}
                y={50}
              />
            )}

            {/* 2. ROTATING WHEEL DISC: Front-facing with strong 3D depth cues */}
            <div
              className="w-full h-full rounded-full relative shadow-[0_16px_36px_rgba(0,0,0,0.6)]"
              style={{
                transform: `rotate(${rotationDegrees}deg)`,
                transformOrigin: 'center center',
                willChange: 'transform',
              }}
            >
              <svg viewBox="0 0 300 300" className="w-full h-full overflow-visible">
                <defs>
                  {/* Extruded rim bevel gradient */}
                  <linearGradient id="rimMetallic" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="45%" stopColor="#EAB308" />
                    <stop offset="85%" stopColor="#CA8A04" />
                    <stop offset="100%" stopColor="#854D0E" />
                  </linearGradient>

                  {/* Specular highlight sweep */}
                  <linearGradient id="faceSweep" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
                    <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* 8 Segments */}
                {WHEEL_SLICES.map((slice, i) => {
                  const isWinning = winningSliceIdx === i;
                  const sliceColor = SLICE_COLORS[i];
                  const isYellowSegment = sliceColor === '#FACC15';
                  // Slice center is at i * 45 + 22.5 deg
                  const centerAngle = getSliceCenterAngle(i);

                  return (
                    <g
                      key={`slice-${i}`}
                      transform={`rotate(${centerAngle} 150 150)`}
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

                      {/* Custom SVG Icon (about 28% of wheel radius: 42px) */}
                      <g transform="translate(129, 26)">
                        <WheelSliceIcon index={i} size={42} />
                      </g>

                      {/* Main Points Label (+50) horizontal and bold >= 12px */}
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

                      {/* Segment Display Name (Lucky Star, Crown, etc.) */}
                      <text
                        x="150"
                        y="98"
                        fill={isYellowSegment ? '#3B0764' : '#FFFFFF'}
                        stroke={isYellowSegment ? 'none' : '#3B0764'}
                        strokeWidth={isYellowSegment ? 0 : 2}
                        style={{ paintOrder: 'stroke fill' }}
                        fontSize="11"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        {slice.label}
                      </text>

                      {/* Metallic Divider Peg at divider (+22.5 deg boundary) */}
                      <circle
                        cx="204.34"
                        cy="18.81"
                        r="3.5"
                        fill="#F1F5F9"
                        stroke="#3B0764"
                        strokeWidth="1.4"
                      />
                      <circle
                        cx="203.4"
                        cy="17.9"
                        r="1.1"
                        fill="#FFFFFF"
                      />
                    </g>
                  );
                })}

                {/* 16 Chasing Yellow Rim Bulbs */}
                {Array.from({ length: 16 }).map((_, bulbIdx) => {
                  const angle = bulbIdx * (360 / 16) * (Math.PI / 180);
                  const bx = 150 + 144 * Math.cos(angle);
                  const by = 150 + 144 * Math.sin(angle);
                  return (
                    <circle
                      key={`bulb-${bulbIdx}`}
                      cx={bx}
                      cy={by}
                      r="3.4"
                      fill="#FACC15"
                      stroke="#78350F"
                      strokeWidth="0.9"
                      className={isSpinning ? 'animate-bulb-fast' : 'animate-bulb-slow'}
                      style={{ animationDelay: `${bulbIdx * 70}ms` }}
                    />
                  );
                })}

                {/* Specular Highlight Sweep across top hemisphere */}
                <path
                  d="M 12 150 A 138 138 0 0 1 288 150 A 144 100 0 0 0 12 150 Z"
                  fill="url(#faceSweep)"
                  pointerEvents="none"
                />

                {/* Thick Extruded Metallic Rim with visible thickness edge */}
                <circle
                  cx="150"
                  cy="150"
                  r="147"
                  fill="none"
                  stroke="url(#rimMetallic)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle
                  cx="150"
                  cy="150"
                  r="143"
                  fill="none"
                  stroke="#78350F"
                  strokeWidth="1"
                  opacity="0.4"
                />
              </svg>
            </div>

            {/* 3. EXACT WHEEL CENTRE: Glossy Yellow 76px Hub Button (No dark hole) */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || spinsLeft <= 0}
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-[76px] h-[76px] rounded-full font-black text-purple-950 font-heading text-base tracking-wider flex items-center justify-center transition-all ${
                isSpinning
                  ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 opacity-90 cursor-not-allowed scale-95 shadow-inner'
                  : spinsLeft <= 0
                  ? 'bg-gradient-to-b from-purple-200 to-purple-300 text-purple-950 cursor-default opacity-85'
                  : 'bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 hover:from-yellow-200 hover:to-yellow-400 active:scale-95 shadow-[0_6px_18px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,255,255,0.85)]'
              } border-4 border-yellow-100 ring-4 ring-purple-950/80`}
              aria-label={isSpinning ? 'Spinning wheel...' : spinsLeft <= 0 ? 'All spins complete' : 'Spin wheel'}
            >
              <span className="leading-tight drop-shadow-xs font-black">
                {isSpinning ? '...' : spinsLeft <= 0 ? 'DONE' : 'SPIN'}
              </span>
            </button>
          </div>

          {/* 4. REWARD POPUP CARD */}
          {rewardCard && (
            <div className="w-full max-w-[280px] mx-auto mt-2 p-2.5 rounded-2xl bg-gradient-to-b from-purple-950 to-purple-900 border-2 border-yellow-400/80 text-white shadow-xl animate-scale-up">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xl">{rewardCard.badge}</span>
                <span className="font-heading font-black text-sm text-yellow-300">
                  {rewardCard.label}
                </span>
                <span className="text-xs font-bold text-white bg-purple-800/80 px-2 py-0.5 rounded-full border border-purple-600">
                  +{rewardCard.virtualPoints} pts
                </span>
              </div>
            </div>
          )}

          {/* 5. COLLECTED BADGES TRAY */}
          <div className="w-full mt-3 pt-2 border-t border-purple-800/50">
            <span className="text-[10px] text-purple-300 uppercase font-bold block mb-1 text-left pl-1">
              Collected Badges
            </span>
            <div className="flex items-center justify-center gap-2 min-h-[38px]">
              {engineState && engineState.badgesCollected.length > 0 ? (
                engineState.badgesCollected.map((b, idx) => (
                  <span
                    key={`badge-${idx}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-yellow-400/20 border-2 border-yellow-400/60 text-lg shadow-sm animate-badge-pop"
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

          {/* Quit Action */}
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

      {/* ── FINISHED STATE: ResultCard ── */}
      {gameState === 'finished' && engineState && (
        <div className="w-full space-y-4">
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

      {/* ── SMALL MUTED ROW: Demo build tag, Reset Demo Free Plays, Sound & Music toggles ── */}
      <div className="w-full flex items-center justify-between text-[11px] text-purple-400 px-2 py-1.5 rounded-xl bg-purple-950/60 border border-purple-800/40">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-900/80 text-purple-300 border border-purple-800">
            Demo build
          </span>
          <button
            type="button"
            onClick={handleResetFreePlays}
            className="text-yellow-400 hover:text-yellow-300 underline font-semibold transition-colors"
          >
            Reset Demo Free Plays
          </button>
        </div>

        {/* Sound & Music Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSound}
            title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
              soundEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/40 text-purple-400 border-purple-800/50 hover:text-white'
            }`}
          >
            {soundEnabled ? '🔊 Sound' : '🔇 Sound'}
          </button>
          <button
            type="button"
            onClick={handleToggleMusic}
            title={musicEnabled ? 'Mute Music' : 'Enable Music'}
            aria-label={musicEnabled ? 'Mute Music' : 'Enable Music'}
            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
              musicEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/40 text-purple-400 border-purple-800/50 hover:text-white'
            }`}
          >
            {musicEnabled ? '🎵 Music' : '🔇 Music'}
          </button>
        </div>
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
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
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
