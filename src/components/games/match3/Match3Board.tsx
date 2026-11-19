'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { GridPos } from '@engines/sweet-match/types';
import { Match3Theme, BurstParticle, FloatingScore } from './types';
import { Match3Effects } from './Match3Effects';
import { PraiseTierInfo } from './cascade-praise';
import { deviceTierManager } from '@/lib/perf/deviceTier';

// Module-level pointer tracking for swipe gestures
let activeDragStart: { r: number; c: number; x: number; y: number } | null = null;

export interface Match3BoardProps {
  theme: Match3Theme;
  grid: string[][];
  rows?: number;
  cols?: number;
  isLocked: boolean;
  onSwapRequest: (from: GridPos, to: GridPos) => void;
  particles: BurstParticle[];
  floatingScores: FloatingScore[];
  praiseInfo: PraiseTierInfo | null;
  boardGlowColor?: string | null;
  starSweepGroup?: { x: number; y: number }[] | null;
  screenShakePx?: number;
  squashingCells?: GridPos[];
  activeSwap?: { from: GridPos; to: GridPos; isReverting?: boolean } | null;
}

export function Match3Board({
  theme,
  grid,
  rows = 7,
  cols = 7,
  isLocked,
  onSwapRequest,
  particles,
  floatingScores,
  praiseInfo,
  boardGlowColor = null,
  starSweepGroup = null,
  screenShakePx = 0,
  squashingCells = [],
  activeSwap = null,
}: Match3BoardProps) {
  const [selectedCell, setSelectedCell] = useState<GridPos | null>(null);
  const [sparkleCell, setSparkleCell] = useState<GridPos | null>(null);
  const isLowTier = deviceTierManager.getTier() === 'low';

  // Effective selection is cleared while locked
  const activeSelectedCell = isLocked ? null : selectedCell;

  // Occasional random idle sparkle on one piece (disabled on low tier)
  useEffect(() => {
    if (isLowTier || isLocked) return;
    const interval = setInterval(() => {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      setSparkleCell({ r, c });
      setTimeout(() => setSparkleCell(null), 700);
    }, 3800);

    return () => clearInterval(interval);
  }, [rows, cols, isLowTier, isLocked]);

  // Execute swap attempt if adjacent
  const attemptSwap = useCallback(
    (from: GridPos, to: GridPos) => {
      if (isLocked) return;
      const dist = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
      if (dist === 1) {
        setSelectedCell(null);
        onSwapRequest(from, to);
      } else {
        setSelectedCell(to);
      }
    },
    [isLocked, onSwapRequest]
  );

  // Pointer Down: tap selection or drag start
  const handlePointerDown = useCallback(
    (r: number, c: number, e: React.PointerEvent) => {
      if (isLocked || !e.isPrimary) return;
      activeDragStart = { r, c, x: e.clientX, y: e.clientY };

      if (!activeSelectedCell) {
        setSelectedCell({ r, c });
      } else {
        if (activeSelectedCell.r === r && activeSelectedCell.c === c) {
          setSelectedCell(null);
        } else {
          attemptSwap(activeSelectedCell, { r, c });
        }
      }
    },
    [isLocked, activeSelectedCell, attemptSwap]
  );

  // Pointer Move: swipe gestures (cardinal threshold 18px)
  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (isLocked || !activeDragStart || !e.isPrimary) return;
      const { r, c, x, y } = activeDragStart;
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      const threshold = 18;

      if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
        let targetR = r;
        let targetC = c;

        if (Math.abs(dx) > Math.abs(dy)) {
          targetC = dx > 0 ? c + 1 : c - 1;
        } else {
          targetR = dy > 0 ? r + 1 : r - 1;
        }

        activeDragStart = null;

        if (targetR >= 0 && targetR < rows && targetC >= 0 && targetC < cols) {
          attemptSwap({ r, c }, { r: targetR, c: targetC });
        }
      }
    },
    [isLocked, rows, cols, attemptSwap]
  );

  const handlePointerUp = useCallback(() => {
    activeDragStart = null;
  }, []);

  // Check if a cell is currently in squashing match state
  const isCellSquashing = (r: number, c: number) => {
    return squashingCells.some((cell) => cell.r === r && cell.c === c);
  };

  // Deterministic shake translation based on magnitude
  const shakeTransform =
    screenShakePx > 0
      ? `translate(${screenShakePx % 2 === 0 ? screenShakePx : -screenShakePx}px, ${
          screenShakePx % 3 === 0 ? -screenShakePx / 2 : screenShakePx / 2
        }px)`
      : undefined;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        touchAction: 'none',
        transform: shakeTransform,
        contain: 'layout style',
      }}
      className={`relative p-2.5 sm:p-3.5 rounded-3xl border-4 ${theme.boardFrameClass} shadow-2xl select-none mx-auto w-full max-w-[480px] aspect-square flex flex-col justify-center`}
    >
      {/* Board inner shadow & frosted cells grid */}
      <div className={`relative w-full h-full grid grid-cols-7 grid-rows-7 gap-1 sm:gap-1.5 p-1 rounded-2xl ${theme.boardBgClass} shadow-inner`}>
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((_, c) => {
            const isSelected = activeSelectedCell?.r === r && activeSelectedCell?.c === c;
            const pieceType = grid[r]?.[c];
            const isSquash = isCellSquashing(r, c);
            const isSparkle = sparkleCell?.r === r && sparkleCell?.c === c;

            // Compute swap visual offset if currently animating swap
            let transformStr = '';
            let transitionStr = '';
            if (activeSwap) {
              const { from, to, isReverting } = activeSwap;
              const isFrom = from.r === r && from.c === c;
              const isTo = to.r === r && to.c === c;
              if (isFrom || isTo) {
                const deltaX = (to.c - from.c) * (isFrom ? 100 : -100);
                const deltaY = (to.r - from.r) * (isFrom ? 100 : -100);
                if (isReverting) {
                  transformStr = 'translate(0%, 0%)';
                  transitionStr = 'transform 140ms ease-out';
                } else {
                  transformStr = `translate(${deltaX}%, ${deltaY}%)`;
                  transitionStr = 'transform 140ms ease-out';
                }
              }
            }

            return (
              <div
                key={`cell-${r}-${c}`}
                onPointerDown={(e) => handlePointerDown(r, c, e)}
                style={{ minWidth: '38px', minHeight: '38px' }}
                className={`relative rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  theme.cellBgClass
                } ${
                  isSelected
                    ? 'ring-2 ring-yellow-400 bg-yellow-400/20 scale-105 shadow-md shadow-yellow-400/30 z-20'
                    : 'hover:bg-white/10 active:scale-95'
                }`}
              >
                {pieceType && (
                  <div
                    style={{
                      transform: isSquash ? 'scale(1.22)' : transformStr || undefined,
                      transition: transitionStr || (isSquash ? 'transform 80ms ease-in-out' : undefined),
                      filter: isSquash && !isLowTier ? 'brightness(1.25)' : undefined,
                      willChange: isSquash || activeSwap ? 'transform' : undefined,
                    }}
                    className="w-full h-full flex items-center justify-center p-0.5"
                  >
                    {theme.renderPiece(pieceType, isSparkle)}
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Floating Effects, Particle Bursts, Praise Banner Overlay */}
        <Match3Effects
          particles={particles}
          floatingScores={floatingScores}
          praiseInfo={praiseInfo}
          boardGlowColor={boardGlowColor}
          starSweepGroup={starSweepGroup}
        />
      </div>
    </div>
  );
}
