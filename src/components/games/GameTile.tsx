'use client';

import React from 'react';
import Link from 'next/link';
import { FreePlayBadge } from '../ui/FreePlayBadge';
import { Skeleton } from '../ui/Skeleton';
import { Button } from '../ui/Button';

export interface GameTileProps {
  id?: string;
  name?: string;
  category?: 'Puzzle' | 'Arcade' | 'Cards' | 'Trivia' | string;
  trialsRemaining?: number;
  icon?: React.ReactNode;
  href?: string;
  onPlay?: (gameId: string) => void;
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

export function GameTile({
  id = '',
  name = '',
  category = 'Arcade',
  trialsRemaining = 3,
  icon,
  href,
  onPlay,
  isLoading = false,
  isEmpty = false,
  isError = false,
  errorMessage = 'Failed to load game.',
  onRetry,
  className = '',
}: GameTileProps) {
  // Enforce name rule: Rename "Candy Boom" to "Sweet Match"
  const safeName = name === 'Candy Boom' ? 'Sweet Match' : name;

  if (isLoading) {
    return (
      <div
        className={`bg-white rounded-card shadow-soft border border-purple-100/60 p-4 flex flex-col justify-between ${className}`}
        aria-busy="true"
      >
        <div className="flex items-start gap-3">
          <Skeleton variant="card" className="w-14 h-14 shrink-0 rounded-card" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" className="h-5 w-3/4" />
            <Skeleton variant="text" className="h-3.5 w-1/2" />
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-purple-100/50 flex items-center justify-between">
          <Skeleton variant="btn" className="h-6 w-20 rounded-pill" />
          <Skeleton variant="btn" className="h-10 w-16" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={`bg-white rounded-card shadow-soft border border-red-200 p-4 flex flex-col items-center justify-center text-center ${className}`}
        role="alert"
      >
        <p className="text-xs font-semibold text-danger mb-2">{errorMessage}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="min-h-[44px] px-3 py-1 bg-red-100 hover:bg-red-200 text-danger rounded-btn text-xs font-medium transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (isEmpty || !name) {
    return (
      <div
        className={`bg-white rounded-card shadow-soft border border-purple-100/60 p-4 flex flex-col items-center justify-center text-center ${className}`}
      >
        <p className="text-xs text-muted">No game details available</p>
      </div>
    );
  }

  const actionLabel = trialsRemaining > 0 ? 'Play' : 'View';

  return (
    <div
      className={`bg-white rounded-card shadow-soft border border-purple-100/60 p-4 flex flex-col justify-between transition-transform hover:-translate-y-0.5 ${className}`}
    >
      <div className="flex items-start gap-3">
        {/* Game icon/artwork */}
        <div className="w-14 h-14 rounded-card bg-purple-900 text-yellow-400 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
          {icon || safeName.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-700 block">
            {category}
          </span>
          <h3 className="font-bold text-ink text-base truncate" title={safeName}>
            {safeName}
          </h3>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-purple-100/60 flex items-center justify-between gap-2">
        <FreePlayBadge trialsRemaining={trialsRemaining} />
        {href ? (
          <Link
            href={href}
            className={`min-w-[68px] min-h-[44px] px-3 py-1.5 text-xs inline-flex items-center justify-center font-bold rounded-btn transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500 ${
              trialsRemaining > 0
                ? 'bg-yellow-400 text-purple-950 hover:bg-yellow-500 shadow-soft'
                : 'bg-purple-700 text-white hover:bg-purple-900'
            }`}
          >
            {actionLabel}
          </Link>
        ) : (
          <Button
            size="sm"
            variant={trialsRemaining > 0 ? 'cta' : 'primary'}
            onClick={() => onPlay && onPlay(id)}
            className="min-w-[68px] min-h-[44px]"
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

