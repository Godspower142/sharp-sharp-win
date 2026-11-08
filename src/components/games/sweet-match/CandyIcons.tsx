import React from 'react';
import { CandyType } from '@engines/sweet-match/types';

interface CandyIconProps {
  type: CandyType;
  className?: string;
}

export function CandyIcon({ type, className = 'w-8 h-8' }: CandyIconProps) {
  switch (type) {
    case 'lollipop':
      // Pink swirl lollipop
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Stick */}
          <line x1="20" y1="28" x2="20" y2="38" stroke="#FCE7F3" strokeWidth="3" strokeLinecap="round" />
          {/* Candy Sphere */}
          <circle cx="20" cy="18" r="14" fill="url(#pop-grad)" filter="drop-shadow(0 2px 4px rgba(244,63,94,0.4))" />
          {/* Swirl Pattern */}
          <path
            d="M20 18 A 3 3 0 0 1 23 18 A 6 6 0 0 1 17 18 A 9 9 0 0 1 26 18 A 12 12 0 0 1 14 18"
            fill="none"
            stroke="#FFE4E6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="pop-grad" x1="12" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FB7185" />
              <stop offset="0.6" stopColor="#F43F5E" />
              <stop offset="1" stopColor="#BE123C" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'gummy_bear':
      // Green cute gummy bear
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Ears */}
          <circle cx="12" cy="10" r="4" fill="#22C55E" />
          <circle cx="28" cy="10" r="4" fill="#22C55E" />
          {/* Head & Body */}
          <rect x="11" y="9" width="18" height="15" rx="7" fill="url(#gummy-grad)" />
          <rect x="9" y="21" width="22" height="15" rx="7" fill="url(#gummy-grad)" filter="drop-shadow(0 2px 4px rgba(34,197,94,0.35))" />
          {/* Gloss highlight */}
          <ellipse cx="16" cy="14" rx="2" ry="3" fill="#86EFAC" opacity="0.8" />
          <ellipse cx="20" cy="27" rx="5" ry="4" fill="#4ADE80" opacity="0.6" />
          {/* Eyes */}
          <circle cx="16" cy="15" r="1.5" fill="#14532D" />
          <circle cx="24" cy="15" r="1.5" fill="#14532D" />
          <defs>
            <linearGradient id="gummy-grad" x1="12" y1="8" x2="28" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4ADE80" />
              <stop offset="0.6" stopColor="#22C55E" />
              <stop offset="1" stopColor="#15803D" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'jelly_bean':
      // Warm orange jelly bean
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path
            d="M13 11 C8 17 8 26 15 31 C22 36 32 33 33 24 C34 16 28 10 22 9 C18 8 16 9 13 11 Z"
            fill="url(#bean-grad)"
            filter="drop-shadow(0 2px 4px rgba(249,115,22,0.4))"
          />
          {/* Bean sheen */}
          <path
            d="M15 13 C12 18 13 24 17 27"
            stroke="#FED7AA"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <defs>
            <linearGradient id="bean-grad" x1="10" y1="10" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FB923C" />
              <stop offset="0.6" stopColor="#F97316" />
              <stop offset="1" stopColor="#C2410C" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'chocolate':
      // Rich brown chocolate square
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="7" y="7" width="26" height="26" rx="6" fill="url(#choco-grad)" filter="drop-shadow(0 2px 4px rgba(120,53,15,0.4))" />
          {/* Inner beveled segment */}
          <rect x="11" y="11" width="18" height="18" rx="4" fill="#92400E" />
          <path d="M11 11 L29 11 L25 15 L15 15 Z" fill="#B45309" opacity="0.8" />
          <path d="M11 11 L11 29 L15 25 L15 15 Z" fill="#D97706" opacity="0.4" />
          <defs>
            <linearGradient id="choco-grad" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#92400E" />
              <stop offset="0.7" stopColor="#78350F" />
              <stop offset="1" stopColor="#451A03" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'wrapped_sweet':
      // Blue wrapped sweet
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Left Wrapper Twist */}
          <polygon points="12,20 4,12 4,28" fill="#38BDF8" opacity="0.85" />
          {/* Right Wrapper Twist */}
          <polygon points="28,20 36,12 36,28" fill="#38BDF8" opacity="0.85" />
          {/* Center Sweet */}
          <circle cx="20" cy="20" r="10" fill="url(#sweet-grad)" filter="drop-shadow(0 2px 4px rgba(14,165,233,0.4))" />
          {/* Sweet stripes */}
          <path d="M16 12 Q20 20 16 28" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <path d="M22 12 Q26 20 22 28" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <defs>
            <linearGradient id="sweet-grad" x1="14" y1="12" x2="26" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="0.6" stopColor="#0284C7" />
              <stop offset="1" stopColor="#0369A1" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'star_candy':
      // Golden yellow star candy
      return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <polygon
            points="20,5 24,14 34,15 26,22 29,32 20,26 11,32 14,22 6,15 16,14"
            fill="url(#star-grad)"
            filter="drop-shadow(0 2px 4px rgba(234,179,8,0.45))"
          />
          {/* Center sparkle */}
          <circle cx="20" cy="20" r="4" fill="#FEF08A" opacity="0.9" />
          <defs>
            <linearGradient id="star-grad" x1="20" y1="6" x2="20" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="0.5" stopColor="#EAB308" />
              <stop offset="1" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
        </svg>
      );

    default:
      return null;
  }
}

