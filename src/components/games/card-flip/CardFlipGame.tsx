'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CardIcon } from './CardIcons';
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

interface CardFlipGameProps {
  onBackToGames?: () => void;
}

const engine = new CardFlipEngine();

export function CardFlipGame({ onBackToGames }: CardFlipGameProps) {
  // Game Lifecycle: 'idle' | 'playing' | 'finished'
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [engineState, setEngineState] = useState<CardFlipState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<CardFlipAction[]>([]);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(90);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => !soundManager.isMuted());

  const handleToggleSound = () => {
    const nextMuted = soundManager.toggleMute();
    setSoundEnabled(!nextMuted);
  };

  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mismatchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load initial demo status (free plays & personal best)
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
      if (timerRef.current) clearInterval(timerRef.current);
      if (mismatchTimeoutRef.current) clearTimeout(mismatchTimeoutRef.current);
    };
  }, []);

  // Handle game finish
  const handleGameFinish = useCallback(
    async (finalActions: CardFlipAction[], currentSeed: string) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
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
        soundManager.play('win');
        soundManager.duckMusic();
        vibrate('big win');
      } catch (err) {
        console.error('Error finishing demo session:', err);
        setGameState('finished');
        soundManager.duckMusic();
      }
    },
    []
  );

  // Start new round
  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    // User gesture initializes sound
    await soundManager.initContext();
    if (soundManager.isMuted()) {
      soundManager.setMuted(false);
      setSoundEnabled(true);
    }
    soundManager.play('tap');
    vibrate('tap');

    try {
      setIsLoading(true);
      const session = await startDemoSession('card-flip');
      setSeed(session.seed);
      setTrialsRemaining(session.trialsRemaining);

      const config = engine.createConfig(session.seed);
      const initialEngineState = engine.init(config);
      setEngineState(initialEngineState);
      setActions([]);
      setTimeRemainingSeconds(90);
      setFinishData(null);
      setGameState('playing');

      startTimeRef.current = Date.now();

      // Start 90s countdown timer
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        const remaining = Math.max(0, 90 - elapsed);
        setTimeRemainingSeconds(remaining);

        if (remaining <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleGameFinish(actions, session.seed);
        }
      }, 250);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PASS_REQUIRED') {
        setShowPaywall(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Card click handler
  const handleCardClick = (cardIndex: number) => {
    if (gameState !== 'playing' || !engineState) return;

    // Disallow clicking already matched cards
    if (engineState.matchedCardIndices.includes(cardIndex)) return;

    // Disallow clicking currently open card
    if (engineState.openCardIndices.includes(cardIndex)) return;

    const currentT = Math.max(0, (90 - timeRemainingSeconds) * 1000);
    const action: CardFlipAction = {
      type: 'FLIP',
      cardIndex,
      t: currentT,
    };

    // If there were 2 mismatched cards open and timer pending, clear timer
    if (mismatchTimeoutRef.current) {
      clearTimeout(mismatchTimeoutRef.current);
      mismatchTimeoutRef.current = null;
    }

    const nextState = engine.reduce(engineState, action);

    // If state didn't change (e.g. anti-cheat interval rejected), ignore
    if (nextState === engineState) return;

    soundManager.play('flip');
    vibrate('tap');

    if (nextState.matchedPairs > engineState.matchedPairs) {
      soundManager.play('match');
      vibrate('success');
    }

    const updatedActions = [...actions, action];
    setActions(updatedActions);
    setEngineState(nextState);

    // Check if 2 cards now open and mismatched -> set auto-close timer after 700ms
    if (nextState.openCardIndices.length === 2) {
      mismatchTimeoutRef.current = setTimeout(() => {
        setEngineState((prev) => (prev ? { ...prev, openCardIndices: [] } : null));
        mismatchTimeoutRef.current = null;
      }, 700);
    }

    // Check if player won (all 8 pairs matched!)
    if (nextState.isComplete || nextState.matchedPairs === 8) {
      handleGameFinish(updatedActions, seed);
    }
  };

  // Reset demo plays handler for easy mobile testing
  const handleResetPlays = () => {
    resetDemoPlays('card-flip');
    refreshStatus();
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      {/* Top Header: Game Title, Demo Tag & Navigation */}
      <div className="flex items-center justify-between gap-2 border-b border-purple-100 pb-3">
        <div className="flex items-center gap-2">
          {onBackToGames ? (
            <button
              onClick={onBackToGames}
              className="p-1.5 -ml-1.5 rounded-lg text-purple-900 hover:bg-purple-100 transition-colors"
              aria-label="Back to games"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          ) : (
            <Link
              href="/games"
              className="p-1.5 -ml-1.5 rounded-lg text-purple-900 hover:bg-purple-100 transition-colors"
              aria-label="Back to games"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
          )}
          <div>
            <h1 className="text-xl font-black font-heading text-purple-950 leading-tight">
              Card Flip
            </h1>
            <p className="text-xs text-muted">Memory Challenge (8 pairs)</p>
          </div>
        </div>

        {/* Demo Build Badge */}
        <div className="flex flex-col items-end gap-1">
          <span className="text-[10px] font-black uppercase tracking-wider bg-yellow-400 text-purple-950 px-2 py-0.5 rounded-full shadow-xs">
            Demo Build
          </span>
          <span className="text-[11px] font-semibold text-purple-800">
            {trialsRemaining} free {trialsRemaining === 1 ? 'play' : 'plays'} left
          </span>
        </div>
      </div>

      {/* State: IDLE (Pre-game rules and Start CTA) */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-[#2B0A58] via-[#320470] to-[#1E053D] text-white rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-6">
          {/* Card Icon Header Matching Reference (Ace of Spades & Hearts) */}
          <div className="w-24 h-20 mx-auto rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center p-2 shadow-inner border border-white/20">
            <Image
              src="/images/games/card-flip-3d.png"
              alt="Card Flip Playing Cards"
              width={96}
              height={84}
              priority
              className="w-full h-full object-contain drop-shadow-md"
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black font-heading text-white">
              Ready to Flip & Match?
            </h2>
            <p className="text-purple-200 text-xs sm:text-sm max-w-xs mx-auto leading-relaxed">
              Find all 8 matching pairs in <strong>90 seconds</strong>. Earn 100 points per pair plus 1 point per unused second.
            </p>
          </div>

          {/* Quick rules pill cards */}
          <div className="grid grid-cols-3 gap-2 text-left">
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 text-center">
              <p className="text-[10px] text-purple-200 uppercase font-semibold">Pairs</p>
              <p className="text-lg font-black font-heading text-yellow-400">8 Pairs</p>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 text-center">
              <p className="text-[10px] text-purple-200 uppercase font-semibold">Timer</p>
              <p className="text-lg font-black font-heading text-yellow-400">90s</p>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 text-center">
              <p className="text-[10px] text-purple-200 uppercase font-semibold">Best</p>
              <p className="text-lg font-black font-heading text-yellow-400">
                {personalBest !== null ? personalBest : '—'}
              </p>
            </div>
          </div>

          {/* Sound On/Off start control */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-pill bg-white/10 hover:bg-white/20 text-yellow-400 text-xs font-bold transition-colors"
            >
              <span>{soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF'}</span>
            </button>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={handleStartGame}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 active:scale-98 transition-all text-purple-950 font-black py-3.5 rounded-full text-base shadow-lg hover:shadow-xl"
            >
              {trialsRemaining > 0 ? 'Start Free Play' : 'View Pass Options'}
            </button>

            {trialsRemaining <= 0 && (
              <p className="text-xs text-yellow-300 font-semibold">
                Your 3 free plays are complete.
              </p>
            )}
          </div>
        </div>
      )}

      {/* State: PLAYING (Live HUD and 4x4 Card Grid) */}
      {gameState === 'playing' && engineState && (
        <div className="space-y-4">
          {/* Live HUD Bar */}
          <div className="grid grid-cols-3 gap-2 bg-purple-900 text-white rounded-2xl p-3 shadow-md border border-purple-800">
            {/* Timer */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-purple-200 uppercase font-bold tracking-wider">
                Time
              </span>
              <span
                className={`text-xl font-black font-heading tracking-tight ${
                  timeRemainingSeconds <= 15 ? 'text-red-400 animate-pulse' : 'text-yellow-400'
                }`}
              >
                {timeRemainingSeconds}s
              </span>
            </div>

            {/* Live Matches */}
            <div className="flex flex-col items-center border-x border-purple-800">
              <span className="text-[10px] text-purple-200 uppercase font-bold tracking-wider">
                Matches
              </span>
              <span className="text-xl font-black font-heading text-white tracking-tight">
                {engineState.matchedPairs} / 8
              </span>
            </div>

            {/* Flips */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-purple-200 uppercase font-bold tracking-wider">
                Flips
              </span>
              <span className="text-xl font-black font-heading text-white tracking-tight">
                {engineState.flips}
              </span>
            </div>
          </div>

          {/* 4x4 Card Grid (Mobile-friendly for 360px viewport) */}
          <div
            className="grid grid-cols-4 gap-2 sm:gap-2.5 p-2 sm:p-3 bg-purple-100/50 rounded-3xl border border-purple-200/80 shadow-inner"
            style={{ perspective: '1000px' }}
          >
            {engineState.cards.map((symbol, idx) => {
              const isMatched = engineState.matchedCardIndices.includes(idx);
              const isOpen = engineState.openCardIndices.includes(idx);
              const isFaceUp = isMatched || isOpen;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  disabled={isFaceUp}
                  aria-label={`Card ${idx + 1}${isFaceUp ? `: ${symbol}` : ''}`}
                  className="aspect-square relative rounded-2xl cursor-pointer select-none focus:outline-hidden focus:ring-2 focus:ring-purple-500 transition-transform active:scale-95 touch-manipulation"
                  style={{
                    transformStyle: 'preserve-3d',
                    transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isFaceUp ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Card Back (Face Down) */}
                  <div
                    className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#4C1D95] border-2 border-purple-300/40 shadow-sm flex items-center justify-center p-2"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                      <svg className="w-4 h-4 text-yellow-300" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                      </svg>
                    </div>
                  </div>

                  {/* Card Front (Face Up: Symbol) */}
                  <div
                    className={`absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-1.5 shadow-md border-2 ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-300/60'
                        : 'bg-white border-purple-200'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <CardIcon symbol={symbol} className="w-7 h-7 sm:w-9 sm:h-9" />
                    {isMatched && (
                      <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full flex items-center justify-center text-white text-[9px] font-black">
                        ✓
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Quit / Give up link */}
          <div className="text-center pt-1">
            <button
              onClick={() => handleGameFinish(actions, seed)}
              className="text-xs text-muted hover:text-purple-900 font-semibold transition-colors underline"
            >
              End Round Early
            </button>
          </div>
        </div>
      )}

      {/* State: FINISHED (Result Screen using ResultCard) */}
      {gameState === 'finished' && finishData && (
        <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={
              finishData.trialsRemaining > 0
                ? handleStartGame
                : () => setShowPaywall(true)
            }
            onViewLeaderboard={onBackToGames}
          />
        </div>
      )}

      {/* Reset Plays Helper Button (Demo Mode only) */}
      <div className="pt-4 text-center">
        <button
          onClick={handleResetPlays}
          className="text-[11px] text-muted hover:text-purple-700 underline font-medium transition-colors"
        >
          Reset Demo Free Plays (3)
        </button>
      </div>

      {/* Paywall Sheet (Appears after 3 free plays) */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Card Flip"
      />
    </div>
  );
}
