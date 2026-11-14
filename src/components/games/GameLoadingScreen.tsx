'use client';

import React, { useEffect, useState } from 'react';

export interface GameLoadingScreenProps {
  gameName: string;
  gameCategory?: string;
  onLoaded?: () => void;
  minDurationMs?: number;
  className?: string;
}

export function GameLoadingScreen({
  gameName,
  gameCategory = 'Casual Game',
  onLoaded,
  minDurationMs = 700,
  className = '',
}: GameLoadingScreenProps) {
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const startTime = performance.now();

    const interval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const ratio = Math.min(1, elapsed / minDurationMs);
      const current = Math.round(15 + ratio * 85);
      setProgress(current);

      if (ratio >= 1) {
        clearInterval(interval);
        setTimeout(() => {
          onLoaded?.();
        }, 120);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [minDurationMs, onLoaded]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#2A0F5C] via-[#1E0942] to-[#120326] text-white p-6 select-none ${className}`}
    >
      {/* Crown Logo */}
      <div className="w-16 h-16 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center mb-5 shadow-[0_0_25px_rgba(250,204,21,0.3)] animate-pulse">
        <svg
          className="w-10 h-10 text-yellow-400"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
        </svg>
      </div>

      {/* Game Title & Category */}
      <span className="text-xs font-bold uppercase tracking-widest text-yellow-400 mb-1">
        {gameCategory}
      </span>
      <h2 className="text-2xl sm:text-3xl font-black font-heading text-white tracking-tight mb-6 text-center">
        {gameName}
      </h2>

      {/* Progress Bar Container */}
      <div className="w-full max-w-xs space-y-2">
        <div className="w-full h-3 bg-purple-950/80 rounded-pill overflow-hidden border border-purple-500/30 p-0.5 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 rounded-pill transition-all duration-75 shadow-[0_0_12px_rgba(250,204,21,0.5)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between items-center text-[11px] font-semibold text-purple-200">
          <span>Loading assets & audio...</span>
          <span className="text-yellow-400 font-bold">{progress}%</span>
        </div>
      </div>
    </div>
  );
}

