'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { TargetHitEngine } from '@engines/target-hit';
import {
  MovingTargetDef,
  TargetHitAction,
  TargetHitState,
} from '@engines/target-hit/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { ParticleBurst } from '@/components/effects/ParticleBurst';
import { TargetHitAudioSynthesizer } from './TargetHitAudio';
import {
  calculateAccuracyDisplay,
  getStreakLabel,
  getDespawnRingProgress,
  calculateInterpolatedPosition,
} from './target-hit-math';

interface TargetHitGameProps {
  onBackToGames?: () => void;
}

const engine = new TargetHitEngine();
const audio = new TargetHitAudioSynthesizer();

interface TapEffect {
  id: number;
  x: number;
  y: number;
  isHit: boolean;
  pointsDelta: number;
}

interface ShatterEffect {
  id: number;
  x: number;
  y: number;
  radiusPct: number;
}

interface StreakNotification {
  id: number;
  text: string;
}

export function TargetHitGame({ onBackToGames }: TargetHitGameProps) {
  // Game lifecycle: 'idle' | 'countdown' | 'playing' | 'round_complete' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'round_complete' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<TargetHitState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<TargetHitAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(45);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  // Stats & Sessions
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // FX & Visual feedback
  const [tapEffects, setTapEffects] = useState<TapEffect[]>([]);
  const [shatterEffects, setShatterEffects] = useState<ShatterEffect[]>([]);
  const [streakNotif, setStreakNotif] = useState<StreakNotification | null>(null);
  const [cameraPulse, setCameraPulse] = useState<boolean>(false);
  const [edgeFlash, setEdgeFlash] = useState<boolean>(false);

  // Active moving targets calculated at 60 fps
  const [activeVisualTargets, setActiveVisualTargets] = useState<
    { target: MovingTargetDef; x: number; y: number; tiltDeg: number }[]
  >([]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const isFinishedRef = useRef<boolean>(false);
  const currentStreakRef = useRef<number>(0);
  const seenSpawnIdsRef = useRef<Set<number>>(new Set());
  // Tracks the exact elapsed ms used for the last rendered frame — updated
  // synchronously in the RAF tick so the click handler can use the same
  // timestamp the engine will check against, with zero render-lag.
  const elapsedMsRef = useRef<number>(0);

  const actionsRef = useRef<TargetHitAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<TargetHitState | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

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

  // Load initial demo status
  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('target-hit');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Handle game finish
  const handleGameFinish = useCallback(
    async (finalActions: TargetHitAction[], currentSeed: string) => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      isFinishedRef.current = true;
      setGameState('round_complete');
      audio.playWin(soundEnabledRef.current);

      try {
        const resultData = await finishDemoSession(
          'target-hit',
          currentSeed,
          finalActions
        );
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setTimeout(() => {
          setGameState('finished');
        }, 1200);
      } catch (err) {
        console.error('Error finishing target hit demo session:', err);
        setTimeout(() => {
          setGameState('finished');
        }, 1200);
      }
    },
    []
  );

  // 60 fps Animation & position interpolation loop
  useEffect(() => {
    if (gameState !== 'playing' || !engineState) return;

    let localIsCancelled = false;
    // Track last second so we only setState when it actually changes (saves 59/60 updates)
    let lastSecond = -1;

    const tick = () => {
      if (localIsCancelled || isFinishedRef.current) return;

      const elapsed = Date.now() - startTimeRef.current;
      elapsedMsRef.current = elapsed;

      // Check if 45s time expired
      if (elapsed >= 45000) {
        const finishAction: TargetHitAction = { type: 'FINISH', t: 45000 };
        const updated = [...actionsRef.current, finishAction];
        handleGameFinish(updated, seedRef.current);
        return;
      }

      // Throttle timer display to once per second (not 60×/sec)
      const remainingSec = Math.max(0, Math.ceil((45000 - elapsed) / 1000));
      if (remainingSec !== lastSecond) {
        lastSecond = remainingSec;
        setTimeRemainingSeconds(remainingSec);
      }

      // Compute current interpolated target positions
      const visuals: {
        target: MovingTargetDef;
        x: number;
        y: number;
        tiltDeg: number;
      }[] = [];

      for (const target of engineState.config.targets) {
        if (engineState.hitTargetIds.includes(target.id)) continue;
        const pos = calculateInterpolatedPosition(target, elapsed);
        if (pos.isActive) {
          visuals.push({
            target,
            x: pos.x,
            y: pos.y,
            tiltDeg: pos.tiltDeg,
          });

          // Mark spawn — no synth sound (no MP3 files; oscillator fallback causes hum)
          if (!seenSpawnIdsRef.current.has(target.id)) {
            seenSpawnIdsRef.current.add(target.id);
          }
        }
      }

      // Single setState per frame: positions + elapsed for despawn ring
      setElapsedMs(elapsed);
      setActiveVisualTargets(visuals);

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      localIsCancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [gameState, engineState, handleGameFinish]);

  // Start countdown sequence before gameplay
  const startCountdown = (
    initialSeed: string,
    initialConfig: ReturnType<typeof engine.createConfig>
  ) => {
    setGameState('countdown');
    setCountdownValue(3);
    audio.playCountdown(false, soundEnabledRef.current);

    setTimeout(() => {
      setCountdownValue(2);
      audio.playCountdown(false, soundEnabledRef.current);

      setTimeout(() => {
        setCountdownValue(1);
        audio.playCountdown(false, soundEnabledRef.current);

        setTimeout(() => {
          setCountdownValue('GO!');
          audio.playCountdown(true, soundEnabledRef.current);

          setTimeout(() => {
            const initialEngineState = engine.init(initialConfig);
            setSeed(initialSeed);
            seedRef.current = initialSeed;
            setEngineState(initialEngineState);
            setActions([]);
            actionsRef.current = [];
            setTimeRemainingSeconds(45);
            setElapsedMs(0);
            setTapEffects([]);
            setShatterEffects([]);
            setStreakNotif(null);
            currentStreakRef.current = 0;
            seenSpawnIdsRef.current = new Set();
            isFinishedRef.current = false;
            startTimeRef.current = Date.now();
            setGameState('playing');
          }, 350);
        }, 650);
      }, 650);
    }, 650);
  };

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('target-hit');
      const config = engine.createConfig(session.seed);
      setTrialsRemaining(session.trialsRemaining);
      setIsLoading(false);
      startCountdown(session.seed, config);
    } catch {
      setShowPaywall(true);
      setIsLoading(false);
    }
  };

  // Zero-lag pointerdown handler
  const handleArenaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'playing' || !engineState || !arenaRef.current) return;

    // Ignore multi-touch secondary pointers
    if (!e.isPrimary) return;

    const rect = arenaRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const x = Math.max(0, Math.min(1, clientX / rect.width));
    const y = Math.max(0, Math.min(1, clientY / rect.height));

    // Use the ref (written every RAF frame) so the engine checks the target
    // position at exactly the moment it was drawn — no state-update lag.
    const action: TargetHitAction = {
      type: 'TAP',
      x,
      y,
      t: elapsedMsRef.current,
    };

    const nextEngineState = engine.reduce(engineState, action);
    const updatedActions = [...actions, action];
    const lastTap =
      nextEngineState.tapHistory[nextEngineState.tapHistory.length - 1];

    setEngineState(nextEngineState);
    setActions(updatedActions);

    const effectId = Date.now() + Math.random();

    if (lastTap.isHit) {
      // Hit registered
      currentStreakRef.current += 1;
      const currentStreak = currentStreakRef.current;

      audio.playHit(currentStreak, soundEnabledRef.current);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(25);
      }

      // Camera pulse & shatter effect
      setCameraPulse(true);
      setTimeout(() => setCameraPulse(false), 150);

      const targetHit = engineState.config.targets.find(
        (t) => t.id === lastTap.targetId
      );
      if (targetHit) {
        setShatterEffects((prev) => [
          ...prev,
          {
            id: effectId,
            x: x * 100,
            y: y * 100,
            radiusPct: targetHit.radius,
          },
        ]);
        setTimeout(() => {
          setShatterEffects((prev) => prev.filter((s) => s.id !== effectId));
        }, 360);
      }

      // Visual-only streak banner for streaks >= 2
      const streakLabel = getStreakLabel(currentStreak);
      if (streakLabel) {
        setStreakNotif({ id: effectId, text: streakLabel });
        setTimeout(() => {
          setStreakNotif((prev) => (prev?.id === effectId ? null : prev));
        }, 900);
      }
    } else {
      // Miss registered
      currentStreakRef.current = 0;
      setStreakNotif(null);
      audio.playMiss(soundEnabledRef.current);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([60, 40, 60]);
      }

      // Screen edge red flash
      setEdgeFlash(true);
      setTimeout(() => setEdgeFlash(false), 300);
    }

    // Spawn floating tap effect (+50 or -10)
    setTapEffects((prev) => [
      ...prev,
      {
        id: effectId,
        x: clientX,
        y: clientY,
        isHit: lastTap.isHit,
        pointsDelta: lastTap.pointsDelta,
      },
    ]);

    setTimeout(() => {
      setTapEffects((prev) => prev.filter((eff) => eff.id !== effectId));
    }, 750);

    // If 20 targets hit: complete round
    if (nextEngineState.isComplete || nextEngineState.hits >= 20) {
      handleGameFinish(updatedActions, seedRef.current);
    }
  };

  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    if (gameState !== 'playing' || !engineState) return;
    const elapsed = Date.now() - startTimeRef.current;
    const finishAction: TargetHitAction = { type: 'FINISH', t: elapsed };
    const updated = [...actions, finishAction];
    handleGameFinish(updated, seedRef.current);
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays('target-hit');
    await refreshStatus();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  // Targets presented: count targets whose spawnTimeMs has been reached
  const targetsPresented = engineState
    ? engineState.config.targets.filter((t) => t.spawnTimeMs <= elapsedMs).length
    : 0;

  // Has at least one target been resolved (hit or lifetime expired)?
  const targetsResolved = engineState
    ? engineState.config.targets.filter(
        (t) =>
          t.spawnTimeMs + t.lifetimeMs <= elapsedMs ||
          engineState.hitTargetIds.includes(t.id)
      ).length
    : 0;

  const accuracyDisplay =
    targetsResolved > 0
      ? calculateAccuracyDisplay(engineState?.hits ?? 0, targetsPresented)
      : '--';

  return (
    <div className="w-full max-w-2xl mx-auto h-[100dvh] flex flex-col px-3 pt-3 pb-3 gap-2 font-sans select-none overflow-hidden">
      {/* Row 1: Free Plays badge + Sound Toggle */}
      <div className="shrink-0 flex items-center justify-between text-xs font-semibold">
        <span className="bg-purple-900/90 text-yellow-300 border border-yellow-400/30 px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          Free plays: {trialsRemaining} left
        </span>
        <button
          onClick={() => setSoundEnabled((prev) => !prev)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors border ${
            soundEnabled
              ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40'
              : 'bg-purple-950/60 text-purple-300 border-purple-800 hover:text-white'
          }`}
          title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
        >
          <span>{soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF'}</span>
        </button>
      </div>

      {/* Row 2: Reset link + Demo build tag */}
      <div className="shrink-0 flex items-center justify-between text-[11px] text-purple-300/70">
        <button
          onClick={handleResetFreePlays}
          className="hover:text-yellow-300 underline underline-offset-2 transition-colors"
        >
          Reset Demo Free Plays
        </button>
        <span className="text-[10px] text-yellow-400/80 bg-yellow-400/10 px-1.5 py-0.5 rounded border border-yellow-400/20">
          Demo build
        </span>
      </div>

      {/* 1. IDLE STATE: PRD RULES & HOW TO PLAY PANEL */}
      {gameState === 'idle' && (
        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border border-purple-700/60 rounded-3xl p-5 sm:p-6 text-center space-y-5 shadow-xl text-white">
          {/* 3D Bullseye Icon */}
          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/15 border border-yellow-400/30 flex items-center justify-center text-3xl shadow-inner shadow-yellow-400/10">
            🎯
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide mb-1 font-heading">
              Target Hit
            </h1>
            <p className="text-xs text-purple-200">
              Accuracy game: tap moving targets with precise timing!
            </p>
          </div>

          {/* How to Play Rules Panel */}
          <div className="bg-purple-950/70 border border-purple-800/80 rounded-2xl p-3.5 text-left space-y-2 text-xs text-purple-200">
            <div className="font-bold text-yellow-400 text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <span>📜 How to Play (Rules)</span>
            </div>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>
                <span className="text-white font-semibold">20 Targets, 45s:</span>{' '}
                Round presents 20 moving targets across 45 seconds.
              </li>
              <li>
                <span className="text-white font-semibold">Scoring:</span> Each hit:{' '}
                <span className="text-emerald-400 font-bold">+50 pts</span>. Each
                miss on empty space:{' '}
                <span className="text-rose-400 font-bold">-10 pts</span>.
              </li>
              <li>
                <span className="text-yellow-300 font-semibold">Accuracy:</span>{' '}
                Hits divided by targets presented.
              </li>
              <li>
                <span className="text-white font-semibold">Round Success:</span>{' '}
                Hit at least 15 of the 20 targets.
              </li>
              <li>
                <span className="text-white font-semibold">Ranking:</span> Highest
                score; higher hit accuracy breaks a tie.
              </li>
              <li>
                <span className="text-white font-semibold">Free Plays:</span> 3 free
                plays available. Quitting counts as a play once gameplay begins.
              </li>
              <li>
                <span className="text-purple-300">
                  No boosts, slow-motion, hints or extra attempts of any kind.
                </span>
              </li>
            </ul>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 gap-3 bg-purple-900/60 rounded-2xl p-3 border border-purple-800/80">
            <div className="text-center">
              <span className="text-xs text-purple-300 block">Personal Best</span>
              <span className="text-lg font-black text-yellow-400">
                {personalBest !== null ? `${personalBest.toLocaleString()} pts` : 'None'}
              </span>
            </div>
            <div className="text-center">
              <span className="text-xs text-purple-300 block">Free Plays Left</span>
              <span className="text-lg font-black text-white">
                {trialsRemaining} of 3
              </span>
            </div>
          </div>

          <button
            onClick={handleStartGame}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-purple-950 font-black text-base shadow-lg shadow-yellow-400/20 active:scale-[0.98] transition-all cursor-pointer"
          >
            Start Game
          </button>

          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors"
            >
              Back to Games
            </button>
          ) : (
            <Link
              href="/games"
              className="block text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors"
            >
              ← Back to All Games
            </Link>
          )}
        </div>
      )}

      {/* 2. COUNTDOWN OVERLAY */}
      {gameState === 'countdown' && (
        <div className="flex-1 bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border border-purple-700/60 rounded-3xl shadow-xl text-white relative overflow-hidden">
          {/* GET READY label — pinned above centre */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-28 text-center">
            <span className="text-xs uppercase tracking-widest text-purple-300 font-bold">
              Get Ready
            </span>
          </div>
          {/* Countdown number — exactly at 50% / 50% */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span
              key={String(countdownValue)}
              className="text-9xl font-black text-yellow-400 leading-none drop-shadow-[0_0_30px_rgba(250,204,21,0.8)]"
            >
              {countdownValue}
            </span>
          </div>
          {/* Subtitle — pinned below centre */}
          <div className="absolute inset-x-0 top-1/2 translate-y-16 text-center">
            <span className="text-sm text-purple-200">
              Targets move quickly — tap accurately!
            </span>
          </div>
        </div>
      )}

      {/* 3. PLAYING / ROUND COMPLETE STATE */}
      {(gameState === 'playing' || gameState === 'round_complete') &&
        engineState && (
          <div className="flex-1 flex flex-col gap-2.5">
            {/* HUD in One Row: Time, Hits "X / 20", Accuracy, Score */}
            <div className="bg-purple-950/90 border border-purple-800 rounded-2xl p-2.5 shadow-md grid grid-cols-4 gap-1 text-center text-white">
              {/* Time */}
              <div className="flex flex-col items-center justify-center border-r border-purple-800/80 pr-1">
                <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                  Time
                </span>
                <span
                  className={`text-base font-black tabular-nums ${
                    timeRemainingSeconds <= 5
                      ? 'text-rose-400 animate-pulse'
                      : timeRemainingSeconds <= 15
                        ? 'text-yellow-400'
                        : 'text-amber-300'
                  }`}
                >
                  {timeRemainingSeconds}s
                </span>
              </div>

              {/* Hits */}
              <div className="flex flex-col items-center justify-center border-r border-purple-800/80 px-1">
                <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                  Hits
                </span>
                <span className="text-base font-black text-white">
                  {engineState.hits} / 20
                </span>
              </div>

              {/* Accuracy */}
              <div className="flex flex-col items-center justify-center border-r border-purple-800/80 px-1">
                <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                  Accuracy
                </span>
                <span className="text-base font-black text-yellow-300">
                  {accuracyDisplay}
                </span>
              </div>

              {/* Score */}
              <div className="flex flex-col items-center justify-center pl-1">
                <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                  Score
                </span>
                <span className="text-base font-black text-yellow-400">
                  {engineState.score}
                </span>
              </div>
            </div>

            {/* Interactive Play Arena */}
            <div
              ref={arenaRef}
              onPointerDown={handleArenaPointerDown}
              data-testid="target-arena"
              style={{ touchAction: 'none' }}
              className={`relative flex-1 w-full bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 rounded-3xl overflow-hidden border-2 border-purple-700/80 shadow-2xl cursor-crosshair select-none ${
                cameraPulse ? 'animate-camera-pulse' : ''
              } ${edgeFlash ? 'animate-edge-flash' : ''}`}
            >
              {/* Soft Spotlight Glow */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(168,85,247,0.18)_0%,transparent_65%)] pointer-events-none" />

              {/* Subtle 3D Perspective Floor Grid */}
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(250, 204, 21, 0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(250, 204, 21, 0.15) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              {/* Active Moving Targets */}
              {activeVisualTargets.map(({ target, x, y, tiltDeg }) => {
                const ringInfo = getDespawnRingProgress(
                  elapsedMs,
                  target.spawnTimeMs,
                  target.lifetimeMs
                );
                // Diameter in percent matching engine hit radius: target.radius * 2 * 100%
                const diameterPct = target.radius * 2 * 100;
                // SVG countdown ring circumference for radius 18: 2 * PI * 18 = ~113.1
                const circum = 113.1;
                const dashOffset = circum * (1 - ringInfo.progress);

                return (
                  <div
                    key={target.id}
                    data-testid={`moving-target-${target.id}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform will-change-transform animate-target-spawn"
                    style={{
                      left: `${x * 100}%`,
                      top: `${y * 100}%`,
                      width: `${diameterPct}%`,
                      height: `${diameterPct}%`,
                      transform: `translate(-50%, -50%) rotate(${tiltDeg}deg)`,
                    }}
                  >
                    {/* SVG 3D Glossy Bullseye with Concentric Rings & Countdown Ring */}
                    <svg
                      viewBox="0 0 40 40"
                      className="w-full h-full drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
                    >
                      <defs>
                        {/* Red Outer Ring Gradient */}
                        <linearGradient
                          id={`redGrad-${target.id}`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#F87171" />
                          <stop offset="50%" stopColor="#EF4444" />
                          <stop offset="100%" stopColor="#991B1B" />
                        </linearGradient>

                        {/* White Ring Gradient */}
                        <linearGradient
                          id={`whiteGrad-${target.id}`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="100%" stopColor="#E2E8F0" />
                        </linearGradient>

                        {/* Center Bullseye Pip */}
                        <radialGradient
                          id={`centerGrad-${target.id}`}
                          cx="35%"
                          cy="35%"
                          r="65%"
                        >
                          <stop offset="0%" stopColor="#FEF08A" />
                          <stop offset="60%" stopColor="#FACC15" />
                          <stop offset="100%" stopColor="#CA8A04" />
                        </radialGradient>
                      </defs>

                      {/* Thin Shrinking Countdown Ring (turns yellow -> amber -> red) */}
                      <circle
                        cx="20"
                        cy="20"
                        r="18.5"
                        fill="none"
                        stroke={ringInfo.color}
                        strokeWidth="1.8"
                        strokeDasharray={circum}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        transform="rotate(-90 20 20)"
                        className="transition-colors duration-150"
                      />

                      {/* Outer Red Bullseye Ring */}
                      <circle
                        cx="20"
                        cy="20"
                        r="16.5"
                        fill={`url(#redGrad-${target.id})`}
                        stroke="#B91C1C"
                        strokeWidth="0.8"
                      />

                      {/* Bevel Rim Shadow */}
                      <circle
                        cx="20"
                        cy="20"
                        r="14.5"
                        fill="none"
                        stroke="rgba(0,0,0,0.25)"
                        strokeWidth="1"
                      />

                      {/* Middle White Ring */}
                      <circle
                        cx="20"
                        cy="20"
                        r="11.5"
                        fill={`url(#whiteGrad-${target.id})`}
                        stroke="#CBD5E1"
                        strokeWidth="0.5"
                      />

                      {/* Inner Red Ring */}
                      <circle
                        cx="20"
                        cy="20"
                        r="6.5"
                        fill={`url(#redGrad-${target.id})`}
                      />

                      {/* Golden Yellow Center Pip */}
                      <circle
                        cx="20"
                        cy="20"
                        r="3"
                        fill={`url(#centerGrad-${target.id})`}
                      />

                      {/* Specular Glossy Reflection Highlight */}
                      <ellipse
                        cx="17"
                        cy="13"
                        rx="5"
                        ry="2"
                        fill="rgba(255,255,255,0.7)"
                        transform="rotate(-25 17 13)"
                      />
                    </svg>
                  </div>
                );
              })}

              {/* Shatter Particle Bursts on Hit (Tier Capped) */}
              {shatterEffects.map((shatter) => (
                <ParticleBurst
                  key={shatter.id}
                  x={shatter.x}
                  y={shatter.y}
                  color="#FACC15"
                />
              ))}

              {/* Floating Points / Miss Feedback */}
              {tapEffects.map((eff) => (
                <div
                  key={eff.id}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none font-black text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${
                    eff.isHit
                      ? 'text-yellow-300 animate-score-float'
                      : 'text-rose-400 animate-score-float'
                  }`}
                  style={{
                    left: `${eff.x}px`,
                    top: `${eff.y}px`,
                  }}
                >
                  {/* Miss red ripple at tap point */}
                  {!eff.isHit && (
                    <div className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 rounded-full border-2 border-rose-500 animate-miss-ripple pointer-events-none" />
                  )}
                  {eff.isHit ? `+${eff.pointsDelta}` : `${eff.pointsDelta}`}
                </div>
              ))}

              {/* Streak Label Popup */}
              {streakNotif && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-30 bg-yellow-400 text-purple-950 font-black text-xs px-3 py-1 rounded-full shadow-lg border border-yellow-200 animate-target-spawn">
                  {streakNotif.text}
                </div>
              )}

              {/* Round Complete Banner */}
              {gameState === 'round_complete' && (
                <div className="absolute inset-0 bg-purple-950/85 backdrop-blur-xs flex flex-col items-center justify-center z-40 animate-fade-in text-white">
                  <span className="text-4xl mb-2">🎯</span>
                  <div className="text-2xl font-black text-yellow-400">
                    Round Complete!
                  </div>
                  <div className="text-xs text-purple-200 mt-1">
                    Tallying final accuracy and score...
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between px-1 pt-1 text-xs">
              <span className="text-[11px] text-purple-300">
                Tap targets with speed and timing!
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleConfirmQuit}
                  className="text-purple-400/80 hover:text-purple-200 underline underline-offset-2 transition-colors font-medium cursor-pointer"
                >
                  End Round Early
                </button>
                <button
                  onClick={() => setShowQuitModal(true)}
                  className="text-rose-400 hover:text-rose-300 underline underline-offset-2 transition-colors font-medium cursor-pointer"
                >
                  Quit Round
                </button>
              </div>
            </div>
          </div>
        )}

      {/* 4. FINISHED / RESULT STATE */}
      {gameState === 'finished' && finishData && (
        <div className="flex-1 overflow-y-auto space-y-4">
          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={handleStartGame}
          />

          {/* PRD Outcome Card */}
          <div
            className={`rounded-2xl p-4 text-center border ${
              finishData.result.success
                ? 'bg-purple-900/80 border-yellow-400/40 text-white'
                : 'bg-purple-950/80 border-purple-800 text-purple-200'
            }`}
          >
            <span className="text-xs uppercase font-bold tracking-wider text-yellow-400 block">
              Round Outcome • Accuracy Outcome
            </span>
            <p className="text-base font-black mt-0.5 text-white">
              {finishData.result.success
                ? `🏆 Round Success! (${finishData.result.tiebreak.hits}/20 Targets Hit)`
                : `Goal: ≥15 of 20 Targets • Reached ${finishData.result.tiebreak.hits} Hits`}
            </p>
            <p className="text-xs text-purple-300 mt-1">
              Final Accuracy: {finishData.result.tiebreak.accuracyPct}% • Total Taps:{' '}
              {finishData.result.tiebreak.totalTaps}
            </p>
          </div>

          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors"
            >
              ← Back to All Games
            </button>
          ) : (
            <Link
              href="/games"
              className="block text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors"
            >
              ← Back to All Games
            </Link>
          )}
        </div>
      )}

      {/* QUIT CONFIRMATION MODAL */}
      {showQuitModal && (
        <div className="fixed inset-0 z-50 bg-purple-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-purple-900 border border-purple-700 rounded-2xl p-5 max-w-xs w-full shadow-2xl text-center space-y-4 text-white">
            <div className="text-3xl">⚠️</div>
            <h3 className="font-bold text-base text-yellow-400 font-heading">
              Quit this round?
            </h3>
            <p className="text-xs text-purple-200">
              It still counts as a play once gameplay begins.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowQuitModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-purple-800 hover:bg-purple-700 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                Keep Playing
              </button>
              <button
                onClick={handleConfirmQuit}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-md shadow-rose-600/30 cursor-pointer"
              >
                Yes, Quit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYWALL SHEET */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Target Hit"
      />
    </div>
  );
}
