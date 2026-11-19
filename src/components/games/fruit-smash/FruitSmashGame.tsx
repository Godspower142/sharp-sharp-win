'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import { FruitSmashEngine } from '@engines/fruit-smash';
import {
  FruitSmashAction,
  FruitSmashState,
  GridPos,
} from '@engines/fruit-smash/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { FruitIcon } from './FruitIcons';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { deviceTierManager } from '@/lib/perf/deviceTier';
import { FruitSmashAudioSynthesizer } from './FruitSmashAudio';
import {
  calculateGroupScorePreview,
  isPosInGroup,
  shouldCancelRelease,
  getFruitJuiceColors,
} from './fruit-smash-math';

interface FruitSmashGameProps {
  onBackToGames?: () => void;
}

const engine = new FruitSmashEngine();
const audio = new FruitSmashAudioSynthesizer();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

interface JuiceDroplet {
  id: string;
  xPct: number;
  yPct: number;
  dx: number;
  dy: number;
  color: string;
  size: number;
}

interface FloatingScore {
  id: string;
  xPct: number;
  yPct: number;
  text: string;
  isBig?: boolean;
}

export function FruitSmashGame({ onBackToGames }: FruitSmashGameProps) {
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'animating' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const [engineState, setEngineState] = useState<FruitSmashState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<FruitSmashAction[]>([]);

  // Selection & Input Safety State
  const [activeGroup, setActiveGroup] = useState<GridPos[] | null>(null);
  const [pressedOrigin, setPressedOrigin] = useState<GridPos | null>(null);
  const [currentHoveredPos, setCurrentHoveredPos] = useState<GridPos | null>(null);
  const [hoveredGroup, setHoveredGroup] = useState<GridPos[] | null>(null);
  const [shakingCell, setShakingCell] = useState<GridPos | null>(null);

  // Animation & Visual FX
  const [clearingCells, setClearingCells] = useState<Set<string>>(new Set());
  const [fallingCells, setFallingCells] = useState<Set<string>>(new Set());
  const [juiceDroplets, setJuiceDroplets] = useState<JuiceDroplet[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [megaSmashBanner, setMegaSmashBanner] = useState<string | null>(null);
  const [screenPulse, setScreenPulse] = useState<boolean>(false);
  const [goalReachedFlash, setGoalReachedFlash] = useState<boolean>(false);
  const [displayScore, setDisplayScore] = useState<number>(0);

  // Time & Session
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(60);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<FruitSmashAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<FruitSmashState | null>(null);
  const isPointerDownRef = useRef<boolean>(false);
  const justSmashedRef = useRef<boolean>(false);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  // Smooth score increment animation via RAF (avoids 30ms setInterval thrashing on mobile)
  const scoreAnimRafRef = useRef<number | null>(null);
  const scoreTargetRef = useRef<number>(0);
  useEffect(() => {
    if (!engineState) return;
    scoreTargetRef.current = engineState.score;
    if (scoreAnimRafRef.current) return; // already running
    const tick = () => {
      setDisplayScore((prev) => {
        const target = scoreTargetRef.current;
        if (prev === target) {
          scoreAnimRafRef.current = null;
          return prev;
        }
        const diff = target - prev;
        const step = Math.max(1, Math.ceil(Math.abs(diff) / 4));
        const next = diff > 0 ? Math.min(target, prev + step) : target;
        if (next !== target) {
          scoreAnimRafRef.current = requestAnimationFrame(tick);
        } else {
          scoreAnimRafRef.current = null;
        }
        return next;
      });
    };
    scoreAnimRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (scoreAnimRafRef.current) {
        cancelAnimationFrame(scoreAnimRafRef.current);
        scoreAnimRafRef.current = null;
      }
    };
  }, [engineState?.score, engineState]);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('fruit-smash');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (scoreAnimRafRef.current) cancelAnimationFrame(scoreAnimRafRef.current);
    };
  }, []);

  const handleGameFinish = useCallback(
    async (finalActions: FruitSmashAction[], currentSeed: string) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      try {
        const resultData = await finishDemoSession(
          'fruit-smash',
          currentSeed,
          finalActions
        );
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setGameState('finished');
        if (resultData.result.success) {
          audio.playWin();
        }
      } catch (err) {
        console.error('Error finishing fruit smash demo session:', err);
        setGameState('finished');
      }
    },
    []
  );

  const startGameplayTimer = useCallback((currentSeed: string) => {
    startTimeRef.current = getNow();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    timerIntervalRef.current = setInterval(() => {
      const elapsed = getElapsedMs(startTimeRef.current);
      const remaining = Math.max(0, Math.ceil((60000 - elapsed) / 1000));
      setTimeRemainingSeconds(remaining);

      if (remaining <= 0) {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        const finishAction: FruitSmashAction = { type: 'FINISH', t: 60000 };
        const updated = [...actionsRef.current, finishAction];
        handleGameFinish(updated, currentSeed);
      }
    }, 500);
  }, [handleGameFinish]);

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('fruit-smash');
      const config = engine.createConfig(session.seed);
      const initialEngineState = engine.init(config);

      setSeed(session.seed);
      setEngineState(initialEngineState);
      setActions([]);
      setActiveGroup(null);
      setPressedOrigin(null);
      setCurrentHoveredPos(null);
      setHoveredGroup(null);
      setClearingCells(new Set());
      setFallingCells(new Set());
      setJuiceDroplets([]);
      setFloatingScores([]);
      setMegaSmashBanner(null);
      setGoalReachedFlash(false);
      setDisplayScore(0);
      setTimeRemainingSeconds(60);
      setShowQuitModal(false);
      setTrialsRemaining(session.trialsRemaining);
      setGameState('countdown');
      setCountdownValue(3);

      // 3-2-1 Countdown Sequence
      audio.playCountdown(3);
      let count = 3;
      const cdInterval = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdownValue(count);
          audio.playCountdown(count);
        } else {
          clearInterval(cdInterval);
          setGameState('playing');
          startGameplayTimer(session.seed);
        }
      }, 1000);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PASS_REQUIRED') {
        setShowPaywall(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Execute deliberate clear on an eligible group.
   */
  const executeClear = useCallback(
    (origin: GridPos, group: GridPos[]) => {
      const current = engineStateRef.current;
      if (!current || gameState !== 'playing') return;

      const fruitType = current.grid[origin.r][origin.c];
      const groupSize = group.length;
      const scoring = calculateGroupScorePreview(groupSize, current.config);

      setGameState('animating');
      justSmashedRef.current = true;
      setTimeout(() => {
        justSmashedRef.current = false;
      }, 300);

      // Audio & Haptics
      audio.playPop(groupSize);
      if (groupSize >= 5) {
        audio.playBonus();
        setMegaSmashBanner(`💥 BIG SMASH +${scoring.bonus} BONUS!`);
        setScreenPulse(true);
        setTimeout(() => setScreenPulse(false), 300);
        setTimeout(() => setMegaSmashBanner(null), 1200);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([30, 50, 30]);
        }
      } else {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(15);
        }
      }

      // Mark clearing cells with ripple timing
      const clearingSet = new Set<string>();
      group.forEach((p) => clearingSet.add(`${p.r},${p.c}`));
      setClearingCells(clearingSet);

      // Generate juice droplets and floating score markers
      const juiceColors = getFruitJuiceColors(fruitType);
      const newDroplets: JuiceDroplet[] = [];
      const newFloatingScores: FloatingScore[] = [];

      group.forEach((p, idx) => {
        // Floating +15 per fruit
        newFloatingScores.push({
          id: `score-${p.r}-${p.c}-${Date.now()}-${idx}`,
          xPct: ((p.c + 0.5) / 7) * 100,
          yPct: ((p.r + 0.5) / 7) * 100,
          text: `+${current.config.pointsPerFruit}`,
        });

        // Juice droplets capped by device tier
        const maxTierParticles = deviceTierManager.getLimits().maxParticlesPerBurst;
        const dropsPerTile = Math.max(1, Math.min(4, Math.floor(maxTierParticles / Math.max(1, group.length))));
        for (let i = 0; i < dropsPerTile; i++) {
          if (newDroplets.length >= maxTierParticles) break;
          const angle = (i * Math.PI) / 2 + (Math.random() * 0.4 - 0.2);
          const dist = 24 + Math.random() * 22;
          newDroplets.push({
            id: `juice-${p.r}-${p.c}-${i}-${Date.now()}`,
            xPct: ((p.c + 0.5) / 7) * 100,
            yPct: ((p.r + 0.5) / 7) * 100,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist,
            color: juiceColors.particle,
            size: 4 + Math.random() * 3,
          });
        }
      });

      // Unified total points popup at center of group
      const avgR = group.reduce((sum, p) => sum + p.r, 0) / group.length;
      const avgC = group.reduce((sum, p) => sum + p.c, 0) / group.length;
      newFloatingScores.push({
        id: `total-${Date.now()}`,
        xPct: ((avgC + 0.5) / 7) * 100,
        yPct: ((avgR + 0.5) / 7) * 100,
        text: `+${scoring.totalPoints} pts`,
        isBig: true,
      });

      setJuiceDroplets(newDroplets);
      setFloatingScores(newFloatingScores);

      // Clear floating particles after 600ms
      setTimeout(() => {
        setJuiceDroplets([]);
        setFloatingScores([]);
      }, 650);

      // After squash/pop ripple (180ms), update engine state and trigger gravity drop
      setTimeout(() => {
        const elapsed = getElapsedMs(startTimeRef.current);
        const action: FruitSmashAction = { type: 'TAP', r: origin.r, c: origin.c, t: elapsed };
        const nextState = engine.reduce(current, action);
        const updatedActions = [...actionsRef.current, action];

        // Track columns that will drop
        const droppingCells = new Set<string>();
        for (let c = 0; c < 7; c++) {
          const colCleared = group.filter((p) => p.c === c);
          if (colCleared.length > 0) {
            for (let r = 0; r < 7; r++) {
              droppingCells.add(`${r},${c}`);
            }
          }
        }

        setClearingCells(new Set());
        setFallingCells(droppingCells);
        setEngineState(nextState);
        setActions(updatedActions);

        if (!current.isTargetReached && nextState.isTargetReached) {
          setGoalReachedFlash(true);
          audio.playWin();
        }

        // Allow gravity drop to settle (240ms) then re-enable interaction
        setTimeout(() => {
          setFallingCells(new Set());
          if (nextState.isComplete) {
            handleGameFinish(updatedActions, seedRef.current);
          } else {
            setGameState('playing');
          }
        }, 240);
      }, 180);
    },
    [gameState, handleGameFinish]
  );

  // DELIBERATE INPUT: Pointer Down on tile
  const handleTilePointerDown = (r: number, c: number, e: React.PointerEvent) => {
    if (gameState !== 'playing' || !engineState) return;
    isPointerDownRef.current = true;
    (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);

    const group = engine.findConnectedGroup(engineState.grid, r, c);
    if (group.length < engineState.config.minGroupSize) {
      // Single fruit tap: shake and soft thud, no points and no clear
      setShakingCell({ r, c });
      audio.playThud();
      setTimeout(() => setShakingCell(null), 350);
      setActiveGroup(null);
      setPressedOrigin(null);
      setCurrentHoveredPos(null);
      return;
    }

    // Valid group: deliberate highlight and score preview chip
    audio.playTap();
    setActiveGroup(group);
    setPressedOrigin({ r, c });
    setCurrentHoveredPos({ r, c });
  };

  // Pointer Move: sliding off group cancels selection with no penalty
  const handleTilePointerMove = (r: number, c: number) => {
    if (!isPointerDownRef.current || !activeGroup) return;
    setCurrentHoveredPos((prev) => {
      if (prev && prev.r === r && prev.c === c) return prev;
      return { r, c };
    });
  };

  // Pointer Up: Release on the same group to clear
  const handleTilePointerUp = (r: number, c: number) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    if (activeGroup && pressedOrigin) {
      const isInside = isPosInGroup({ r, c }, activeGroup);
      if (isInside) {
        executeClear(pressedOrigin, activeGroup);
      }
    }

    setActiveGroup(null);
    setPressedOrigin(null);
    setCurrentHoveredPos(null);
  };

  // Pointer Cancel or leave board
  const handleBoardPointerCancel = () => {
    isPointerDownRef.current = false;
    setActiveGroup(null);
    setPressedOrigin(null);
    setCurrentHoveredPos(null);
  };

  // Desktop Hover: Subtle highlight without clearing
  const handleTileMouseEnter = (r: number, c: number) => {
    if (isPointerDownRef.current || gameState !== 'playing' || !engineState) return;
    const group = engine.findConnectedGroup(engineState.grid, r, c);
    setHoveredGroup(group.length >= 2 ? group : null);
  };

  const handleTileMouseLeave = () => {
    if (isPointerDownRef.current) return;
    setHoveredGroup(null);
  };

  // Direct Click fallback for keyboard/test automation
  const handleTileClick = (r: number, c: number) => {
    if (justSmashedRef.current || gameState !== 'playing' || !engineState) return;
    const group = engine.findConnectedGroup(engineState.grid, r, c);
    if (group.length >= engineState.config.minGroupSize) {
      executeClear({ r, c }, group);
    } else {
      setShakingCell({ r, c });
      audio.playThud();
      setTimeout(() => setShakingCell(null), 350);
    }
  };

  // End round early directly (for smoke test & immediate finish)
  const handleEndRoundEarly = () => {
    const elapsed = getElapsedMs(startTimeRef.current);
    const finishAction: FruitSmashAction = { type: 'FINISH', t: elapsed };
    const updated = [...actions, finishAction];
    handleGameFinish(updated, seed);
  };

  // Confirm quit round
  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    handleEndRoundEarly();
  };

  const handleResetFreePlays = () => {
    resetDemoPlays('fruit-smash');
    refreshStatus();
  };

  // Group preview score
  const groupPreview = useMemo(() => {
    if (!activeGroup || !engineState) return null;
    return calculateGroupScorePreview(activeGroup.length, engineState.config);
  }, [activeGroup, engineState]);

  // Is release currently cancelled?
  const isCancelledBySlide = useMemo(() => {
    if (!activeGroup) return false;
    return shouldCancelRelease(currentHoveredPos, activeGroup);
  }, [currentHoveredPos, activeGroup]);

  const targetScore = engineState?.config.targetScore ?? 600;
  const progressPercent = Math.min(100, Math.round((displayScore / targetScore) * 100));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-2 sm:px-4 py-3 space-y-3 font-sans select-none">
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Fruit Smash"
      />

      {/* Top Header Bar: Free Plays badge, Sound Toggle */}
      <div className="flex items-center justify-between text-xs font-semibold px-1">
        <span className="bg-purple-900/90 text-yellow-300 border border-yellow-400/30 px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          Free plays: {trialsRemaining} left
        </span>

        <button
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            audio.setMuted(!next);
          }}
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

      {/* Quiet Muted Row: Reset Free Plays & Demo build tag */}
      <div className="flex items-center justify-between text-[11px] text-purple-300/70 px-1">
        <button
          onClick={handleResetFreePlays}
          className="hover:text-yellow-300 underline underline-offset-2 transition-colors cursor-pointer"
        >
          Reset Demo Free Plays
        </button>
        <span className="text-[10px] text-yellow-400/80 bg-yellow-400/10 px-1.5 py-0.5 rounded border border-yellow-400/20">
          Demo build
        </span>
      </div>

      {/* 1. IDLE STATE: PRD RULES & HOW TO PLAY PANEL */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border border-purple-700/60 rounded-3xl p-5 sm:p-6 text-center space-y-5 shadow-xl text-white">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/15 border border-yellow-400/30 flex items-center justify-center text-3xl shadow-inner shadow-yellow-400/10">
            🍉
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide mb-1 font-heading">
              Fruit Smash
            </h1>
            <p className="text-xs text-purple-200">
              Fruit-matching collapse puzzle: smash connected groups of matching fruits!
            </p>
          </div>

          {/* How to Play Rules Panel */}
          <div className="bg-purple-950/70 border border-purple-800/80 rounded-2xl p-3.5 text-left space-y-2 text-xs text-purple-200">
            <div className="font-bold text-yellow-400 text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <span>📜 How to Play (Rules)</span>
            </div>
            <ul className="space-y-1.5 list-disc list-inside text-[11px] text-purple-100/90 leading-relaxed">
              <li>
                <strong className="text-white">Fruit Matching:</strong> Tap connected groups of <strong>2 or more</strong> matching fruits to smash them.
              </li>
              <li>
                <strong className="text-white">60 Seconds Round:</strong> Smash as fast as you can before the clock runs out.
              </li>
              <li>
                <strong className="text-white">Scoring:</strong> <strong>+15 points</strong> per cleared fruit.
              </li>
              <li>
                <strong className="text-amber-300">Mega Smash:</strong> Clear <strong>5 or more</strong> fruits together for a <strong>+50 point bonus</strong>!
              </li>
              <li>
                <strong className="text-yellow-400">Round Success:</strong> Reach <strong>600 points</strong> within the 60s time limit.
              </li>
              <li>
                <strong className="text-white">Deliberate Tap:</strong> Press to preview points; release to smash. Slide away to cancel safely.
              </li>
              <li>
                <strong className="text-white">Fair Competition:</strong> No boosts, shuffles, extra time, or hints. Same seed = same course!
              </li>
            </ul>
          </div>

          {/* Personal Best & Free Plays stats */}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="bg-purple-900/60 rounded-xl p-3 border border-purple-800/70">
              <span className="text-xs text-purple-300 block">Personal Best</span>
              <span className="text-lg font-black text-yellow-400">
                {personalBest !== null ? `${personalBest} pts` : '—'}
              </span>
            </div>
            <div className="bg-purple-900/60 rounded-xl p-3 border border-purple-800/70">
              <span className="text-xs text-purple-300 block">Free Plays Left</span>
              <span className="text-lg font-black text-white">
                {trialsRemaining} / 3
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={handleStartGame}
              className="w-full py-3 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-purple-950 font-black text-sm rounded-xl shadow-lg shadow-yellow-400/20 active:scale-95 transition-all cursor-pointer"
            >
              Start Game
            </button>

            {onBackToGames ? (
              <button
                onClick={onBackToGames}
                className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors cursor-pointer"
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
        </div>
      )}

      {/* 2. COUNTDOWN OVERLAY */}
      {gameState === 'countdown' && (
        <div className="min-h-[460px] bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border border-purple-700/80 rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-2xl">
          <span className="text-xs font-bold uppercase tracking-widest text-purple-300">
            Get Ready to Smash!
          </span>
          <div className="w-28 h-28 rounded-full bg-yellow-400/20 border-4 border-yellow-400 flex items-center justify-center shadow-[0_0_30px_rgba(250,204,21,0.5)]">
            <span className="text-6xl font-black text-yellow-400 animate-ping">
              {countdownValue}
            </span>
          </div>
          <p className="text-xs text-purple-200">
            Reach 600 points in 60 seconds • Groups of 5+ give +50 bonus!
          </p>
        </div>
      )}

      {/* 3. PLAYING & ANIMATING STATES */}
      {(gameState === 'playing' || gameState === 'animating') && engineState && (
        <div className={`space-y-3 ${screenPulse ? 'animate-camera-pulse' : ''}`}>
          {/* SINGLE-ROW HUD: Score, Progress to 600, Time */}
          <div className="bg-gradient-to-r from-purple-950 via-purple-900 to-purple-950 border border-purple-700/80 rounded-2xl p-2.5 sm:p-3 shadow-lg flex items-center justify-between text-white gap-2">
            {/* Score */}
            <div className="min-w-[70px]">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                Score
              </span>
              <span className="text-base sm:text-lg font-black text-yellow-400 tabular-nums">
                {displayScore}
              </span>
            </div>

            {/* Central Progress Bar with 600 Goal Marker */}
            <div className="flex-1 px-1">
              <div className="flex justify-between items-center text-[10px] font-bold mb-1">
                <span className="text-purple-300">Target Goal</span>
                <span
                  className={
                    engineState.isTargetReached ? 'text-yellow-300 font-black' : 'text-purple-200'
                  }
                >
                  {engineState.isTargetReached ? '🎉 Goal 600 Reached!' : 'Goal 600'}
                </span>
              </div>
              <div className="relative w-full bg-purple-950/80 rounded-full h-2.5 overflow-hidden border border-purple-800">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    engineState.isTargetReached || goalReachedFlash
                      ? 'bg-gradient-to-r from-yellow-300 to-amber-400 animate-goal-flash shadow-[0_0_12px_rgba(250,204,21,0.9)]'
                      : 'bg-gradient-to-r from-yellow-500 to-yellow-300'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Timer */}
            <div className="text-right min-w-[55px]">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block">
                Time
              </span>
              <span
                className={`text-base sm:text-lg font-black tabular-nums ${
                  timeRemainingSeconds <= 5
                    ? 'text-rose-400 animate-pulse'
                    : timeRemainingSeconds <= 15
                    ? 'text-yellow-300'
                    : 'text-white'
                }`}
              >
                {timeRemainingSeconds}s
              </span>
            </div>
          </div>

          {/* PLAYFIELD STAGE: Purple-900 to 700 with rounded rim and soft glow */}
          <div
            ref={gridContainerRef}
            onPointerCancel={handleBoardPointerCancel}
            onPointerLeave={handleBoardPointerCancel}
            style={{ touchAction: 'none', contain: 'layout style', willChange: 'transform' }}
            className="relative bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border-2 border-purple-700/80 rounded-3xl p-2 sm:p-2.5 shadow-2xl mx-auto select-none"
          >
            {/* Mega Smash Banner Overlay */}
            {megaSmashBanner && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-950 font-black text-xs px-3.5 py-1 rounded-full shadow-lg border border-yellow-200 animate-bounce pointer-events-none whitespace-nowrap">
                {megaSmashBanner}
              </div>
            )}

            {/* Deliberate Selection Preview Chip */}
            {activeGroup && groupPreview && (
              <div
                className={`absolute top-2 left-1/2 -translate-x-1/2 z-30 font-black text-xs px-3 py-1 rounded-full shadow-xl transition-all duration-150 pointer-events-none whitespace-nowrap border ${
                  isCancelledBySlide
                    ? 'bg-rose-950/90 text-rose-300 border-rose-500/80'
                    : 'bg-purple-950/95 text-yellow-300 border-yellow-400/70 shadow-[0_0_12px_rgba(250,204,21,0.4)]'
                }`}
              >
                {isCancelledBySlide
                  ? 'Slide back or release to cancel'
                  : `Smash: ${groupPreview.previewText}`}
              </div>
            )}

            {/* 7x7 Grid of Fruit Tiles (minimum 44px touch targets on mobile) */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 justify-items-center">
              {engineState.grid.map((row, r) =>
                row.map((fruitType, c) => {
                  const cellKey = `${r},${c}`;
                  const isSelected = isPosInGroup({ r, c }, activeGroup);
                  const isHovered = isPosInGroup({ r, c }, hoveredGroup);
                  const isClearing = clearingCells.has(cellKey);
                  const isFalling = fallingCells.has(cellKey);
                  const isShaking = shakingCell?.r === r && shakingCell?.c === c;

                  // Dim non-selected tiles when user is holding a selection
                  const isDimmed = activeGroup !== null && !isSelected;

                  return (
                    <button
                      key={cellKey}
                      data-testid={`fruit-${r}-${c}`}
                      aria-label={`Fruit at row ${r} column ${c}: ${fruitType}`}
                      onPointerDown={(e) => handleTilePointerDown(r, c, e)}
                      onPointerMove={() => handleTilePointerMove(r, c)}
                      onPointerUp={() => handleTilePointerUp(r, c)}
                      onMouseEnter={() => handleTileMouseEnter(r, c)}
                      onMouseLeave={handleTileMouseLeave}
                      onClick={() => handleTileClick(r, c)}
                      disabled={gameState === 'animating'}
                      className={`relative min-w-[44px] min-h-[44px] aspect-square w-full rounded-xl sm:rounded-2xl flex items-center justify-center p-1 cursor-pointer transition-all duration-150 ${
                        isSelected
                          ? 'bg-purple-500/30 border-2 border-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.7)] -translate-y-0.5 z-20 scale-105'
                          : isHovered
                          ? 'bg-purple-600/25 border border-purple-400/50 -translate-y-0.5'
                          : 'bg-purple-900/40 border border-purple-700/50 hover:bg-purple-800/40'
                      } ${isDimmed ? 'opacity-40' : 'opacity-100'} ${
                        isClearing ? 'animate-fruit-pop' : ''
                      } ${isFalling ? 'animate-fruit-drop' : ''} ${
                        isShaking ? 'animate-fruit-shake' : ''
                      }`}
                    >
                      <div className="w-[85%] h-[85%] flex items-center justify-center pointer-events-none">
                        <FruitIcon
                          type={fruitType}
                          isSquashed={isSelected && !isCancelledBySlide}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Juice Droplets Burst Layer */}
            {juiceDroplets.map((drop) => (
              <div
                key={drop.id}
                className="absolute rounded-full pointer-events-none animate-juice-drop z-30"
                style={
                  {
                    left: `${drop.xPct}%`,
                    top: `${drop.yPct}%`,
                    width: `${drop.size}px`,
                    height: `${drop.size}px`,
                    backgroundColor: drop.color,
                    boxShadow: deviceTierManager.getLimits().allowHeavyGlow ? `0 0 6px ${drop.color}` : 'none',
                    '--drop-x': `${drop.dx}px`,
                    '--drop-y': `${drop.dy}px`,
                  } as React.CSSProperties
                }
              />
            ))}

            {/* Floating Score Indicators */}
            {floatingScores.map((score) => (
              <div
                key={score.id}
                className={`absolute pointer-events-none font-black -translate-x-1/2 -translate-y-1/2 z-35 animate-score-float drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                  score.isBig
                    ? 'text-yellow-300 text-sm sm:text-base font-extrabold'
                    : 'text-amber-300 text-xs'
                }`}
                style={{
                  left: `${score.xPct}%`,
                  top: `${score.yPct}%`,
                }}
              >
                {score.text}
              </div>
            ))}
          </div>

          {/* Bottom Actions: End Round Early & Quit Round */}
          <div className="flex items-center justify-between px-1 pt-1 text-xs">
            <span className="text-[11px] text-purple-300">
              Hold to preview, release to smash!
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={handleEndRoundEarly}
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
        <div className="space-y-4">
          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={handleStartGame}
            gameId="fruit-smash"
          />

          {/* PRD Outcome Card */}
          <div
            className={`rounded-2xl p-4 text-center border ${
              finishData.result.success
                ? 'bg-purple-900/80 border-yellow-400/40 text-white shadow-lg'
                : 'bg-purple-950/80 border-purple-800 text-purple-200'
            }`}
          >
            <span className="text-xs uppercase font-bold tracking-wider text-yellow-400 block">
              Smash Outcome
            </span>
            <p className="text-base font-black mt-0.5 text-white">
              {finishData.result.success
                ? `🏆 Goal Reached! (${finishData.result.score} Points in ${finishData.result.tiebreak.completionTimeSeconds}s)`
                : `Target: 600 Points • Reached ${finishData.result.score} pts`}
            </p>
            <p className="text-xs text-purple-300 mt-1">
              Taps made: {finishData.result.tiebreak.tapsMade} • Target Status:{' '}
              {finishData.result.success ? 'Success' : 'Incomplete'}
            </p>
          </div>

          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1 transition-colors cursor-pointer"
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
    </div>
  );
}
