'use client';

import React from 'react';
import { CardSymbol } from '@engines/card-flip/types';
import { ThemedIconDef, CardBackDef, CardThemeDef } from './CardThemes';
import { deviceTierManager } from '@/lib/perf/deviceTier';

export interface CardFlipGridProps {
  cards: CardSymbol[];
  matchedIndices: number[];
  openIndices: number[];
  mismatchIndices: number[];
  justMatchedIndices: number[];
  timeUpIndices: number[];
  symbolToIconMap: Record<CardSymbol, ThemedIconDef>;
  theme: CardThemeDef;
  cardBack: CardBackDef;
  isInputLocked: boolean;
  onCardPointerDown: (index: number) => void;
  isDealing: boolean;
  dealtIndices: Set<number>;
  reducedMotion?: boolean;
}

export function CardFlipGrid({
  cards,
  matchedIndices,
  openIndices,
  mismatchIndices,
  justMatchedIndices,
  timeUpIndices,
  symbolToIconMap,
  theme,
  cardBack,
  isInputLocked,
  onCardPointerDown,
  isDealing,
  dealtIndices,
  reducedMotion = false,
}: CardFlipGridProps) {
  const isLowTier = deviceTierManager.getTier() === 'low';

  return (
    <div
      role="grid"
      aria-label="Card Flip 16 card memory grid"
      className="relative w-full max-w-[460px] mx-auto p-2 sm:p-3 select-none"
      style={{ perspective: reducedMotion ? 'none' : '1200px' }}
    >
      <div className="grid grid-cols-4 landscape:max-h-[500px]:grid-cols-8 gap-2 sm:gap-2.5 w-full">
        {cards.map((symbol, idx) => {
          const isMatched = matchedIndices.includes(idx);
          const isOpen = openIndices.includes(idx);
          const isTimeUpRevealed = timeUpIndices.includes(idx);
          const isFaceUp = isMatched || isOpen || isTimeUpRevealed;

          const isMismatched = mismatchIndices.includes(idx);
          const isJustMatched = justMatchedIndices.includes(idx);
          const isDealt = dealtIndices.has(idx);

          const iconDef = symbolToIconMap[symbol];

          // Compute 3D transforms & transitions
          let transformStr = isFaceUp ? 'rotateY(180deg)' : 'rotateY(0deg)';
          if (isOpen && !reducedMotion) {
            // Slight lift and mid-flip elevation
            transformStr += ' translateZ(14px)';
          }
          if (isJustMatched && !reducedMotion) {
            transformStr += ' scale(1.06)';
          }

          // Dealing slide-in animation from top deck
          let dealStyle: React.CSSProperties = {};
          if (isDealing && !isDealt) {
            dealStyle = {
              opacity: 0,
              transform: 'translateY(-60px) scale(0.6)',
              pointerEvents: 'none',
            };
          }

          const canClick = !isInputLocked && !isFaceUp && isDealt;

          return (
            <div
              key={`card-${idx}`}
              role="gridcell"
              className="relative aspect-square w-full min-w-[64px] min-h-[64px] flex items-center justify-center"
              style={dealStyle}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  if (canClick && e.isPrimary) {
                    onCardPointerDown(idx);
                  }
                }}
                onKeyDown={(e) => {
                  if (canClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onCardPointerDown(idx);
                  }
                }}
                disabled={!canClick}
                aria-label={
                  isMatched
                    ? `Card ${idx + 1}, matched: ${iconDef?.name ?? 'symbol'}`
                    : isOpen || isTimeUpRevealed
                    ? `Card ${idx + 1}: ${iconDef?.name ?? 'symbol'}`
                    : `Card ${idx + 1}, face down`
                }
                tabIndex={canClick ? 0 : -1}
                className={`w-full h-full relative rounded-2xl cursor-pointer select-none touch-manipulation focus:outline-hidden focus:ring-3 focus:ring-yellow-400 focus:ring-offset-2 focus:ring-offset-purple-950 transition-all ${
                  isMismatched ? 'animate-mismatch-shake' : ''
                } ${canClick ? 'hover:scale-[1.03] active:scale-[0.97]' : ''}`}
                style={{
                  transformStyle: reducedMotion ? 'flat' : 'preserve-3d',
                  transition: reducedMotion
                    ? 'opacity 150ms ease'
                    : 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 320ms ease',
                  transform: transformStr,
                }}
              >
                {/* ── CARD BACK (FACE DOWN) ── */}
                <div
                  className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#6B21A8] via-[#581C87] to-[#3B0764] border-2 border-yellow-400/80 shadow-lg shadow-purple-950/70 flex flex-col items-center justify-center p-1.5 overflow-hidden ring-1 ring-yellow-400/30"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                >
                  {/* Card Back Pattern Layer */}
                  {cardBack.patternSvg()}

                  {/* Glossy Diagonal Highlight Sweep */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/20 pointer-events-none rounded-2xl" />

                  {/* Central Emblem Badge */}
                  <div className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-purple-950/80 border-2 border-yellow-400/90 flex items-center justify-center shadow-inner shadow-black/50">
                    {cardBack.emblemSvg()}
                  </div>
                </div>

                {/* ── CARD FRONT (FACE UP: ICON & PIECE) ── */}
                <div
                  className={`absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-1.5 shadow-xl border-2 transition-colors ${
                    isMatched
                      ? 'bg-emerald-50/95 border-emerald-500 ring-2 ring-emerald-400/60 shadow-emerald-950/30'
                      : isTimeUpRevealed
                      ? 'bg-slate-100/90 border-slate-400 opacity-75'
                      : 'bg-[#FFFDF8] border-purple-300 ring-1 ring-purple-200'
                  }`}
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  {/* Subtle Colored Inner Frame matching theme */}
                  <div
                    className="absolute inset-1 rounded-xl border border-dashed opacity-30 pointer-events-none"
                    style={{ borderColor: theme.borderColor }}
                  />

                  {/* Corner Pips (top-left & bottom-right) */}
                  <span
                    className="absolute top-1 left-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-tighter"
                    style={{ color: theme.borderColor }}
                    aria-hidden="true"
                  >
                    ★
                  </span>
                  <span
                    className="absolute bottom-1 right-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-tighter"
                    style={{ color: theme.borderColor }}
                    aria-hidden="true"
                  >
                    ★
                  </span>

                  {/* Large Center SVG Vector Icon (~60% of card) */}
                  <div className="relative z-10 w-10 h-10 sm:w-13 sm:h-13 flex items-center justify-center drop-shadow-sm">
                    {iconDef?.renderSvg('w-full h-full object-contain')}
                  </div>

                  {/* Match Indicator Badge */}
                  {isMatched && (
                    <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[9px] font-black shadow-xs">
                      ✓
                    </div>
                  )}

                  {/* Just Matched Gold Sparkle Overlay */}
                  {isJustMatched && !isLowTier && (
                    <div className="absolute inset-0 rounded-2xl ring-4 ring-yellow-400/90 animate-ping pointer-events-none" />
                  )}
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <style jsx>{`
        @keyframes mismatchShake {
          0%, 100% { transform: rotateY(180deg) translateX(0); }
          20% { transform: rotateY(180deg) translateX(-5px); }
          40% { transform: rotateY(180deg) translateX(5px); }
          60% { transform: rotateY(180deg) translateX(-3px); }
          80% { transform: rotateY(180deg) translateX(3px); }
        }
        .animate-mismatch-shake {
          animation: mismatchShake 380ms ease-in-out;
        }
      `}</style>
    </div>
  );
}
