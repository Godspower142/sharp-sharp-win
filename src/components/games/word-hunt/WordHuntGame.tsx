'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { WordHuntEngine } from '@engines/word-hunt';
import {
  GridPos,
  WordHuntAction,
  WordHuntState,
} from '@engines/word-hunt/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  getWordHuntDifficulty,
  advanceWordHuntDifficulty,
  DemoFinishResult,
  WordHuntLevel,
} from '@/lib/api';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { ScreenShake } from '@/components/effects/ScreenShake';
import { WordHuntAudioSynthesizer } from './WordHuntAudio';
import {
  getSnappedLine,
  getWordFromPositions,
} from './word-hunt-math';

interface WordHuntGameProps {
  onBackToGames?: () => void;
}

const engine = new WordHuntEngine();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

export function WordHuntGame({ onBackToGames }: WordHuntGameProps) {
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<WordHuntState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<WordHuntAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(90);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Difficulty & Progression State
  const [currentLevel, setCurrentLevel] = useState<WordHuntLevel>('easy');
  const [progressionResult, setProgressionResult] = useState<{
    previousLevel: WordHuntLevel;
    newLevel: WordHuntLevel;
    advanced: boolean;
  } | null>(null);

  // Selection & Gesture State
  const [selectedLine, setSelectedLine] = useState<GridPos[]>([]);
  const [tapAnchor, setTapAnchor] = useState<GridPos | null>(null);
  const [isPointerDragging, setIsPointerDragging] = useState<boolean>(false);
  const [dragStartPos, setDragStartPos] = useState<GridPos | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [isErrorBuzzing, setIsErrorBuzzing] = useState<boolean>(false);

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<WordHuntAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<WordHuntState | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<WordHuntAudioSynthesizer>(new WordHuntAudioSynthesizer());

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
      const status = await getDemoGameStatus('word-hunt');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
      const level = getWordHuntDifficulty();
      setCurrentLevel(level);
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
    };
  }, []);

  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    audioRef.current.setMuted(!nextVal);
  };

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('word-hunt');
      const gameSeed = session.seed;
      setSeed(gameSeed);

      const activeLevel = getWordHuntDifficulty();
      setCurrentLevel(activeLevel);
      const config = engine.createConfig(gameSeed, activeLevel);
      const initial = engine.init(config);

      setEngineState(initial);
      setActions([]);
      setSelectedLine([]);
      setTapAnchor(null);
      setLastFeedback(null);
      setIsErrorBuzzing(false);
      setTimeRemainingSeconds(90);
      setTrialsRemaining(session.trialsRemaining);
      setShowQuitModal(false);
      setProgressionResult(null);

      // Start 3-2-1 countdown
      setGameState('countdown');
      setCountdownValue(3);
      audioRef.current.playTick();

      let count = 3;
      const countInterval = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdownValue(count);
          audioRef.current.playTick();
        } else if (count === 0) {
          setCountdownValue('GO!');
          audioRef.current.playTick();
        } else {
          clearInterval(countInterval);
          setGameState('playing');
          startTimeRef.current = getNow();

          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = setInterval(() => {
            const elapsed = getElapsedMs(startTimeRef.current);
            const remaining = Math.max(0, Math.ceil((90000 - elapsed) / 1000));
            setTimeRemainingSeconds(remaining);

            if (remaining <= 0) {
              if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
              const current = engineStateRef.current;
              if (current) {
                const finishAction: WordHuntAction = { type: 'FINISH', t: 90000 };
                const finalState = engine.reduce(current, finishAction);
                setEngineState(finalState);
                const finalActions = [...actionsRef.current, finishAction];
                finishGame(finalState, finalActions);
              }
            }
          }, 1000);
        }
      }, 800);
    } catch {
      setShowPaywall(true);
    } finally {
      setIsLoading(false);
    }
  };

  const finishGame = async (
    finalState: WordHuntState,
    finalActions: WordHuntAction[]
  ) => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setGameState('finished');

    const wordsFoundCount = finalState.foundWords.length;
    const isSuccess = wordsFoundCount >= finalState.config.successMinimumWords;

    if (isSuccess) {
      audioRef.current.playVictory();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([100, 50, 150]);
        } catch {
          // Ignore
        }
      }
    }

    // Advance progression based on PRD rule:
    // after a round with 7 or more words found, the next puzzle is one level up (max hard);
    // after a failed round, stay on the same level (minimum easy).
    const progression = advanceWordHuntDifficulty(wordsFoundCount);
    setProgressionResult(progression);
    setCurrentLevel(progression.newLevel);

    try {
      const res = await finishDemoSession(
        'word-hunt',
        seedRef.current,
        finalActions
      );
      setFinishData(res);
      refreshStatus();
    } catch (err) {
      console.error('Failed to submit demo score:', err);
    }
  };

  const handleEndEarly = () => {
    if (gameState !== 'playing' || !engineState) return;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    const t = getElapsedMs(startTimeRef.current);
    const finishAction: WordHuntAction = { type: 'FINISH', t };
    const finalState = engine.reduce(engineState, finishAction);
    setEngineState(finalState);
    const finalActions = [...actions, finishAction];
    setActions(finalActions);
    finishGame(finalState, finalActions);
  };

  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    handleEndEarly();
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays();
    await refreshStatus();
  };

  /**
   * Helper to evaluate a completed candidate selection against engine.
   */
  const evaluateSelection = (positions: GridPos[]): boolean => {
    if (!engineState || positions.length < 3) {
      return false;
    }

    const candidateWord = getWordFromPositions(
      engineState.puzzle.grid,
      positions
    ).toUpperCase();

    // Check forward or reverse match
    const reversedCandidate = candidateWord.split('').reverse().join('');
    const targetWord = engineState.puzzle.targets.find(
      (t) =>
        t.toUpperCase() === candidateWord || t.toUpperCase() === reversedCandidate
    );

    if (!targetWord) {
      return false;
    }

    // Check if already found
    if (engineState.foundWordKeys.includes(targetWord.toUpperCase())) {
      return false;
    }

    const t = getElapsedMs(startTimeRef.current);
    const action: WordHuntAction = {
      type: 'SELECT_WORD',
      word: targetWord,
      positions,
      t,
    };

    const nextState = engine.reduce(engineState, action);
    if (nextState.score > engineState.score) {
      setEngineState(nextState);
      const nextActions = [...actions, action];
      setActions(nextActions);
      audioRef.current.playFound();

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(40);
        } catch {
          // Ignore
        }
      }

      setLastFeedback(
        `🎉 Found "${targetWord}"! +${targetWord.length * 20} pts`
      );
      setTimeout(() => setLastFeedback(null), 1400);

      if (engine.isFinished(nextState)) {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        finishGame(nextState, nextActions);
      }
      return true;
    }

    return false;
  };

  /**
   * Calculate cell (r, c) from pointer event coordinates inside grid.
   */
  const getCellFromPointer = (
    e: React.PointerEvent<HTMLDivElement>
  ): GridPos | null => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return null;

    const cellW = rect.width / 10;
    const cellH = rect.height / 10;
    const c = Math.max(0, Math.min(9, Math.floor(x / cellW)));
    const r = Math.max(0, Math.min(9, Math.floor(y / cellH)));
    return { r, c };
  };

  // Pointer Drag Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'playing' || !engineState) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const cell = getCellFromPointer(e);
    if (!cell) return;

    setIsPointerDragging(true);
    setDragStartPos(cell);
    setSelectedLine([cell]);
    audioRef.current.playTick();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDragging || !dragStartPos || gameState !== 'playing') return;
    const cell = getCellFromPointer(e);
    if (!cell) return;

    const newLine = getSnappedLine(dragStartPos, cell, 10, 10);
    if (
      newLine.length !== selectedLine.length ||
      (newLine.length > 0 &&
        (newLine[newLine.length - 1].r !==
          selectedLine[selectedLine.length - 1]?.r ||
          newLine[newLine.length - 1].c !==
            selectedLine[selectedLine.length - 1]?.c))
    ) {
      audioRef.current.playTick();
      setSelectedLine(newLine);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDragging || gameState !== 'playing') return;
    setIsPointerDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (selectedLine.length >= 3) {
      const found = evaluateSelection(selectedLine);
      if (!found) {
        audioRef.current.playError();
        setIsErrorBuzzing(true);
        setTimeout(() => setIsErrorBuzzing(false), 300);
      }
      setSelectedLine([]);
      setTapAnchor(null);
      setDragStartPos(null);
    } else if (selectedLine.length === 1 && dragStartPos) {
      // Accessibility: Single Tap-first then tap-last
      const tapped = dragStartPos;
      if (!tapAnchor) {
        setTapAnchor(tapped);
        setSelectedLine([tapped]);
      } else if (tapAnchor.r === tapped.r && tapAnchor.c === tapped.c) {
        // Toggle off
        setTapAnchor(null);
        setSelectedLine([]);
      } else {
        // Tap last letter
        const line = getSnappedLine(tapAnchor, tapped, 10, 10);
        const found = evaluateSelection(line);
        if (!found) {
          audioRef.current.playError();
          setIsErrorBuzzing(true);
          setTimeout(() => setIsErrorBuzzing(false), 300);
          // Set new anchor
          setTapAnchor(tapped);
          setSelectedLine([tapped]);
        } else {
          setTapAnchor(null);
          setSelectedLine([]);
        }
      }
      setDragStartPos(null);
    } else {
      setSelectedLine([]);
      setDragStartPos(null);
    }
  };

  const isCellInFoundWord = (r: number, c: number): boolean => {
    if (!engineState) return false;
    return engineState.foundWords.some((fw) =>
      fw.positions.some((p) => p.r === r && p.c === c)
    );
  };

  const isCellInSelectedLine = (r: number, c: number): boolean => {
    return selectedLine.some((p) => p.r === r && p.c === c);
  };

  const candidateString =
    engineState && selectedLine.length > 0
      ? getWordFromPositions(engineState.puzzle.grid, selectedLine)
      : '';

  const getDifficultyBadge = (diff: WordHuntLevel) => {
    switch (diff) {
      case 'easy':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            Easy
          </span>
        );
      case 'medium':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
            Medium
          </span>
        );
      case 'hard':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40">
            Hard
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[440px]">
        <div className="animate-spin w-9 h-9 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-2 sm:px-4 py-3 select-none touch-none text-white">
      {/* Top Bar: Free Plays, Sound Toggle & Demo Controls */}
      <div className="flex items-center justify-between mb-2">
        <span className="inline-flex items-center gap-1.5 bg-purple-900/80 text-yellow-300 border border-yellow-400/30 px-3 py-1 rounded-full text-xs font-bold shadow-sm">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          Free plays: {trialsRemaining} left
        </span>

        <button
          onClick={handleToggleSound}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-900/60 border border-purple-700/60 text-purple-200 hover:text-white hover:border-purple-500 transition-all"
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
        >
          {soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF'}
        </button>
      </div>

      <div className="flex items-center justify-between text-[11px] text-purple-300/70 mb-3 px-1">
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

      {/* START SCREEN (IDLE) */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-purple-900 via-purple-800 to-purple-950 border border-purple-600/40 rounded-3xl p-5 sm:p-6 text-center space-y-4 shadow-2xl relative overflow-hidden">
          <div className="flex justify-center items-center gap-2 mb-1">
            <span className="text-xs uppercase tracking-wider text-purple-300 font-semibold">
              Difficulty:
            </span>
            {getDifficultyBadge(currentLevel)}
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-3xl shadow-inner">
            🔍
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">
              Word Hunt
            </h1>
            <p className="text-xs sm:text-sm text-purple-200 mt-1 max-w-xs mx-auto">
              Find 10 hidden target words in 90 seconds. 3 free plays available.
            </p>
          </div>

          {/* How to Play Accordion / Panel */}
          <div className="bg-purple-950/60 border border-purple-700/60 rounded-2xl p-3.5 text-left text-xs text-purple-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-yellow-300 text-xs uppercase tracking-wider">
                How to Play & Rules
              </span>
              <button
                onClick={() => setShowHowToPlay(!showHowToPlay)}
                className="text-[11px] text-yellow-400 hover:underline font-semibold"
              >
                {showHowToPlay ? 'Hide' : 'Details'}
              </button>
            </div>

            {showHowToPlay ? (
              <div className="pt-2 border-t border-purple-800/80 space-y-1.5 text-[11px] leading-relaxed text-purple-200">
                <p>• Drag across letters in a straight line or tap first letter then tap last letter.</p>
                <p>• Only target words of 3+ letters count. 10 words per round.</p>
                <p>• Each accepted letter: <strong className="text-yellow-300">+20 pts</strong>.</p>
                <p>• Finding all 10 words: <strong className="text-yellow-300">+100 bonus pts</strong>.</p>
                <p>• Round success: find at least <strong className="text-yellow-300">7 of 10 words</strong>.</p>
                <p>• Level progression: win (≥7) to advance up to Hard! Rankings compare scores per level.</p>
                <p>• Quitting counts as a play.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div>
                  <span className="text-purple-400 block">Round Timer:</span>
                  <span className="text-white font-bold">90s</span>
                </div>
                <div>
                  <span className="text-purple-400 block">Letter Points:</span>
                  <span className="text-yellow-300 font-bold">+20 pts / letter</span>
                </div>
                <div>
                  <span className="text-purple-400 block">All 10 Bonus:</span>
                  <span className="text-yellow-300 font-bold">+100 pts</span>
                </div>
                <div>
                  <span className="text-purple-400 block">Goal to Win:</span>
                  <span className="text-yellow-300 font-bold">≥ 7 words</span>
                </div>
              </div>
            )}
          </div>

          {personalBest !== null && (
            <div className="text-xs text-yellow-300 bg-yellow-400/10 border border-yellow-400/20 rounded-xl py-1.5">
              Personal Best: <span className="font-black">{personalBest} pts</span>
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
              className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1"
            >
              Back to Games
            </button>
          ) : (
            <Link
              href="/games"
              className="block text-center text-xs font-semibold text-purple-300 hover:text-white py-1"
            >
              ← Back to All Games
            </Link>
          )}
        </div>
      )}

      {/* COUNTDOWN OVERLAY */}
      {gameState === 'countdown' && (
        <div className="bg-gradient-to-b from-purple-900 to-purple-950 border border-purple-600/40 rounded-3xl p-8 text-center min-h-[380px] flex flex-col items-center justify-center space-y-4">
          <span className="text-xs uppercase tracking-wider text-purple-300 font-bold">
            Get Ready!
          </span>
          <div className="text-6xl font-black text-yellow-300 animate-bounce">
            {countdownValue}
          </div>
          <span className="text-xs text-purple-200">
            Topic: {engineState?.puzzle.theme}
          </span>
        </div>
      )}

      {/* GAMEPLAY STAGE */}
      {gameState === 'playing' && engineState && (
        <div className="space-y-2.5">
          {/* HUD Bar */}
          <div className="bg-gradient-to-r from-purple-900 via-purple-800 to-purple-900 border border-purple-600/40 rounded-2xl p-2.5 px-3 flex items-center justify-between shadow-md">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block font-semibold">
                Score
              </span>
              <span className="text-xl font-black text-yellow-300">
                {engineState.score}
              </span>
            </div>

            <div className="text-center">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block font-semibold">
                Found
              </span>
              <span
                className={`text-sm font-black ${
                  engineState.foundWords.length >= 7
                    ? 'text-yellow-300'
                    : 'text-white'
                }`}
              >
                {engineState.foundWords.length} / 10
              </span>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-purple-300 block font-semibold">
                Time
              </span>
              <span
                className={`text-xl font-black ${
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
          </div>

          {/* Feedback Chip / Banner */}
          {lastFeedback && (
            <div className="text-center text-xs font-black text-yellow-300 bg-purple-900/90 py-1 px-3 rounded-full border border-yellow-400/50 shadow-md animate-fade-in mx-auto w-fit">
              {lastFeedback}
            </div>
          )}

          {/* Topic Pill & Difficulty */}
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="border border-yellow-400/70 bg-purple-950/70 text-yellow-300 font-bold px-3 py-0.5 rounded-full text-xs shadow-sm truncate max-w-[240px]">
              {engineState.puzzle.theme}
            </span>
            {getDifficultyBadge(engineState.puzzle.difficulty)}
          </div>

          {/* Target Words Checklist Chips */}
          <div className="bg-purple-950/70 border border-purple-700/60 rounded-2xl p-2.5">
            <div className="flex flex-wrap gap-1.5 justify-center">
              {engineState.puzzle.targets.map((word) => {
                const isFound = engineState.foundWordKeys.includes(
                  word.toUpperCase()
                );

                return (
                  <span
                    key={`target-${word}`}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-all ${
                      isFound
                        ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/60 line-through opacity-80'
                        : 'bg-purple-900/60 text-purple-200 border-purple-700/60'
                    }`}
                  >
                    {isFound && '✓ '}
                    {word}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Preview Chip Floating Above Grid */}
          <div className="h-6 flex items-center justify-center">
            {candidateString.length > 0 ? (
              <span className="px-3 py-0.5 rounded-full bg-purple-700/90 border border-yellow-400 text-yellow-300 font-black tracking-widest text-xs shadow-md animate-fade-in">
                {candidateString}
              </span>
            ) : tapAnchor ? (
              <span className="text-[11px] text-purple-300 animate-pulse">
                Tap last letter of word
              </span>
            ) : (
              <span className="text-[11px] text-purple-300/80">
                Drag straight line or tap first & last letter
              </span>
            )}
          </div>

          {/* 10x10 Interactive Letter Grid Arena */}
          <ScreenShake active={isErrorBuzzing} intensity="subtle" className="w-full max-w-[344px] mx-auto">
            <div
              ref={gridRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`w-full aspect-square bg-gradient-to-b from-purple-950 via-purple-900 to-purple-950 border-2 ${
                isErrorBuzzing
                  ? 'border-rose-400'
                  : 'border-purple-600/60'
              } rounded-2xl p-1.5 shadow-2xl relative select-none touch-none`}
              style={{ touchAction: 'none' }}
            >
              <div className="w-full h-full grid grid-rows-10 gap-1">
                {engineState.puzzle.grid.map((row, r) => (
                  <div key={`row-${r}`} className="grid grid-cols-10 gap-1">
                    {row.map((letter, c) => {
                      const isSelected = isCellInSelectedLine(r, c);
                      const isFound = isCellInFoundWord(r, c);

                      return (
                        <div
                          key={`cell-${r}-${c}`}
                          data-r={r}
                          data-c={c}
                          className={`w-full h-full rounded-md font-black flex items-center justify-center text-xs sm:text-sm select-none transition-all ${
                            isSelected
                              ? 'bg-yellow-400 text-purple-950 font-black shadow-lg shadow-yellow-400/50 scale-105 z-10'
                              : isFound
                              ? 'bg-yellow-500/25 border border-yellow-400/70 text-yellow-300 font-black shadow-[0_0_8px_rgba(250,204,21,0.3)]'
                              : 'bg-purple-900/40 border border-purple-700/40 text-white hover:bg-purple-800/50'
                          }`}
                        >
                          {letter}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </ScreenShake>

          {/* Bottom Actions: Quit Modal trigger & Smoke test helper */}
          <div className="flex items-center justify-between text-xs px-2 pt-1">
            <button
              onClick={() => setShowQuitModal(true)}
              className="text-purple-300 hover:text-white underline underline-offset-2 transition-colors text-[11px]"
            >
              Quit Round
            </button>

            <button
              onClick={handleEndEarly}
              data-testid="end-round-early"
              className="text-purple-400/70 hover:text-purple-200 text-[10px] underline underline-offset-2 transition-colors"
            >
              End Round Early
            </button>
          </div>
        </div>
      )}

      {/* RESULT SCREEN */}
      {gameState === 'finished' && engineState && (
        <div className="bg-gradient-to-b from-purple-900 via-purple-800 to-purple-950 border border-purple-600/40 rounded-3xl p-5 sm:p-6 text-center space-y-4 shadow-2xl">
          <div className="flex justify-center items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-purple-300 font-semibold">
              Difficulty:
            </span>
            {getDifficultyBadge(engineState.puzzle.difficulty)}
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-3xl shadow-inner">
            {engineState.foundWords.length >= 7 ? '🏆' : '⏱️'}
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">
              {engineState.foundWords.length >= 7
                ? 'Round Success!'
                : 'Round Over'}
            </h2>
            <p className="text-xs text-purple-200 mt-1">
              Found {engineState.foundWords.length} of 10 words
            </p>
          </div>

          <div className="bg-purple-950/70 border border-purple-700/60 rounded-2xl p-3.5 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-purple-400 block">Final Score:</span>
              <span className="text-yellow-300 font-black text-lg">
                {engineState.score} pts
              </span>
            </div>
            <div>
              <span className="text-purple-400 block">Personal Best:</span>
              <div className="flex items-center justify-center gap-1">
                <span className="text-white font-bold text-lg">
                  {personalBest !== null ? `${personalBest} pts` : '--'}
                </span>
                {finishData?.isNewPersonalBest && (
                  <span className="text-[10px] font-bold text-yellow-300 bg-yellow-400/20 px-1.5 py-0.5 rounded border border-yellow-400/40">
                    New!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Level Progression Banner */}
          {progressionResult?.advanced ? (
            <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-2xl p-3 text-xs text-emerald-200 space-y-1">
              <span className="font-bold text-emerald-300 block">
                🎉 Level Up!
              </span>
              <span>
                You advanced from{' '}
                <strong className="capitalize">
                  {progressionResult.previousLevel}
                </strong>{' '}
                to{' '}
                <strong className="capitalize">
                  {progressionResult.newLevel}
                </strong>
                !
              </span>
            </div>
          ) : (
            <div className="bg-purple-950/50 border border-purple-800/60 rounded-2xl p-2.5 text-[11px] text-purple-300">
              Scores and rankings are compared per difficulty level ({currentLevel}).
            </div>
          )}

          <div className="space-y-2 pt-2">
            <button
              onClick={handleStartGame}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-purple-950 font-black text-base shadow-lg shadow-yellow-400/25 active:scale-[0.98] transition-all"
            >
              Play Again
            </button>

            {onBackToGames ? (
              <button
                onClick={onBackToGames}
                className="w-full text-center text-xs font-semibold text-purple-300 hover:text-white py-1"
              >
                Back to Games
              </button>
            ) : (
              <Link
                href="/games"
                className="block text-center text-xs font-semibold text-purple-300 hover:text-white py-1"
              >
                ← Back to All Games
              </Link>
            )}
          </div>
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
        gameName="Word Hunt"
      />
    </div>
  );
}
