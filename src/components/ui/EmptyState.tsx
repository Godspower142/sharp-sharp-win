import React from 'react';
import { Skeleton } from './Skeleton';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to load content.',
  onRetry,
  className = '',
}: EmptyStateProps) {
  if (isLoading) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto ${className}`}
        aria-busy="true"
      >
        <Skeleton variant="circle" className="w-16 h-16 mb-4" />
        <Skeleton variant="text" className="h-6 w-48 mb-2" />
        <Skeleton variant="text" className="h-4 w-64 mb-6" />
        <Skeleton variant="btn" className="h-11 w-32" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto ${className}`}
        role="alert"
      >
        <div className="w-16 h-16 rounded-full bg-red-100 text-danger flex items-center justify-center mb-4">
          <svg
            className="w-8 h-8"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-ink mb-1">Error Loading Data</h3>
        <p className="text-sm text-muted mb-6">{errorMessage}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="min-h-[44px] px-6 py-2 bg-purple-700 hover:bg-purple-900 text-white rounded-btn text-sm font-medium transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto ${className}`}
    >
      <div className="w-16 h-16 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
        {icon || (
          <svg
            className="w-8 h-8"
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
        )}
      </div>
      <h3 className="text-lg font-bold text-ink mb-2">{title}</h3>
      <p className="text-sm text-muted mb-6">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="min-h-[44px] px-6 py-2.5 bg-purple-700 hover:bg-purple-900 text-white font-medium rounded-btn text-sm transition-colors shadow-soft"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

