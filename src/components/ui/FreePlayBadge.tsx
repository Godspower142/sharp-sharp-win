import React from 'react';
import { Skeleton } from './Skeleton';

export interface FreePlayBadgeProps {
  trialsRemaining?: number; // 0, 1, 2, 3
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  className?: string;
}

export function FreePlayBadge({
  trialsRemaining,
  isLoading = false,
  isError = false,
  isEmpty = false,
  className = '',
}: FreePlayBadgeProps) {
  if (isLoading) {
    return <Skeleton variant="btn" className={`h-6 w-24 rounded-pill ${className}`} />;
  }

  if (isError) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-semibold bg-red-100 text-danger border border-red-200 ${className}`}
      >
        Badge error
      </span>
    );
  }

  if (isEmpty || trialsRemaining === undefined) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-semibold bg-gray-100 text-muted ${className}`}
      >
        No play data
      </span>
    );
  }

  // 3 free plays
  if (trialsRemaining >= 3) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-semibold bg-purple-100 text-purple-900 border border-purple-200 ${className}`}
      >
        3 free plays
      </span>
    );
  }

  // 2 free plays
  if (trialsRemaining === 2) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-semibold bg-purple-100 text-purple-900 border border-purple-200 ${className}`}
      >
        2 free plays left
      </span>
    );
  }

  // 1 free play left
  if (trialsRemaining === 1) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-bold bg-yellow-400 text-purple-900 shadow-sm ${className}`}
      >
        1 free play left
      </span>
    );
  }

  // 0 remaining -> Pass needed
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-medium bg-purple-100/60 text-muted border border-purple-200/80 ${className}`}
    >
      Pass needed
    </span>
  );
}

