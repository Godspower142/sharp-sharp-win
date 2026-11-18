'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { FreePlayBadge } from '../ui/FreePlayBadge';
import { Skeleton } from '../ui/Skeleton';
import { Confetti } from '../effects/Confetti';

export interface ResultCardProps {
  score?: number;
  personalBest?: number;
  isNewPersonalBest?: boolean;
  badgeEarned?: string | null;
  trialsRemaining?: number;
  starsEarned?: number; // 0 to 3
  tierLabel?: string; // 'Bronze' | 'Silver' | 'Gold' | 'Champion'
  isSuccess?: boolean;
  onPlayAgain?: () => void;
  onBackToGames?: () => void;
  onViewLeaderboard?: () => void;
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
  variant?: 'default' | 'overlay';
  /** Pass the game id to auto-submit the score to the leaderboard */
  gameId?: string;
}

export function ResultCard({
  score,
  personalBest,
  isNewPersonalBest = false,
  badgeEarned,
  trialsRemaining = 2,
  starsEarned,
  tierLabel,
  isSuccess,
  onPlayAgain,
  onBackToGames,
  onViewLeaderboard,
  isLoading = false,
  isEmpty = false,
  isError = false,
  errorMessage = 'Failed to load round results.',
  onRetry,
  className = '',
  variant = 'default',
  gameId,
}: ResultCardProps) {
  // Count-up score animation: initialize to score so SSR/testing renders immediately
  const [animatedScore, setAnimatedScore] = useState<number>(() => score ?? 0);
  const scoreSubmittedRef = React.useRef(false);

  // Auto-submit score to Supabase when the result card first shows a real score
  useEffect(() => {
    if (!gameId || score === undefined || score <= 0) return;
    if (scoreSubmittedRef.current) return;
    scoreSubmittedRef.current = true;

    fetch('/api/scores/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId, score }),
    }).catch(() => {
      // Non-blocking — score display is unaffected if save fails
    });
  }, [gameId, score]);

  useEffect(() => {
    if (!score) return;

    const duration = 750; // ms
    const startTime = performance.now();

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * score));

      if (progress < 1) {
        requestAnimationFrame(frame);
      }
    };

    const animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [score]);

  if (isLoading) {
    return (
      <Card className={`max-w-md w-full mx-auto ${className}`} aria-busy="true">
        <div className="text-center space-y-4 py-4">
          <Skeleton variant="text" className="h-4 w-28 mx-auto" />
          <Skeleton variant="text" className="h-12 w-32 mx-auto" />
          <Skeleton variant="rect" className="h-16 w-full" />
          <div className="pt-2 flex flex-col gap-2">
            <Skeleton variant="btn" className="h-11 w-full" />
            <Skeleton variant="btn" className="h-11 w-full" />
          </div>
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card
        isError
        errorMessage={errorMessage}
        onRetry={onRetry}
        className={`max-w-md w-full mx-auto ${className}`}
      />
    );
  }

  if (isEmpty || score === undefined) {
    return (
      <Card
        isEmpty
        emptyTitle="No results available"
        emptyMessage="Play a round to record your verified score and personal best."
        className={`max-w-md w-full mx-auto ${className}`}
      />
    );
  }

  // Calculate default stars if not provided (1 star for completing, 2 stars for decent score, 3 for PB/high score)
  const stars =
    starsEarned !== undefined
      ? starsEarned
      : isNewPersonalBest || (isSuccess ?? false)
      ? 3
      : score > 0
      ? 2
      : 1;

  const showCelebration = isNewPersonalBest || (isSuccess ?? false) || score > 0;

  // Personal Best evaluation:
  // - score > personalBest (or isNewPersonalBest): "New personal best"
  // - score === personalBest: "Matched your best"
  // - score < personalBest: "Your best: N"
  let pbStatus: 'new' | 'matched' | 'lower';
  if (isNewPersonalBest || (personalBest !== undefined && score > personalBest)) {
    pbStatus = 'new';
  } else if (personalBest !== undefined && score === personalBest) {
    pbStatus = 'matched';
  } else {
    pbStatus = 'lower';
  }

  const cardContent = (
    <Card className={`max-w-md w-full mx-auto relative overflow-hidden shadow-2xl border border-purple-200/40 ${className}`}>
      {/* Confetti celebration for success or personal best */}
      {showCelebration && <Confetti active={true} durationMs={3500} />}

      <div className="text-center">
        {/* Header pill */}
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-3.5 py-1 rounded-pill mb-3">
          Round Completed
        </span>

        {/* Stars or Tier Badge */}
        <div className="flex items-center justify-center gap-1.5 my-1" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((starIdx) => (
            <svg
              key={starIdx}
              className={`w-7 h-7 transition-transform ${
                starIdx <= stars ? 'text-yellow-400 drop-shadow-sm scale-110' : 'text-purple-200'
              }`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
            </svg>
          ))}
          {tierLabel && (
            <span className="ml-2 text-xs font-black uppercase tracking-wider text-purple-900 bg-yellow-400/30 px-2 py-0.5 rounded-pill border border-yellow-400/50">
              {tierLabel}
            </span>
          )}
        </div>

        {/* Animated Score display */}
        <div className="my-3">
          <div className="text-4xl md:text-5xl font-black text-purple-900 tracking-tight font-heading tabular-nums">
            {animatedScore.toLocaleString()}
          </div>
          <p className="text-xs font-semibold text-muted uppercase tracking-wider mt-1">
            Points Scored
          </p>
        </div>

        {/* Personal Best Banner */}
        <div className="my-4">
          {pbStatus === 'new' ? (
            <div className="p-3 bg-gradient-to-r from-yellow-400/30 via-yellow-300/40 to-yellow-400/30 border border-yellow-400 rounded-card shadow-xs animate-pulse">
              <div className="flex items-center justify-center gap-2 text-purple-950 font-black text-sm">
                <svg className="w-5 h-5 text-yellow-600 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
                </svg>
                <span>New personal best</span>
              </div>
            </div>
          ) : pbStatus === 'matched' ? (
            <div className="p-3 bg-purple-100/70 rounded-card border border-purple-200 text-sm">
              <div className="flex items-center justify-center gap-2 text-purple-950 font-bold text-sm">
                <svg className="w-5 h-5 text-purple-700 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                <span>Matched your best</span>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-purple-100/50 rounded-card border border-purple-100 text-sm">
              <p className="text-ink text-xs font-medium">
                Your best:{' '}
                <span className="font-bold text-purple-900 text-sm tabular-nums">
                  {(personalBest ?? score).toLocaleString()}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Badge reward if earned */}
        {badgeEarned && (
          <div className="p-3 bg-yellow-400/20 border border-yellow-400/40 rounded-card mb-4 flex items-center justify-center gap-2">
            <svg className="w-5 h-5 text-yellow-600 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span className="text-xs font-bold text-purple-900">
              Badge Unlocked: {badgeEarned}
            </span>
          </div>
        )}

        {/* Remaining plays badge */}
        <div className="mb-5 flex justify-center">
          <FreePlayBadge trialsRemaining={trialsRemaining} />
        </div>

        {/* Action buttons: Clear Play Again and Back to Games row */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              variant={trialsRemaining > 0 ? 'cta' : 'primary'}
              onClick={onPlayAgain}
              className="w-full text-base font-bold shadow-soft min-h-[46px]"
            >
              {trialsRemaining > 0 ? 'Play again' : 'Continue'}
            </Button>

            {onBackToGames ? (
              <Button
                variant="secondary"
                onClick={onBackToGames}
                className="w-full text-sm font-bold min-h-[46px]"
              >
                ← Back to Games
              </Button>
            ) : (
              <Link
                href="/games"
                className="w-full min-h-[46px] inline-flex items-center justify-center px-4 py-2.5 bg-purple-100 hover:bg-purple-200 text-purple-950 rounded-btn font-bold text-sm transition-colors text-center"
              >
                ← Back to Games
              </Link>
            )}
          </div>

          {onViewLeaderboard && (
            <Button
              variant="secondary"
              onClick={onViewLeaderboard}
              className="w-full text-xs font-semibold py-2"
            >
              View Leaderboard
            </Button>
          )}
        </div>
      </div>
    </Card>
  );

  if (variant === 'overlay') {
    return (
      <div className="absolute inset-0 z-50 bg-purple-950/85 backdrop-blur-sm flex items-center justify-center p-3 animate-in fade-in duration-300">
        {cardContent}
      </div>
    );
  }

  return cardContent;
}
