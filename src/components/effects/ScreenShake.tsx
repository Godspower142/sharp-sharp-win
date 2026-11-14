'use client';

import React, { useEffect, useState } from 'react';

export interface ScreenShakeProps {
  active?: boolean;
  intensity?: 'subtle' | 'medium' | 'strong';
  durationMs?: number;
  children: React.ReactNode;
  className?: string;
}

export function ScreenShake({
  active = false,
  intensity = 'medium',
  durationMs = 350,
  children,
  className = '',
}: ScreenShakeProps) {
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (!active) return;
    const rId = requestAnimationFrame(() => setShaking(true));
    const timer = setTimeout(() => setShaking(false), durationMs);
    return () => {
      cancelAnimationFrame(rId);
      clearTimeout(timer);
    };
  }, [active, durationMs]);

  const intensityClass =
    intensity === 'subtle'
      ? 'animate-shake-subtle'
      : intensity === 'strong'
      ? 'animate-shake-strong'
      : 'animate-shake-medium';

  return (
    <div
      className={`transition-transform motion-reduce:transform-none ${
        shaking ? intensityClass : ''
      } ${className}`}
    >
      {children}

      <style jsx global>{`
        @keyframes shake-subtle {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-2px, 1px); }
          50% { transform: translate(2px, -1px); }
          75% { transform: translate(-1px, 2px); }
        }
        @keyframes shake-medium {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-4px, 2px) rotate(-0.5deg); }
          40% { transform: translate(4px, -2px) rotate(0.5deg); }
          60% { transform: translate(-3px, 1px) rotate(-0.3deg); }
          80% { transform: translate(2px, -1px) rotate(0.2deg); }
        }
        @keyframes shake-strong {
          0%, 100% { transform: translate(0, 0); }
          15% { transform: translate(-8px, 4px) rotate(-1deg); }
          30% { transform: translate(7px, -4px) rotate(1deg); }
          45% { transform: translate(-6px, 3px) rotate(-0.5deg); }
          60% { transform: translate(5px, -2px) rotate(0.5deg); }
          75% { transform: translate(-3px, 1px); }
        }
        .animate-shake-subtle {
          animation: shake-subtle 0.25s ease-in-out;
        }
        .animate-shake-medium {
          animation: shake-medium 0.35s ease-in-out;
        }
        .animate-shake-strong {
          animation: shake-strong 0.45s ease-in-out;
        }
      `}</style>
    </div>
  );
}
