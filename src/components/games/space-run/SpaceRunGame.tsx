'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { SpaceRunEngine } from '@engines/space-run';
import {
  CourseObstacle,
  CourseToken,
  LaneIndex,
  SpaceRunAction,
  SpaceRunState,
} from '@engines/space-run/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import {
  calculatePerspectiveScale,
  calculatePerspectiveY,
  calculatePerspectiveX,
  isNearMiss,
  calculateStarStretch,
  COURSE_DURATION_MS,
  TRAVEL_TIME_MS,
} from './space-run-math';
import {
  ShipGraphic,
  AsteroidGraphic,
  LaserBarrierGraphic,
  EnergyTokenGraphic,
  HorizonBackdrop,
} from './SpaceRunArtwork';
import { spaceAudio } from './SpaceRunAudio';

interface SpaceRunGameProps {
  onBackToGames?: () => void;
}

const engine = new SpaceRunEngine();

export function SpaceRunGame({ onBackToGames }: SpaceRunGameProps) {
  // Game lifecycle
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'crashing' | 'winning' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<SpaceRunState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<SpaceRunAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(60);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [showConfirmQuit, setShowConfirmQuit] = useState<boolean>(false);

  // Render & Animation states
  const [currentLane, setCurrentLane] = useState<LaneIndex>(1);
  const [visibleObstacles, setVisibleObstacles] = useState<
    { obstacle: CourseObstacle; progress: number }[]
  >([]);
  const [visibleTokens, setVisibleTokens] = useState<
    { token: CourseToken; progress: number }[]
  >([]);
  const [nearMissActive, setNearMissActive] = useState<boolean>(false);
  const [floatingPointDeltas, setFloatingPointDeltas] = useState<
    { id: string; text: string; x: number; y: number }[]
  >([]);
  const [scoreTickPulse, setScoreTickPulse] = useState<boolean>(false);
  const [screenFlash, setScreenFlash] = useState<boolean>(false);

  // Refs for high-frequency game loop
  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const isFinishedRef = useRef<boolean>(false);
  const currentLaneRef = useRef<LaneIndex>(1);
  const actionsRef = useRef<SpaceRunAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<SpaceRunState | null>(null);
  const soundEnabledRef = useRef<boolean>(false);
  const lastSecondTickedRef = useRef<number>(0);
  const triggeredNearMissesRef = useRef<Set<number>>(new Set());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    currentLaneRef.current = currentLane;
  }, [currentLane]);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('space-run');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Clean-up animation frame on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      spaceAudio.stopEngineHum();
    };
  }, []);

  // Submit finish session
  const submitFinish = useCallback(
    async (finalActions: SpaceRunAction[], currentSeed: string) => {
      isFinishedRef.current = true;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      spaceAudio.stopEngineHum();

      try {
        const finishRes = await finishDemoSession('space-run', currentSeed, finalActions);
        setFinishData(finishRes);
        setGameState('finished');
        setTrialsRemaining(finishRes.trialsRemaining);
        setPersonalBest(finishRes.personalBest);
      } catch (err) {
        console.error('Failed to submit space-run demo:', err);
      }
    },
    []
  );

  // Trigger floating text banner
  const triggerFloatingDelta = useCallback((text: string, x: number, y: number) => {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingPointDeltas((prev) => [...prev, { id, text, x, y }]);
    setTimeout(() => {
      setFloatingPointDeltas((prev) => prev.filter((item) => item.id !== id));
    }, 850);
  }, []);

  // Player Lane Steering (Immediate synchronous ref update + GPU glide)
  const moveToLane = useCallback(
    (newLane: LaneIndex) => {
      if (
        gameState !== 'playing' ||
        isFinishedRef.current ||
        !engineStateRef.current
      )
        return;
      if (newLane === currentLaneRef.current) return;

      // Update currentLaneRef IMMEDIATELY so rapid keypresses never get stale
      currentLaneRef.current = newLane;
      setCurrentLane(newLane);

      const elapsed = Date.now() - startTimeRef.current;
      const moveAction: SpaceRunAction = {
        type: 'MOVE',
        lane: newLane,
        t: elapsed,
      };

      const updatedActions = [...actionsRef.current, moveAction];
      setActions(updatedActions);

      // Advance engine
      const current = engineStateRef.current;
      const nextState = engine.reduce(current, moveAction);
      setEngineState(nextState);

      // Check collision on move
      if (nextState.crashed) {
        setGameState('crashing');
        setScreenFlash(true);
        spaceAudio.playCrash(soundEnabledRef.current);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([80, 50, 100]);
        }
        setTimeout(() => {
          submitFinish(updatedActions, seedRef.current);
        }, 1100);
      }
    },
    [gameState, submitFinish]
  );

  // Keyboard navigation (Arrow keys / A & D) with preventDefault to stop page-scroll
  useEffect(() => {
    if (gameState !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const target = Math.max(0, currentLaneRef.current - 1) as LaneIndex;
        moveToLane(target);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const target = Math.min(2, currentLaneRef.current + 1) as LaneIndex;
        moveToLane(target);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, moveToLane]);

  // Touch swipe & tap controls
  const handleTouchStart = (e: React.TouchEvent) => {
    if (gameState !== 'playing') return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (gameState !== 'playing' || !touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Horizontal swipe threshold: 25px
    if (Math.abs(dx) > 25 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        // Swipe Left
        const target = Math.max(0, currentLaneRef.current - 1) as LaneIndex;
        moveToLane(target);
      } else {
        // Swipe Right
        const target = Math.min(2, currentLaneRef.current + 1) as LaneIndex;
        moveToLane(target);
      }
    }
  };

  // Main 60 fps Game Loop
  useEffect(() => {
    if (gameState !== 'playing' || !engineState) return;

    let isCancelled = false;

    const gameLoop = () => {
      if (isCancelled || isFinishedRef.current) return;

      const elapsed = Date.now() - startTimeRef.current;
      const remainingSec = Math.max(0, Math.ceil((COURSE_DURATION_MS - elapsed) / 1000));
      setTimeRemainingSeconds(remainingSec);

      // Check second survival point tick (+10 pts)
      const currentSec = Math.floor(elapsed / 1000);
      if (currentSec > lastSecondTickedRef.current && currentSec <= 60) {
        lastSecondTickedRef.current = currentSec;
        spaceAudio.playSecondTick(soundEnabledRef.current);
        setScoreTickPulse(true);
        setTimeout(() => setScoreTickPulse(false), 280);
      }

      // Update engine audio frequency ramp
      spaceAudio.updateEngineHum(elapsed / COURSE_DURATION_MS, soundEnabledRef.current);

      // Check course completion (Full 60s win)
      if (elapsed >= COURSE_DURATION_MS) {
        const tickAction: SpaceRunAction = { type: 'TICK', t: COURSE_DURATION_MS };
        const updated = [...actionsRef.current, tickAction];
        setGameState('winning');
        spaceAudio.playWin(soundEnabledRef.current);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([40, 40, 80]);
        }
        setTimeout(() => {
          submitFinish(updated, seedRef.current);
        }, 1300);
        return;
      }

      // Advance engine state
      const tickAction: SpaceRunAction = { type: 'TICK', t: elapsed };
      const current = engineStateRef.current;
      if (!current) return;
      const nextEngineState = engine.reduce(current, tickAction);
      setEngineState(nextEngineState);

      // Check collision
      if (nextEngineState.crashed) {
        const updated = [...actionsRef.current, tickAction];
        setGameState('crashing');
        setScreenFlash(true);
        spaceAudio.playCrash(soundEnabledRef.current);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([80, 50, 100]);
        }
        setTimeout(() => {
          submitFinish(updated, seedRef.current);
        }, 1100);
        return;
      }

      // Check newly collected tokens
      if (nextEngineState.tokensCollected > current.tokensCollected) {
        spaceAudio.playToken(soundEnabledRef.current);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(20);
        }
        triggerFloatingDelta('+5', 50, 75);
      }

      // Compute visible obstacles (progress 0.0 at horizon to 1.1 past player)
      const curObstacles: { obstacle: CourseObstacle; progress: number }[] = [];
      for (const obstacle of nextEngineState.config.obstacles) {
        const delta = elapsed - (obstacle.timeMs - TRAVEL_TIME_MS);
        if (delta >= 0 && delta <= TRAVEL_TIME_MS + 250) {
          const progress = delta / TRAVEL_TIME_MS;
          curObstacles.push({ obstacle, progress });

          // Near-miss check
          if (
            !triggeredNearMissesRef.current.has(obstacle.id) &&
            isNearMiss(nextEngineState.currentLane, obstacle.lanes, progress)
          ) {
            triggeredNearMissesRef.current.add(obstacle.id);
            setNearMissActive(true);
            spaceAudio.playNearMiss(soundEnabledRef.current);
            setTimeout(() => setNearMissActive(false), 240);
          }
        }
      }
      setVisibleObstacles(curObstacles);

      // Compute visible tokens
      const curTokens: { token: CourseToken; progress: number }[] = [];
      for (const token of nextEngineState.config.tokens) {
        if (nextEngineState.collectedTokenIds.includes(token.id)) continue;
        const delta = elapsed - (token.timeMs - TRAVEL_TIME_MS);
        if (delta >= 0 && delta <= TRAVEL_TIME_MS + 200) {
          const progress = delta / TRAVEL_TIME_MS;
          curTokens.push({ token, progress });
        }
      }
      setVisibleTokens(curTokens);

      animFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      isCancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [gameState, engineState, submitFinish, triggerFloatingDelta]);

  // Initiate countdown then play
  const startCountdown = (initialSessionSeed: string, initialConfig: ReturnType<typeof engine.createConfig>) => {
    setGameState('countdown');
    setCountdownValue(3);
    spaceAudio.playCountdown(false, soundEnabledRef.current);

    setTimeout(() => {
      setCountdownValue(2);
      spaceAudio.playCountdown(false, soundEnabledRef.current);

      setTimeout(() => {
        setCountdownValue(1);
        spaceAudio.playCountdown(false, soundEnabledRef.current);

        setTimeout(() => {
          setCountdownValue('GO!');
          spaceAudio.playCountdown(true, soundEnabledRef.current);

          setTimeout(() => {
            const initialEngineState = engine.init(initialConfig);
            setEngineState(initialEngineState);
            setActions([]);
            setCurrentLane(1);
            currentLaneRef.current = 1;
            setVisibleObstacles([]);
            setVisibleTokens([]);
            setTimeRemainingSeconds(60);
            setFinishData(null);
            setShowConfirmQuit(false);
            setScreenFlash(false);
            isFinishedRef.current = false;
            lastSecondTickedRef.current = 0;
            triggeredNearMissesRef.current.clear();

            startTimeRef.current = Date.now();
            setGameState('playing');
            spaceAudio.startEngineHum(soundEnabledRef.current);
          }, 400);
        }, 750);
      }, 750);
    }, 750);
  };

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('space-run');
      const config = engine.createConfig(session.seed);
      setSeed(session.seed);
      setTrialsRemaining(session.trialsRemaining);
      setIsLoading(false);
      startCountdown(session.seed, config);
    } catch {
      setShowPaywall(true);
      setIsLoading(false);
    }
  };

  const handleConfirmQuit = () => {
    if (gameState !== 'playing' || !engineStateRef.current) return;
    setShowConfirmQuit(false);
    const elapsed = Date.now() - startTimeRef.current;
    const tickAction: SpaceRunAction = { type: 'TICK', t: elapsed };
    const updated = [...actionsRef.current, tickAction];
    submitFinish(updated, seedRef.current);
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays('space-run');
    await refreshStatus();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  const currentScore = engineState?.score ?? 0;
  const tokensCount = engineState?.tokensCollected ?? 0;
  const progressRatio = Math.min(1, Math.max(0, (60 - timeRemainingSeconds) / 60));
  const elapsedMs = Math.max(0, 60000 - timeRemainingSeconds * 1000);
  const starStretch = calculateStarStretch(elapsedMs);

  return (
    <div className="w-full max-w-[360px] mx-auto px-2 py-2 flex flex-col justify-between min-h-[580px] select-none touch-manipulation">
      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Space Run"
      />

      {/* Top Bar: Separate Counters & Mute Toggle */}
      <div className="flex items-center justify-between text-xs font-semibold py-1">
        <span className="bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 px-2.5 py-0.5 rounded-full text-[11px]">
          Free plays: {trialsRemaining} left
        </span>

        {/* Survival Progress Bar */}
        {gameState === 'playing' && (
          <div className="flex-1 mx-3 flex flex-col gap-0.5">
            <div className="flex justify-between text-[9px] text-purple-300 font-bold">
              <span>Orbit Progress</span>
              <span className="text-yellow-400">{Math.round(progressRatio * 60)}s / 60s</span>
            </div>
            <div className="w-full h-1.5 bg-purple-950 rounded-full overflow-hidden border border-purple-700/60">
              <div
                style={{ width: `${progressRatio * 100}%` }}
                className="h-full bg-gradient-to-r from-purple-500 via-indigo-400 to-yellow-400 transition-all duration-300"
              />
            </div>
          </div>
        )}

        {/* Audio Toggle */}
        <button
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (gameState === 'playing') {
              if (next) spaceAudio.startEngineHum(true);
              else spaceAudio.stopEngineHum();
            }
          }}
          aria-label={soundEnabled ? 'Mute synthesized sound' : 'Enable sound'}
          className="p-1 rounded-lg bg-purple-950/60 border border-purple-700/50 text-white hover:text-yellow-400 transition-colors"
        >
          {soundEnabled ? '🔊' : '🔇'}
        </button>
      </div>

      {/* 1. IDLE STATE: PRD "How to Play" Panel */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-[#2A0F5C] to-[#1E0B42] border-2 border-purple-600/40 rounded-2xl p-4 text-center space-y-3.5 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/20 border-2 border-indigo-400/40 flex items-center justify-center text-4xl shadow-lg">
            🚀
          </div>

          <div>
            <h1 className="text-xl font-black text-white tracking-wide">
              Space Run
            </h1>
            <p className="text-xs text-purple-200 mt-1">
              Pilot through the 3D cosmic runway! Dodge asteroids and laser gates to survive the full 60s orbit.
            </p>
          </div>

          <div className="bg-purple-950/80 border border-purple-800/80 rounded-xl p-2.5 text-center">
            <span className="text-xs font-bold text-yellow-400">
              {trialsRemaining} free plays available
            </span>
          </div>

          {/* PRD Rules Panel */}
          <div className="bg-purple-950/60 border border-purple-800/60 rounded-xl p-3 text-left space-y-2 text-xs text-purple-200">
            <div className="font-bold text-white text-[11px] uppercase tracking-wider border-b border-purple-800/50 pb-1 flex justify-between">
              <span>How To Play & Rules</span>
              <span className="text-yellow-400">PRD Official</span>
            </div>
            <ul className="space-y-1.5 text-[11px] leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>3 Lanes, 60s Round:</strong> Collision with any obstacle ends the attempt immediately.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span><strong>+10 Points</strong> for each second survived.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>+5 Points</strong> for each energy token collected.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Round Success:</strong> Survive the full 60 seconds.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Ranking:</strong> Highest score; survival time breaks a tie.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Fair Competition:</strong> Same seed produces the exact same course. Zero boosts or shields.</span>
              </li>
            </ul>
          </div>

          {personalBest !== null && (
            <div className="text-xs text-yellow-300 bg-yellow-400/10 border border-yellow-400/20 rounded-lg py-1.5 font-semibold">
              Personal Best: <span className="font-bold">{personalBest} pts</span>
            </div>
          )}

          <button
            onClick={handleStartGame}
            className="w-full py-3.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-sm tracking-wide shadow-lg shadow-yellow-400/20 active:translate-y-0.5 transition-all"
          >
            LAUNCH STARFIGHTER
          </button>

          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white pt-1"
            >
              Back to Games
            </button>
          ) : (
            <Link
              href="/games"
              className="block text-center text-xs font-semibold text-purple-300 hover:text-white pt-1"
            >
              ← Back to All Games
            </Link>
          )}
        </div>
      )}

      {/* 2. COUNTDOWN OVERLAY */}
      {gameState === 'countdown' && (
        <div className="bg-gradient-to-b from-[#2A0F5C] via-[#1E0B42] to-black border-2 border-indigo-500/50 rounded-2xl h-[420px] flex flex-col items-center justify-center shadow-2xl relative overflow-hidden">
          <HorizonBackdrop />
          <div className="z-10 flex flex-col items-center animate-snap-pop">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-300 mb-2">
              Get Ready to Pilot
            </span>
            <span className="text-7xl font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]">
              {countdownValue}
            </span>
          </div>
        </div>
      )}

      {/* 3. PLAYING & ANIMATING STATES */}
      {(gameState === 'playing' || gameState === 'crashing' || gameState === 'winning') && (
        <div className="space-y-2">
          {/* HUD in One Row: Time, Score, Tokens */}
          <div className="bg-purple-950/80 border border-purple-700/60 rounded-xl px-3 py-2 flex items-center justify-between shadow-md">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Time
              </span>
              <span
                className={`text-lg font-black leading-none tabular-nums ${
                  timeRemainingSeconds <= 5
                    ? 'text-rose-400 animate-pulse'
                    : timeRemainingSeconds <= 15
                    ? 'text-yellow-400'
                    : 'text-white'
                }`}
              >
                {timeRemainingSeconds}s
              </span>
            </div>

            <div className="text-center relative">
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Score
              </span>
              <span
                className={`text-lg font-black leading-none tabular-nums text-yellow-400 transition-transform ${
                  scoreTickPulse ? 'scale-110 text-white' : ''
                }`}
              >
                {currentScore}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Tokens
              </span>
              <span className="text-lg font-black leading-none tabular-nums text-amber-300 flex items-center gap-1">
                ⭐ {tokensCount}
              </span>
            </div>
          </div>

          {/* 3D PERSPECTIVE RUNWAY ARENA */}
          <div
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / rect.width;
              if (relX < 0.38) {
                moveToLane(0);
              } else if (relX > 0.62) {
                moveToLane(2);
              } else {
                moveToLane(1);
              }
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`relative w-full h-[360px] bg-gradient-to-b from-[#180536] via-[#0E0320] to-[#05010C] rounded-2xl overflow-hidden border-2 border-indigo-700/60 shadow-2xl select-none cursor-pointer space-runway-container ${
              gameState === 'crashing' ? 'animate-table-shake' : ''
            }`}
          >
            {/* White flash on crash */}
            {screenFlash && (
              <div className="absolute inset-0 bg-white/70 z-50 pointer-events-none transition-opacity duration-300" />
            )}

            {/* Horizon Graphic (Planet, Nebula, Glow) */}
            <HorizonBackdrop />

            {/* 3 Parallax Starfield Streak Layers */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {/* Layer 1: Distant Slow Tiny Stars */}
              <div
                style={{ transform: `scaleY(${starStretch})` }}
                className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_20%_20%,#FFFFFF_1px,transparent_1px),radial-gradient(circle_at_70%_40%,#FFFFFF_1px,transparent_1px),radial-gradient(circle_at_40%_80%,#FFFFFF_1px,transparent_1px)] bg-[length:70px_70px]"
              />
              {/* Layer 2: Mid-speed Streaks */}
              <div
                style={{ transform: `scaleY(${starStretch * 1.3})` }}
                className="absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_15%_60%,#38BDF8_1.2px,transparent_1.2px),radial-gradient(circle_at_85%_30%,#A855F7_1.2px,transparent_1.2px),radial-gradient(circle_at_50%_90%,#38BDF8_1.2px,transparent_1.2px)] bg-[length:90px_90px]"
              />
              {/* Layer 3: Foreground Warp Streaks */}
              <div
                style={{ transform: `scaleY(${starStretch * 1.7})` }}
                className="absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_30%_70%,#FACC15_1.5px,transparent_1.5px),radial-gradient(circle_at_80%_80%,#FFFFFF_1.5px,transparent_1.5px)] bg-[length:120px_120px]"
              />
            </div>

            {/* Glowing 3D Perspective Runway Grid Lines */}
            <div className="absolute inset-0 pointer-events-none">
              <svg viewBox="0 0 400 360" className="w-full h-full preserve-3d">
                <defs>
                  <linearGradient id="lane-glow-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
                    <stop offset="60%" stopColor="#818CF8" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#C084FC" stopOpacity="0.8" />
                  </linearGradient>
                </defs>

                {/* Left Outer Boundary (from horizon 50-28=22% to bottom 50-52=-2%) */}
                <line x1="88" y1="80" x2="0" y2="360" stroke="url(#lane-glow-grad)" strokeWidth="1.5" />
                {/* Lane Divider 0-1 (Left/Center) */}
                <line x1="144" y1="80" x2="80" y2="360" stroke="url(#lane-glow-grad)" strokeWidth="1.8" strokeDasharray="14 10" />
                {/* Lane Divider 1-2 (Center/Right) */}
                <line x1="256" y1="80" x2="320" y2="360" stroke="url(#lane-glow-grad)" strokeWidth="1.8" strokeDasharray="14 10" />
                {/* Right Outer Boundary */}
                <line x1="312" y1="80" x2="400" y2="360" stroke="url(#lane-glow-grad)" strokeWidth="1.5" />

                {/* Horizontal Distance Grid Lines */}
                <line x1="130" y1="120" x2="270" y2="120" stroke="#818CF8" strokeWidth="0.8" opacity="0.3" />
                <line x1="110" y1="170" x2="290" y2="170" stroke="#818CF8" strokeWidth="1" opacity="0.4" />
                <line x1="80" y1="230" x2="320" y2="230" stroke="#818CF8" strokeWidth="1.2" opacity="0.5" />
                <line x1="40" y1="300" x2="360" y2="300" stroke="#C084FC" strokeWidth="1.5" opacity="0.7" />
              </svg>
            </div>

            {/* VISIBLE OBSTACLES (Scaled & positioned via 3D perspective math) */}
            {visibleObstacles.map(({ obstacle, progress }) => {
              const topY = calculatePerspectiveY(progress);
              const scale = calculatePerspectiveScale(progress);
              const opacity = Math.min(1, 0.35 + progress * 0.7);

              return (
                <React.Fragment key={`obs-${obstacle.id}`}>
                  {obstacle.lanes.map((lane) => {
                    const leftX = calculatePerspectiveX(lane, progress);
                    return (
                      <div
                        key={`obs-${obstacle.id}-lane-${lane}`}
                        style={{
                          top: `${topY}%`,
                          left: `${leftX}%`,
                          transform: `translate(-50%, -50%) scale(${scale})`,
                          opacity,
                        }}
                        className="absolute pointer-events-none transition-transform duration-75"
                      >
                        {obstacle.type === 'laser_barrier' ? (
                          <LaserBarrierGraphic lanesCount={obstacle.lanes.length} size={54} />
                        ) : (
                          <AsteroidGraphic size={44} />
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}

            {/* VISIBLE ENERGY TOKENS */}
            {visibleTokens.map(({ token, progress }) => {
              const topY = calculatePerspectiveY(progress);
              const leftX = calculatePerspectiveX(token.lane, progress);
              const scale = calculatePerspectiveScale(progress);
              const opacity = Math.min(1, 0.4 + progress * 0.7);

              return (
                <div
                  key={`tok-${token.id}`}
                  style={{
                    top: `${topY}%`,
                    left: `${leftX}%`,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                    opacity,
                  }}
                  className="absolute pointer-events-none transition-transform duration-75"
                >
                  <EnergyTokenGraphic size={32} />
                </div>
              );
            })}

            {/* Near-Miss Passing Whoosh FX */}
            {nearMissActive && (
              <div
                style={{
                  left: currentLane === 0 ? '14%' : currentLane === 1 ? '50%' : '86%',
                  top: '80%',
                }}
                className="absolute -translate-x-1/2 pointer-events-none z-30 animate-whoosh"
              >
                <div className="w-20 h-1 bg-cyan-300 blur-xs rounded-full shadow-[0_0_8px_#38BDF8]" />
              </div>
            )}

            {/* Floating Point Indicators (+5 / +10) */}
            {floatingPointDeltas.map((item) => (
              <div
                key={item.id}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                className="absolute font-black text-sm text-yellow-300 animate-float-delta pointer-events-none z-40"
              >
                {item.text}
              </div>
            ))}

            {/* PLAYER STARFIGHTER (Hardware-Accelerated GPU Glide with Bank Tilt) */}
            <div
              style={{
                left: currentLane === 0 ? '14%' : currentLane === 1 ? '50%' : '86%',
                top: '82%',
                transform: `translate(-50%, -50%) rotate(${
                  currentLane === 0 ? -14 : currentLane === 2 ? 14 : 0
                }deg)`,
              }}
              className={`absolute pointer-events-none z-20 ship-lane-glide ${
                gameState === 'winning' ? 'animate-victory-hyperdrive' : ''
              }`}
            >
              <ShipGraphic
                isBoosting={gameState === 'winning'}
                isBroken={gameState === 'crashing'}
              />
            </div>

            {/* Course Complete Banner on Win */}
            {gameState === 'winning' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-purple-950/75 z-40 animate-snap-pop">
                <span className="text-2xl font-black text-yellow-400 drop-shadow-md">
                  COURSE COMPLETE! 🏆
                </span>
                <span className="text-xs text-white font-bold mt-1">
                  Full 60s Orbit Survived
                </span>
              </div>
            )}
          </div>

          {/* TACTILE 3-LANE CONTROLS (At least 56px tall, simple SVG arrows, instant pointerdown) */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                moveToLane(0);
              }}
              aria-label="Steer Left"
              className={`min-h-[56px] rounded-2xl font-black text-xs transition-all active:scale-95 border-2 flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer ${
                currentLane === 0
                  ? 'bg-yellow-400 text-purple-950 border-yellow-300 shadow-lg scale-102'
                  : 'bg-purple-900/70 text-white border-purple-700/70 hover:bg-purple-800'
              }`}
            >
              <svg viewBox="0 0 20 20" className="w-5 h-5 fill-current">
                <path d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" />
              </svg>
              <span>Left</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                moveToLane(1);
              }}
              aria-label="Steer Center"
              className={`min-h-[56px] rounded-2xl font-black text-xs transition-all active:scale-95 border-2 flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer ${
                currentLane === 1
                  ? 'bg-yellow-400 text-purple-950 border-yellow-300 shadow-lg scale-102'
                  : 'bg-purple-900/70 text-white border-purple-700/70 hover:bg-purple-800'
              }`}
            >
              <svg viewBox="0 0 20 20" className="w-4 h-4 fill-current">
                <circle cx="10" cy="10" r="5" />
              </svg>
              <span>Center</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                moveToLane(2);
              }}
              aria-label="Steer Right"
              className={`min-h-[56px] rounded-2xl font-black text-xs transition-all active:scale-95 border-2 flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer ${
                currentLane === 2
                  ? 'bg-yellow-400 text-purple-950 border-yellow-300 shadow-lg scale-102'
                  : 'bg-purple-900/70 text-white border-purple-700/70 hover:bg-purple-800'
              }`}
            >
              <span>Right</span>
              <svg viewBox="0 0 20 20" className="w-5 h-5 fill-current">
                <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
              </svg>
            </button>
          </div>

          {/* Secondary Actions: End Round with Confirmation */}
          <div className="flex justify-between items-center text-xs px-1">
            <span className="text-[10px] text-purple-300">
              Tap sides, swipe or use A/D keys
            </span>
            <button
              onClick={() => setShowConfirmQuit(true)}
              className="text-[11px] text-purple-400 hover:text-rose-400 underline underline-offset-2 transition-colors"
            >
              End Round
            </button>
          </div>

          {/* Quit Confirmation Dialog */}
          {showConfirmQuit && (
            <div className="bg-purple-950 border-2 border-rose-500/80 rounded-xl p-3 shadow-2xl space-y-2 text-center animate-snap-pop">
              <p className="text-xs font-bold text-white">
                Quit this round? It still counts as a play.
              </p>
              <div className="flex gap-2 justify-center pt-1">
                <button
                  onClick={() => setShowConfirmQuit(false)}
                  className="px-4 py-1.5 rounded-lg bg-yellow-400 text-purple-950 font-bold text-xs hover:bg-yellow-300"
                >
                  Keep Playing
                </button>
                <button
                  onClick={handleConfirmQuit}
                  className="px-3 py-1.5 rounded-lg bg-rose-900/60 border border-rose-700 text-rose-200 font-semibold text-xs hover:bg-rose-800"
                >
                  Quit Round
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. FINISHED / RESULT STATE */}
      {gameState === 'finished' && finishData && (
        <div className="space-y-3">
          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={handleStartGame}
          />

          {/* Mission Report Outcome */}
          <div
            className={`rounded-xl p-3 text-center border ${
              finishData.result.success
                ? 'bg-purple-900/60 border-yellow-400/60 text-white'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-200'
            }`}
          >
            <span className="text-[10px] uppercase font-bold tracking-wider text-purple-300 block">
              Mission Report
            </span>
            <p className="text-sm font-black mt-0.5">
              {finishData.result.success
                ? '🏆 Full 60s Orbit Completed!'
                : `💥 Collision at ${(
                    (finishData.result.tiebreak.survivalTimeMs as number) / 1000
                  ).toFixed(1)}s`}
            </p>
            <p className="text-[11px] text-purple-200 mt-0.5">
              Survived: {Math.floor((finishData.result.tiebreak.survivalTimeMs as number) / 1000)}s (+
              {Math.floor((finishData.result.tiebreak.survivalTimeMs as number) / 1000) * 10} pts) • Tokens: +
              {(finishData.result.tiebreak.tokensCollected as number) * 5} pts
            </p>
          </div>
        </div>
      )}

      {/* Bottom Muted Row: Demo build tag & Reset Demo Free Plays */}
      <div className="flex items-center justify-between text-[10px] text-purple-400/80 pt-2 border-t border-purple-900/40">
        <button
          onClick={handleResetFreePlays}
          className="hover:text-yellow-400 underline underline-offset-2 transition-colors"
        >
          Reset Demo Free Plays
        </button>
        <span className="bg-purple-900/40 px-1.5 py-0.5 rounded border border-purple-700/40">
          Demo build
        </span>
      </div>
    </div>
  );
}
