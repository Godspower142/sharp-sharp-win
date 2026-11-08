import React from 'react';
import { BubbleColor } from '@engines/bubble-shooter/types';

interface BubbleTheme {
  gradient: string;
  rim: string;
  shadow: string;
  glow: string;
  symbolColor: string;
}

const BUBBLE_THEMES: Record<BubbleColor, BubbleTheme> = {
  red: {
    gradient: 'from-rose-400 via-red-500 to-red-700',
    rim: 'border-rose-300/80',
    shadow: 'shadow-[0_4px_10px_rgba(239,68,68,0.45),inset_0_-3px_5px_rgba(153,27,27,0.7)]',
    glow: 'rgba(239,68,68,0.5)',
    symbolColor: 'text-white/90',
  },
  blue: {
    gradient: 'from-sky-300 via-blue-500 to-indigo-700',
    rim: 'border-sky-300/80',
    shadow: 'shadow-[0_4px_10px_rgba(59,130,246,0.45),inset_0_-3px_5px_rgba(30,58,138,0.7)]',
    glow: 'rgba(59,130,246,0.5)',
    symbolColor: 'text-white/90',
  },
  green: {
    gradient: 'from-emerald-300 via-emerald-500 to-teal-800',
    rim: 'border-emerald-300/80',
    shadow: 'shadow-[0_4px_10px_rgba(16,185,129,0.45),inset_0_-3px_5px_rgba(6,78,59,0.7)]',
    glow: 'rgba(16,185,129,0.5)',
    symbolColor: 'text-white/90',
  },
  yellow: {
    gradient: 'from-amber-200 via-yellow-400 to-amber-600',
    rim: 'border-yellow-200/90',
    shadow: 'shadow-[0_4px_10px_rgba(245,158,11,0.45),inset_0_-3px_5px_rgba(180,83,9,0.7)]',
    glow: 'rgba(245,158,11,0.5)',
    symbolColor: 'text-amber-950/80',
  },
  purple: {
    gradient: 'from-fuchsia-400 via-purple-600 to-purple-900',
    rim: 'border-fuchsia-300/80',
    shadow: 'shadow-[0_4px_10px_rgba(168,85,247,0.45),inset_0_-3px_5px_rgba(88,28,135,0.7)]',
    glow: 'rgba(168,85,247,0.5)',
    symbolColor: 'text-white/90',
  },
};

/**
 * High contrast geometric symbols for accessibility so game does not rely on color alone.
 * - red: Heart
 * - blue: Diamond
 * - green: Clover
 * - yellow: Star
 * - purple: Crown
 */
function BubbleSymbol({ color, size }: { color: BubbleColor; size: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 10 : size === 'lg' ? 18 : 13;
  const theme = BUBBLE_THEMES[color];

  switch (color) {
    case 'red': // Heart
      return (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={theme.symbolColor}
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'blue': // Diamond
      return (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={theme.symbolColor}
        >
          <path d="M12 2L2 12l10 10 10-10L12 2z" />
        </svg>
      );
    case 'green': // Clover
      return (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={theme.symbolColor}
        >
          <path d="M12 10a3 3 0 10-3-3 3 3 0 003 3zm0 4a3 3 0 103 3 3 3 0 00-3-3zm-4-2a3 3 0 10-3 3 3 3 0 003-3zm8 0a3 3 0 103-3 3 3 0 00-3 3zm-3 4v4h-2v-4z" />
        </svg>
      );
    case 'yellow': // Star
      return (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={theme.symbolColor}
        >
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );
    case 'purple': // Crown
      return (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={theme.symbolColor}
        >
          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1h14v1z" />
        </svg>
      );
  }
}

export function BubbleVisual({
  color,
  size = 'md',
  isShooting = false,
  isPopping = false,
  isSettling = false,
}: {
  color: BubbleColor;
  size?: 'sm' | 'md' | 'lg';
  isShooting?: boolean;
  isPopping?: boolean;
  isSettling?: boolean;
}) {
  const theme = BUBBLE_THEMES[color];

  const sizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8 sm:w-9 sm:h-9',
    lg: 'w-11 h-11',
  }[size];

  return (
    <div
      className={`relative rounded-full bg-gradient-to-br ${theme.gradient} border ${theme.rim} ${theme.shadow} ${sizeClasses} flex items-center justify-center select-none ${
        isShooting ? 'scale-105' : ''
      } ${isSettling ? 'animate-bubble-settle' : ''} ${
        isPopping ? 'animate-bubble-burst pointer-events-none' : ''
      }`}
    >
      {/* 3D Specular Highlight (top-left glossy reflection) */}
      <div className="absolute top-1 left-1.5 w-2/5 h-2/5 rounded-full bg-gradient-to-b from-white/80 to-transparent pointer-events-none blur-[0.3px]" />
      <div className="absolute top-1 left-2 w-1.5 h-1.5 rounded-full bg-white pointer-events-none" />

      {/* Accessible visual symbol */}
      <div className="relative z-10 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
        <BubbleSymbol color={color} size={size} />
      </div>

      {/* Bottom inner rim light */}
      <div className="absolute bottom-0.5 right-1 w-1/3 h-1/4 rounded-full bg-white/20 blur-[1px] pointer-events-none" />
    </div>
  );
}
