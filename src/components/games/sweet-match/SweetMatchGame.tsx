'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SweetMatchEngine } from '@engines/sweet-match';
import {
  GridPos,
  SweetMatchAction,
  SweetMatchState,
} from '@engines/sweet-match/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { CandyIcon } from './CandyIcons';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';

interface SweetMatchGameProps {
  onBackToGames?: () => void;
}

const engine = new SweetMatchEngine();

interface SwapAnimation {
  from: GridPos;
  to: GridPos;
  direction: 'forward' | 'reverting';
}

export function SweetMatchGame({ onBackToGames }: SweetMatchGameProps) {
  // Game lifecycle: 'idle' | 'playing' | 'animating' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'playing' | 'animating' | 'finished'
  >('idle');
  const [engineState, setEngineState] = useState<SweetMatchState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<SweetMatchAction[]>([]);
  const [selectedCell, setSelectedCell] = useState<GridPos | null>(null);
  const [swapAnim, setSwapAnim] = useState<SwapAnimation | null>(null);
  const [lastMoveFeedback, setLastMoveFeedback] = useState<string | null>(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(90);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dragStartRef = useRef<{ r: number; c: number; x: number; y: number } | null>(
    null
  );
  const isSwappingRef = useRef<boolean>(false);

  // Keep references fresh
  const actionsRef = useRef<SweetMatchAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<SweetMatchState | null>(null);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  // Load demo status on mount
  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('sweet-match');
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
      if (animationTimeoutRef.current) clearTimeout(animationTimeoutRef.current);
    };
  }, []);

  // Handle game finish
  const handleGameFinish = useCallback(
    async (finalActions: SweetMatchAction[], currentSeed: string) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      try {
        const resultData = await finishDemoSession(
          'sweet-match',
          currentSeed,
          finalActions
        );
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setGameState('finished');
      } catch (err) {
        console.error('Error finishing sweet match demo session:', err);
        setGameState('finished');
      }
    },
    []
  );

  // Start new game session
  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('sweet-match');
      const config = engine.createConfig(session.seed);
      const initialEngineState = engine.init(config);

      setSeed(session.seed);
      setEngineState(initialEngineState);
      setActions([]);
      setSelectedCell(null);
      setSwapAnim(null);
      setLastMoveFeedback(null);
      setTimeRemainingSeconds(90);
      setTrialsRemaining(session.trialsRemaining);
      setGameState('playing');
      isSwappingRef.current = false;
      startTimeRef.current = Date.now();

      // 90-second countdown timer
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        const remaining = Math.max(0, Math.ceil((90000 - elapsed) / 1000));
        setTimeRemainingSeconds(remaining);

        if (remaining <= 0) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          const finishAction: SweetMatchAction = { type: 'FINISH', t: 90000 };
          const updated = [...actionsRef.current, finishAction];
          handleGameFinish(updated, session.seed);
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

  // Core swap execution with smooth animation
  const executeSwap = useCallback(
    (from: GridPos, to: GridPos) => {
      const current = engineStateRef.current;
      if (!current || isSwappingRef.current) return;

      isSwappingRef.current = true;
      setSelectedCell(null);
      setGameState('animating');

      const elapsed = Date.now() - startTimeRef.current;
      const action: SweetMatchAction = {
        type: 'SWAP',
        from,
        to,
        t: elapsed,
      };

      const nextEngineState = engine.reduce(current, action);
      const updatedActions = [...actionsRef.current, action];
      const lastResolution =
        nextEngineState.history[nextEngineState.history.length - 1];

      // Start forward slide animation
      setSwapAnim({ from, to, direction: 'forward' });

      if (!lastResolution.isValid) {
        // Invalid swap: slide forward for 180ms, then revert back for 180ms
        animationTimeoutRef.current = setTimeout(() => {
          setSwapAnim({ from, to, direction: 'reverting' });

          animationTimeoutRef.current = setTimeout(() => {
            setSwapAnim(null);
            isSwappingRef.current = false;
            setGameState('playing');
            setLastMoveFeedback('No match formed!');
            animationTimeoutRef.current = setTimeout(() => {
              setLastMoveFeedback(null);
            }, 800);
          }, 180);
        }, 180);
        return;
      }

      // Valid swap: complete forward slide in 200ms, then commit new grid
      animationTimeoutRef.current = setTimeout(() => {
        setSwapAnim(null);
        setEngineState(nextEngineState);
        setActions(updatedActions);

        const points = lastResolution.pointsEarned;
        const comboCount = lastResolution.comboCount;
        setLastMoveFeedback(
          comboCount > 1
            ? `🍬 Sugar Combo x${comboCount}! +${points} pts`
            : `+${points} pts!`
        );

        animationTimeoutRef.current = setTimeout(() => {
          setLastMoveFeedback(null);
          isSwappingRef.current = false;

          if (nextEngineState.isComplete) {
            handleGameFinish(updatedActions, seedRef.current);
          } else {
            setGameState('playing');
          }
        }, 350);
      }, 200);
    },
    [handleGameFinish]
  );

  // Handle cell click (tap-to-swap fallback)
  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (gameState !== 'playing' || !engineState || isSwappingRef.current) return;

      if (!selectedCell) {
        setSelectedCell({ r, c });
        return;
      }

      if (selectedCell.r === r && selectedCell.c === c) {
        setSelectedCell(null);
        return;
      }

      const dist =
        Math.abs(selectedCell.r - r) + Math.abs(selectedCell.c - c);

      if (dist !== 1) {
        setSelectedCell({ r, c });
        return;
      }

      executeSwap(selectedCell, { r, c });
    },
    [gameState, engineState, selectedCell, executeSwap]
  );

  // Pointer drag/swipe gestures for smooth drag-to-swap
  const handlePointerDown = (r: number, c: number, e: React.PointerEvent) => {
    if (gameState !== 'playing' || !engineState || isSwappingRef.current) return;
    dragStartRef.current = { r, c, x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current || gameState !== 'playing' || isSwappingRef.current)
      return;

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const DRAG_THRESHOLD = 18;

    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      const { r, c } = dragStartRef.current;
      dragStartRef.current = null;

      let targetR = r;
      let targetC = c;

      if (Math.abs(dx) > Math.abs(dy)) {
        targetC = dx > 0 ? c + 1 : c - 1;
      } else {
        targetR = dy > 0 ? r + 1 : r - 1;
      }

      if (targetR >= 0 && targetR < 7 && targetC >= 0 && targetC < 7) {
        executeSwap({ r, c }, { r: targetR, c: targetC });
      }
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  // Conclude game early to record score
  const handleEndRoundEarly = () => {
    const elapsed = Date.now() - startTimeRef.current;
    const finishAction: SweetMatchAction = { type: 'FINISH', t: elapsed };
    const updated = [...actions, finishAction];
    handleGameFinish(updated, seed);
  };

  const handleResetFreePlays = () => {
    resetDemoPlays('sweet-match');
    refreshStatus();
  };

  const currentScore = engineState?.score ?? 0;
  const targetScore = engineState?.config.targetScore ?? 500;
  const targetPercent = Math.min(100, Math.round((currentScore / targetScore) * 100));

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Paywall sheet when trials are exhausted */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Sweet Match"
      />

      {/* 1. IDLE STATE */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-[#2A0F5C] via-[#3B1578] to-[#1B1033] rounded-3xl p-6 sm:p-8 text-white text-center shadow-xl border border-pink-500/20 space-y-6">
          {/* Header Bar */}
          <div className="flex items-center justify-between text-xs font-semibold text-pink-200">
            <span className="bg-pink-950/80 px-2.5 py-1 rounded-full border border-pink-500/30">
              Demo build
            </span>
            <span>Match-3 Puzzle</span>
          </div>

          {/* 3D Sweet Match Artwork */}
          <div className="w-28 h-28 mx-auto flex items-center justify-center relative">
            <Image
              src="/images/games/sweet-match-3d.png"
              alt="Sweet Match Candies"
              width={112}
              height={112}
              priority
              className="w-full h-full object-contain drop-shadow-xl animate-pulse"
            />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-heading text-white">
              Sweet Match
            </h1>
            <p className="text-xs sm:text-sm text-pink-200/80 mt-1 max-w-xs mx-auto">
              Swap delicious candies to match 3 or more. Reach 500 points in 90 seconds to win!
            </p>
          </div>

          {/* Rules Summary Card */}
          <div className="bg-white/5 rounded-2xl p-4 text-left border border-white/10 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Round Time</span>
              <span className="font-extrabold text-white">90 Seconds</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Score per Candy</span>
              <span className="font-extrabold text-white">+10 pts</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Match 4+ Bonus</span>
              <span className="font-extrabold text-pink-300">+20 pts</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Consecutive Combo</span>
              <span className="font-extrabold text-amber-300">+20 / combo</span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2">
              <span className="text-slate-300">Success Goal</span>
              <span className="font-extrabold text-emerald-400">500 Points</span>
            </div>
          </div>

          {/* Personal Best & Free Plays */}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-2xs uppercase text-slate-400 block font-semibold">
                Personal Best
              </span>
              <span className="text-lg font-black text-white">
                {personalBest !== null ? `${personalBest} pts` : '—'}
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-2xs uppercase text-slate-400 block font-semibold">
                Free Plays Left
              </span>
              <span className="text-lg font-black text-white">
                {trialsRemaining} / 3
              </span>
            </div>
          </div>

          {/* Start Button */}
          <div className="space-y-3 pt-2">
            <button
              onClick={handleStartGame}
              disabled={isLoading}
              className="w-full min-h-[48px] bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-black rounded-pill text-sm shadow-lg transition-transform active:scale-95 disabled:opacity-50"
            >
              {isLoading
                ? 'Loading...'
                : trialsRemaining > 0
                ? 'Start Game'
                : 'Unlock Pass to Play'}
            </button>

            {onBackToGames ? (
              <button
                onClick={onBackToGames}
                className="w-full text-center text-xs font-semibold text-slate-400 hover:text-white py-2"
              >
                Back to Games
              </button>
            ) : (
              <Link
                href="/games"
                className="block text-center text-xs font-semibold text-slate-400 hover:text-white py-2"
              >
                Back to Games
              </Link>
            )}
          </div>

          {/* Demo helper */}
          <div className="pt-2 border-t border-white/10">
            <button
              onClick={handleResetFreePlays}
              className="text-2xs text-pink-300 hover:text-pink-100 underline"
            >
              Reset Demo Free Plays (3)
            </button>
          </div>
        </div>
      )}

      {/* 2. PLAYING / ANIMATING STATE */}
      {(gameState === 'playing' || gameState === 'animating') && engineState && (
        <div className="space-y-3">
          {/* Top HUD: Countdown Timer, Target Progress & Score */}
          <div className="bg-slate-900 rounded-2xl p-3.5 text-white shadow-sm border border-pink-900/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-pink-300">Target Goal</span>
                <span className="font-extrabold text-white">
                  {currentScore} / {targetScore} pts
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div>
                  <span className="text-2xs uppercase text-slate-400 block text-right">Time</span>
                  <span
                    className={`font-black text-sm tabular-nums ${
                      timeRemainingSeconds <= 15
                        ? 'text-red-400 animate-pulse'
                        : 'text-amber-300'
                    }`}
                  >
                    {timeRemainingSeconds}s
                  </span>
                </div>
              </div>
            </div>

            {/* Target Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  engineState.isTargetReached
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                    : 'bg-gradient-to-r from-pink-500 to-rose-400'
                }`}
                style={{ width: `${targetPercent}%` }}
              />
            </div>

            {/* Target status banner */}
            <div className="min-h-[22px] flex items-center justify-center">
              {engineState.isTargetReached ? (
                <div className="bg-emerald-950/80 border border-emerald-500/40 rounded-xl px-2.5 py-0.5 text-2xs text-emerald-300 text-center font-bold">
                  🎉 Target Reached! Keep matching for higher score!
                </div>
              ) : (
                <div className="text-3xs text-slate-400">
                  Drag or tap to match delicious candies
                </div>
              )}
            </div>
          </div>

          {/* 7x7 Candy Board Container (Rock-Solid Positioned, Zero Layout Shift) */}
          <div
            className="relative bg-slate-950/90 rounded-3xl p-3 shadow-xl border border-pink-950/80 mx-auto select-none"
            style={{ touchAction: 'none' }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {/* FLOATING FEEDBACK BADGE (Absolute overlay, never shifts layout) */}
            {lastMoveFeedback && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-30">
                <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-1.5 rounded-full font-black text-xs shadow-2xl border-2 border-pink-200 animate-bounce">
                  {lastMoveFeedback}
                </div>
              </div>
            )}

            {/* Grid of Candies */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {engineState.grid.map((row, r) =>
                row.map((candyType, c) => {
                  const isSelected =
                    selectedCell?.r === r && selectedCell?.c === c;

                  let transformStyle: React.CSSProperties = {};

                  if (swapAnim) {
                    const isFrom =
                      swapAnim.from.r === r && swapAnim.from.c === c;
                    const isTo = swapAnim.to.r === r && swapAnim.to.c === c;

                    if (swapAnim.direction === 'forward') {
                      if (isFrom) {
                        const deltaX = (swapAnim.to.c - swapAnim.from.c) * 100;
                        const deltaY = (swapAnim.to.r - swapAnim.from.r) * 100;
                        transformStyle = {
                          transform: `translate(${deltaX}%, ${deltaY}%)`,
                          transition:
                            'transform 200ms cubic-bezier(0.25, 1, 0.5, 1)',
                          zIndex: 20,
                        };
                      } else if (isTo) {
                        const deltaX = (swapAnim.from.c - swapAnim.to.c) * 100;
                        const deltaY = (swapAnim.from.r - swapAnim.to.r) * 100;
                        transformStyle = {
                          transform: `translate(${deltaX}%, ${deltaY}%)`,
                          transition:
                            'transform 200ms cubic-bezier(0.25, 1, 0.5, 1)',
                          zIndex: 20,
                        };
                      }
                    } else if (swapAnim.direction === 'reverting') {
                      if (isFrom || isTo) {
                        transformStyle = {
                          transform: 'translate(0, 0)',
                          transition:
                            'transform 180ms cubic-bezier(0.25, 1, 0.5, 1)',
                          zIndex: 20,
                        };
                      }
                    }
                  }

                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      onPointerDown={(e) => handlePointerDown(r, c, e)}
                      disabled={gameState === 'animating'}
                      data-testid={`candy-${r}-${c}`}
                      aria-label={`Candy at row ${r} column ${c}: ${candyType}`}
                      style={transformStyle}
                      className={`aspect-square w-full rounded-xl sm:rounded-2xl flex items-center justify-center p-1 sm:p-1.5 cursor-pointer touch-none ${
                        isSelected
                          ? 'bg-white/20 ring-4 ring-pink-400 scale-105 z-10 shadow-lg'
                          : 'bg-white/5 hover:bg-white/10 active:scale-95 transition-all duration-150'
                      }`}
                    >
                      <CandyIcon
                        type={candyType}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              onClick={handleEndRoundEarly}
              className="text-xs font-semibold text-muted hover:text-ink transition-colors min-h-[44px] px-3"
            >
              End Round Early
            </button>

            <button
              onClick={() => setSelectedCell(null)}
              disabled={!selectedCell}
              className="text-xs font-semibold text-pink-600 hover:text-pink-800 disabled:opacity-40 min-h-[44px] px-3"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* 3. FINISHED / RESULT STATE */}
      {gameState === 'finished' && finishData && (
        <div className="space-y-4">
          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={handleStartGame}
          />

          {/* Outcome summary pill */}
          <div
            className={`rounded-2xl p-4 text-center border ${
              finishData.result.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-pink-50 border-pink-200 text-pink-900'
            }`}
          >
            <span className="text-xs uppercase font-bold tracking-wider block">
              Match Outcome
            </span>
            <p className="text-base font-black mt-0.5">
              {finishData.result.success
                ? `🏆 Success! Target Reached (500+ Points in ${finishData.result.tiebreak.completionTimeSeconds}s)`
                : 'Target Not Reached (Needed 500 Points)'}
            </p>
            <p className="text-xs text-muted mt-1">
              Moves made: {finishData.result.tiebreak.movesMade} • Final Score:{' '}
              {finishData.result.score} pts
            </p>
          </div>

          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="w-full text-center text-xs font-bold text-pink-600 hover:text-pink-800 min-h-[44px]"
            >
              ← Back to All Games
            </button>
          ) : (
            <Link
              href="/games"
              className="block text-center text-xs font-bold text-pink-600 hover:text-pink-800 min-h-[44px] flex items-center justify-center"
            >
              ← Back to All Games
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

