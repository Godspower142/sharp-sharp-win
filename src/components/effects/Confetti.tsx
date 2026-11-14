'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { deviceTierManager } from '@/lib/perf/deviceTier';

export interface ConfettiProps {
  active?: boolean;
  particleCount?: number;
  durationMs?: number;
  className?: string;
}

interface Particle {
  id: number;
  x: number;
  color: string;
  size: number;
  delay: number;
  rotation: number;
}

const CONFETTI_COLORS = [
  '#FACC15', // yellow
  '#A855F7', // purple
  '#38BDF8', // sky
  '#22C55E', // green
  '#F43F5E', // rose
  '#FFFFFF', // white
  '#EAB308', // gold
];

export function Confetti({
  active = true,
  particleCount,
  durationMs = 3500,
  className = '',
}: ConfettiProps) {
  const [visible, setVisible] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, durationMs);

    return () => clearTimeout(timer);
  }, [durationMs]);

  const effectiveCount = useMemo(() => {
    const tierLimit = deviceTierManager.getLimits().confettiCount;
    return particleCount !== undefined ? Math.min(particleCount, tierLimit) : tierLimit;
  }, [particleCount]);

  const particles: Particle[] = useMemo(() => {
    return Array.from({ length: effectiveCount }).map((_, i) => ({
      id: i,
      x: Math.round(((i * 19) % 94) + 3),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + (i % 6) * 1.5,
      delay: (i % 10) * 0.08,
      rotation: (i * 47) % 360,
    }));
  }, [effectiveCount]);

  if (!active || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 overflow-hidden ${className}`}
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute rounded-xs will-change-transform motion-reduce:hidden"
          style={{
            left: `${p.x}%`,
            top: '-12px',
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            transform: `rotate(${p.rotation}deg)`,
            animation: `confetti-fall ${1.8 + (p.id % 5) * 0.3}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}s forwards`,
            opacity: 0.95,
          }}
        />
      ))}

      {/* Reduced motion fallback */}
      <div className="hidden motion-reduce:flex absolute top-4 left-1/2 -translate-x-1/2 bg-yellow-400 text-purple-950 font-bold px-4 py-1.5 rounded-pill shadow-soft text-sm">
        🎉 Round Victory!
      </div>

      <style jsx global>{`
        @keyframes confetti-fall {
          0% {
            transform: translateY(0) rotate(0deg) scale(1);
            opacity: 1;
          }
          75% {
            opacity: 0.9;
          }
          100% {
            transform: translateY(105vh) rotate(540deg) scale(0.7);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
