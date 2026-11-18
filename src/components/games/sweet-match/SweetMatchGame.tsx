'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { SweetMatchEngine, traceMove } from '@engines/sweet-match';
import {
  CANDY_TYPES,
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
import { SweetPiece, getSweetColor } from './SweetPieces';
import { sweetAudio } from './SweetAudio';

interface SweetMatchGameProps {
  onBackToGames?: () => void;
}

const engine = new SweetMatchEngine();
const tracePlayer = new Match3TracePlayer();
const pitchLadder = new PitchLadder();

export const sweetMatchTheme: Match3Theme = {
  themeId: 'sweet-match',
  displayName: 'Sweet Match',
  boardBgClass: 'bg-purple-950/80',
  boardFrameClass: 'border-purple-700/80 bg-gradient-to-b from-purple-900 to-purple-950',
  cellBgClass: 'bg-purple-900/60 border border-purple-600/30 backdrop-blur-xs',
  accentColor: '#F43F5E',
  pieceTypes: CANDY_TYPES,
  renderPiece: (type: string, isSparkling?: boolean) => (
    <SweetPiece type={type} isSparkling={isSparkling} />
  ),
  getPieceColor: getSweetColor,
};

export function SweetMatchGame({ onBackToGames }: SweetMatchGameProps) {
  // Game lifecycle: 'idle' | 'countdown' | 'playing' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<SweetMatchState | null>(null);
  const [displayGrid, setDisplayGrid] = useState<string[][]>([]);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<SweetMatchAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(90);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Audio Toggles (Sound & Music synced with SoundManager)
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => !soundManager.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => !soundManager.isMusicMuted());

  // Animation & Visual FX states
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [praiseInfo, setPraiseInfo] = useState<PraiseTierInfo | null>(null);
  const [boardGlowColor, setBoardGlowColor] = useState<string | null>(null);
  const [starSweepGroup, setStarSweepGroup] = useState<{ x: number; y: number }[] | null>(null);
  const [screenShakePx, setScreenShakePx] = useState<number>(0);
  const [squashingCells, setSquashingCells] = useState<GridPos[]>([]);
  const [activeSwap, setActiveSwap] = useState<{ from: GridPos; to: GridPos; isReverting?: boolean } | null>(null);
  const [goalReachedFlash, setGoalReachedFlash] = useState<boolean>(false);

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<SweetMatchAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<SweetMatchState | null>(null);
  const sfxEnabledRef = useRef<boolean>(!soundManager.isMuted());
  const musicEnabledRef = useRef<boolean>(!soundManager.isMusicMuted());
  const isGoalReachedRef = useRef<boolean>(false);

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
    if (musicEnabled && gameState === 'playing') {
      void sweetAudio.startMusic(true);
    } else {
      sweetAudio.stopMusic(0.3);
    }
  }, [musicEnabled, gameState]);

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
      tracePlayer.stop();
      sweetAudio.stopAll();
    };
  }, []);

  // Handle game finish
  const handleGameFinish = useCallback(
    async (finalActions: SweetMatchAction[], currentSeed: string) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      tracePlayer.stop();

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

        if (resultData.result.success) {
          sweetAudio.playWin(sfxEnabledRef.current);
        } else {
          sweetAudio.playLose(sfxEnabledRef.current);
        }
      } catch (err) {
        console.error('Error finishing sweet match demo session:', err);
        setGameState('finished');
        sweetAudio.stopMusic(0.3);
      }
    },
    []
  );

  // Start Countdown Sequence
  const startCountdown = (initialConfig: ReturnType<typeof engine.createConfig>, sessionSeed: string) => {
    setGameState('countdown');
    setCountdownValue(3);
    sweetAudio.playCountdownTick(sfxEnabledRef.current);

    setTimeout(() => {
      setCountdownValue(2);
      sweetAudio.playCountdownTick(sfxEnabledRef.current);

      setTimeout(() => {
        setCountdownValue(1);
        sweetAudio.playCountdownTick(sfxEnabledRef.current);

        setTimeout(() => {
          setCountdownValue('GO!');
          sweetAudio.playCountdownGo(sfxEnabledRef.current);

          setTimeout(() => {
            const initialEngineState = engine.init(initialConfig);
            setEngineState(initialEngineState);
            setDisplayGrid(initialEngineState.grid.map((r) => [...r]));
            setActions([]);
            actionsRef.current = [];
            setTimeRemainingSeconds(90);
            setGameState('playing');
            setIsLocked(false);
            isGoalReachedRef.current = false;
            pitchLadder.reset();

            startTimeRef.current = Date.now();
            void sweetAudio.startMusic(musicEnabledRef.current);

            // 90-second countdown timer
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = setInterval(() => {
              const elapsed = Date.now() - startTimeRef.current;
              const remaining = Math.max(0, Math.ceil((90000 - elapsed) / 1000));
              setTimeRemainingSeconds(remaining);

              // Soft warning tick on last 10 seconds
              if (remaining <= 10 && remaining > 0) {
                sweetAudio.playTimeWarning(sfxEnabledRef.current);
              }

              if (remaining <= 0) {
                if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                const finishAction: SweetMatchAction = { type: 'FINISH', t: 90000 };
                const updated = [...actionsRef.current, finishAction];
                handleGameFinish(updated, sessionSeed);
              }
            }, 1000);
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
      await soundManager.initContext();
      const session = await startDemoSession('sweet-match');
      const config = engine.createConfig(session.seed);
      setSeed(session.seed);
      setTrialsRemaining(session.trialsRemaining);
      startCountdown(config, session.seed);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PASS_REQUIRED') {
        setShowPaywall(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Swap Request Handler (Orchestrated by Match3TracePlayer)
  const handleSwapRequest = useCallback(
    (from: GridPos, to: GridPos) => {
      const current = engineStateRef.current;
      if (!current || !tracePlayer.canAcceptInput() || gameState !== 'playing') {
        return;
      }

      setIsLocked(true);
      pitchLadder.reset();
      const elapsed = Date.now() - startTimeRef.current;
      const moveIndex = current.movesMade + 1;

      // 1. Calculate pure trace from engine
      const trace = traceMove(
        current.grid,
        from,
        to,
        current.config.seed,
        moveIndex,
        current.config
      );

      // Record SWAP action in replay log
      const swapAction: SweetMatchAction = { type: 'SWAP', from, to, t: elapsed };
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
            setParticles(newParts);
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
              sweetAudio.playSwap(sfxEnabledRef.current);
            } else if (event === 'invalid-swap') {
              sweetAudio.playInvalidSwap(sfxEnabledRef.current);
            } else if (event === 'match-pop') {
              sweetAudio.playMatchPop(meta?.step ?? 1, meta?.groupIndex ?? 0, sfxEnabledRef.current);
            } else if (event === 'group-4') {
              sweetAudio.playGroup4(sfxEnabledRef.current);
            } else if (event.startsWith('cascade-tier-')) {
              sweetAudio.playCascadeTier(meta?.step ?? 2, sfxEnabledRef.current);
            } else if (event === 'gravity-land') {
              sweetAudio.playGravityLand(sfxEnabledRef.current);
            }
          },
          onComplete: (finalGrid) => {
            setActiveSwap(null);
            setDisplayGrid(finalGrid.map((r) => [...r]));

            // Advance engine state
            const nextEngineState = engine.reduce(current, swapAction);
            setEngineState(nextEngineState);
            setIsLocked(false);

            // Check goal reached (500 pts)
            if (
              nextEngineState.score >= nextEngineState.config.targetScore &&
              !isGoalReachedRef.current
            ) {
              isGoalReachedRef.current = true;
              setGoalReachedFlash(true);
              sweetAudio.playGoalReached(sfxEnabledRef.current);
              setTimeout(() => setGoalReachedFlash(false), 1400);
            }
          },
        },
        getSweetColor
      );
    },
    [gameState]
  );

  const currentScore = engineState?.score ?? 0;
  const targetScore = 500;
  const scoreProgressPercent = Math.min(100, Math.round((currentScore / targetScore) * 100));

  return (
    <div className="w-full max-w-[480px] mx-auto flex flex-col items-center select-none py-1">
      {/* 1. START / IDLE SCREEN */}
      {gameState === 'idle' && (
        <div className="flex flex-col items-center justify-center p-4 text-center space-y-4 max-w-sm mx-auto my-auto min-h-[500px]">
          {/* Logo / Badge */}
          <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-tr from-pink-500 via-rose-500 to-purple-600 p-1 shadow-2xl flex items-center justify-center animate-bounce-subtle">
            <SweetPiece type="lollipop" sizePx={56} />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">
              Sweet Match
            </h1>
            <p className="text-xs text-purple-200 mt-1">
              Swap adjacent sweets to match 3 or more in a row! Trigger cascading combos to reach 500 points before time expires.
            </p>
          </div>

          <div className="bg-purple-950/80 border border-purple-800/80 rounded-xl p-2.5 text-center w-full">
            <span className="text-xs font-bold text-yellow-400">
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
                  ? 'bg-purple-600 border-purple-400 text-white'
                  : 'bg-purple-950/70 border-purple-800 text-purple-300'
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
                  ? 'bg-purple-600 border-purple-400 text-white'
                  : 'bg-purple-950/70 border-purple-800 text-purple-300'
              }`}
            >
              <span>{musicEnabled ? '🎵' : '🎶'}</span>
              <span>Music {musicEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* PRD Rules Panel */}
          <div className="bg-purple-950/60 border border-purple-800/60 rounded-xl p-3 text-left space-y-2 text-xs text-purple-200 w-full">
            <div className="font-bold text-white text-[11px] uppercase tracking-wider border-b border-purple-800/50 pb-1 flex justify-between">
              <span>Official Rules</span>
              <span className="text-yellow-400">7×7 Grid</span>
            </div>
            <ul className="space-y-1.5 text-[11px] leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">•</span>
                <span><strong>Swap adjacent sweets:</strong> Horizontal or vertical to form 3+ matches.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span><strong>+10 points</strong> per cleared sweet.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>+20 bonus</strong> for groups of 4 or more.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Cascades:</strong> Gravity drops trigger chain combos with +20 compounding bonuses.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Goal:</strong> Reach 500 points within 90 seconds.</span>
              </li>
            </ul>
          </div>

          {personalBest !== null && (
            <div className="text-xs text-yellow-300 bg-yellow-400/10 border border-yellow-400/20 rounded-lg py-1.5 font-semibold w-full">
              Personal Best: <span className="font-bold">{personalBest} pts</span>
            </div>
          )}

          <button
            onClick={handleStartGame}
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-purple-950 font-black text-sm tracking-wide shadow-lg shadow-yellow-400/20 active:translate-y-0.5 transition-all"
          >
            START SWEET MATCH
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
            <span className="text-xs font-bold uppercase tracking-widest text-pink-300 mb-2">
              Ready to Match
            </span>
            <span className="text-7xl font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]">
              {countdownValue}
            </span>
          </div>
        </div>
      )}

      {/* 3. PLAYING STATE */}
      {gameState === 'playing' && (
        <div className="space-y-3 max-w-[480px] mx-auto w-full">
          {/* HUD: Time, Score, Target Progress Bar */}
          <div className="bg-purple-950/80 border border-purple-700/60 rounded-2xl px-3 py-2 space-y-1.5 shadow-md">
            <div className="flex items-center justify-between text-xs font-bold">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                  Time
                </span>
                <span
                  className={`text-lg font-black leading-none tabular-nums ${
                    timeRemainingSeconds <= 10
                      ? 'text-rose-400 animate-pulse'
                      : 'text-white'
                  }`}
                >
                  {timeRemainingSeconds}s
                </span>
              </div>

              <div className="text-center">
                <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                  Score
                </span>
                <span className="text-xl font-black leading-none tabular-nums text-yellow-400">
                  {currentScore}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                    Goal
                  </span>
                  <span className="text-sm font-black leading-none text-emerald-400">
                    500 pts
                  </span>
                </div>

                <div className="flex items-center gap-1 border-l border-purple-700/50 pl-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !sfxEnabled;
                      setSfxEnabled(next);
                      sfxEnabledRef.current = next;
                      soundManager.setMuted(!next);
                    }}
                    aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className="p-1 rounded-lg bg-purple-900/80 border border-purple-700/50 text-white hover:text-yellow-400 text-xs transition-colors"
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
                      if (next && gameState === 'playing') void sweetAudio.startMusic(true);
                      else sweetAudio.stopMusic(0.3);
                    }}
                    aria-label={musicEnabled ? 'Mute music' : 'Enable music'}
                    className="px-1.5 py-1 rounded-lg bg-purple-900/80 border border-purple-700/50 text-white hover:text-yellow-400 text-[10px] font-bold transition-colors"
                  >
                    🎵 {musicEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>

            {/* Goal Progress Bar */}
            <div className="relative w-full h-2.5 bg-purple-900/80 rounded-full overflow-hidden border border-purple-700/50">
              <div
                style={{ width: `${scoreProgressPercent}%` }}
                className={`h-full transition-all duration-300 rounded-full ${
                  scoreProgressPercent >= 100
                    ? 'bg-gradient-to-r from-emerald-400 to-green-300 shadow-[0_0_8px_#34D399]'
                    : 'bg-gradient-to-r from-pink-500 to-yellow-400'
                }`}
              />
            </div>
          </div>

          {/* Goal Reached Flash Banner */}
          {goalReachedFlash && (
            <div className="p-2 rounded-xl bg-emerald-500/90 text-white font-black text-center text-xs tracking-wider shadow-lg animate-bounce-subtle border border-emerald-300">
              🎉 GOAL REACHED (500 PTS)! KEEP PLAYING FOR HIGHER SCORE!
            </div>
          )}

          {/* Responsive Match-3 Board */}
          <Match3Board
            theme={sweetMatchTheme}
            grid={displayGrid}
            rows={7}
            cols={7}
            isLocked={isLocked}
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
          />
        </div>
      )}

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
      />

      {/* Demo Build Tag & Free Plays Reset */}
      <div className="flex justify-between items-center text-[10px] text-purple-400/80 pt-2 px-1">
        <button
          onClick={async () => {
            await resetDemoPlays();
            await refreshStatus();
          }}
          className="hover:text-purple-200 underline"
        >
          Reset Demo Free Plays
        </button>
        <span className="font-mono bg-purple-950/70 border border-purple-800/60 rounded px-1.5 py-0.5">
          Demo build
        </span>
      </div>
    </div>
  );
}
