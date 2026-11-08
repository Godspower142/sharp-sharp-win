'use client';

import React from 'react';
import Image from 'next/image';
import { GameSummary } from '@/lib/api/types';

interface GameCardVisualProps {
  game: GameSummary;
  className?: string;
}

export function GameCardVisual({ game, className = 'w-24 h-24 sm:w-28 sm:h-28 shrink-0' }: GameCardVisualProps) {
  // If the game has an official 3D image asset (the 8 high-resolution designer renders)
  if (game.imageSrc) {
    return (
      <div className={`${className} flex items-center justify-center relative`}>
        <Image
          src={game.imageSrc}
          alt={game.name}
          width={120}
          height={120}
          className="w-full h-full object-contain drop-shadow-md transition-transform duration-200 group-hover:scale-105"
        />
      </div>
    );
  }

  // Fruit Smash: Handcrafted 3D glossy watermelon slice with realistic seeds & rind
  if (game.id === 'fruit-smash') {
    return (
      <div className={`${className} flex items-center justify-center relative`}>
        <svg
          viewBox="0 0 100 90"
          className="w-full h-full object-contain drop-shadow-md"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Fruit Smash Watermelon"
        >
          <defs>
            <radialGradient id="fs-pulp" cx="50" cy="45" r="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="70%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </radialGradient>
            <linearGradient id="fs-rind" x1="10" y1="50" x2="90" y2="85" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="50%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
            <linearGradient id="fs-gloss" x1="25" y1="20" x2="75" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="white" stopOpacity="0.6" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <filter id="fs-shadow" x="0" y="0" width="100" height="90" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="4" stdDeviation="3" floodOpacity="0.25" floodColor="#064E3B" />
            </filter>
          </defs>

          {/* Contact drop shadow */}
          <ellipse cx="50" cy="80" rx="36" ry="6" fill="#14532D" opacity="0.25" />

          {/* Outer Green Rind */}
          <path
            d="M 12 42 Q 50 92 88 42 L 88 46 Q 50 98 12 46 Z"
            fill="url(#fs-rind)"
            filter="url(#fs-shadow)"
          />
          {/* Inner Light Mint Stripe */}
          <path
            d="M 14 42 Q 50 88 86 42 L 86 44 Q 50 92 14 44 Z"
            fill="#BBF7D0"
          />

          {/* Red Pulp Slice */}
          <path
            d="M 16 42 Q 50 86 84 42 Z"
            fill="url(#fs-pulp)"
          />

          {/* Specular curved gloss highlight */}
          <path
            d="M 22 42 Q 50 74 78 42 Q 50 68 22 42 Z"
            fill="url(#fs-gloss)"
            opacity="0.35"
          />

          {/* Seeds with highlights */}
          <g fill="#1F2937">
            <ellipse cx="36" cy="52" rx="2.5" ry="4" transform="rotate(-25 36 52)" />
            <ellipse cx="64" cy="52" rx="2.5" ry="4" transform="rotate(25 64 52)" />
            <ellipse cx="50" cy="62" rx="2.5" ry="4" />
            <ellipse cx="42" cy="66" rx="2" ry="3.5" transform="rotate(-15 42 66)" />
            <ellipse cx="58" cy="66" rx="2" ry="3.5" transform="rotate(15 58 66)" />
          </g>
          <g fill="#F9FAFB" opacity="0.7">
            <circle cx="35" cy="50" r="0.8" />
            <circle cx="63" cy="50" r="0.8" />
            <circle cx="49.5" cy="60" r="0.8" />
          </g>
        </svg>
      </div>
    );
  }

  // Sweet Match: Handcrafted 3D glossy swirl lollipop
  if (game.id === 'sweet-match') {
    return (
      <div className={`${className} flex items-center justify-center relative`}>
        <svg
          viewBox="0 0 100 90"
          className="w-full h-full object-contain drop-shadow-md"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Sweet Match Lollipop"
        >
          <defs>
            <radialGradient id="sm-pop" cx="44" cy="32" r="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="60%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#9D174D" />
            </radialGradient>
            <linearGradient id="sm-stick" x1="48" y1="48" x2="68" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>

          {/* Contact drop shadow */}
          <ellipse cx="52" cy="78" rx="28" ry="6" fill="#831843" opacity="0.22" />

          {/* Lollipop Stick */}
          <rect
            x="48"
            y="42"
            width="6"
            height="38"
            rx="3"
            transform="rotate(-20 51 60)"
            fill="url(#sm-stick)"
            stroke="#94A3B8"
            strokeWidth="0.8"
          />

          {/* Candy Sphere */}
          <circle cx="46" cy="36" r="28" fill="url(#sm-pop)" />

          {/* White Swirl Spiral */}
          <path
            d="M 46 36
               A 4 4 0 0 1 50 36
               A 8 8 0 0 1 42 36
               A 13 13 0 0 1 55 36
               A 18 18 0 0 1 37 36
               A 23 23 0 0 1 61 36"
            fill="none"
            stroke="#FDF2F8"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Specular highlight bubble */}
          <ellipse cx="36" cy="24" rx="8" ry="5" transform="rotate(-30 36 24)" fill="white" opacity="0.6" />
          <circle cx="44" cy="18" r="2.5" fill="white" opacity="0.75" />
        </svg>
      </div>
    );
  }

  // Word Hunt: Handcrafted 3D isometric letter tiles (W, O, R, D)
  if (game.id === 'word-hunt') {
    return (
      <div className={`${className} flex items-center justify-center relative`}>
        <svg
          viewBox="0 0 100 90"
          className="w-full h-full object-contain drop-shadow-md"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Word Hunt Letter Tiles"
        >
          <defs>
            <linearGradient id="wh-top1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
            <linearGradient id="wh-top2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient id="wh-top3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C4B5FD" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>

          {/* Shadow */}
          <ellipse cx="50" cy="74" rx="34" ry="7" fill="#1E293B" opacity="0.22" />

          {/* Tile 1 (Left): "W" */}
          <g transform="translate(14, 28)">
            {/* 3D Side */}
            <path d="M 0 18 L 14 26 L 14 32 L 0 24 Z" fill="#CA8A04" />
            <path d="M 14 26 L 28 18 L 28 24 L 14 32 Z" fill="#A16207" />
            {/* Top Face */}
            <polygon points="14,0 28,8 14,16 0,8" fill="url(#wh-top1)" stroke="#FEF9C3" strokeWidth="0.8" />
            <text x="14" y="11" textAnchor="middle" fill="#713F12" fontSize="9" fontWeight="900" fontFamily="sans-serif">W</text>
          </g>

          {/* Tile 2 (Right): "N" */}
          <g transform="translate(48, 32)">
            {/* 3D Side */}
            <path d="M 0 18 L 14 26 L 14 32 L 0 24 Z" fill="#0891B2" />
            <path d="M 14 26 L 28 18 L 28 24 L 14 32 Z" fill="#0E7490" />
            {/* Top Face */}
            <polygon points="14,0 28,8 14,16 0,8" fill="url(#wh-top2)" stroke="#E0F2FE" strokeWidth="0.8" />
            <text x="14" y="11" textAnchor="middle" fill="#164E63" fontSize="9" fontWeight="900" fontFamily="sans-serif">N</text>
          </g>

          {/* Tile 3 (Center Top): "I" */}
          <g transform="translate(32, 12)">
            {/* 3D Side */}
            <path d="M 0 20 L 16 30 L 16 37 L 0 27 Z" fill="#7C3AED" />
            <path d="M 16 30 L 32 20 L 32 27 L 16 37 Z" fill="#6D28D9" />
            {/* Top Face */}
            <polygon points="16,0 32,10 16,20 0,10" fill="url(#wh-top3)" stroke="#EDE9FE" strokeWidth="1" />
            <text x="16" y="13" textAnchor="middle" fill="#2E1065" fontSize="12" fontWeight="900" fontFamily="sans-serif">A</text>
          </g>
        </svg>
      </div>
    );
  }

  // Spin & Win: Handcrafted 3D golden fortune wheel with center hub
  if (game.id === 'spin-and-win') {
    return (
      <div className={`${className} flex items-center justify-center relative`}>
        <svg
          viewBox="0 0 100 90"
          className="w-full h-full object-contain drop-shadow-md"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Spin & Win Prize Wheel"
        >
          <defs>
            <linearGradient id="sw-rim" x1="20" y1="10" x2="80" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#EAB308" />
              <stop offset="100%" stopColor="#A16207" />
            </linearGradient>
            <radialGradient id="sw-hub" cx="50" cy="45" r="14" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="70%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
          </defs>

          {/* Shadow */}
          <ellipse cx="50" cy="76" rx="32" ry="6" fill="#3B0764" opacity="0.25" />

          {/* Outer Wheel Rim */}
          <circle cx="50" cy="45" r="34" fill="url(#sw-rim)" stroke="#713F12" strokeWidth="1.5" />

          {/* Inner 8 Wheel Wedges */}
          <g stroke="#3B0764" strokeWidth="1">
            <path d="M 50 45 L 50 15 A 30 30 0 0 1 71.2 23.8 Z" fill="#EC4899" />
            <path d="M 50 45 L 71.2 23.8 A 30 30 0 0 1 80 45 Z" fill="#FACC15" />
            <path d="M 50 45 L 80 45 A 30 30 0 0 1 71.2 66.2 Z" fill="#38BDF8" />
            <path d="M 50 45 L 71.2 66.2 A 30 30 0 0 1 50 75 Z" fill="#A855F7" />
            <path d="M 50 45 L 50 75 A 30 30 0 0 1 28.8 66.2 Z" fill="#4ADE80" />
            <path d="M 50 45 L 28.8 66.2 A 30 30 0 0 1 20 45 Z" fill="#FB923C" />
            <path d="M 50 45 L 20 45 A 30 30 0 0 1 28.8 23.8 Z" fill="#818CF8" />
            <path d="M 50 45 L 28.8 23.8 A 30 30 0 0 1 50 15 Z" fill="#F43F5E" />
          </g>

          {/* Golden Center Hub */}
          <circle cx="50" cy="45" r="11" fill="url(#sw-hub)" stroke="#713F12" strokeWidth="1.2" />
          <circle cx="50" cy="45" r="8" fill="#FACC15" />
          <circle cx="48" cy="43" r="3" fill="white" opacity="0.6" />

          {/* Top Flapper Pointer */}
          <polygon points="50,18 45,9 55,9" fill="#DC2626" stroke="#991B1B" strokeWidth="1" />
          <circle cx="50" cy="10" r="2" fill="#FEF08A" />
        </svg>
      </div>
    );
  }

  // Fallback
  return (
    <div
      className={`${className} rounded-2xl flex items-center justify-center text-3xl shadow-xs`}
      style={{ backgroundColor: game.iconBgColor }}
    >
      <span className="text-purple-900 font-black text-xl">{game.name.charAt(0)}</span>
    </div>
  );
}

