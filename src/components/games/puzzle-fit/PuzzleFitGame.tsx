'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { PuzzleFitEngine } from '@engines/puzzle-fit';
import {
  PuzzleFitAction,
  PuzzleFitState,
} from '@engines/puzzle-fit/types';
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
  generatePiecePath,
  detectSlotFromPoint,
  getPieceGridPos,
  generateCutPattern,
  JigsawCutPattern,
  getSlotVisualState,
  TOTAL_PIECES,
  PIECE_COLS,
  CELL_WIDTH,
  CELL_HEIGHT,
} from './jigsaw-utils';
import { generatePuzzleScene, PuzzleScene } from './scene-generator';

interface PuzzleFitGameProps {
  onBackToGames?: () => void;
}

const engine = new PuzzleFitEngine();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

// Web Audio API Synthesizer (Zero audio files, OFF by default)
class PuzzleAudioSynthesizer {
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

  playPickup() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.04);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  playSnap() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch {}
  }

  playWrong() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(90, now + 0.12);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch {}
  }

  playWin() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.13, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch {}
  }
}

const audioSynth = new PuzzleAudioSynthesizer();

export function PuzzleFitGame({ onBackToGames }: PuzzleFitGameProps) {
  const [gameState, setGameState] = useState<
    'idle' | 'playing' | 'animating' | 'finished'
  >('idle');
  const [engineState, setEngineState] = useState<PuzzleFitState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [activeScene, setActiveScene] = useState<PuzzleScene | null>(null);
  const [cutPattern, setCutPattern] = useState<JigsawCutPattern | null>(null);
  const [actions, setActions] = useState<PuzzleFitAction[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState<number | null>(null);
  const [draggingPieceId, setDraggingPieceId] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [errorSlot, setErrorSlot] = useState<number | null>(null);
  const [snapSlot, setSnapSlot] = useState<number | null>(null);
  const [floatingDelta, setFloatingDelta] = useState<{
    slot: number;
    text: string;
    isPositive: boolean;
  } | null>(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(120);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [showConfirmQuit, setShowConfirmQuit] = useState<boolean>(false);
  const [showThumbModal, setShowThumbModal] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<PuzzleFitAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<PuzzleFitState | null>(null);
  const boardRef = useRef<SVGSVGElement | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);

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
      const status = await getDemoGameStatus('puzzle-fit');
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
    };
  }, []);

  const finishGame = useCallback(
    async (
      _finalState: PuzzleFitState,
      finalActions: PuzzleFitAction[]
    ) => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      setGameState('finished');
      try {
        const res = await finishDemoSession(
          'puzzle-fit',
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

  const attemptPlacement = useCallback(
    (pieceId: number, targetSlot: number) => {
      const current = engineStateRef.current;
      if (!current) return;

      // Slot already occupied
      if (current.slots[targetSlot] !== null) return;

      const t = getElapsedMs(startTimeRef.current);
      const action: PuzzleFitAction = {
        type: 'PLACE',
        pieceId,
        targetSlot,
        t,
      };

      const nextState = engine.reduce(current, action);
      const lastAttempt = nextState.history[nextState.history.length - 1];

      if (lastAttempt && lastAttempt.isCorrect) {
        // Correct placement (+100 pts)
        setSelectedPieceId(null);
        setSnapSlot(targetSlot);
        setTimeout(() => setSnapSlot(null), 500);

        setFloatingDelta({ slot: targetSlot, text: '+100', isPositive: true });
        setTimeout(() => setFloatingDelta(null), 900);

        if (soundEnabled) audioSynth.playSnap();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(25);
        }

        setEngineState(nextState);
        const nextActions = [...actionsRef.current, action];
        setActions(nextActions);

        if (engine.isFinished(nextState)) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          setIsCompleted(true);
          if (soundEnabled) audioSynth.playWin();
          setTimeout(() => {
            finishGame(nextState, nextActions);
          }, 1800);
        }
      } else {
        // Wrong placement (-5 penalty)
        setErrorSlot(targetSlot);
        setTimeout(() => setErrorSlot(null), 600);

        setFloatingDelta({ slot: targetSlot, text: '-5', isPositive: false });
        setTimeout(() => setFloatingDelta(null), 900);

        if (soundEnabled) audioSynth.playWrong();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([60, 40, 60]);
        }

        setEngineState(nextState);
        setActions((prev) => [...prev, action]);
      }
    },
    [finishGame, soundEnabled]
  );

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('puzzle-fit');
      const gameSeed = session.seed;
      setSeed(gameSeed);
      setActiveScene(generatePuzzleScene(gameSeed));
      setCutPattern(generateCutPattern(gameSeed));

      const config = engine.createConfig(gameSeed);
      const initial = engine.init(config);

      setEngineState(initial);
      setActions([]);
      setSelectedPieceId(null);
      setDraggingPieceId(null);
      setDragPos(null);
      setHoveredSlot(null);
      setErrorSlot(null);
      setSnapSlot(null);
      setFloatingDelta(null);
      setShowConfirmQuit(false);
      setIsCompleted(false);
      setTimeRemainingSeconds(120);
      setTrialsRemaining(session.trialsRemaining);
      setGameState('playing');
      startTimeRef.current = getNow();

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = setInterval(() => {
        const elapsed = getElapsedMs(startTimeRef.current);
        const remaining = Math.max(0, Math.ceil((120000 - elapsed) / 1000));
        setTimeRemainingSeconds(remaining);

        if (remaining <= 0) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          const current = engineStateRef.current;
          if (current) {
            const finishAction: PuzzleFitAction = { type: 'FINISH', t: 120000 };
            const finalState = engine.reduce(current, finishAction);
            setEngineState(finalState);
            const finalActions = [...actionsRef.current, finishAction];
            finishGame(finalState, finalActions);
          }
        }
      }, 1000);
    } catch {
      setShowPaywall(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Drag and Drop Pointer Listeners
  useEffect(() => {
    if (draggingPieceId === null) return;

    const handlePointerMove = (e: PointerEvent) => {
      setDragPos({ x: e.clientX, y: e.clientY });
      const boardEl = boardRef.current;
      const boardRect = boardEl ? boardEl.getBoundingClientRect() : null;
      const detectedSlot = detectSlotFromPoint(e.clientX, e.clientY, boardRect, 28);
      setHoveredSlot(detectedSlot);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = dragStartPosRef.current;
      const dist = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 0;

      if (dist < 8) {
        // Tap gesture: select or toggle
        setSelectedPieceId((prev) => (prev === draggingPieceId ? null : draggingPieceId));
      } else {
        // Drag gesture: calculate slot release
        const boardEl = boardRef.current;
        const boardRect = boardEl ? boardEl.getBoundingClientRect() : null;
        const detectedSlot = detectSlotFromPoint(e.clientX, e.clientY, boardRect, 28);
        if (detectedSlot !== null) {
          attemptPlacement(draggingPieceId, detectedSlot);
        }
      }

      setDraggingPieceId(null);
      setDragPos(null);
      setHoveredSlot(null);
      dragStartPosRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingPieceId, attemptPlacement]);

  const handleSlotClick = (slotIndex: number) => {
    if (gameState !== 'playing' || !engineState) return;
    if (selectedPieceId === null) return;
    attemptPlacement(selectedPieceId, slotIndex);
  };

  const handleConfirmQuit = () => {
    if (gameState !== 'playing' || !engineState) return;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setShowConfirmQuit(false);
    const t = getElapsedMs(startTimeRef.current);
    const finishAction: PuzzleFitAction = { type: 'FINISH', t };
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-[360px] mx-auto px-2 py-2 flex flex-col justify-between min-h-[580px] select-none">
      {/* Top Bar: Separate Counters & Mute Toggle */}
      <div className="flex items-center justify-between text-xs font-semibold py-1">
        <span className="bg-yellow-400 text-purple-950 font-black px-3 py-1 rounded-full text-xs shadow-sm">
          Free plays: {trialsRemaining} left
        </span>

        <div className="flex items-center gap-2">
          {gameState === 'playing' && engineState && (
            <span className="text-[11px] text-purple-200 bg-purple-900/50 px-2 py-0.5 rounded-full border border-purple-700/50">
              Mistakes: {engineState.wrongPlacementsCount} (-5 each)
            </span>
          )}
          <button
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute synthesized audio' : 'Enable synthesized audio'}
            className="p-1 rounded-lg bg-purple-950/60 border border-purple-700/50 text-white hover:text-yellow-400 transition-colors"
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
        </div>
      </div>

      {/* START SCREEN (Idle with PRD Rules Panel) */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-[#2A0F5C] to-[#1E0B42] border-2 border-purple-600/40 rounded-2xl p-4 text-center space-y-3.5 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-yellow-400/20 border-2 border-yellow-400/40 flex items-center justify-center text-3xl shadow-lg">
            🧩
          </div>

          <div>
            <h1 className="text-xl font-black text-white tracking-wide">
              Puzzle Fit
            </h1>
            <p className="text-xs text-purple-200 mt-1">
              Assemble all 12 interlocking pieces into the real jigsaw scene before the timer runs out!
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
                <span><strong>12 Interlocking Pieces:</strong> 4 columns × 3 rows cut from an original scene.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>120-Second Round:</strong> Fast puzzle assembly against the clock.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span><strong>+100 Points</strong> for each correctly snapped piece.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">•</span>
                <span><strong>-5 Points</strong> penalty for each wrong placement.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>Speed Bonus:</strong> +1 pt per unused second when all 12 pieces are completed!</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Round Success:</strong> Complete all 12 pieces before time expires.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Ranking:</strong> Highest score; fastest completion breaks a tie.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>Pure Skill:</strong> Zero hints, zero boosts, fair play only.</span>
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
            className="w-full py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-sm tracking-wide shadow-lg shadow-yellow-400/20 active:translate-y-0.5 transition-all"
          >
            START PUZZLE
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

      {/* GAMEPLAY SCREEN */}
      {gameState === 'playing' && engineState && activeScene && (
        <div className="space-y-2.5">
          {/* HUD in One Row: Score, Pieces X/12, Time, Reference Thumbnail */}
          <div className="bg-purple-950/80 border border-purple-700/60 rounded-xl px-3 py-2 flex items-center justify-between shadow-md">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Score
              </span>
              <span className="text-lg font-black text-yellow-400 leading-none">
                {engineState.score}
              </span>
            </div>

            <div className="text-center">
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Pieces
              </span>
              <span className="text-sm font-black text-white leading-none">
                {engineState.correctPlacedCount} / {TOTAL_PIECES}
              </span>
            </div>

            <div className="text-center">
              <span className="text-[9px] uppercase tracking-wider text-purple-300 block font-bold">
                Time
              </span>
              <span
                className={`text-lg font-black leading-none ${
                  timeRemainingSeconds <= 10
                    ? 'text-rose-400 animate-pulse'
                    : timeRemainingSeconds <= 30
                    ? 'text-yellow-400'
                    : 'text-white'
                }`}
              >
                {timeRemainingSeconds}s
              </span>
            </div>

            {/* Reference Thumbnail Button */}
            <button
              onClick={() => setShowThumbModal((prev) => !prev)}
              title="Click to view reference picture"
              className="flex flex-col items-center justify-center p-0.5 rounded-lg border border-purple-600/60 bg-purple-900/60 hover:border-yellow-400 transition-colors"
            >
              <div className="w-10 h-7 rounded overflow-hidden pointer-events-none">
                <svg viewBox="0 0 400 300" className="w-full h-full">
                  {activeScene.renderArtwork()}
                </svg>
              </div>
              <span className="text-[8px] text-yellow-400 font-bold mt-0.5">Ref</span>
            </button>
          </div>

          {/* Reference Modal overlay if clicked */}
          {showThumbModal && (
            <div
              onClick={() => setShowThumbModal(false)}
              className="bg-purple-950/95 border-2 border-yellow-400/80 rounded-xl p-2.5 shadow-2xl space-y-1.5 animate-snap-pop"
            >
              <div className="flex justify-between items-center text-xs font-bold text-white px-1">
                <span>Finished Scene: {activeScene.title}</span>
                <span className="text-yellow-400 text-[10px]">Tap to close</span>
              </div>
              <div className="rounded-lg overflow-hidden border border-purple-700/80">
                <svg viewBox="0 0 400 300" className="w-full h-auto">
                  {activeScene.renderArtwork()}
                </svg>
              </div>
            </div>
          )}

          {/* 3D Jigsaw Board: Felt Inset Tray (400x300 viewBox) */}
          <div className="relative rounded-2xl p-2 puzzle-board-felt border-2 border-purple-600/80 shadow-2xl overflow-hidden">
            <svg
              ref={boardRef}
              viewBox="0 0 400 300"
              className="w-full h-auto rounded-xl block touch-none"
            >
              {/* Master Scene Definition */}
              <defs>
                {activeScene.renderArtwork()}
                {/* 12 Jigsaw Clip Paths */}
                {Array.from({ length: TOTAL_PIECES }).map((_, i) => (
                  <clipPath key={`clip-${i}`} id={`board-p-clip-${i}`}>
                    <path d={generatePiecePath(i, cutPattern || undefined)} />
                  </clipPath>
                ))}
              </defs>

              {/* Plain 4x3 Cell Grid with Straight Lines (NO HINTS, NO GHOST SILHOUETTES, NO TAB/BLANK SHAPES) */}
              {Array.from({ length: TOTAL_PIECES }).map((_, slotIndex) => {
                const isFilled = engineState.slots[slotIndex] !== null;
                const col = slotIndex % PIECE_COLS;
                const row = Math.floor(slotIndex / PIECE_COLS);
                const x0 = col * CELL_WIDTH;
                const y0 = row * CELL_HEIGHT;

                const visualState = getSlotVisualState(
                  slotIndex,
                  engineState.slots,
                  hoveredSlot,
                  errorSlot,
                  selectedPieceId
                );

                if (isFilled) return null;

                const isHovered = visualState === 'hovered';
                const isErr = visualState === 'error';

                return (
                  <g key={`slot-grid-cell-${slotIndex}`}>
                    <rect
                      x={x0}
                      y={y0}
                      width={CELL_WIDTH}
                      height={CELL_HEIGHT}
                      fill={
                        isErr
                          ? 'rgba(225, 29, 72, 0.35)'
                          : isHovered
                          ? 'rgba(255, 255, 255, 0.20)'
                          : 'rgba(255, 255, 255, 0.03)'
                      }
                      stroke={
                        isErr
                          ? '#F43F5E'
                          : isHovered
                          ? 'rgba(255, 255, 255, 0.95)'
                          : 'rgba(255, 255, 255, 0.22)'
                      }
                      strokeWidth={isErr || isHovered ? 2 : 1}
                      className={`cursor-pointer transition-colors ${
                        isErr ? 'animate-slot-shake' : ''
                      }`}
                      onPointerEnter={() => {
                        if (draggingPieceId !== null || selectedPieceId !== null) {
                          setHoveredSlot(slotIndex);
                        }
                      }}
                      onPointerLeave={() => {
                        if (hoveredSlot === slotIndex) {
                          setHoveredSlot(null);
                        }
                      }}
                      onClick={() => handleSlotClick(slotIndex)}
                    />
                  </g>
                );
              })}

              {/* Correctly Placed Pieces */}
              {engineState.slots.map((placedPieceId, slotIndex) => {
                if (placedPieceId === null) return null;
                const isRecentSnap = snapSlot === slotIndex;

                return (
                  <g
                    key={`placed-${slotIndex}-${placedPieceId}`}
                    className={isRecentSnap ? 'animate-snap-pop' : ''}
                  >
                    {/* Picture Cutout */}
                    <g clipPath={`url(#board-p-clip-${placedPieceId})`}>
                      {activeScene.renderArtwork()}
                    </g>

                    {/* Cardboard Bevel Highlight / Shadow (Fades seamlessly on completion) */}
                    <path
                      d={generatePiecePath(placedPieceId, cutPattern || undefined)}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.4)"
                      strokeWidth={1.4}
                      opacity={isCompleted ? 0 : 0.85}
                      className="transition-opacity duration-700 pointer-events-none"
                    />
                    <path
                      d={generatePiecePath(placedPieceId, cutPattern || undefined)}
                      fill="none"
                      stroke="rgba(0, 0, 0, 0.45)"
                      strokeWidth={0.8}
                      opacity={isCompleted ? 0 : 0.85}
                      className="transition-opacity duration-700 pointer-events-none"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Shine Sweep Overlay on Completion */}
            {isCompleted && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
                <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine-sweep" />
              </div>
            )}

            {/* Floating Point Delta Indicator (+100 or -5) */}
            {floatingDelta && (
              <div
                style={{
                  left: `${((floatingDelta.slot % 4) + 0.5) * 25}%`,
                  top: `${(Math.floor(floatingDelta.slot / 4) + 0.5) * 33.3}%`,
                }}
                className={`absolute pointer-events-none font-black text-sm z-30 animate-float-delta ${
                  floatingDelta.isPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {floatingDelta.text}
              </div>
            )}
          </div>

          {/* Piece Tray (Horizontally scrollable strip of smaller pieces) */}
          <div className="bg-purple-950/80 border border-purple-800/80 rounded-xl p-2 shadow-inner">
            <div className="text-[10px] font-bold text-purple-300 mb-1.5 flex justify-between items-center px-1">
              <span>
                Piece Tray ({engineState.trayPieceIds.length} left)
              </span>
              <span className="text-yellow-400 text-[10px]">
                {selectedPieceId !== null ? 'Piece selected! Tap slot to fit' : 'Drag or tap a piece'}
              </span>
            </div>

            {engineState.trayPieceIds.length === 0 ? (
              <div className="text-center py-2 text-yellow-400 font-bold text-xs animate-snap-pop">
                🎉 All 12 pieces placed!
              </div>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto py-1 px-0.5 no-scrollbar touch-pan-x">
                {engineState.trayPieceIds.map((pieceId) => {
                  const { col, row } = getPieceGridPos(pieceId);
                  const isSelected = selectedPieceId === pieceId;
                  const isDragging = draggingPieceId === pieceId;

                  return (
                    <button
                      key={`tray-piece-${pieceId}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        dragStartPosRef.current = { x: e.clientX, y: e.clientY };
                        setDraggingPieceId(pieceId);
                        setDragPos({ x: e.clientX, y: e.clientY });
                        if (soundEnabled) audioSynth.playPickup();
                      }}
                      className={`flex-shrink-0 w-14 h-14 rounded-xl border-2 transition-all relative flex items-center justify-center p-0.5 touch-none ${
                        isSelected
                          ? 'border-yellow-400 ring-2 ring-yellow-400 scale-105 bg-yellow-400/20 shadow-lg'
                          : isDragging
                          ? 'opacity-30 border-purple-700 bg-purple-900/50'
                          : 'border-purple-700/80 bg-purple-900/60 hover:border-purple-500 shadow-md active:scale-95'
                      }`}
                      aria-label={`Jigsaw piece ${pieceId + 1}`}
                    >
                      <svg
                        viewBox={`${col * 100 - 22} ${row * 100 - 22} 144 144`}
                        className="w-full h-full pointer-events-none drop-shadow-sm"
                      >
                        <defs>
                          <clipPath id={`tray-clip-${pieceId}`}>
                            <path d={generatePiecePath(pieceId, cutPattern || undefined)} />
                          </clipPath>
                        </defs>
                        <g clipPath={`url(#tray-clip-${pieceId})`}>
                          {activeScene.renderArtwork()}
                        </g>
                        <path
                          d={generatePiecePath(pieceId, cutPattern || undefined)}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.55)"
                          strokeWidth={1.6}
                        />
                        <path
                          d={generatePiecePath(pieceId, cutPattern || undefined)}
                          fill="none"
                          stroke="rgba(0, 0, 0, 0.4)"
                          strokeWidth={0.8}
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Secondary Action: Quit with PRD Confirmation */}
          <div className="flex justify-between items-center text-xs px-1">
            <span className="text-[11px] text-purple-300">
              Virtual skill game only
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

      {/* Floating Dragged Piece (Lifted Cardboard with 3D Shadow & Slight Tilt) */}
      {draggingPieceId !== null && dragPos && activeScene && (
        <div
          style={{
            position: 'fixed',
            left: `${dragPos.x - 36}px`,
            top: `${dragPos.y - 36}px`,
            width: '72px',
            height: '72px',
            pointerEvents: 'none',
            zIndex: 9999,
          }}
          className="filter drop-shadow-[0_14px_24px_rgba(0,0,0,0.6)] transform scale-110 rotate-3 transition-transform"
        >
          {(() => {
            const { col, row } = getPieceGridPos(draggingPieceId);
            return (
              <svg
                viewBox={`${col * 100 - 22} ${row * 100 - 22} 144 144`}
                className="w-full h-full"
              >
                <defs>
                  <clipPath id={`drag-clip-${draggingPieceId}`}>
                    <path d={generatePiecePath(draggingPieceId, cutPattern || undefined)} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#drag-clip-${draggingPieceId})`}>
                  {activeScene.renderArtwork()}
                </g>
                <path
                  d={generatePiecePath(draggingPieceId, cutPattern || undefined)}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.7)"
                  strokeWidth={2}
                />
              </svg>
            );
          })()}
        </div>
      )}

      {/* FINISHED SCREEN */}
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

      {/* Bottom Muted Row: Demo build tag & Reset Demo Free Plays */}
      <div className="flex items-center justify-between text-[10px] text-purple-300 pt-2 border-t border-purple-900/40">
        <button
          onClick={handleResetFreePlays}
          className="hover:text-yellow-400 underline underline-offset-2 transition-colors font-medium"
        >
          Reset Demo Free Plays
        </button>
        <span className="text-[10px] text-purple-200 font-semibold px-2.5 py-0.5 rounded-full bg-purple-900/60 border border-purple-600/40 tracking-wide">
          Demo build
        </span>
      </div>

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Puzzle Fit"
      />
    </div>
  );
}
