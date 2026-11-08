import React from 'react';
import { Skeleton } from './Skeleton';
import { Button } from './Button';

export interface PaywallSheetProps {
  isOpen: boolean;
  onClose?: () => void;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  gameName?: string;
  className?: string;
}

export function PaywallSheet({
  isOpen,
  onClose,
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to load pass options.',
  gameName,
  className = '',
}: PaywallSheetProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
    >
      <div
        className={`w-full max-w-md bg-white rounded-t-card sm:rounded-card p-6 shadow-soft animate-in fade-in slide-in-from-bottom duration-200 border border-purple-100 ${className}`}
      >
        {isLoading ? (
          <div className="space-y-4 py-4" aria-busy="true">
            <Skeleton variant="text" className="h-6 w-3/4 mx-auto" />
            <Skeleton variant="rect" className="h-20 w-full" />
            <Skeleton variant="btn" className="h-11 w-full" />
          </div>
        ) : isError ? (
          <div className="text-center py-4" role="alert">
            <div className="w-12 h-12 rounded-full bg-red-100 text-danger mx-auto flex items-center justify-center mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="font-bold text-ink mb-1">Notice</h3>
            <p className="text-sm text-muted mb-4">{errorMessage}</p>
            {onClose && (
              <Button variant="secondary" onClick={onClose} className="w-full">
                Close
              </Button>
            )}
          </div>
        ) : (
          <div className="text-center">
            {/* Header illustration / icon */}
            <div className="w-14 h-14 rounded-full bg-purple-100 text-purple-700 mx-auto flex items-center justify-center mb-4">
              <svg
                className="w-7 h-7 text-purple-700"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>

            <h3 id="paywall-title" className="text-xl font-bold text-purple-900 mb-2">
              {gameName ? `${gameName}: Free Plays Finished` : 'Free Plays Finished'}
            </h3>

            {/* Exact microcopy from Design.md §5 & Agent.md §2b */}
            <p className="text-sm text-muted mb-6 leading-relaxed">
              Your free plays are complete. Continue with a ₦100 daily pass.
            </p>

            <div className="p-4 bg-purple-100/50 rounded-btn border border-purple-100 mb-6 text-left">
              <div className="flex justify-between items-center text-sm font-semibold text-purple-900 mb-1">
                <span>Daily Pass</span>
                <span>₦100</span>
              </div>
              <p className="text-xs text-muted">
                24 hours of access to casual games. Scores and badges are always free.
              </p>
            </div>

            <div className="space-y-3">
              {/* Disabled button labelled "Coming soon" per Agent.md §2b */}
              <button
                disabled
                className="w-full min-h-[44px] bg-purple-100 text-purple-700 font-bold rounded-btn opacity-60 cursor-not-allowed text-sm py-3 transition-colors"
              >
                Coming soon
              </button>

              {onClose && (
                <button
                  onClick={onClose}
                  className="w-full min-h-[44px] text-muted hover:text-ink text-sm font-medium py-2 transition-colors"
                >
                  Back to Games
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

