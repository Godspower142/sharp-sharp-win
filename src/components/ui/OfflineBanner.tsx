'use client';

import React, { useState, useSyncExternalStore } from 'react';

export interface OfflineBannerProps {
  forceOffline?: boolean;
  onRetry?: () => void;
  className?: string;
}

function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export function OfflineBanner({
  forceOffline,
  onRetry,
  className = '',
}: OfflineBannerProps) {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const effectiveOffline = forceOffline !== undefined ? forceOffline : !isOnline;

  if (!effectiveOffline) {
    return null;
  }

  const handleRetry = () => {
    setIsReconnecting(true);
    if (onRetry) {
      onRetry();
    } else {
      setTimeout(() => {
        setIsReconnecting(false);
      }, 1500);
    }
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`w-full bg-purple-900 text-white px-4 py-3 shadow-soft border-b border-yellow-400/40 flex items-center justify-between gap-3 text-sm ${className}`}
    >
      <div className="flex items-center gap-2">
        <svg
          className="w-5 h-5 text-yellow-400 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 4.243a9 9 0 01-6.364-2.636 9 9 0 010-12.728m0 0l2.829 2.829M3 3l18 18"
          />
        </svg>
        <span className="font-medium">
          {isReconnecting
            ? 'Reconnecting to game server...'
            : 'You are offline. Scores and attempts are safe.'}
        </span>
      </div>
      <button
        onClick={handleRetry}
        disabled={isReconnecting}
        className="min-h-[44px] px-3 py-1 bg-yellow-400 text-purple-900 font-bold text-xs rounded-btn hover:bg-yellow-500 disabled:opacity-60 transition-colors shrink-0"
      >
        {isReconnecting ? 'Checking...' : 'Retry'}
      </button>
    </div>
  );
}
