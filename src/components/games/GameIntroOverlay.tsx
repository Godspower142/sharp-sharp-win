'use client';

import React, { useEffect, useState } from 'react';
import { soundManager } from '@/lib/audio/SoundManager';
import { vibrate } from '@/lib/haptics';

export interface GameIntroOverlayProps {
  gameName: string;
  gameObjective?: string;
  onComplete: () => void;
  className?: string;
}

export function GameIntroOverlay({
  gameName,
  gameObjective,
  onComplete,
  className = '',
}: GameIntroOverlayProps) {
  const [count, setCount] = useState<number | string>(3);

  useEffect(() => {
    // 3
    soundManager.play('tick');
    vibrate('tap');

    const timer2 = setTimeout(() => {
      setCount(2);
      soundManager.play('tick');
      vibrate('tap');
    }, 700);

    const timer1 = setTimeout(() => {
      setCount(1);
      soundManager.play('tick');
      vibrate('tap');
    }, 1400);

    const timerGo = setTimeout(() => {
      setCount('GO!');
      soundManager.play('countdown-go');
      vibrate('success');
    }, 2100);

    const timerFinish = setTimeout(() => {
      onComplete();
    }, 2700);

    return () => {
      clearTimeout(timer2);
      clearTimeout(timer1);
      clearTimeout(timerGo);
      clearTimeout(timerFinish);
    };
  }, [onComplete]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Round countdown"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-purple-950/85 backdrop-blur-sm text-white p-6 select-none ${className}`}
    >
      <div className="text-center space-y-4 max-w-sm">
        <h3 className="text-lg font-bold text-yellow-400 uppercase tracking-widest">
          {gameName}
        </h3>

        {gameObjective && (
          <p className="text-xs text-purple-200 line-clamp-2">
            {gameObjective}
          </p>
        )}

        <div className="py-6 flex items-center justify-center">
          <span
            key={String(count)}
            className="text-7xl sm:text-8xl font-black font-heading text-yellow-400 drop-shadow-[0_0_30px_rgba(250,204,21,0.7)] animate-bounce"
          >
            {count}
          </span>
        </div>

        <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
          Get Ready!
        </p>
      </div>
    </div>
  );
}

