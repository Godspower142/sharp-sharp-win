import React from 'react';
import { Skeleton } from './Skeleton';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}

export function Card({
  isLoading = false,
  isEmpty = false,
  isError = false,
  errorMessage = 'Failed to load card content.',
  emptyTitle = 'No content',
  emptyMessage = 'There is nothing to display here yet.',
  onRetry,
  className = '',
  children,
  ...props
}: CardProps) {
  // 16px radius, soft shadow, white bg
  const baseClasses =
    'bg-white rounded-card shadow-soft border border-purple-100/60 p-4 md:p-6 transition-all';

  if (isLoading) {
    return (
      <div className={`${baseClasses} ${className}`} aria-busy="true" {...props}>
        <div className="space-y-3">
          <Skeleton variant="text" className="h-6 w-1/3" />
          <Skeleton variant="rect" className="h-24 w-full" />
          <div className="flex gap-2 pt-2">
            <Skeleton variant="btn" className="h-10 w-24" />
            <Skeleton variant="btn" className="h-10 w-20" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={`${baseClasses} border-danger/30 bg-red-50/50 ${className}`}
        role="alert"
        {...props}
      >
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="w-10 h-10 rounded-full bg-red-100 text-danger flex items-center justify-center mb-3">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h4 className="font-bold text-ink mb-1">Unable to load</h4>
          <p className="text-sm text-muted mb-4 max-w-xs">{errorMessage}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="min-h-[44px] px-4 py-2 bg-purple-700 hover:bg-purple-900 text-white rounded-btn text-sm font-medium transition-colors"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className={`${baseClasses} ${className}`} {...props}>
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
          </div>
          <h4 className="font-bold text-ink mb-1">{emptyTitle}</h4>
          <p className="text-sm text-muted max-w-xs">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${baseClasses} ${className}`} {...props}>
      {children}
    </div>
  );
}

