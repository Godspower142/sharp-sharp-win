'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { CardFlipEngine } from '@engines/card-flip';
import { CardFlipAction, CardFlipState } from '@engines/card-flip/types';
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
import { vibrate } from '@/lib/haptics';
import { deviceTierManager } from '@/lib/perf/deviceTier';
import { getSeededRoundVisuals, SeededRoundVisuals } from './CardThemes';
import { CardFlipGrid } from './CardFlipGrid';
import { cardFlipAudio } from './CardFlipAudio';

interface CardFlipGameProps {
  onBackToGames?: () => void;
}

const engine = new CardFlipEngine();

export function CardFlipGame({ onBackToGames }: CardFlipGameProps) {
  // Game Lifecycle: 'idle' | 'countdown' | 'playing' | 'timeup-revealing' | 'win-counting' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'timeup-revealing' | 'win-counting' | 'finished'
  >('idle');
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [engineState, setEngineState] = useState<CardFlipState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<CardFlipAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(90);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Audio Toggles (Sound & Music OFF by default per prompt, synced with SoundManager)
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => !soundManager.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => !soundManager.isMusicMuted());

  // Visual Theme & Variety
  const [roundVisuals, setRoundVisuals] = useState<SeededRoundVisuals | null>(null);

  // Interactive Card Grid States
  const [isInputLocked, setIsInputLocked] = useState<boolean>(false);
  const [mismatchIndices, setMismatchIndices] = useState<number[]>([]);
  const [justMatchedIndices, setJustMatchedIndices] = useState<number[]>([]);
  const [timeUpIndices, setTimeUpIndices] = useState<number[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [streakLabel, setStreakLabel] = useState<string | null>(null);
  const [floatingBonus, setFloatingBonus] = useState<{ id: string; text: string } | null>(null);

  // Dealing Animation
  const [isDealing, setIsDealing] = useState<boolean>(false);
  const [dealtIndices, setDealtIndices] = useState<Set<number>>(new Set());

  // Win Time Bonus Counter
  const [bonusSecondsCounting, setBonusSecondsCounting] = useState<number>(0);
  const [bonusPointsAdded, setBonusPointsAdded] = useState<number>(0);

  // Accessibility & Device
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const isLowTier = deviceTierManager.getTier() === 'low';

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const mismatchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const actionsRef = useRef<CardFlipAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<CardFlipState | null>(null);
  const sfxEnabledRef = useRef<boolean>(!soundManager.isMuted());
  const musicEnabledRef = useRef<boolean>(!soundManager.isMusicMuted());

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
    if (musicEnabled && (gameState === 'playing' || gameState === 'countdown')) {
      void cardFlipAudio.startMusic(true);
    } else {
      cardFlipAudio.stopMusic(0.3);
    }
  }, [musicEnabled, gameState]);

  // Sync with global soundManager events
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

  // Check user prefers-reduced-motion
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  // Load initial demo status
  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('card-flip');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (mismatchTimeoutRef.current) clearTimeout(mismatchTimeoutRef.current);
      cardFlipAudio.stopAll();
    };
  }, []);

  // Finalize round submission to API
  const submitRoundFinish = useCallback(
    async (finalActions: CardFlipAction[], currentSeed: string) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (mismatchTimeoutRef.current) {
        clearTimeout(mismatchTimeoutRef.current);
        mismatchTimeoutRef.current = null;
      }

      try {
        const resultData = await finishDemoSession('card-flip', currentSeed, finalActions);
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setGameState('finished');
      } catch (err) {
        console.error('Error finishing demo session:', err);
        setGameState('finished');
      }
    },
    []
  );

  // Time-out sequence: stagger reveal of remaining cards gently dimmed, then finish
  const handleTimeOutSequence = useCallback(
    (currentActions: CardFlipAction[], currentSeed: string, state: CardFlipState) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      setIsInputLocked(true);
      setGameState('timeup-revealing');
      cardFlipAudio.playTimeUp(sfxEnabledRef.current);

      // Find unmatched indices
      const unmatched = state.cards
        .map((_, i) => i)
        .filter((i) => !state.matchedCardIndices.includes(i));

      let step = 0;
      const revealInterval = setInterval(() => {
        if (step < unmatched.length) {
          const cardIdx = unmatched[step];
          setTimeUpIndices((prev) => [...prev, cardIdx]);
          cardFlipAudio.playFlipBack(sfxEnabledRef.current);
          step++;
        } else {
          clearInterval(revealInterval);
          setTimeout(() => {
            submitRoundFinish(currentActions, currentSeed);
          }, 1200);
        }
      }, 75);
    },
    [submitRoundFinish]
  );

  // Win sequence: time-bonus count-up animation, celebratory sounds, then finish
  const handleWinSequence = useCallback(
    (currentActions: CardFlipAction[], currentSeed: string, remainingSeconds: number) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      setIsInputLocked(true);
      setGameState('win-counting');
      cardFlipAudio.playWin(sfxEnabledRef.current);
      vibrate('big win');

      if (remainingSeconds <= 0) {
        setTimeout(() => {
          submitRoundFinish(currentActions, currentSeed);
        }, 1000);
        return;
      }

      let sec = remainingSeconds;
      let pts = 0;
      const bonusInterval = setInterval(() => {
        if (sec > 0) {
          sec--;
          pts++;
          setBonusSecondsCounting(sec);
          setBonusPointsAdded(pts);
          cardFlipAudio.playTimeBonusTick(pts, sfxEnabledRef.current);
        } else {
          clearInterval(bonusInterval);
          setTimeout(() => {
            submitRoundFinish(currentActions, currentSeed);
          }, 1100);
        }
      }, 35);
    },
    [submitRoundFinish]
  );

  // Start new round (dealing & 3-2-1 countdown)
  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      await soundManager.initContext();
      const session = await startDemoSession('card-flip');
      setSeed(session.seed);
      setTrialsRemaining(session.trialsRemaining);

      const config = engine.createConfig(session.seed);
      const initialEngineState = engine.init(config);
      setEngineState(initialEngineState);
      setActions([]);
      setTimeRemainingSeconds(90);
      setFinishData(null);
      setMismatchIndices([]);
      setJustMatchedIndices([]);
      setTimeUpIndices([]);
      setStreak(0);
      setStreakLabel(null);
      setFloatingBonus(null);
      setBonusSecondsCounting(0);
      setBonusPointsAdded(0);

      // Deterministic seeded visuals with 3-round memory check
      const visuals = getSeededRoundVisuals(session.seed, { isDemoMode: true });
      setRoundVisuals(visuals);

      // Deal animation: staggered deal 16 cards from top deck
      setIsDealing(true);
      setDealtIndices(new Set());
      setGameState('countdown');
      setCountdownValue(3);
      cardFlipAudio.playCountdownTick(sfxEnabledRef.current);

      // Dealing 16 cards staggered 40ms each
      for (let i = 0; i < 16; i++) {
        setTimeout(() => {
          setDealtIndices((prev) => new Set([...prev, i]));
          cardFlipAudio.playDeal(i, sfxEnabledRef.current);
        }, i * 40);
      }

      setTimeout(() => {
        setCountdownValue(2);
        cardFlipAudio.playCountdownTick(sfxEnabledRef.current);

        setTimeout(() => {
          setCountdownValue(1);
          cardFlipAudio.playCountdownTick(sfxEnabledRef.current);

          setTimeout(() => {
            setCountdownValue('GO!');
            cardFlipAudio.playCountdownGo(sfxEnabledRef.current);

            setTimeout(() => {
              setGameState('playing');
              setIsDealing(false);
              setIsInputLocked(false);
              startTimeRef.current = Date.now();
              void cardFlipAudio.startMusic(musicEnabledRef.current);

              // 90-second round timer (never paused by reveals!)
              if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
              timerIntervalRef.current = setInterval(() => {
                const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
                const remaining = Math.max(0, 90 - elapsed);
                setTimeRemainingSeconds(remaining);

                // Last 10 seconds tick & soft urgency
                if (remaining <= 10 && remaining > 0) {
                  cardFlipAudio.playTimeWarningTick(sfxEnabledRef.current);
                }

                if (remaining <= 0) {
                  if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                  const state = engineStateRef.current;
                  if (state && !state.isComplete) {
                    handleTimeOutSequence(actionsRef.current, session.seed, state);
                  }
                }
              }, 250);
            }, 450);
          }, 700);
        }, 700);
      }, 700);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PASS_REQUIRED') {
        setShowPaywall(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Card click / pointer-down handler (triggered immediately on pointerdown!)
  const handleCardPointerDown = (cardIndex: number) => {
    if (gameState !== 'playing' || !engineState || isInputLocked) return;

    // Disallow already matched or currently open card
    if (engineState.matchedCardIndices.includes(cardIndex)) return;
    if (engineState.openCardIndices.includes(cardIndex)) return;

    const currentT = Math.max(0, Date.now() - startTimeRef.current);
    const action: CardFlipAction = {
      type: 'FLIP',
      cardIndex,
      t: currentT,
    };

    const nextState = engine.reduce(engineState, action);

    // If engine rejected flip (e.g. anti-cheat minFlipIntervalMs), ignore
    if (nextState === engineState) return;

    // Audio & Haptics for card flip
    cardFlipAudio.playFlipUp(sfxEnabledRef.current);
    vibrate('tap');

    const updatedActions = [...actions, action];
    setActions(updatedActions);
    setEngineState(nextState);

    // Case A: 2nd card flipped and it's a MATCH!
    if (nextState.matchedPairs > engineState.matchedPairs) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak >= 2) {
        setStreakLabel(`x${newStreak}`);
      }

      const firstCardIndex = engineState.openCardIndices[0];
      setJustMatchedIndices([firstCardIndex, cardIndex]);
      setTimeout(() => setJustMatchedIndices([]), 450);

      // Play streak pentatonic chime and success haptics
      cardFlipAudio.playMatch(newStreak, sfxEnabledRef.current);
      vibrate('success');

      setFloatingBonus({ id: `match-${Date.now()}`, text: '+100' });
      setTimeout(() => setFloatingBonus(null), 900);

      // Check if all 8 pairs matched (WIN!)
      if (nextState.isComplete || nextState.matchedPairs === 8) {
        const remaining = Math.max(0, Math.floor((90000 - currentT) / 1000));
        handleWinSequence(updatedActions, seed, remaining);
      }
      return;
    }

    // Case B: 2nd card flipped and it's a MISMATCH!
    if (nextState.openCardIndices.length === 2) {
      // Reset streak on mismatch
      setStreak(0);
      setStreakLabel(null);

      // Shake animation on both cards
      setMismatchIndices(nextState.openCardIndices);
      cardFlipAudio.playMismatch(sfxEnabledRef.current);
      vibrate('fail');

      // CRITICAL: Safely lock input during reveal window (third-taps ignored!)
      // Note: Timer continues running without pause!
      setIsInputLocked(true);

      mismatchTimeoutRef.current = setTimeout(() => {
        cardFlipAudio.playFlipBack(sfxEnabledRef.current);
        setEngineState((prev) => (prev ? { ...prev, openCardIndices: [] } : null));
        setMismatchIndices([]);
        setIsInputLocked(false);
        mismatchTimeoutRef.current = null;
      }, 700);
    }
  };

  // Reset demo plays handler for easy mobile testing
  const handleResetPlays = async () => {
    await resetDemoPlays('card-flip');
    await refreshStatus();
  };

  // Live Score: 100 per matched pair (time bonus counted at end)
  const matchedPairsCount = engineState?.matchedPairs ?? 0;
  const livePairsScore = matchedPairsCount * 100;
  const displayScore = livePairsScore + bonusPointsAdded;

  // Star Rating Calculation
  const finalScore = finishData?.result.score ?? displayScore;
  const starsEarned = finalScore >= 800 ? 3 : finalScore >= 700 ? 2 : finalScore >= 500 ? 1 : 0;
  const tierLabel = starsEarned === 3 ? 'Gold' : starsEarned === 2 ? 'Silver' : starsEarned === 1 ? 'Bronze' : undefined;

  return (
    <div className="relative w-full max-w-[480px] mx-auto flex flex-col items-center select-none py-1">
      {/* Slow animated ambient background (static on low tier) */}
      <div
        className={`absolute inset-0 pointer-events-none -z-10 rounded-3xl overflow-hidden opacity-50 ${
          isLowTier || reducedMotion ? '' : 'animate-pulse'
        }`}
        style={{
          background: 'radial-gradient(circle at 50% 35%, rgba(168, 85, 247, 0.25) 0%, rgba(88, 28, 135, 0.08) 60%, transparent 100%)',
        }}
      />
      {/* ── 1. IDLE / HOW TO PLAY LOBBY ── */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-[#28094C] via-[#200540] to-[#140228] border-2 border-purple-600/40 text-white rounded-3xl p-5 sm:p-7 shadow-2xl text-center space-y-4 max-w-sm mx-auto my-auto w-full">
          {/* Card Icon Logo Badge */}
          <div className="w-18 h-18 mx-auto rounded-3xl bg-gradient-to-tr from-yellow-400 via-amber-400 to-purple-600 p-1 shadow-2xl flex items-center justify-center animate-bounce-subtle">
            <div className="w-full h-full rounded-2xl bg-purple-950 flex items-center justify-center border border-yellow-400/50">
              <svg className="w-9 h-9 text-yellow-300" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-black font-heading text-white tracking-wide">
              Card Flip
            </h1>
            <p className="text-xs text-purple-200 mt-1">
              Classic memory match: flip two cards at a time to find all 8 matching pairs!
            </p>
          </div>

          <div className="bg-purple-950/80 border border-purple-800/80 rounded-xl p-2 text-center w-full">
            <span className="text-xs font-bold text-yellow-400">
              {trialsRemaining} free plays available
            </span>
          </div>

          {/* PRD Rules Panel */}
          <div className="bg-purple-950/60 border border-purple-800/60 rounded-xl p-3 text-left space-y-2 text-xs text-purple-200 w-full">
            <div className="font-bold text-white text-[11px] uppercase tracking-wider border-b border-purple-800/50 pb-1 flex justify-between">
              <span>Official Rules</span>
              <span className="text-yellow-400">8 Pairs</span>
            </div>
            <ul className="space-y-1.5 text-[11px] leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-yellow-400 font-bold">•</span>
                <span><strong>Find 8 pairs:</strong> Flip two cards at a time; matched pairs stay visible.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span><strong>+100 points</strong> per matched pair.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>Time bonus:</strong> +1 point per unused whole second if all 8 pairs are cleared within 90s.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-purple-300 font-bold">•</span>
                <span><strong>Ranking:</strong> Highest score; fewer flips breaks a tie.</span>
              </li>
            </ul>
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
            START CARD FLIP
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

      {/* ── 2. COUNTDOWN & DEALING OVERLAY ── */}
      {gameState === 'countdown' && (
        <div className="w-full max-w-[480px] flex flex-col items-center justify-center space-y-4">
          <div className="z-20 text-center animate-snap-pop">
            <span className="text-xs font-bold uppercase tracking-widest text-yellow-300 block mb-1">
              Dealing Cards
            </span>
            <span className="text-6xl font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]">
              {countdownValue}
            </span>
          </div>

          {/* Board preview during dealing (Cards deal face down, NO face preview!) */}
          {roundVisuals && engineState && (
            <div className="w-full rounded-3xl p-3 bg-gradient-to-b from-[#2A084E] to-[#140228] border-3 border-purple-600/50 shadow-2xl opacity-80 pointer-events-none">
              <CardFlipGrid
                cards={engineState.cards}
                matchedIndices={[]}
                openIndices={[]}
                mismatchIndices={[]}
                justMatchedIndices={[]}
                timeUpIndices={[]}
                symbolToIconMap={roundVisuals.symbolToIconMap}
                theme={roundVisuals.theme}
                cardBack={roundVisuals.cardBack}
                isInputLocked={true}
                onCardPointerDown={() => {}}
                isDealing={isDealing}
                dealtIndices={dealtIndices}
                reducedMotion={reducedMotion}
              />
            </div>
          )}
        </div>
      )}

      {/* ── 3. PLAYING / TIME-UP / WIN COUNTING STATE ── */}
      {(gameState === 'playing' ||
        gameState === 'timeup-revealing' ||
        gameState === 'win-counting') &&
        roundVisuals &&
        engineState && (
          <div className="space-y-3 w-full max-w-[480px] mx-auto">
            {/* Live HUD Bar: One row with Time, Score, Matches, Flips, Audio */}
            <div className="bg-purple-950/85 border border-purple-700/60 rounded-2xl px-3 py-2 shadow-md">
              <div className="flex items-center justify-between text-xs font-bold">
                {/* Timer (starts white, yellow at <= 30s, pulses red at <= 10s) */}
                <div className="flex flex-col items-start min-w-[55px]">
                  <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                    Time
                  </span>
                  <span
                    className={`text-lg font-black leading-none tabular-nums ${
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

                {/* Live Score */}
                <div className="text-center">
                  <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                    Score
                  </span>
                  <span className="text-xl font-black leading-none tabular-nums text-yellow-400">
                    {displayScore}
                  </span>
                </div>

                {/* Matches 8 Pairs */}
                <div className="text-center">
                  <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                    Matches
                  </span>
                  <span className="text-base font-black leading-none text-emerald-400">
                    {matchedPairsCount} / 8
                  </span>
                </div>

                {/* Flips Counter (Exactly as engine counts: one card = one flip) */}
                <div className="text-center">
                  <span className="text-[9px] uppercase tracking-wider text-purple-300 block">
                    Flips
                  </span>
                  <span className="text-base font-black leading-none tabular-nums text-purple-100">
                    {engineState.flips}
                  </span>
                </div>

                {/* Sound & Music Controls in HUD */}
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
                      if (next) void cardFlipAudio.startMusic(true);
                      else cardFlipAudio.stopMusic(0.3);
                    }}
                    aria-label={musicEnabled ? 'Mute music' : 'Enable music'}
                    className="px-1.5 py-1 rounded-lg bg-purple-900/80 border border-purple-700/50 text-white hover:text-yellow-400 text-[10px] font-bold transition-colors"
                  >
                    🎵 {musicEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>

            {/* Streak & Time Bonus Alert Banner */}
            {streakLabel && (
              <div className="p-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-purple-950 font-black text-center text-xs tracking-wider shadow-lg animate-bounce-subtle border border-yellow-200">
                🔥 MATCH STREAK {streakLabel}! KEEP GOING!
              </div>
            )}

            {gameState === 'timeup-revealing' && (
              <div className="p-2 rounded-xl bg-rose-600/90 text-white font-black text-center text-xs tracking-wider shadow-lg border border-rose-400 animate-pulse">
                ⏰ TIME&apos;S UP! REVEALING REMAINING CARDS...
              </div>
            )}

            {gameState === 'win-counting' && (
              <div className="p-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-green-500 text-purple-950 font-black text-center text-xs tracking-wider shadow-xl border border-emerald-200 animate-pulse">
                🎉 ALL 8 PAIRS MATCHED! +{bonusPointsAdded} TIME BONUS ({bonusSecondsCounting}s remaining)
              </div>
            )}

            {/* Floating +100 Indicator */}
            {floatingBonus && (
              <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 text-3xl sm:text-4xl font-black text-yellow-300 drop-shadow-[0_0_15px_rgba(250,204,21,0.9)] animate-ping pointer-events-none">
                {floatingBonus.text}
              </div>
            )}

            {/* Felt Table Board Frame with soft overhead light & ambient glow */}
            <div
              className={`relative rounded-3xl p-2.5 sm:p-3.5 bg-gradient-to-b ${
                roundVisuals.tableFelt.bgGradient
              } border-4 ${
                timeRemainingSeconds <= 10 && gameState === 'playing'
                  ? 'border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.6)] animate-pulse'
                  : streak >= 2
                  ? 'border-yellow-400/90 shadow-[0_0_25px_rgba(250,204,21,0.7)]'
                  : roundVisuals.tableFelt.rimColor
              } shadow-2xl transition-all duration-300`}
            >
              {/* Soft overhead light reflection */}
              <div className="absolute top-0 left-1/4 right-1/4 h-24 bg-gradient-to-b from-white/10 to-transparent rounded-t-3xl pointer-events-none" />

              <CardFlipGrid
                cards={engineState.cards}
                matchedIndices={engineState.matchedCardIndices}
                openIndices={engineState.openCardIndices}
                mismatchIndices={mismatchIndices}
                justMatchedIndices={justMatchedIndices}
                timeUpIndices={timeUpIndices}
                symbolToIconMap={roundVisuals.symbolToIconMap}
                theme={roundVisuals.theme}
                cardBack={roundVisuals.cardBack}
                isInputLocked={isInputLocked}
                onCardPointerDown={handleCardPointerDown}
                isDealing={isDealing}
                dealtIndices={dealtIndices}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        )}

      {/* ── 4. FINISHED STATE (Shared ResultCard) ── */}
      {gameState === 'finished' && finishData && (
        <div className="py-4 w-full">
          <ResultCard
            score={finishData.result.score}
            personalBest={personalBest ?? undefined}
            isNewPersonalBest={finishData.isNewPersonalBest}
            isSuccess={finishData.result.success}
            trialsRemaining={trialsRemaining}
            starsEarned={starsEarned}
            tierLabel={tierLabel}
            onPlayAgain={handleStartGame}
            onBackToGames={onBackToGames}
            gameId="card-flip"
          />
        </div>
      )}

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Card Flip"
      />

      {/* Bottom Muted Row: Free plays counter, Demo build tag & Reset Demo Free Plays */}
      <div className="flex justify-between items-center text-[10px] text-purple-400/80 pt-2 px-1 w-full max-w-[480px]">
        <div className="flex items-center gap-2">
          <span>Free plays: {trialsRemaining} left</span>
          <span>•</span>
          <button
            onClick={handleResetPlays}
            className="hover:text-purple-200 underline transition-colors"
          >
            Reset Demo Free Plays
          </button>
        </div>
        <span className="font-mono bg-purple-950/70 border border-purple-800/60 rounded px-1.5 py-0.5">
          Demo build
        </span>
      </div>
    </div>
  );
}
