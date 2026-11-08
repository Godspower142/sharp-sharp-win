import React from 'react';
import { GemType } from '@engines/gem-match/types';

interface GemIconProps {
  type: GemType;
  className?: string;
}

export function GemIcon({ type, className = 'w-8 h-8' }: GemIconProps) {
  switch (type) {
    case 'ruby':
      // Red faceted diamond
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path d="M20 3 L37 15 L20 37 L3 15 Z" fill="url(#ruby-grad)" filter="drop-shadow(0 2px 4px rgba(220,38,38,0.4))" />
          <path d="M20 3 L27 15 L20 37 L13 15 Z" fill="#F87171" opacity="0.6" />
          <path d="M20 3 L37 15 L27 15 Z" fill="#FCA5A5" opacity="0.8" />
          <path d="M20 3 L3 15 L13 15 Z" fill="#EF4444" opacity="0.7" />
          <defs>
            <linearGradient id="ruby-grad" x1="20" y1="3" x2="20" y2="37" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F87171" />
              <stop offset="0.5" stopColor="#EF4444" />
              <stop offset="1" stopColor="#991B1B" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'sapphire':
      // Blue faceted hexagon
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <polygon points="12,4 28,4 37,20 28,36 12,36 3,20" fill="url(#sapphire-grad)" filter="drop-shadow(0 2px 4px rgba(37,99,235,0.4))" />
          <polygon points="15,9 25,9 31,20 25,31 15,31 9,20" fill="#60A5FA" opacity="0.6" />
          <polygon points="17,14 23,14 26,20 23,26 17,26 14,20" fill="#BFDBFE" opacity="0.8" />
          <defs>
            <linearGradient id="sapphire-grad" x1="20" y1="4" x2="20" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="0.5" stopColor="#2563EB" />
              <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'emerald':
      // Green faceted square / emerald cut
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="5" y="5" width="30" height="30" rx="8" fill="url(#emerald-grad)" filter="drop-shadow(0 2px 4px rgba(5,150,105,0.4))" />
          <rect x="9" y="9" width="22" height="22" rx="5" fill="#34D399" opacity="0.6" />
          <rect x="13" y="13" width="14" height="14" rx="3" fill="#A7F3D0" opacity="0.8" />
          <defs>
            <linearGradient id="emerald-grad" x1="20" y1="5" x2="20" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#34D399" />
              <stop offset="0.5" stopColor="#10B981" />
              <stop offset="1" stopColor="#065F46" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'amethyst':
      // Purple triangle
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path d="M20 4 L37 34 L3 34 Z" fill="url(#amethyst-grad)" filter="drop-shadow(0 2px 4px rgba(147,51,234,0.4))" />
          <path d="M20 10 L31 31 L9 31 Z" fill="#C084FC" opacity="0.6" />
          <path d="M20 16 L26 28 L14 28 Z" fill="#F3E8FF" opacity="0.8" />
          <defs>
            <linearGradient id="amethyst-grad" x1="20" y1="4" x2="20" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C084FC" />
              <stop offset="0.5" stopColor="#9333EA" />
              <stop offset="1" stopColor="#581C87" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'topaz':
      // Golden yellow circle
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <circle cx="20" cy="20" r="16" fill="url(#topaz-grad)" filter="drop-shadow(0 2px 4px rgba(234,179,8,0.4))" />
          <circle cx="20" cy="20" r="11" fill="#FDE047" opacity="0.6" />
          <circle cx="17" cy="16" r="4" fill="#FEF9C3" opacity="0.9" />
          <defs>
            <linearGradient id="topaz-grad" x1="20" y1="4" x2="20" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="0.5" stopColor="#EAB308" />
              <stop offset="1" stopColor="#854D0E" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'diamond':
      // Cyan 4-point star
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path
            d="M20 2 Q20 20 38 20 Q20 20 20 38 Q20 20 2 20 Q20 20 20 2 Z"
            fill="url(#diamond-grad)"
            filter="drop-shadow(0 2px 4px rgba(6,182,212,0.4))"
          />
          <circle cx="20" cy="20" r="6" fill="#A5F3FC" opacity="0.9" />
          <defs>
            <linearGradient id="diamond-grad" x1="20" y1="2" x2="20" y2="38" gradientUnits="userSpaceOnUse">
              <stop stopColor="#67E8F9" />
              <stop offset="0.5" stopColor="#06B6D4" />
              <stop offset="1" stopColor="#164E63" />
            </linearGradient>
          </defs>
        </svg>
      );
  }
}

