'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { BubbleShooterEngine } from '@engines/bubble-shooter';
import {
  BubbleColor,
  BubbleShooterAction,
  BubbleShooterState,
} from '@engines/bubble-shooter/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { BubbleVisual } from './BubbleIcons';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { ScreenShake } from '@/components/effects/ScreenShake';
import { BubbleShooterAudioSynthesizer } from './BubbleShooterAudio';
import {
  calculateTargetColumn,
  isPointerOutsideBoard,
  getVerticalAimGeometry,
  GRID_COLS,
  GRID_ROWS,
  MAX_SHOTS,
  BOARD_WIDTH,
  GRID_HEIGHT,
  BOARD_HEIGHT,
  BARREL_LENGTH,
} from './bubble-aim-math';

interface BubbleShooterGameProps {
  onBackToGames?: () => void;
}

const engine = new BubbleShooterEngine();
const audio = new BubbleShooterAudioSynthesizer();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

interface FloatingScore {
  id: string;
  x: number;
  y: number;
  text: string;
}

export function BubbleShooterGame({ onBackToGames }: BubbleShooterGameProps) {
  const [gameState, setGameState] = useState<
    'idle' | 'playing' | 'animating' | 'cleared' | 'out_of_shots' | 'column_overflow' | 'finished'
  >('idle');
  const [engineState, setEngineState] = useState<BubbleShooterState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<BubbleShooterAction[]>([]);
  const [targetCol, setTargetCol] = useState<number>(3);
  const [isAiming, setIsAiming] = useState<boolean>(false);
  const [isAimCancelled, setIsAimCancelled] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [leanAngle, setLeanAngle] = useState<number>(0);
  const [columnFullShake, setColumnFullShake] = useState<boolean>(false);
  const [columnFullCol, setColumnFullCol] = useState<number | null>(null);
  const prevColRef = useRef<number>(3);

  // Smooth cannon visual lean during slide (max 5 deg toward travel direction)
  useEffect(() => {
    if (targetCol > prevColRef.current) {
      setLeanAngle(5);
    } else if (targetCol < prevColRef.current) {
      setLeanAngle(-5);
    }
    prevColRef.current = targetCol;

    const timer = setTimeout(() => {
      setLeanAngle(0);
    }, 120);

    return () => clearTimeout(timer);
  }, [targetCol]);

  // Animations & Visual FX state
  const [poppingPos, setPoppingPos] = useState<Set<string>>(new Set());
  const [fallingPos, setFallingPos] = useState<Set<string>>(new Set());
  const [settlingPos, setSettlingPos] = useState<string | null>(null);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [flyingBubble, setFlyingBubble] = useState<{
    color: BubbleColor;
    col: number;
    targetRow: number;
  } | null>(null);

  // Free play & Session state
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<BubbleShooterAction[]>([]);
  const seedRef = useRef<string>('');
  const boardRef = useRef<HTMLDivElement | null>(null);
  const engineStateRef = useRef<BubbleShooterState | null>(null);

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
      const status = await getDemoGameStatus('bubble-shooter');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      const session = await startDemoSession('bubble-shooter');
      const gameSeed = session.seed;
      setSeed(gameSeed);
      const config = engine.createConfig(gameSeed);
      const initial = engine.init(config);
      setEngineState(initial);
      setActions([]);
      setPoppingPos(new Set());
      setFallingPos(new Set());
      setSettlingPos(null);
      setFloatingScores([]);
      setFlyingBubble(null);
      setLastFeedback(null);
      setTargetCol(3);
      setIsAimCancelled(false);
      setShowQuitModal(false);
      startTimeRef.current = getNow();
      setGameState('playing');
      refreshStatus();
    } catch {
      setShowPaywall(true);
    }
  };

  const finishGame = useCallback(
    async (
      _finalState: BubbleShooterState,
      finalActions: BubbleShooterAction[]
    ) => {
      setGameState('finished');
      try {
        const res = await finishDemoSession(
          'bubble-shooter',
          seedRef.current,
          finalActions
        );
        setFinishData(res);
        refreshStatus();
      } catch (err) {
        console.error('Failed to submit demo score:', err);
      }
    },
    [refreshStatus]
  );

  const handleShotCompletion = useCallback(
    (
      stateAfterShot: BubbleShooterState,
      allActions: BubbleShooterAction[]
    ) => {
      if (stateAfterShot.isBoardCleared) {
        setGameState('cleared');
        audio.playWin(soundEnabled);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([60, 60, 120]);
        }
        setTimeout(() => {
          finishGame(stateAfterShot, allActions);
        }, 1600);
      } else if (stateAfterShot.shotsRemaining <= 0) {
        setGameState('out_of_shots');
        setTimeout(() => {
          finishGame(stateAfterShot, allActions);
        }, 1200);
      } else {
        setGameState('playing');
      }
    },
    [soundEnabled, finishGame]
  );

  const handleShoot = useCallback(
    (colToShoot: number) => {
      if (gameState !== 'playing' || !engineState) return;
      if (engineState.shotsRemaining <= 0) return;

      const clampedCol = Math.max(0, Math.min(GRID_COLS - 1, colToShoot));
      setTargetCol(clampedCol);
      setIsAiming(false);
      setIsAimCancelled(false);

      // Call the engine's OWN placement function directly
      const landing = engine.calculateLandingPosition(engineState.grid, clampedCol);
      if (!landing) {
        // Column is completely full — this is a board-locked game-over condition.
        // Show the locked overlay for 1.5s then submit the score.
        setColumnFullShake(true);
        setColumnFullCol(clampedCol);
        setLastFeedback('Board locked!');
        setGameState('column_overflow');
        setTimeout(() => {
          setColumnFullShake(false);
          setColumnFullCol(null);
        }, 400);

        // Build a FINISH action so the engine records the final state
        const t = getElapsedMs(startTimeRef.current);
        const finishAction: BubbleShooterAction = { type: 'FINISH', t };
        const finalState = engine.reduce(engineState, finishAction);
        setEngineState(finalState);
        const finalActions = [...actionsRef.current, finishAction];
        setActions(finalActions);
        actionsRef.current = finalActions;

        setTimeout(() => {
          finishGame(finalState, finalActions);
        }, 1800);
        return;
      }

      setGameState('animating');
      audio.playLaunch(soundEnabled);

      const firedColor = engineState.currentBubble;
      setFlyingBubble({
        color: firedColor,
        col: clampedCol,
        targetRow: landing.r,
      });

      const t = getElapsedMs(startTimeRef.current);
      const action: BubbleShooterAction = {
        type: 'SHOOT',
        col: clampedCol,
        t,
      };

      const nextState = engine.reduce(engineState, action);
      const lastRes = nextState.history[nextState.history.length - 1];

      // Flight animation duration (~180ms ease-in straight up)
      setTimeout(() => {
        setFlyingBubble(null);
        setSettlingPos(`${landing.r}-${landing.c}`);
        audio.playLand(soundEnabled);

        setTimeout(() => {
          setSettlingPos(null);
        }, 240);

        // Check for pops & cascading disconnected bubbles
        if (lastRes && lastRes.poppedPositions.length > 0) {
          const matchedPositions = lastRes.poppedPositions.slice(
            0,
            lastRes.poppedCount
          );
          const disconnectedPositions = lastRes.poppedPositions.slice(
            lastRes.poppedCount
          );

          // Ripple pop sequence with rising combo pitch
          matchedPositions.forEach((pos, idx) => {
            setTimeout(() => {
              setPoppingPos((prev) => new Set(prev).add(`${pos.r}-${pos.c}`));
              audio.playPop(idx, soundEnabled);
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                navigator.vibrate(15);
              }

              // Spawn floating "+20" score popups
              const scoreId = `${pos.r}-${pos.c}-${Date.now()}`;
              setFloatingScores((prev) => [
                ...prev,
                {
                  id: scoreId,
                  x: (pos.c + 0.5) * (100 / GRID_COLS),
                  y: (pos.r + 0.5) * (100 / 8),
                  text: '+20',
                },
              ]);

              setTimeout(() => {
                setFloatingScores((prev) => prev.filter((s) => s.id !== scoreId));
              }, 750);
            }, idx * 60);
          });

          // Disconnected bubbles drop with gravity
          if (disconnectedPositions.length > 0) {
            setTimeout(() => {
              disconnectedPositions.forEach((pos) => {
                setFallingPos((prev) => new Set(prev).add(`${pos.r}-${pos.c}`));
              });
            }, matchedPositions.length * 60 + 50);
          }

          const totalRemoved = lastRes.poppedCount + lastRes.disconnectedCount;
          setLastFeedback(`+${lastRes.pointsEarned} pts (${totalRemoved} popped)`);

          const totalSequenceTime =
            matchedPositions.length * 60 +
            (disconnectedPositions.length > 0 ? 320 : 150);

          setTimeout(() => {
            setEngineState(nextState);
            setActions((prev) => [...prev, action]);
            setPoppingPos(new Set());
            setFallingPos(new Set());

            handleShotCompletion(nextState, [...actionsRef.current, action]);
          }, totalSequenceTime);
        } else {
          // No pops, bubble simply stays
          setEngineState(nextState);
          setActions((prev) => [...prev, action]);
          setLastFeedback(null);
          handleShotCompletion(nextState, [...actionsRef.current, action]);
        }
      }, 180);
    },
    [gameState, engineState, soundEnabled, handleShotCompletion, finishGame]
  );

  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    if (!engineState) return;
    const t = getElapsedMs(startTimeRef.current);
    const finishAction: BubbleShooterAction = { type: 'FINISH', t };
    const finalState = engine.reduce(engineState, finishAction);
    setEngineState(finalState);
    const finalActions = [...actions, finishAction];
    setActions(finalActions);
    finishGame(finalState, finalActions);
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays();
    await refreshStatus();
  };

  // Keyboard navigation: Left/Right adjusts column, Space / Enter fires
  useEffect(() => {
    if (gameState !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setTargetCol((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setTargetCol((prev) => Math.min(GRID_COLS - 1, prev + 1));
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleShoot(targetCol);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, targetCol, handleShoot]);

  // Pointer drag aiming: Snaps to column, cancels if dragged outside board
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'playing') return;
    if (!boardRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const rect = boardRef.current.getBoundingClientRect();
    const col = calculateTargetColumn(e.clientX, rect);
    setTargetCol(col);
    setIsAiming(true);
    setIsAimCancelled(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAiming || gameState !== 'playing') return;
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();

    const isOut = isPointerOutsideBoard(e.clientX, e.clientY, rect, 20);
    setIsAimCancelled(isOut);
    if (!isOut) {
      const col = calculateTargetColumn(e.clientX, rect);
      setTargetCol(col);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAiming || gameState !== 'playing') return;
    setIsAiming(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (isAimCancelled) {
      setIsAimCancelled(false);
      return; // Cancelled without firing!
    }

    handleShoot(targetCol);
  };

  const handlePointerCancel = () => {
    setIsAiming(false);
    setIsAimCancelled(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  // Engine's own landing placement
  const landingPrediction = engineState
    ? engine.calculateLandingPosition(engineState.grid, targetCol)
    : null;

  // Single unified vertical geometry shared between board, cannon, and aim line
  const aim = landingPrediction
    ? getVerticalAimGeometry(
        targetCol,
        landingPrediction.r,
        BOARD_WIDTH,
        GRID_HEIGHT,
        BOARD_HEIGHT,
        BARREL_LENGTH
      )
    : null;

  return (
    <div className="max-w-md mx-auto px-2 sm:px-4 py-3 space-y-3 font-sans select-none">
      {/* Top Header Bar: Free Plays badge, Sound Toggle */}
      <div className="flex items-center justify-between text-xs font-semibold px-1">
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

      {/* Quiet Muted Row: Reset Free Plays & Demo build tag */}
      <div className="flex items-center justify-between text-[11px] text-purple-300/70 px-1">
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

      {/* IDLE STATE: PRD RULES & HOW TO PLAY PANEL */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border border-purple-700/60 rounded-3xl p-5 sm:p-6 text-center space-y-5 shadow-xl text-white">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/15 border border-yellow-400/30 flex items-center justify-center text-3xl shadow-inner shadow-yellow-400/10">
            🎯
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide mb-1">
              Bubble Pop
            </h1>
            <p className="text-xs text-purple-200">
              Aim-and-match arcade puzzle: connect 3 or more same-coloured bubbles!
            </p>
          </div>

          {/* How to Play Rules Panel */}
          <div className="bg-purple-950/70 border border-purple-800/80 rounded-2xl p-3.5 text-left space-y-2 text-xs text-purple-200">
            <div className="font-bold text-yellow-400 text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <span>📜 How to Play (Rules)</span>
            </div>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>
                <span className="text-white font-semibold">Match 3+:</span> Shoot
                bubbles to match 3 or more connected bubbles of the same colour.
              </li>
              <li>
                <span className="text-white font-semibold">Scoring:</span> +20 points
                for each removed bubble. Max 30 shots.
              </li>
              <li>
                <span className="text-yellow-300 font-semibold">Board Clear:</span>{' '}
                +100 bonus points if you clear the entire board!
              </li>
              <li>
                <span className="text-white font-semibold">Success:</span> Clear all
                bubbles within 30 shots. Highest score wins; fewer shots breaks tie.
              </li>
              <li>
                <span className="text-white font-semibold">Free plays:</span> 3 free
                plays available. Quitting counts as a play once started.
              </li>
              <li>
                <span className="text-purple-300">
                  No hints, boosts, extra shots or colour swaps of any kind.
                </span>
              </li>
            </ul>
          </div>

          {personalBest !== null && (
            <div className="text-xs text-yellow-300 bg-yellow-400/10 border border-yellow-400/20 rounded-xl py-1.5 font-bold">
              Personal Best: {personalBest} pts
            </div>
          )}

          <button
            onClick={handleStartGame}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-purple-950 font-black text-base shadow-lg shadow-yellow-400/25 active:scale-[0.98] transition-all"
          >
            Start Round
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

      {/* PLAYING / ANIMATING / CLEARED / OUT_OF_SHOTS ARENA */}
      {gameState !== 'idle' && gameState !== 'finished' && engineState && (
        <div className="space-y-2.5">
          {/* HUD in One Row: Score, Two Aligned Rows of 15 Ammo Dots, Shots Counter */}
          <div className="bg-purple-950/90 border border-purple-800 rounded-2xl p-2.5 shadow-md flex items-center justify-between text-white">
            <div className="min-w-[65px]">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block font-semibold">
                Score
              </span>
              <span className="text-lg font-black text-yellow-400">
                {engineState.score}
              </span>
            </div>

            {/* Two aligned rows of 15 dots (30 total ammo dots) */}
            <div className="flex flex-col items-center flex-1 px-1 max-w-[210px]">
              <div className="flex flex-col gap-1 w-full items-center">
                {/* Row 1: shots 1 to 15 */}
                <div className="flex items-center justify-between w-full max-w-[185px]">
                  {Array.from({ length: 15 }).map((_, idx) => {
                    const isSpent = idx < engineState.shotsUsed;
                    return (
                      <div
                        key={`ammo-${idx}`}
                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                          isSpent
                            ? 'bg-purple-300/25 border border-purple-400/40'
                            : 'bg-yellow-400 shadow-[0_0_5px_rgba(250,204,21,0.9)]'
                        }`}
                        title={`Shot ${idx + 1}`}
                      />
                    );
                  })}
                </div>
                {/* Row 2: shots 16 to 30 */}
                <div className="flex items-center justify-between w-full max-w-[185px]">
                  {Array.from({ length: 15 }).map((_, i) => {
                    const idx = i + 15;
                    const isSpent = idx < engineState.shotsUsed;
                    return (
                      <div
                        key={`ammo-${idx}`}
                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                          isSpent
                            ? 'bg-purple-300/25 border border-purple-400/40'
                            : 'bg-yellow-400 shadow-[0_0_5px_rgba(250,204,21,0.9)]'
                        }`}
                        title={`Shot ${idx + 1}`}
                      />
                    );
                  })}
                </div>
              </div>

              {lastFeedback && (
                <span className="text-[10px] font-bold text-yellow-300 mt-1 animate-pulse truncate max-w-[170px]">
                  {lastFeedback}
                </span>
              )}
            </div>

            <div className="text-right min-w-[75px]">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block font-semibold">
                Shots
              </span>
              <span
                className={`text-lg font-black ${
                  engineState.shotsRemaining <= 5 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {engineState.shotsRemaining} / {MAX_SHOTS}
              </span>
            </div>
          </div>

          {/* Unified Board Container: Grid + Cannon anchored at bottom center in ONE coordinate system */}
          <div
            ref={boardRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            style={{ touchAction: 'none' }}
            className={`relative w-full max-w-[340px] mx-auto bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border-2 border-purple-700/80 rounded-3xl p-2 sm:p-2.5 pb-20 shadow-2xl overflow-hidden cursor-crosshair select-none touch-none transition-all ${
              gameState === 'out_of_shots' || gameState === 'column_overflow' ? 'opacity-60 grayscale-[30%]' : ''
            }`}
          >
            {/* Target Column Highlight Beam */}
            <div
              className={`absolute top-0 bottom-0 pointer-events-none transition-all duration-120 border-x ${
                landingPrediction === null
                  ? 'bg-rose-500/10 border-rose-400/30'
                  : 'bg-yellow-400/10 border-yellow-400/20'
              } ${isAimCancelled ? 'opacity-20' : 'opacity-100'}`}
              style={{
                left: `${(targetCol / GRID_COLS) * 100}%`,
                width: `${100 / GRID_COLS}%`,
              }}
            />

            {/* Column Full Hint Tag at top of target column */}
            {landingPrediction === null && (
              <div
                className="absolute top-2 -translate-x-1/2 bg-rose-500/95 text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-30 shadow-md animate-bounce pointer-events-none whitespace-nowrap"
                style={{ left: `${((targetCol + 0.5) / GRID_COLS) * 100}%` }}
              >
                Column full
              </div>
            )}

            {/* Dotted Aim Trajectory Line: Vertical from nozzle straight up to landing cell center */}
            {aim && (isAiming || gameState === 'playing') && !flyingBubble && (
              <svg
                viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
                className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
              >
                <line
                  x1={aim.lineStart.x}
                  y1={aim.lineStart.y}
                  x2={aim.lineEnd.x}
                  y2={aim.lineEnd.y}
                  stroke="rgba(250, 204, 21, 0.9)"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  className={`transition-opacity duration-100 ${
                    isAimCancelled ? 'opacity-20' : 'opacity-100'
                  }`}
                />
              </svg>
            )}

            {/* 8x8 Square Grid (Strictly square visual grid to match engine adjacency) */}
            <div className="grid grid-rows-8 gap-1 relative z-10">
              {engineState.grid.map((row, r) => (
                <div
                  key={`r-${r}`}
                  className="grid grid-cols-8 gap-1 justify-items-center"
                >
                  {row.map((cell, c) => {
                    const cellKey = `${r}-${c}`;
                    const isPopping = poppingPos.has(cellKey);
                    const isFalling = fallingPos.has(cellKey);
                    const isSettling = settlingPos === cellKey;
                    const isLandingGhost =
                      landingPrediction &&
                      landingPrediction.r === r &&
                      landingPrediction.c === c &&
                      !cell &&
                      !flyingBubble;

                    return (
                      <div
                        key={`c-${cellKey}`}
                        onClick={() => handleShoot(c)}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center relative cursor-pointer ${
                          targetCol === c ? 'bg-purple-800/30' : ''
                        }`}
                      >
                        {cell ? (
                          <div
                            className={
                              isFalling
                                ? 'animate-bubble-drop pointer-events-none'
                                : ''
                            }
                          >
                            <BubbleVisual
                              color={cell}
                              isPopping={isPopping}
                              isSettling={isSettling}
                            />
                          </div>
                        ) : isLandingGhost ? (
                          /* ONE single ghost bubble at landing cell */
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-dashed border-yellow-400 bg-yellow-400/20 shadow-[0_0_10px_rgba(250,204,21,0.5)] animate-pulse pointer-events-none" />
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-800/25 pointer-events-none" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Flying Bubble in Motion: Launches from nozzle straight up along vertical trajectory */}
            {flyingBubble && aim && (
              <div
                className="absolute z-30 pointer-events-none animate-bubble-flight"
                style={
                  {
                    '--flight-start-x': `${((flyingBubble.col + 0.5) / GRID_COLS) * 100}%`,
                    '--flight-start-y': `${(aim.nozzle.y / BOARD_HEIGHT) * 100}%`,
                    '--flight-end-x': `${((flyingBubble.col + 0.5) / GRID_COLS) * 100}%`,
                    '--flight-end-y': `${
                      ((flyingBubble.targetRow + 0.5) / GRID_ROWS) *
                      ((GRID_HEIGHT / BOARD_HEIGHT) * 100)
                    }%`,
                  } as React.CSSProperties
                }
              >
                <BubbleVisual color={flyingBubble.color} isShooting={true} />
              </div>
            )}

            {/* Floating "+20" Score Popups */}
            {floatingScores.map((score) => (
              <div
                key={score.id}
                className="absolute z-40 pointer-events-none font-black text-xs text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] animate-score-float"
                style={{
                  left: `${score.x}%`,
                  top: `${score.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {score.text}
              </div>
            ))}

            {/* Board Cleared Rainbow Sweep Banner */}
            {gameState === 'cleared' && (
              <div className="absolute inset-0 bg-purple-950/80 backdrop-blur-xs flex flex-col items-center justify-center z-50 animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-rainbow-sweep pointer-events-none" />
                <span className="text-4xl mb-2">🎉</span>
                <div className="text-2xl font-black text-yellow-400 drop-shadow-lg text-center">
                  +100 Board Cleared!
                </div>
                <div className="text-xs text-purple-200 mt-1">
                  All bubbles popped! Amazing shot!
                </div>
              </div>
            )}

            {/* Out of Shots Banner */}
            {gameState === 'out_of_shots' && (
              <div className="absolute inset-0 bg-purple-950/85 backdrop-blur-xs flex flex-col items-center justify-center z-50">
                <span className="text-3xl mb-1">🏁</span>
                <div className="text-xl font-black text-white">Out of Shots</div>
                <div className="text-xs text-purple-300 mt-1">
                  Round complete — tallying score...
                </div>
              </div>
            )}

            {/* Board Locked Banner — shown when a column overflows (game-over) */}
            {gameState === 'column_overflow' && (
              <div className="absolute inset-0 bg-rose-950/90 backdrop-blur-xs flex flex-col items-center justify-center z-50 animate-fade-in">
                <div className="text-2xl font-black text-rose-300 drop-shadow-lg text-center">
                  Board Locked!
                </div>
                <div className="text-sm text-rose-200 mt-1 text-center px-4">
                  A column reached the top — submitting your score.
                </div>
              </div>
            )}

            {/* Horizontal Rail at bottom of board */}
            <div className="absolute bottom-5 left-3 right-3 h-3 bg-gradient-to-r from-purple-950 via-yellow-400/25 to-purple-950 border border-yellow-400/40 rounded-full shadow-inner pointer-events-none z-10 flex items-center px-1">
              <div className="w-full h-1 bg-gradient-to-r from-yellow-500/10 via-yellow-400/50 to-yellow-500/10 rounded-full shadow-[0_0_6px_rgba(250,204,21,0.5)]" />
            </div>

            {/* CANNON ON RAIL: Slides horizontally to target column center with 120ms ease */}
            <ScreenShake active={columnFullShake && columnFullCol === targetCol} intensity="subtle">
              <div
                className="absolute bottom-3 pointer-events-none z-20 transition-all duration-120 ease-out"
                style={{
                  left: `${((targetCol + 0.5) / GRID_COLS) * 100}%`,
                  transform: `translateX(-50%) rotate(${leanAngle}deg)`,
                }}
              >
                {/* Vertical Barrel pointing straight UP */}
                <div className="w-10 h-12 relative flex flex-col items-center justify-center mx-auto">
                  {/* Cannon metallic barrel */}
                  <div className="w-6 h-9 bg-gradient-to-b from-amber-400 via-yellow-500 to-purple-950 rounded-t-lg border-2 border-yellow-300 shadow-md absolute top-0" />
                  {/* Loaded Bubble sitting in barrel */}
                  <div className="relative z-10 top-0">
                    {gameState !== 'animating' ? (
                      <BubbleVisual
                        color={engineState.currentBubble}
                        size="md"
                      />
                    ) : (
                      <div className="w-8 h-8 sm:w-9 sm:h-9" />
                    )}
                  </div>
                </div>

                {/* Cannon Base / Mount: sliding yellow capsule carriage on rail */}
                <div className="w-14 h-4 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 rounded-full border-2 border-yellow-200 shadow-lg -mt-1 mx-auto flex items-center justify-center">
                  <div className="w-6 h-1.5 bg-purple-950/70 rounded-full" />
                </div>
              </div>
            </ScreenShake>

            {/* Next Bubble Preview: Sits beside the rail inside the board */}
            <div className="absolute bottom-2 left-2 sm:left-2.5 flex items-center gap-1.5 bg-purple-950/90 border border-purple-800/80 rounded-xl px-2 py-1 text-center shadow-inner z-20 pointer-events-none">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider">
                Next
              </span>
              <BubbleVisual color={engineState.nextBubble} size="sm" />
            </div>

            {/* Cancel Drag Notification Badge */}
            {isAimCancelled && isAiming && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-rose-500/90 text-white text-[11px] font-bold px-3 py-0.5 rounded-full z-40 shadow-lg animate-fade-in pointer-events-none">
                Drag released here will cancel
              </div>
            )}
          </div>

          {/* Footer Controls & Quit Trigger */}
          <div className="flex justify-between items-center text-xs text-purple-300 px-1 pt-0.5">
            <span className="text-[11px]">
              Drag to aim & release to fire, tap column, or Space / Enter
            </span>
            <button
              onClick={() => setShowQuitModal(true)}
              className="text-rose-400 hover:text-rose-300 underline underline-offset-2 transition-colors font-medium text-[11px]"
            >
              Quit Round
            </button>
          </div>
        </div>
      )}

      {/* FINISHED STATE: RESULT CARD */}
      {gameState === 'finished' && engineState && (
        <div className="space-y-4">
          <ResultCard
            score={engineState.score}
            personalBest={personalBest ?? engineState.score}
            isNewPersonalBest={
              personalBest !== null ? engineState.score > personalBest : true
            }
            trialsRemaining={trialsRemaining}
            onPlayAgain={handleStartGame}
            gameId="bubble-shooter"
          />
        </div>
      )}

      {/* Quit Confirmation Modal */}
      {showQuitModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-purple-900 to-purple-950 border border-purple-600/50 rounded-2xl p-5 max-w-xs w-full text-center space-y-4 shadow-2xl animate-fade-in">
            <div className="w-12 h-12 mx-auto rounded-full bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-xl">
              ⚠️
            </div>
            <h3 className="text-base font-black text-white">Quit this round?</h3>
            <p className="text-xs text-purple-200">
              Quitting counts as a play. It still counts as a play.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setShowQuitModal(false)}
                className="py-2.5 rounded-xl bg-purple-800/80 hover:bg-purple-700 text-white font-bold text-xs border border-purple-600/40 transition-all"
              >
                Continue
              </button>
              <button
                onClick={handleConfirmQuit}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all shadow-md"
              >
                Quit Round
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Bubble Pop"
      />
    </div>
  );
}
