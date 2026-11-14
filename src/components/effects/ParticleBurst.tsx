'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { deviceTierManager } from '@/lib/perf/deviceTier';

export interface ParticleBurstProps {
  x?: number;
  y?: number;
  active?: boolean;
  color?: string;
  count?: number;
  durationMs?: number;
  className?: string;
}

export function ParticleBurst({
  x = 50,
  y = 50,
  active = true,
  color = '#FACC15',
  count,
  durationMs = 600,
  className = '',
}: ParticleBurstProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), durationMs);
    return () => clearTimeout(timer);
  }, [durationMs]);

  const effectiveCount = useMemo(() => {
    const maxAllowed = deviceTierManager.getLimits().maxParticlesPerBurst;
    return count !== undefined ? Math.min(count, maxAllowed) : Math.min(12, maxAllowed);
  }, [count]);

  if (!active || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden z-30 ${className}`}
    >
      <div
        className="absolute w-0 h-0 will-change-transform"
        style={{ left: `${x}%`, top: `${y}%` }}
      >
        {Array.from({ length: effectiveCount }).map((_, i) => {
          const angle = (i * 360) / effectiveCount;
          const rad = (angle * Math.PI) / 180;
          const distance = 36 + (i % 3) * 12;
          const targetX = Math.cos(rad) * distance;
          const targetY = Math.sin(rad) * distance;

          return (
            <span
              key={i}
              className="absolute w-2 h-2 rounded-full motion-reduce:hidden will-change-transform"
              style={{
                backgroundColor: color,
                transform: 'translate(-50%, -50%) scale(1)',
                animation: `particle-pop-${i} ${durationMs}ms cubic-bezier(0.18, 0.89, 0.32, 1.2) forwards`,
              }}
            >
              <style jsx>{`
                @keyframes particle-pop-${i} {
                  0% {
                    transform: translate(-50%, -50%) scale(0.6);
                    opacity: 1;
                  }
                  60% {
                    transform: translate(calc(-50% + ${targetX}px), calc(-50% + ${targetY}px)) scale(1.1);
                    opacity: 0.9;
                  }
                  100% {
                    transform: translate(calc(-50% + ${targetX * 1.25}px), calc(-50% + ${targetY * 1.25}px)) scale(0);
                    opacity: 0;
                  }
                }
              `}</style>
            </span>
          );
        })}
      </div>
    </div>
  );
}
