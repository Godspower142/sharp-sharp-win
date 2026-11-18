'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { GemMatchEngine, traceMove } from '@engines/gem-match';
import {
  GemMatchAction,
  GemMatchState,
  GridPos,
} from '@engines/gem-match/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { soundManager } from '@/lib/audio/SoundManager';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import {
  Match3Board,
  Match3Theme,
  Match3TracePlayer,
  PraiseTierInfo,
  BurstParticle,
  FloatingScore,
  PitchLadder,
} from '../match3';
import { GemPiece, getGemColor, GEM_PIECE_TYPES } from './GemPieces';
import { gemAudio } from './GemMatchAudio';

interface GemMatchGameProps {
  onBackToGames?: () => void;
}

const engine = new GemMatchEngine();
const tracePlayer = new Match3TracePlayer();
const pitchLadder = new PitchLadder();

export const gemMatchTheme: Match3Theme = {
  themeId: 'gem-match',
  displayName: 'Gem Match',
  boardBgClass: 'bg-[#18092B]/90',
  boardFrameClass:
    'border-amber-400/60 bg-gradient-to-b from-[#2E1065] via-[#1E0B38] to-[#120424] shadow-[0_0_35px_rgba(251,191,36,0.18)]',
  cellBgClass: 'bg-[#260D42]/70 border border-amber-400/20 backdrop-blur-xs',
  accentColor: '#F59E0B',
  pieceTypes: GEM_PIECE_TYPES,
  renderPiece: (type: string, isSparkling?: boolean) => (
    <GemPiece type={type} isSparkling={isSparkling} />
  ),
  getPieceColor: getGemColor,
};

export function GemMatchGame({ onBackToGames }: GemMatchGameProps) {
  // Game lifecycle: 'idle' | 'countdown' | 'playing' | 'finale' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'finale' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<GemMatchState | null>(null);
  const [displayGrid, setDisplayGrid] = useState<string[][]>([]);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<GemMatchAction[]>([]);
  const [displayedScore, setDisplayedScore] = useState<number>(0);
  const [displayedRemainingMoves, setDisplayedRemainingMoves] = useState<number>(30);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Audio Toggles — SFX on, music off by default (music is synthesized oscillators).
  // Players can toggle music with the 🎵 button.
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => !soundManager.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);

  // Board visual state
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [praiseInfo, setPraiseInfo] = useState<PraiseTierInfo | null>(null);
  const [boardGlowColor, setBoardGlowColor] = useState<string | null>(null);
  const [starSweepGroup, setStarSweepGroup] = useState<{ x: number; y: number }[] | null>(null);
  const [screenShakePx, setScreenShakePx] = useState<number>(0);
  const [squashingCells, setSquashingCells] = useState<GridPos[]>([]);
  const [activeSwap, setActiveSwap] = useState<{ from: GridPos; to: GridPos; isReverting?: boolean } | null>(null);
  const [targetReachedFlash, setTargetReachedFlash] = useState<boolean>(false);

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<GemMatchAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<GemMatchState | null>(null);
  const sfxEnabledRef = useRef<boolean>(!soundManager.isMuted());
  const musicEnabledRef = useRef<boolean>(false);
  const isTargetReachedRef = useRef<boolean>(false);

  useEffect(() => {
    const handleSoundMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = !custom.detail.muted;
      setSfxEnabled(enabled);
      sfxEnabledRef.current = enabled;
    };
    const handleMusicMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = !custom.detail.muted;
      setMusicEnabled(enabled);
      musicEnabledRef.current = enabled;
    };
    window.addEventListener('ssw:sound-mute-change', handleSoundMute);
    window.addEventListener('ssw:music-mute-change', handleMusicMute);
    return () => {
      window.removeEventListener('ssw:sound-mute-change', handleSoundMute);
      window.removeEventListener('ssw:music-mute-change', handleMusicMute);
    };
  }, []);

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
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
    if (gameState === 'playing') {
      if (musicEnabled) {
        void gemAudio.startMusic();
      } else {
        gemAudio.stopMusic();
      }
    }
  }, [musicEnabled, gameState]);

  // Load demo status on mount
  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('gem-match');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Teardown music on unmount
  useEffect(() => {
    return () => {
      gemAudio.stopMusic();
      tracePlayer.stop();
    };
  }, []);

  // Handle Game Finish submission
  const handleGameFinish = useCallback(
    async (finalActions: GemMatchAction[], currentSeed: string) => {
      try {
        gemAudio.stopMusic();
        const resultData = await finishDemoSession(
          'gem-match',
          currentSeed,
          finalActions
        );
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setGameState('finished');
      } catch (err) {
        console.error('Failed to submit demo session:', err);
      }
    },
    []
  );

  // Moves-Left Finale sequence
  const startMovesLeftFinale = useCallback(
    (baseEngineState: GemMatchState, finalActions: GemMatchAction[]) => {
      setGameState('finale');
      setIsLocked(true);

      const unusedMoves = baseEngineState.movesRemaining;
      if (unusedMoves <= 0) {
        void handleGameFinish(finalActions, seedRef.current);
        return;
      }

      let currentUnused = unusedMoves;
      let runningScore = baseEngineState.score;
      let tickIndex = 0;

      const interval = setInterval(() => {
        if (currentUnused <= 0) {
          clearInterval(interval);
          setTimeout(() => {
            void handleGameFinish(finalActions, seedRef.current);
          }, 450);
          return;
        }

        currentUnused--;
        runningScore += 10;
        tickIndex++;

        gemAudio.playUnusedMoveTick(tickIndex, sfxEnabledRef.current);
        setDisplayedScore(runningScore);
        setDisplayedRemainingMoves(currentUnused);

        // Spawn +10 floating score chip
        const chipId = `finale-${Date.now()}-${tickIndex}`;
        setFloatingScores((prev) => [
          ...prev,
          {
            id: chipId,
            text: '+10',
            x: 50 + Math.sin(tickIndex * 1.2) * 18,
            y: 35,
            isBonus: true,
          },
        ]);
        setTimeout(() => {
          setFloatingScores((prev) => prev.filter((s) => s.id !== chipId));
        }, 650);
      }, 95);
    },
    [handleGameFinish]
  );

  // Start Game (3-2-1 Countdown)
  const handleStartGame = async () => {
    try {
      await soundManager.initContext();
      const session = await startDemoSession('gem-match');
      if (session.trialsRemaining <= 0) {
        setShowPaywall(true);
        return;
      }

      setSeed(session.seed);
      seedRef.current = session.seed;
      setTrialsRemaining(session.trialsRemaining);

      const config = engine.createConfig(session.seed);
      const initialEngineState = engine.init(config);

      // Start 3-2-1 Countdown
      setGameState('countdown');
      setCountdownValue(3);
      gemAudio.playCountdownTick(sfxEnabledRef.current);

      let step = 3;
      const countInterval = setInterval(() => {
        step--;
        if (step > 0) {
          setCountdownValue(step);
          gemAudio.playCountdownTick(sfxEnabledRef.current);
        } else if (step === 0) {
          setCountdownValue('MATCH!');
          gemAudio.playCountdownGo(sfxEnabledRef.current);
        } else {
          clearInterval(countInterval);

          setEngineState(initialEngineState);
          setDisplayGrid(initialEngineState.grid.map((r) => [...r]));
          setActions([]);
          actionsRef.current = [];
          setDisplayedScore(0);
          setDisplayedRemainingMoves(30);
          setGameState('playing');
          setIsLocked(false);
          isTargetReachedRef.current = false;
          pitchLadder.reset();

          startTimeRef.current = Date.now();
          if (musicEnabledRef.current) {
            void gemAudio.startMusic();
          } else {
            gemAudio.stopMusic();
          }
        }
      }, 850);
    } catch (err) {
      console.error('Failed to start demo session:', err);
    }
  };

  // Swap Request Handler from Match3Board
  const handleSwapRequest = useCallback(
    (from: GridPos, to: GridPos) => {
      if (gameState !== 'playing' || isLocked || !tracePlayer.canAcceptInput()) return;

      const current = engineStateRef.current;
      if (!current) return;

      // Lock input for cascade execution
      setIsLocked(true);
      pitchLadder.reset();

      const elapsed = Date.now() - startTimeRef.current;

      // 1. Compute deterministic move trace
      const trace = traceMove(
        current.grid,
        from,
        to,
        current.config.seed,
        current.movesUsed + 1,
        current.config
      );

      // Record SWAP action in replay log
      const swapAction: GemMatchAction = { type: 'SWAP', from, to, t: elapsed };
      const updatedActions = [...actionsRef.current, swapAction];
      setActions(updatedActions);

      // 2. Play animations from trace
      tracePlayer.play(
        trace,
        {
          onSwapStart: (f, t) => {
            setActiveSwap({ from: f, to: t });
          },
          onSwapRevert: (f, t) => {
            setActiveSwap({ from: f, to: t, isReverting: true });
            setTimeout(() => setActiveSwap(null), 140);
          },
          onSquashPieces: (positions) => {
            setSquashingCells(positions);
          },
          onClearPieces: (positions) => {
            setSquashingCells([]);
            setDisplayGrid((prev) => {
              const next = prev.map((r) => [...r]);
              positions.forEach((p) => {
                next[p.r][p.c] = '';
              });
              return next;
            });
          },
          onGravityAndRefill: (step) => {
            setDisplayGrid(step.gridAfterStep.map((r) => [...r]));
          },
          onStepScore: (points, praise, shakePx) => {
            if (praise) {
              setPraiseInfo(praise);
              setBoardGlowColor(praise.glowColor);
              setTimeout(() => {
                setPraiseInfo(null);
                setBoardGlowColor(null);
              }, 700);
            }
            if (shakePx > 0) {
              setScreenShakePx(shakePx);
              setTimeout(() => setScreenShakePx(0), 180);
            }
          },
          onSpawnParticles: (newParts) => {
            setParticles(newParts.slice(0, 20)); // cap DOM nodes to reduce lag during cascades
            setTimeout(() => setParticles([]), 600);
          },
          onSpawnFloatingScores: (scores) => {
            setFloatingScores(scores);
            setTimeout(() => setFloatingScores([]), 750);
          },
          onStarSweep: (sweepPoints) => {
            setStarSweepGroup(sweepPoints);
            setTimeout(() => setStarSweepGroup(null), 450);
          },
          onPlaySound: (event, meta) => {
            if (event === 'swap') {
              gemAudio.playSwap(sfxEnabledRef.current);
            } else if (event === 'invalid-swap') {
              gemAudio.playInvalidSwap(sfxEnabledRef.current);
            } else if (event === 'match-pop') {
              gemAudio.playCrystalShatter(meta?.step ?? 1, meta?.groupIndex ?? 0, sfxEnabledRef.current);
            } else if (event === 'group-4') {
              gemAudio.playGroup4(sfxEnabledRef.current);
            } else if (event.startsWith('cascade-tier-')) {
              gemAudio.playCascadeTier(meta?.step ?? 2, sfxEnabledRef.current);
            } else if (event === 'gravity-land') {
              gemAudio.playGravityLand(sfxEnabledRef.current);
            }
          },
          onComplete: (finalGrid) => {
            setActiveSwap(null);
            setDisplayGrid(finalGrid.map((r) => [...r]));

            // Advance engine state
            const nextEngineState = engine.reduce(current, swapAction);
            setEngineState(nextEngineState);
            setDisplayedScore(nextEngineState.score);
            setDisplayedRemainingMoves(nextEngineState.movesRemaining);
            setIsLocked(false);

            // Check target reached (700 pts)
            if (
              nextEngineState.score >= nextEngineState.config.targetScore &&
              !isTargetReachedRef.current
            ) {
              isTargetReachedRef.current = true;
              setTargetReachedFlash(true);
              gemAudio.playTargetReached(sfxEnabledRef.current);
              setTimeout(() => setTargetReachedFlash(false), 1600);
            }

            // Check game completion (30 moves exhausted or player meets target & moves out)
            if (nextEngineState.isComplete || nextEngineState.movesRemaining <= 0) {
              if (
                nextEngineState.isTargetReached &&
                nextEngineState.targetReachedAtMove !== null &&
                nextEngineState.config.maxMoves - nextEngineState.targetReachedAtMove > 0
              ) {
                // Trigger finale for unused moves
                startMovesLeftFinale(nextEngineState, updatedActions);
              } else {
                void handleGameFinish(updatedActions, seedRef.current);
              }
            }
          },
        },
        getGemColor
      );
    },
    [gameState, isLocked, handleGameFinish, startMovesLeftFinale]
  );

  // Conclude game early to claim unused move bonus once target is met
  const handleClaimBonusAndFinish = () => {
    if (!engineState || isLocked || gameState !== 'playing') return;
    const finalEngineState = engine.finishEarly(engineState);
    setEngineState(finalEngineState);
    startMovesLeftFinale(engineState, actions);
  };

  const handleResetFreePlays = () => {
    resetDemoPlays('gem-match');
    refreshStatus();
  };

  const currentScore = displayedScore;
  const targetScore = 700;
  const targetProgressPercent = Math.min(100, (currentScore / targetScore) * 100);
  const remainingMoves = displayedRemainingMoves;

  return (
    <div className="w-full max-w-[480px] mx-auto flex flex-col items-center select-none py-1">
      {/* Paywall sheet when trials are exhausted */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
      />

      {/* 1. IDLE STATE */}
      {gameState === 'idle' && (
        <div className="flex flex-col items-center justify-center p-4 text-center space-y-4 max-w-sm mx-auto my-auto min-h-[500px]">
          {/* Jewel Logo Badge */}
          <div className="relative w-22 h-22 rounded-3xl bg-gradient-to-tr from-purple-900 via-indigo-950 to-amber-500/20 p-2 shadow-2xl border border-amber-400/40 flex items-center justify-center animate-bounce-subtle">
            <GemPiece type="diamond" sizePx={58} isSparkling={true} />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">
              Gem Match
            </h1>
            <p className="text-xs text-purple-200 mt-1">
              Swap faceted gems to match 3 or more in a row! Trigger cascades to reach 700 points in 30 moves. Each unused move awards a +10 bonus!
            </p>
          </div>

          <div className="bg-[#18092B]/80 border border-amber-400/30 rounded-xl p-2.5 text-center w-full">
            <span className="text-xs font-bold text-amber-300">
              {trialsRemaining} free plays available
            </span>
          </div>

          {/* Sound & Music Controls */}
          <div className="flex items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={() => {
                const next = !sfxEnabled;
                setSfxEnabled(next);
                sfxEnabledRef.current = next;
                soundManager.setMuted(!next);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                sfxEnabled
                  ? 'bg-amber-500 border-amber-300 text-purple-950'
                  : 'bg-[#18092B]/80 border-purple-800 text-purple-300'
              }`}
            >
              <span>{sfxEnabled ? '🔊' : '🔇'}</span>
              <span>Sound {sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !musicEnabled;
                setMusicEnabled(next);
                musicEnabledRef.current = next;
                soundManager.setMusicMuted(!next);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                musicEnabled
                  ? 'bg-amber-500 border-amber-300 text-purple-950'
                  : 'bg-[#18092B]/80 border-purple-800 text-purple-300'
              }`}
            >
              <span>{musicEnabled ? '🎵' : '🔇'}</span>
              <span>Music {musicEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* How to Play Rules */}
          <div className="bg-[#18092B]/60 border border-purple-900/60 rounded-xl p-3 text-left text-xs text-purple-200 space-y-1.5 w-full">
            <div className="font-bold text-white text-[11px] uppercase tracking-wider text-amber-300">
              Rules & Scoring
            </div>
            <ul className="space-y-1 text-[11px]">
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold">•</span>
                <span><strong>Basic Match:</strong> 3 gems = 30 points (+10 per gem).</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span><strong>Big Match:</strong> 4 or more gems award an extra <strong>+50 bonus</strong>.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Target:</strong> Reach 700 points within 30 moves.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-300 font-bold">•</span>
                <span><strong>Moves-Left Bonus:</strong> +10 points per unused move once target is met!</span>
              </li>
            </ul>
          </div>

          {personalBest !== null && (
            <div className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-lg py-1.5 font-semibold w-full">
              Personal Best: <span className="font-bold">{personalBest} pts</span>
            </div>
          )}

          <button
            onClick={handleStartGame}
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-purple-950 font-black text-sm tracking-wide shadow-lg shadow-amber-400/20 active:translate-y-0.5 transition-all"
          >
            START GEM MATCH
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
        <div className="h-[460px] flex flex-col items-center justify-center text-center relative select-none">
          <div className="z-10 flex flex-col items-center animate-snap-pop">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300 mb-2">
              Ready to Match
            </span>
            <span className="text-7xl font-black text-amber-400 drop-shadow-[0_0_25px_rgba(251,191,36,0.85)]">
              {countdownValue}
            </span>
          </div>
        </div>
      )}

      {/* 3. PLAYING / FINALE STATE */}
      {(gameState === 'playing' || gameState === 'finale') && (
        <div className="space-y-2.5 max-w-[480px] mx-auto w-full">
          {/* Top HUD: Moves, Target Live Bar, Score */}
          <div className="bg-[#18092B]/90 border border-amber-400/40 rounded-2xl px-3 py-2 space-y-2 shadow-lg shadow-purple-950/40">
            <div className="flex items-center justify-between text-xs font-bold">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-amber-300/80 block">
                  Score
                </span>
                <span className="text-xl font-black leading-none tabular-nums text-amber-300">
                  {currentScore}
                </span>
              </div>

              <div className="text-center">
                <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                  Target
                </span>
                <span className="text-sm font-black leading-none text-emerald-400">
                  700 pts
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-wider text-amber-300/80 block">
                    Moves Left
                  </span>
                  <span
                    className={`text-lg font-black leading-none tabular-nums ${
                      remainingMoves <= 5
                        ? 'text-rose-400 animate-pulse'
                        : 'text-white'
                    }`}
                  >
                    {remainingMoves} / 30
                  </span>
                </div>

                <div className="flex items-center gap-1 border-l border-amber-400/30 pl-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !sfxEnabled;
                      setSfxEnabled(next);
                      sfxEnabledRef.current = next;
                      soundManager.setMuted(!next);
                    }}
                    aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className="p-1 rounded-lg bg-[#18092B]/80 border border-amber-400/40 text-amber-300 hover:text-white text-xs transition-colors"
                  >
                    {sfxEnabled ? '🔊' : '🔇'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !musicEnabled;
                      setMusicEnabled(next);
                      musicEnabledRef.current = next;
                      soundManager.setMusicMuted(!next);
                      if (next && gameState === 'playing') void gemAudio.startMusic();
                      else gemAudio.stopMusic();
                    }}
                    aria-label={musicEnabled ? 'Mute music' : 'Enable music'}
                    className="px-1.5 py-1 rounded-lg bg-[#18092B]/80 border border-amber-400/40 text-amber-300 hover:text-white text-[10px] font-bold transition-colors"
                  >
                    🎵 {musicEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Target Progress Bar with Marker at 700 pts */}
            <div className="relative w-full h-2.5 bg-purple-950 rounded-full overflow-hidden border border-amber-400/30">
              <div
                style={{ width: `${targetProgressPercent}%` }}
                className={`h-full transition-all duration-300 rounded-full ${
                  targetProgressPercent >= 100
                    ? 'bg-gradient-to-r from-emerald-400 to-amber-300 shadow-[0_0_10px_#34D399]'
                    : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                }`}
              />
              {/* Target Marker at 100% */}
              <div className="absolute right-0 top-0 bottom-0 w-1 bg-amber-200 shadow-[0_0_4px_#FFF]" />
            </div>

            {/* 30 Moves Pips Counter */}
            <div className="pt-0.5">
              <div className="flex items-center justify-between text-[8px] uppercase tracking-wider text-purple-300/70 mb-1 font-semibold">
                <span>Moves Pip Tracker</span>
                <span>{30 - remainingMoves} used</span>
              </div>
              <div className="grid grid-cols-15 gap-1">
                {Array.from({ length: 30 }).map((_, idx) => {
                  const isAvailable = idx < remainingMoves;
                  return (
                    <div
                      key={`pip-${idx}`}
                      className={`h-2 rounded-full transition-all duration-200 ${
                        isAvailable
                          ? 'bg-gradient-to-t from-amber-500 to-yellow-300 shadow-[0_0_4px_rgba(251,191,36,0.8)] border border-amber-200/50'
                          : 'bg-purple-950/60 border border-purple-800/30 opacity-30 scale-90'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Target Met Flash Banner */}
          {targetReachedFlash && (
            <div className="p-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-purple-950 font-black text-center text-xs tracking-wider shadow-lg animate-bounce-subtle border border-amber-200">
              ✨ TARGET MET (700 PTS)! +10 BONUS PER UNUSED MOVE!
            </div>
          )}

          {/* Claim Bonus & Finish Early Option if Target Met */}
          {gameState === 'playing' && currentScore >= 700 && remainingMoves > 0 && (
            <div className="flex items-center justify-between bg-emerald-950/80 border border-emerald-500/50 rounded-xl px-3 py-1.5 text-xs">
              <span className="text-emerald-300 font-bold">
                Target achieved! Claim +{remainingMoves * 10} bonus now?
              </span>
              <button
                onClick={handleClaimBonusAndFinish}
                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-purple-950 font-black rounded-lg text-[11px] shadow-sm active:scale-95 transition-all"
              >
                CLAIM BONUS & FINISH
              </button>
            </div>
          )}

          {/* Responsive Match-3 Board */}
          <Match3Board
            theme={gemMatchTheme}
            grid={displayGrid}
            rows={7}
            cols={7}
            isLocked={isLocked || gameState === 'finale'}
            onSwapRequest={handleSwapRequest}
            particles={particles}
            floatingScores={floatingScores}
            praiseInfo={praiseInfo}
            boardGlowColor={boardGlowColor}
            starSweepGroup={starSweepGroup}
            screenShakePx={screenShakePx}
            squashingCells={squashingCells}
            activeSwap={activeSwap}
          />
        </div>
      )}

      {/* 4. FINISHED STATE (Shared ResultCard) */}
      {gameState === 'finished' && finishData && (
        <div className="py-4">
          <ResultCard
            score={finishData.result.score}
            personalBest={personalBest ?? undefined}
            isNewPersonalBest={finishData.isNewPersonalBest}
            isSuccess={finishData.result.success}
            trialsRemaining={trialsRemaining}
            onPlayAgain={handleStartGame}
            onBackToGames={onBackToGames}
            gameId="gem-match"
          />
        </div>
      )}

      {/* Bottom Footer Info */}
      <div className="mt-3 text-center space-y-1">
        <button
          onClick={handleResetFreePlays}
          className="text-[10px] text-purple-400/80 hover:text-amber-300 underline transition-colors"
        >
          Reset Demo Free Plays
        </button>
        <div className="text-[10px] text-purple-400/60">Demo build</div>
      </div>
    </div>
  );
}
