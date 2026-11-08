import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { FreePlayBadge } from '../ui/FreePlayBadge';
import { Skeleton } from '../ui/Skeleton';

export interface ResultCardProps {
  score?: number;
  personalBest?: number;
  isNewPersonalBest?: boolean;
  badgeEarned?: string | null;
  trialsRemaining?: number;
  onPlayAgain?: () => void;
  onViewLeaderboard?: () => void;
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

export function ResultCard({
  score,
  personalBest,
  isNewPersonalBest = false,
  badgeEarned,
  trialsRemaining = 2,
  onPlayAgain,
  onViewLeaderboard,
  isLoading = false,
  isEmpty = false,
  isError = false,
  errorMessage = 'Failed to load round results.',
  onRetry,
  className = '',
}: ResultCardProps) {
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

  return (
    <Card className={`max-w-md w-full mx-auto ${className}`}>
      <div className="text-center">
        {/* Header pill */}
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-3 py-1 rounded-pill mb-3">
          Round Completed
        </span>

        {/* Score display */}
        <div className="my-2">
          <div className="text-4xl md:text-5xl font-black text-purple-900 tracking-tight">
            {score.toLocaleString()}
          </div>
          <p className="text-xs font-semibold text-muted uppercase tracking-wider mt-1">
            Points Scored
          </p>
        </div>

        {/* Personal Best comparison per Design.md §5 */}
        <div className="p-3 bg-purple-100/50 rounded-card border border-purple-100 my-4 text-sm">
          {isNewPersonalBest ? (
            <div className="flex items-center justify-center gap-2 text-purple-900 font-bold">
              <span className="text-yellow-600">★</span>
              <span>New Personal Best! Previous: {(personalBest ?? 0).toLocaleString()}</span>
            </div>
          ) : (
            <p className="text-ink">
              Personal best: <span className="font-bold">{(personalBest ?? score).toLocaleString()}</span>
            </p>
          )}
        </div>

        {/* Badge reward if earned */}
        {badgeEarned && (
          <div className="p-3 bg-yellow-400/20 border border-yellow-400/40 rounded-card mb-4 flex items-center justify-center gap-2">
            <span className="text-lg">🏆</span>
            <span className="text-xs font-bold text-purple-900">
              Badge Unlocked: {badgeEarned}
            </span>
          </div>
        )}

        {/* Remaining plays badge */}
        <div className="mb-6 flex justify-center">
          <FreePlayBadge trialsRemaining={trialsRemaining} />
        </div>

        {/* Action buttons */}
        <div className="space-y-3">
          <Button
            variant={trialsRemaining > 0 ? 'cta' : 'primary'}
            onClick={onPlayAgain}
            className="w-full text-base font-bold shadow-soft"
          >
            {trialsRemaining > 0 ? 'Play again' : 'Continue'}
          </Button>

          {onViewLeaderboard && (
            <Button
              variant="secondary"
              onClick={onViewLeaderboard}
              className="w-full text-sm font-semibold"
            >
              View Leaderboard
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

