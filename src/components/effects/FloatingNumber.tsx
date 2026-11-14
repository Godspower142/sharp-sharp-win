'use client';

import React, { useEffect, useState } from 'react';

export interface FloatingNumberProps {
  value: string | number;
  x?: number; // percentage or px
  y?: number;
  color?: string;
  durationMs?: number;
  onComplete?: () => void;
  className?: string;
}

export function FloatingNumber({
  value,
  x = 50,
  y = 45,
  color = '#FACC15',
  durationMs = 850,
  onComplete,
  className = '',
}: FloatingNumberProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, durationMs);

    return () => clearTimeout(timer);
  }, [durationMs, onComplete]);

  if (!visible) return null;

  const displayValue = typeof value === 'number' && value > 0 ? `+${value}` : `${value}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-40 font-black font-heading select-none will-change-transform ${className}`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        color,
        transform: 'translate(-50%, -50%)',
        animation: `float-fade-rise ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) forwards`,
        textShadow: '0 2px 6px rgba(0, 0, 0, 0.65)',
      }}
    >
      <span className="text-xl md:text-2xl">{displayValue}</span>

      <style jsx global>{`
        @keyframes float-fade-rise {
          0% {
            transform: translate(-50%, 0) scale(0.8);
            opacity: 0;
          }
          20% {
            transform: translate(-50%, -8px) scale(1.15);
            opacity: 1;
          }
          80% {
            transform: translate(-50%, -32px) scale(1);
            opacity: 0.95;
          }
          100% {
            transform: translate(-50%, -46px) scale(0.9);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

