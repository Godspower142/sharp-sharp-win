import React from 'react';
import { Skeleton } from '../ui/Skeleton';

export interface LeaderboardRowProps {
  rank?: number;
  displayName?: string;
  score?: number;
  isCurrentUser?: boolean;
  avatarUrl?: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  errorMessage?: string;
  className?: string;
}

export function LeaderboardRow({
  rank,
  displayName,
  score,
  isCurrentUser = false,
  avatarUrl,
  isLoading = false,
  isEmpty = false,
  isError = false,
  errorMessage = 'Failed to load player.',
  className = '',
}: LeaderboardRowProps) {
  if (isLoading) {
    return (
      <div
        className={`flex items-center justify-between p-3.5 bg-white rounded-card border border-purple-100/60 shadow-soft ${className}`}
        aria-busy="true"
      >
        <div className="flex items-center gap-3">
          <Skeleton variant="circle" className="w-7 h-7" />
          <Skeleton variant="circle" className="w-9 h-9" />
          <Skeleton variant="text" className="h-4 w-28" />
        </div>
        <Skeleton variant="text" className="h-5 w-16" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={`flex items-center justify-between p-3.5 bg-red-50/50 rounded-card border border-red-200 text-xs text-danger ${className}`}
        role="alert"
      >
        <span>{errorMessage}</span>
      </div>
    );
  }

  if (isEmpty || !displayName) {
    return (
      <div
        className={`p-3.5 bg-gray-50 rounded-card border border-gray-100 text-center text-xs text-muted ${className}`}
      >
        No player record
      </div>
    );
  }

  // Styling for top 3 ranks
  const rankColors: Record<number, string> = {
    1: 'bg-yellow-400 text-purple-900 font-black',
    2: 'bg-purple-100 text-purple-900 font-bold',
    3: 'bg-amber-100 text-amber-900 font-bold',
  };

  const badgeClass =
    rank && rank <= 3
      ? rankColors[rank]
      : 'bg-purple-100/50 text-muted font-semibold';

  return (
    <div
      className={`flex items-center justify-between p-3.5 rounded-card transition-all ${
        isCurrentUser
          ? 'bg-purple-100/80 border-2 border-purple-700 shadow-soft'
          : 'bg-white border border-purple-100/60 shadow-soft hover:border-purple-200'
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Rank badge */}
        <span
          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${badgeClass}`}
        >
          {rank ?? '-'}
        </span>

        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-purple-900 text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            displayName.charAt(0).toUpperCase()
          )}
        </div>

        {/* Player Name */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-ink truncate">
              {displayName}
            </span>
            {isCurrentUser && (
              <span className="bg-purple-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-pill shrink-0">
                You
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Verified Score */}
      <div className="text-right shrink-0 pl-2">
        <span className="text-sm font-bold text-purple-900">
          {score !== undefined ? score.toLocaleString() : '-'}
        </span>
        <span className="block text-[10px] text-muted uppercase font-medium">
          pts
        </span>
      </div>
    </div>
  );
}

