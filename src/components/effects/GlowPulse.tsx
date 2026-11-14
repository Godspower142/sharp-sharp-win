'use client';

import React, { useMemo } from 'react';
import { deviceTierManager } from '@/lib/perf/deviceTier';

export interface GlowPulseProps {
  active?: boolean;
  color?: 'yellow' | 'purple' | 'green' | 'red';
  children: React.ReactNode;
  className?: string;
}

const GLOW_CLASSES_HIGH: Record<string, string> = {
  yellow: 'shadow-[0_0_24px_rgba(250,204,21,0.65)] ring-2 ring-yellow-400/80',
  purple: 'shadow-[0_0_24px_rgba(168,85,247,0.65)] ring-2 ring-purple-400/80',
  green: 'shadow-[0_0_24px_rgba(34,197,94,0.65)] ring-2 ring-emerald-400/80',
  red: 'shadow-[0_0_24px_rgba(239,68,68,0.65)] ring-2 ring-red-400/80',
};

const GLOW_CLASSES_LOW: Record<string, string> = {
  yellow: 'ring-2 ring-yellow-400',
  purple: 'ring-2 ring-purple-400',
  green: 'ring-2 ring-emerald-400',
  red: 'ring-2 ring-red-400',
};

export function GlowPulse({
  active = true,
  color = 'yellow',
  children,
  className = '',
}: GlowPulseProps) {
  const allowHeavyGlow = useMemo(() => {
    return deviceTierManager.getLimits().allowHeavyGlow;
  }, []);

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  const glowStyle = allowHeavyGlow
    ? GLOW_CLASSES_HIGH[color] || GLOW_CLASSES_HIGH.yellow
    : GLOW_CLASSES_LOW[color] || GLOW_CLASSES_LOW.yellow;

  return (
    <div
      className={`transition-all duration-300 rounded-inherit motion-reduce:transition-none ${glowStyle} ${className}`}
    >
      {children}
    </div>
  );
}
