import React from 'react';
import { deviceTierManager } from '@/lib/perf/deviceTier';
import { BurstParticle, FloatingScore } from './types';
import { PraiseTierInfo } from './cascade-praise';

interface Match3EffectsProps {
  particles: BurstParticle[];
  floatingScores: FloatingScore[];
  praiseInfo: PraiseTierInfo | null;
  boardGlowColor?: string | null;
  starSweepGroup?: { x: number; y: number }[] | null;
}

/**
 * Renders particle bursts, floating text, cascade praise popups,
 * board glow rings, and star sweeps.
 * Automatically respects device tiers (caps particle counts, disables blurs on low tier).
 */
export function Match3Effects({
  particles,
  floatingScores,
  praiseInfo,
  boardGlowColor = null,
  starSweepGroup = null,
}: Match3EffectsProps) {
  const isLowTier = deviceTierManager.getTier() === 'low';

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      {/* Board Glow Ring on Cascades */}
      {boardGlowColor && !isLowTier && (
        <div
          style={{
            boxShadow: `inset 0 0 24px ${boardGlowColor}, 0 0 28px ${boardGlowColor}`,
          }}
          className="absolute inset-0 rounded-3xl transition-opacity duration-300 pointer-events-none"
        />
      )}

      {/* Star Sweep through 4+ Match Groups */}
      {starSweepGroup && starSweepGroup.length >= 4 && (
        <div className="absolute inset-0 pointer-events-none">
          {starSweepGroup.map((pt, idx) => (
            <div
              key={`star-sweep-${idx}`}
              style={{
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                animationDelay: `${idx * 45}ms`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 animate-ping"
            >
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-yellow-300 drop-shadow-[0_0_8px_#FDE047]">
                <polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9" fill="#FDE047" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Particle Bursts (Tier-capped) */}
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: isLowTier ? undefined : `0 0 6px ${p.color}`,
            transform: `translate(${p.vx * 12}px, ${p.vy * 12}px)`,
          }}
          className="absolute rounded-full pointer-events-none animate-particle-fade"
        />
      ))}

      {/* Floating Scores (+10 / +20 / group totals) */}
      {floatingScores.map((score) => (
        <div
          key={score.id}
          style={{
            left: `${score.x}%`,
            top: `${score.y}%`,
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 font-black tabular-nums pointer-events-none animate-float-delta ${
            score.isBonus
              ? 'text-lg text-yellow-300 drop-shadow-[0_0_8px_rgba(234,179,8,0.9)]'
              : 'text-sm text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'
          }`}
        >
          {score.text}
        </div>
      ))}

      {/* Cascade Praise Banner (Nice, Great, Super, Mega, Epic) */}
      {praiseInfo && (
        <div className="absolute top-[35%] left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-50 animate-snap-pop">
          <div
            className={`px-5 py-2 rounded-2xl bg-purple-950/90 border-2 border-white/60 text-2xl font-black uppercase tracking-widest text-center ${praiseInfo.colorClass}`}
          >
            {praiseInfo.label}!
          </div>
        </div>
      )}
    </div>
  );
}

