'use client';

import React from 'react';
import Image from 'next/image';

interface HeroGamesShowcaseProps {
  className?: string;
  size?: 'normal' | 'large';
}

export function HeroGamesShowcase({ className = '', size = 'normal' }: HeroGamesShowcaseProps) {
  const isLarge = size === 'large';

  return (
    <div
      className={`relative w-full flex items-center justify-center select-none ${
        isLarge ? 'h-72 sm:h-88 lg:h-[420px]' : 'h-64 sm:h-76 lg:h-88'
      } ${className}`}
    >
      {/* Dynamic Ambient Background Glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-56 h-56 sm:w-80 sm:h-80 bg-gradient-to-tr from-yellow-500/20 via-purple-600/30 to-amber-400/20 rounded-full blur-3xl animate-pulse" />
        <div className="w-40 h-40 sm:w-48 sm:h-48 bg-purple-500/20 rounded-full blur-2xl -translate-y-6" />
      </div>

      {/* Outer Orbit Rings (Aesthetic Arcade Halo) */}
      <div className="absolute w-52 h-52 sm:w-68 sm:h-68 lg:w-80 lg:h-80 rounded-full border border-yellow-400/20 border-dashed animate-[spin_60s_linear_infinite] pointer-events-none" />
      <div className="absolute w-40 h-40 sm:w-52 sm:h-52 lg:w-64 lg:h-64 rounded-full border border-purple-400/25 pointer-events-none" />

      {/* ── Centerpiece: Grand Golden Tournament Trophy ── */}
      <div className="relative z-10 flex flex-col items-center justify-center transition-transform duration-300 hover:scale-105">
        <div className="relative w-36 h-36 sm:w-48 sm:h-48 lg:w-56 lg:h-56 flex items-center justify-center">
          <Image
            src="/images/tournament-trophy.png"
            alt="Blizzplay Golden Championship Trophy"
            width={400}
            height={400}
            priority
            className="w-full h-full object-contain drop-shadow-[0_20px_40px_rgba(250,204,21,0.35)]"
          />
        </div>

        {/* Crown Badge on Pedestal */}
        <div className="mt-[-12px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 text-purple-950 font-heading font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-lg shadow-yellow-500/30 border border-yellow-200 flex items-center gap-1.5 z-20">
          <span>👑</span>
          <span>Champion Cup</span>
        </div>
      </div>

      {/* ── Orbiting Game 1: Lucky Dice (Top-Left) ── */}
      <div className="absolute top-1 left-1 sm:top-3 sm:left-3 z-20 transition-all duration-300 hover:scale-110">
        <div className="bg-purple-950/90 border border-yellow-400/50 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-xl shadow-purple-950/80 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md">
          <div className="w-8 h-8 sm:w-11 sm:h-11 relative shrink-0">
            <Image
              src="/images/games/lucky-dice-3d.png"
              alt="Lucky Dice"
              width={56}
              height={56}
              className="object-contain"
            />
          </div>
          <div className="pr-1">
            <p className="font-heading font-bold text-[10px] sm:text-xs text-white leading-none">Lucky Dice</p>
            <p className="text-[9px] sm:text-[10px] text-yellow-300 font-semibold mt-0.5">🎲 Roll &amp; Win</p>
          </div>
        </div>
      </div>

      {/* ── Orbiting Game 2: Gem Match (Top-Right) ── */}
      <div className="absolute top-1 right-1 sm:top-3 sm:right-3 z-20 transition-all duration-300 hover:scale-110">
        <div className="bg-purple-950/90 border border-purple-400/50 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-xl shadow-purple-950/80 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md">
          <div className="w-8 h-8 sm:w-11 sm:h-11 relative shrink-0">
            <Image
              src="/images/games/gem-match-3d.png"
              alt="Gem Match"
              width={56}
              height={56}
              className="object-contain"
            />
          </div>
          <div className="pr-1">
            <p className="font-heading font-bold text-[10px] sm:text-xs text-white leading-none">Gem Match</p>
            <p className="text-[9px] sm:text-[10px] text-purple-200 font-semibold mt-0.5">💎 Match-3</p>
          </div>
        </div>
      </div>

      {/* ── Orbiting Game 3: Space Run (Bottom-Left) ── */}
      <div className="absolute bottom-2 left-1 sm:bottom-4 sm:left-4 z-20 transition-all duration-300 hover:scale-110">
        <div className="bg-purple-950/90 border border-cyan-400/50 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-xl shadow-purple-950/80 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md">
          <div className="w-8 h-8 sm:w-11 sm:h-11 relative shrink-0">
            <Image
              src="/images/games/space-run-3d.png"
              alt="Space Run"
              width={56}
              height={56}
              className="object-contain"
            />
          </div>
          <div className="pr-1">
            <p className="font-heading font-bold text-[10px] sm:text-xs text-white leading-none">Space Run</p>
            <p className="text-[9px] sm:text-[10px] text-cyan-300 font-semibold mt-0.5">🚀 60s Runner</p>
          </div>
        </div>
      </div>

      {/* ── Orbiting Game 4: Bubble Pop (Bottom-Right) ── */}
      <div className="absolute bottom-2 right-1 sm:bottom-4 sm:right-4 z-20 transition-all duration-300 hover:scale-110">
        <div className="bg-purple-950/90 border border-pink-400/50 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-xl shadow-purple-950/80 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md">
          <div className="w-8 h-8 sm:w-11 sm:h-11 relative shrink-0">
            <Image
              src="/images/games/bubble-pop-3d.png"
              alt="Bubble Pop"
              width={56}
              height={56}
              className="object-contain"
            />
          </div>
          <div className="pr-1">
            <p className="font-heading font-bold text-[10px] sm:text-xs text-white leading-none">Bubble Pop</p>
            <p className="text-[9px] sm:text-[10px] text-pink-300 font-semibold mt-0.5">🫧 High Score</p>
          </div>
        </div>
      </div>

      {/* Decorative Floating Sparkles */}
      <span className="absolute top-1/4 left-1/4 text-yellow-300 text-base animate-ping opacity-75">✨</span>
      <span className="absolute bottom-1/3 right-1/4 text-yellow-400 text-lg animate-pulse">⭐</span>
    </div>
  );
}
