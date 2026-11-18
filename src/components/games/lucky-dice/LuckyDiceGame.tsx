'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LuckyDiceEngine,
  LUCKY_DICE_DEFAULTS,
} from '@engines/lucky-dice';
import {
  LuckyDiceAction,
  LuckyDiceState,
} from '@engines/lucky-dice/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
} from '@/lib/api/demo';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { soundManager } from '@/lib/audio/SoundManager';
import { luckyDiceAudio } from './LuckyDiceAudio';
import { ChanceOddsModal } from '../ChanceOddsModal';
import { ParticleBurst } from '@/components/effects/ParticleBurst';

interface LuckyDiceGameProps {
  onBackToGames?: () => void;
}

const engine = new LuckyDiceEngine();

function getNow(): number {
  return Date.now();
}

function getElapsedMs(startMs: number): number {
  return Date.now() - startMs;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Target Rotations for CSS 3D Cube (Real Right-Handed Casino Die)
// Canonical orientations place each value on TOP with 0.00° residual tilt
// ─────────────────────────────────────────────────────────────────────────────
export function getFaceRotation(face: number): { x: number; y: number } {
  switch (face) {
    case 1:
      return { x: 0, y: 0 };
    case 2:
      return { x: 0, y: 180 };
    case 3:
      return { x: 0, y: -90 };
    case 4:
      return { x: 0, y: 90 };
    case 5:
      return { x: -90, y: 0 };
    case 6:
      return { x: 90, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Visible Faces on Right-Handed Die (Top, Front, Right)
// For every top value: top = v, all 3 distinct, no two sum to 7, opposites sum to 7
// ─────────────────────────────────────────────────────────────────────────────
export function getVisibleFacesForValue(v: number): { top: number; front: number; right: number } {
  switch (v) {
    case 1:
      return { top: 1, front: 2, right: 3 };
    case 2:
      return { top: 2, front: 6, right: 3 };
    case 3:
      return { top: 3, front: 2, right: 6 };
    case 4:
      return { top: 4, front: 2, right: 1 };
    case 5:
      return { top: 5, front: 1, right: 3 };
    case 6:
      return { top: 6, front: 5, right: 3 };
    default:
      return { top: 1, front: 2, right: 3 };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Roll Notification Builder
// Produces Line 1 (d1 + d2 = sum), Line 2 (<= 40 chars), chips & totalPoints
// ─────────────────────────────────────────────────────────────────────────────
export interface RollChip {
  label: string;
  points: number;
}

export interface RollNotification {
  line1: string;
  line2: string;
  totalPoints: number;
  chips: RollChip[];
}

export function buildRollNotification(
  d1: number,
  d2: number,
  doublesBonus: number = LUCKY_DICE_DEFAULTS.doubleBonus,
  luckySumBonus: number = LUCKY_DICE_DEFAULTS.luckySumBonus
): RollNotification {
  const sum = d1 + d2;
  const line1 = `${d1} + ${d2} = ${sum}`;
  const chips: RollChip[] = [{ label: 'Sum', points: sum }];
  let totalPoints = sum;
  let line2 = `Sum +${sum}`;

  if (d1 === d2) {
    chips.push({ label: 'Doubles', points: doublesBonus });
    totalPoints += doublesBonus;
    line2 = `Doubles bonus +${doublesBonus}`;
  } else if (sum === 7 || sum === 11) {
    chips.push({ label: 'Lucky Sum', points: luckySumBonus });
    totalPoints += luckySumBonus;
    line2 = `Lucky Sum bonus +${luckySumBonus}`;
  }

  if (line2.length > 40) {
    line2 = line2.slice(0, 40);
  }

  return {
    line1,
    line2,
    totalPoints,
    chips,
  };
}

// Continuous cumulative rotation to ensure forward tumble only
export function getNextCumulativeRotation(current: number, target: number, fullTurns: number): number {
  const currMod = ((current % 360) + 360) % 360;
  const targetMod = ((target % 360) + 360) % 360;
  let delta = (targetMod - currMod + 360) % 360;
  if (delta < 30) delta += 360;
  return current + fullTurns * 360 + delta;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hand-built SVGs (No Emojis Rule)
// ─────────────────────────────────────────────────────────────────────────────
function IconOdds() {
  return (
    <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 20V10M12 20V4M6 20v-6" />
    </svg>
  );
}

function IconSound({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" />
      </svg>
    );
  }
  return (
    <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
    </svg>
  );
}

function IconMusic({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 18V5l12-2v13M9 9l12-2M2 2l20 20M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
      </svg>
    );
  }
  return (
    <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18V5l12-2v13M9 9l12-2" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}

function IconCharm() {
  return (
    <svg className="w-3.5 h-3.5 stroke-current fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

// Pip rendering for all 6 faces of a standard casino die (scaled to container)
function RenderPips({ count }: { count: number }) {
  const pipColor = '#1B1033'; // Brand ink color
  const redPipColor = '#DC2626'; // Red pip for ace / center

  switch (count) {
    case 1:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="20" cy="20" r="5.2" fill={redPipColor} filter="drop-shadow(0 1px 1px rgba(0,0,0,0.15))" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="12" cy="12" r="3.6" fill={pipColor} />
          <circle cx="28" cy="28" r="3.6" fill={pipColor} />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="11" cy="11" r="3.4" fill={pipColor} />
          <circle cx="20" cy="20" r="3.4" fill={redPipColor} />
          <circle cx="29" cy="29" r="3.4" fill={pipColor} />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="12" cy="12" r="3.5" fill={pipColor} />
          <circle cx="28" cy="12" r="3.5" fill={pipColor} />
          <circle cx="12" cy="28" r="3.5" fill={pipColor} />
          <circle cx="28" cy="28" r="3.5" fill={pipColor} />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="11" cy="11" r="3.4" fill={pipColor} />
          <circle cx="29" cy="11" r="3.4" fill={pipColor} />
          <circle cx="20" cy="20" r="3.4" fill={redPipColor} />
          <circle cx="11" cy="29" r="3.4" fill={pipColor} />
          <circle cx="29" cy="29" r="3.4" fill={pipColor} />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-2.5 sm:p-3 pointer-events-none">
          <circle cx="12" cy="10" r="3.2" fill={pipColor} />
          <circle cx="28" cy="10" r="3.2" fill={pipColor} />
          <circle cx="12" cy="20" r="3.2" fill={pipColor} />
          <circle cx="28" cy="20" r="3.2" fill={pipColor} />
          <circle cx="12" cy="30" r="3.2" fill={pipColor} />
          <circle cx="28" cy="30" r="3.2" fill={pipColor} />
        </svg>
      );
    default:
      return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CSS 3D Cube Component
// ─────────────────────────────────────────────────────────────────────────────
interface CubeDieProps {
  rotX: number;
  rotY: number;
  isRolling: boolean;
  dieNumber: 1 | 2;
}

function CubeDie({ rotX, rotY, isRolling, dieNumber }: CubeDieProps) {
  const cubeStyle: React.CSSProperties = {
    transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Toss & bounce wrapper (animates vertical toss independently from 3D rotation) */}
      <div className={isRolling ? (dieNumber === 1 ? 'animate-dice-toss-1' : 'animate-dice-toss-2') : ''}>
        {/* 3D Scene */}
        <div className="dice-scene">
          <div className="dice-cube" style={cubeStyle}>
            {/* 6 Faces with identical white material */}
            <div className="dice-face dice-face-1"><RenderPips count={1} /></div>
            <div className="dice-face dice-face-2"><RenderPips count={6} /></div>
            <div className="dice-face dice-face-3"><RenderPips count={3} /></div>
            <div className="dice-face dice-face-4"><RenderPips count={4} /></div>
            <div className="dice-face dice-face-5"><RenderPips count={5} /></div>
            <div className="dice-face dice-face-6"><RenderPips count={2} /></div>
          </div>
        </div>
      </div>

      {/* Dynamic Ground Shadow */}
      <div
        className={`dice-shadow-ellipse mt-2 ${
          isRolling
            ? dieNumber === 1
              ? 'animate-dice-shadow-1'
              : 'animate-dice-shadow-2'
            : ''
        }`}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LuckyDiceGame Main Component
// ─────────────────────────────────────────────────────────────────────────────
export function LuckyDiceGame({ onBackToGames }: LuckyDiceGameProps) {
  const [gameState, setGameState] = useState<'idle' | 'rolling' | 'finished'>('idle');
  const [engineState, setEngineState] = useState<LuckyDiceState | null>(null);
  const [seed, setSeed] = useState<string>('');
  const [actions, setActions] = useState<LuckyDiceAction[]>([]);

  // Continuous cumulative rotation angles (strictly flat canonical faces, 0.00° residual tilt)
  const [dieRotations, setDieRotations] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>({
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
  });

  const [currentNotification, setCurrentNotification] = useState<RollNotification | null>(null);
  const [floatingScore, setFloatingScore] = useState<number | null>(null);
  const [newCharmEarned, setNewCharmEarned] = useState<string | null>(null);

  const [isSpecialRoll, setIsSpecialRoll] = useState<boolean>(false);
  const [tableGlow, setTableGlow] = useState<boolean>(false);
  const [tableShake, setTableShake] = useState<boolean>(false);

  // Sound and Music state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('ssw_sound_muted');
    return saved !== null ? saved !== 'true' : false;
  });
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('ssw_music_muted');
    return saved !== null ? saved !== 'true' : false;
  });
  const [showOddsModal, setShowOddsModal] = useState<boolean>(false);

  const [animatedScore, setAnimatedScore] = useState<number>(0);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const startTimeRef = useRef<number>(0);
  const actionsRef = useRef<LuckyDiceAction[]>([]);
  const seedRef = useRef<string>('');
  const engineStateRef = useRef<LuckyDiceState | null>(null);
  const sfxEnabledRef = useRef<boolean>(!soundManager.isMuted());
  const musicEnabledRef = useRef<boolean>(!soundManager.isMusicMuted());
  const bounceTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const notifTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    sfxEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    engineStateRef.current = engineState;
  }, [engineState]);

  // Sync with global SoundManager events
  useEffect(() => {
    const handleSfxMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = custom.detail ? !custom.detail.muted : !soundManager.isMuted();
      setSoundEnabled(enabled);
      sfxEnabledRef.current = enabled;
    };
    const handleMusicMute = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      const enabled = custom.detail ? !custom.detail.muted : !soundManager.isMusicMuted();
      setMusicEnabled(enabled);
      musicEnabledRef.current = enabled;
      if (!enabled) {
        luckyDiceAudio.stopMusic();
      } else if (gameState === 'idle' || gameState === 'rolling') {
        void luckyDiceAudio.startMusic(true);
      }
    };

    window.addEventListener('ssw:sound-mute-change', handleSfxMute);
    window.addEventListener('ssw:music-mute-change', handleMusicMute);
    return () => {
      window.removeEventListener('ssw:sound-mute-change', handleSfxMute);
      window.removeEventListener('ssw:music-mute-change', handleMusicMute);
    };
  }, [gameState]);

  // Clean up timeouts and stop music on unmount
  useEffect(() => {
    return () => {
      bounceTimeoutsRef.current.forEach(clearTimeout);
      if (notifTimeoutRef.current) clearTimeout(notifTimeoutRef.current);
      luckyDiceAudio.stopMusic();
    };
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('lucky-dice');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Smooth count-up score animation
  useEffect(() => {
    const target = engineState ? engineState.score : 0;
    if (animatedScore === target) return;

    const diff = target - animatedScore;
    const step = Math.ceil(diff / 8);
    const timer = setTimeout(() => {
      setAnimatedScore((prev) => Math.min(target, prev + step));
    }, 40);

    return () => clearTimeout(timer);
  }, [animatedScore, engineState]);

  const handleToggleSound = async () => {
    await soundManager.initContext();
    const next = !soundEnabled;
    setSoundEnabled(next);
    sfxEnabledRef.current = next;
    soundManager.setMuted(!next);
    if (next) {
      luckyDiceAudio.playUiTap(true);
    }
  };

  const handleToggleMusic = async () => {
    await soundManager.initContext();
    const next = !musicEnabled;
    setMusicEnabled(next);
    musicEnabledRef.current = next;
    soundManager.setMusicMuted(!next);
    if (soundEnabled) {
      luckyDiceAudio.playUiTap(true);
    }
    if (next) {
      void luckyDiceAudio.startMusic(true);
    } else {
      luckyDiceAudio.stopMusic();
    }
  };

  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      await soundManager.initContext();
      setIsLoading(true);
      const session = await startDemoSession('lucky-dice');
      const gameSeed = session.seed;
      setSeed(gameSeed);
      const config = engine.createConfig(gameSeed);
      const initial = engine.init(config);

      setEngineState(initial);
      setActions([]);
      setDieRotations({
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
      });
      setCurrentNotification(null);
      setFloatingScore(null);
      setNewCharmEarned(null);
      setIsSpecialRoll(false);
      setAnimatedScore(0);
      setTrialsRemaining(session.trialsRemaining);
      setGameState('idle');
      startTimeRef.current = getNow();

      if (musicEnabledRef.current) {
        void luckyDiceAudio.startMusic(true);
      }
    } catch {
      setShowPaywall(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoll = async () => {
    if (gameState === 'rolling') return;
    const current =
      engineState || engine.init(engine.createConfig(seed || `dice_${getNow()}`));
    if (current.rollsRemaining <= 0) return;

    await soundManager.initContext();

    // 1. Engine decides result FIRST
    const t = getElapsedMs(startTimeRef.current);
    const action: LuckyDiceAction = { type: 'ROLL', t };
    const nextState = engine.reduce(current, action);
    const lastResult = nextState.history[nextState.history.length - 1];
    const [die1, die2] = lastResult.dice;

    // 2. Compute canonical face-up rotations (strictly flat, 0.00° residual tilt)
    const rot1 = getFaceRotation(die1);
    const rot2 = getFaceRotation(die2);

    const targetX1 = rot1.x;
    const targetY1 = rot1.y;
    const targetX2 = rot2.x;
    const targetY2 = rot2.y;

    // Advance forward by multiple full revolutions
    const nextX1 = getNextCumulativeRotation(dieRotations.x1, targetX1, 3);
    const nextY1 = getNextCumulativeRotation(dieRotations.y1, targetY1, 4);
    const nextX2 = getNextCumulativeRotation(dieRotations.x2, targetX2, 4);
    const nextY2 = getNextCumulativeRotation(dieRotations.y2, targetY2, 3);

    setDieRotations({ x1: nextX1, y1: nextY1, x2: nextX2, y2: nextY2 });
    setGameState('rolling');
    setCurrentNotification(null);
    setFloatingScore(null);
    setNewCharmEarned(null);
    setIsSpecialRoll(false);

    // Audio: Air whoosh & leather slap on throw
    luckyDiceAudio.playThrow(sfxEnabledRef.current);
    luckyDiceAudio.duckMusic(1800);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    bounceTimeoutsRef.current.forEach(clearTimeout);
    bounceTimeoutsRef.current = [];

    if (!prefersReducedMotion) {
      bounceTimeoutsRef.current.push(
        setTimeout(() => luckyDiceAudio.playBounce(1, 1, sfxEnabledRef.current), 682),
        setTimeout(() => luckyDiceAudio.playBounce(2, 1, sfxEnabledRef.current), 802),
        setTimeout(() => luckyDiceAudio.playBounce(1, 2, sfxEnabledRef.current), 968),
        setTimeout(() => luckyDiceAudio.playBounce(2, 2, sfxEnabledRef.current), 1088),
        setTimeout(() => luckyDiceAudio.playSettle(sfxEnabledRef.current), 1180)
      );
    } else {
      luckyDiceAudio.playBounce(1, 1, sfxEnabledRef.current);
      setTimeout(() => luckyDiceAudio.playSettle(sfxEnabledRef.current), 180);
    }

    const animationDuration = prefersReducedMotion ? 250 : 1240;

    setTimeout(() => {
      setEngineState(nextState);
      const nextActions = [...actionsRef.current, action];
      setActions(nextActions);

      const isSpecial = lastResult.isDouble || lastResult.isLuckySum;
      setIsSpecialRoll(isSpecial);

      if (!prefersReducedMotion) {
        setTableShake(true);
        setTimeout(() => setTableShake(false), 260);
      }
      setTableGlow(true);
      setTimeout(() => setTableGlow(false), 700);

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(isSpecial ? [30, 40, 60] : [25, 20]);
        } catch {}
      }

      if (lastResult.isDouble) {
        luckyDiceAudio.playDouble(sfxEnabledRef.current);
      } else if (lastResult.isLuckySum) {
        luckyDiceAudio.playLucky7Or11(sfxEnabledRef.current);
      } else {
        luckyDiceAudio.playResultTick(sfxEnabledRef.current);
      }

      const cleanCharm = lastResult.charmEarned
        ? lastResult.charmEarned.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim()
        : null;

      if (cleanCharm) {
        setNewCharmEarned(cleanCharm);
        setTimeout(() => luckyDiceAudio.playCharmCollected(sfxEnabledRef.current), 380);
      }

      // Build and display result notification in the fixed-height slot
      const notif = buildRollNotification(die1, die2, LUCKY_DICE_DEFAULTS.doubleBonus, LUCKY_DICE_DEFAULTS.luckySumBonus);
      setCurrentNotification(notif);
      setFloatingScore(lastResult.pointsEarned);

      // Auto-hide notification after 2.2 seconds
      if (notifTimeoutRef.current) clearTimeout(notifTimeoutRef.current);
      notifTimeoutRef.current = setTimeout(() => {
        setCurrentNotification(null);
        setFloatingScore(null);
        setNewCharmEarned(null);
      }, 2200);

      // Check for round finish
      if (engine.isFinished(nextState)) {
        setTimeout(() => {
          luckyDiceAudio.playDone(sfxEnabledRef.current);
        }, 500);

        setTimeout(() => {
          finishGame(nextState, nextActions);
        }, 1700);
      } else {
        setGameState('idle');
      }
    }, animationDuration);
  };

  const finishGame = async (
    _finalState: LuckyDiceState,
    finalActions: LuckyDiceAction[]
  ) => {
    setGameState('finished');
    luckyDiceAudio.stopMusic();
    try {
      const res = await finishDemoSession(
        'lucky-dice',
        seedRef.current,
        finalActions
      );
      setFinishData(res);
      refreshStatus();
    } catch (err) {
      console.error('Failed to submit demo score:', err);
    }
  };

  const handleResetFreePlays = async () => {
    resetDemoPlays();
    await refreshStatus();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[380px]">
        <div className="animate-spin w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  const rollsLeft = engineState ? engineState.rollsRemaining : 3;

  return (
    <div className="w-full max-w-md mx-auto h-full max-h-[100dvh] overflow-hidden flex flex-col justify-between py-1.5 sm:py-2 select-none">
      {/* ── Top Bar: Counters & Clearly Labelled Audio Toggles ── */}
      <div className="flex items-center justify-between bg-purple-950/80 border border-purple-800/60 rounded-xl px-3 py-1.5 shadow-sm shrink-0 mb-1">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            <span className="type-label text-yellow-400">Free plays:</span>
            <span className="type-body-small font-bold text-white font-mono tabular-nums">{trialsRemaining} left</span>
          </div>
          <span className="text-purple-700 font-bold">•</span>
          <div className="flex items-center gap-1.5">
            <span className="type-label text-purple-200">Rolls left:</span>
            <span className="type-body-small font-bold text-white font-mono tabular-nums">{rollsLeft}</span>
          </div>
        </div>

        {/* Odds & Audio Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowOddsModal(true)}
            title="View Odds & Fairness"
            aria-label="View Odds & Fairness"
            className="h-7 px-2 rounded-lg text-xs font-semibold bg-purple-900/60 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/60 transition-colors flex items-center gap-1"
          >
            <IconOdds />
            <span>Odds</span>
          </button>
          <button
            type="button"
            onClick={handleToggleSound}
            title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            className={`h-7 px-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1 ${
              soundEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/60 text-purple-300 border-purple-800/50 hover:text-white'
            }`}
          >
            <IconSound muted={!soundEnabled} />
            <span>{soundEnabled ? 'Sound' : 'Off'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleMusic}
            title={musicEnabled ? 'Mute Music' : 'Enable Music'}
            aria-label={musicEnabled ? 'Mute Music' : 'Enable Music'}
            className={`h-7 px-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1 ${
              musicEnabled
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/50'
                : 'bg-purple-900/60 text-purple-300 border-purple-800/50 hover:text-white'
            }`}
          >
            <IconMusic muted={!musicEnabled} />
            <span>{musicEnabled ? 'Music' : 'Off'}</span>
          </button>
        </div>
      </div>

      {/* ── Main Game Table: Purple Felt with Rounded Rim & Subtle Vignette ── */}
      <div
        className={`relative flex-1 overflow-hidden rounded-[24px] bg-gradient-to-b from-[#2A0F5C] via-[#3B1578] to-[#1E0B40] border-4 border-purple-700/80 p-3 sm:p-4 shadow-[inset_0_4px_24px_rgba(0,0,0,0.6),0_10px_35px_rgba(42,15,92,0.45)] text-center transition-all flex flex-col justify-between ${
          tableShake ? 'animate-table-shake' : ''
        } ${tableGlow ? 'ring-4 ring-yellow-400/40 shadow-[0_0_35px_rgba(250,204,21,0.35)]' : ''}`}
      >
        {/* Soft Felt Radial Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.35)_0%,transparent_75%)]"
          aria-hidden="true"
        />

        {/* Sparkle Burst for Doubles / Lucky 7 or 11 */}
        {isSpecialRoll && (
          <ParticleBurst
            active={isSpecialRoll}
            color="#FACC15"
            x={50}
            y={45}
          />
        )}

        {/* Header inside table */}
        <div className="relative z-10 shrink-0">
          <h1 className="type-heading text-white tracking-tight drop-shadow-sm">
            Lucky Dice
          </h1>
          <p className="type-body-small text-purple-200 mt-0.5">
            Roll the dice and collect charms.
          </p>
          <p className="text-[11px] text-purple-300/80 mt-0.5">
            Virtual collectibles only. No cash value.
          </p>
        </div>

        {/* Score & Multiplier HUD */}
        <div className="relative z-10 bg-purple-950/70 border border-purple-700/50 rounded-xl p-2 grid grid-cols-3 gap-2 my-1 shrink-0">
          <div className="relative">
            <span className="type-label text-purple-300 block">Score</span>
            <span className="type-score text-yellow-400 tabular-nums">
              {animatedScore}
            </span>
            {floatingScore !== null && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-sm font-black text-yellow-300 animate-float-delta pointer-events-none">
                +{floatingScore}
              </span>
            )}
          </div>
          <div className="border-x border-purple-800/60 flex flex-col justify-center">
            <span className="type-label text-purple-300 block">Personal best</span>
            <span className="type-title text-white tabular-nums">
              {personalBest !== null ? personalBest : '—'}
            </span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="type-label text-purple-300 block">Charms</span>
            <span className="type-title text-yellow-400 tabular-nums">
              {engineState ? engineState.charms.length : 0}
            </span>
          </div>
        </div>

        {/* Dice Arena: Fixed camera scene (perspective 800px, tilted rotateX(-32deg) rotateY(-18deg)) */}
        <div className="relative z-10 py-2 sm:py-3 my-auto dice-camera-container shrink-0">
          <div className="dice-camera-scene gap-8 sm:gap-14">
            <CubeDie
              rotX={dieRotations.x1}
              rotY={dieRotations.y1}
              isRolling={gameState === 'rolling'}
              dieNumber={1}
            />
            <CubeDie
              rotX={dieRotations.x2}
              rotY={dieRotations.y2}
              isRolling={gameState === 'rolling'}
              dieNumber={2}
            />
          </div>
        </div>

        {/* Result Notification Slot: strictly min-h-[56px] and max-h-[56px] */}
        <div className="relative z-10 min-h-[56px] max-h-[56px] h-[56px] flex flex-col items-center justify-center shrink-0 mb-1 overflow-hidden">
          {currentNotification ? (
            <div className="flex flex-col items-center justify-center animate-in fade-in duration-200">
              <div className="text-base font-bold text-white tracking-wide leading-tight">
                {currentNotification.line1}
              </div>
              <div className="flex items-center gap-1.5 mt-1 whitespace-nowrap">
                {currentNotification.chips.map((chip, idx) => (
                  <span
                    key={`chip-${idx}`}
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      chip.label === 'Doubles' || chip.label === 'Lucky Sum'
                        ? 'bg-yellow-400 text-purple-950 shadow-xs'
                        : 'bg-purple-900/80 text-yellow-300 border border-purple-700/60'
                    }`}
                  >
                    {chip.label} +{chip.points}
                  </span>
                ))}
              </div>
              {newCharmEarned && (
                <div className="text-[11px] font-bold text-yellow-300 mt-0.5 inline-flex items-center gap-1">
                  <IconCharm />
                  <span>New charm: {newCharmEarned}</span>
                </div>
              )}
            </div>
          ) : (
            <span className="type-body-small text-purple-300 font-medium">
              {gameState === 'rolling' ? null : 'Tap ROLL to throw the dice.'}
            </span>
          )}
        </div>

        {/* Action Button: ROLL / ROLLING / DONE */}
        {gameState !== 'finished' && (
          <div className="relative z-10 shrink-0">
            {!engineState ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowOddsModal(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/60 type-body-small font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <IconOdds />
                  <span>Odds & Rules</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="flex-1 min-h-[48px] bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500 text-purple-950 type-title font-bold tracking-wide rounded-xl shadow-soft shadow-yellow-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  ROLL
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={rollsLeft > 0 ? handleRoll : undefined}
                disabled={gameState === 'rolling' || rollsLeft <= 0}
                className={`w-full min-h-[48px] type-title font-bold tracking-wide rounded-xl transition-all flex items-center justify-center gap-2 ${
                  gameState === 'rolling'
                    ? 'bg-purple-950 border-2 border-yellow-400 text-yellow-400 shadow-soft shadow-yellow-500/10 cursor-wait'
                    : rollsLeft <= 0
                    ? 'bg-yellow-400 text-purple-950 opacity-90 cursor-default'
                    : 'bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500 text-purple-950 shadow-soft shadow-yellow-500/20 active:scale-[0.98]'
                }`}
              >
                {gameState === 'rolling' ? (
                  <span className="flex items-center gap-1.5">
                    <span>ROLLING</span>
                    <span className="inline-flex gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-bounce" />
                    </span>
                  </span>
                ) : rollsLeft <= 0 ? (
                  <span>DONE</span>
                ) : (
                  <span>ROLL</span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Charms Tray: strictly 3 placeholder slots */}
        <div className="relative z-10 mt-1 pt-1 border-t border-purple-800/60 shrink-0">
          <div data-testid="charms-tray" className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((slotIdx) => {
              const charmName = engineState?.charms[slotIdx];
              const cleanCharm = charmName
                ? charmName.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim()
                : null;

              return (
                <div
                  key={`charm-slot-${slotIdx}`}
                  className={`h-8 rounded-xl border flex items-center justify-center px-2 transition-all ${
                    cleanCharm
                      ? 'bg-yellow-400/15 border-yellow-400/40 text-yellow-300 shadow-xs'
                      : 'border-dashed border-purple-700/50 bg-purple-950/40 text-purple-400/40'
                  }`}
                >
                  {cleanCharm ? (
                    <span className="type-body-small inline-flex items-center gap-1 font-semibold truncate">
                      <IconCharm />
                      <span className="truncate">{cleanCharm}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">
                      Empty
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Result Overlay on top of table */}
        {gameState === 'finished' && engineState && (
          <ResultCard
            variant="overlay"
            score={engineState.score}
            personalBest={personalBest ?? engineState.score}
            isNewPersonalBest={
              finishData?.isNewPersonalBest ??
              (personalBest !== null ? engineState.score > personalBest : true)
            }
            trialsRemaining={trialsRemaining}
            onPlayAgain={handleStartGame}
            onBackToGames={onBackToGames}
            gameId="lucky-dice"
          />
        )}
      </div>

      {/* ── Small muted row below table ── */}
      <div className="flex items-center justify-center gap-3 pt-1.5 text-xs text-purple-300 shrink-0">
        <span className="bg-purple-900/60 text-purple-200 border border-purple-700/60 px-2 py-0.5 rounded-full font-semibold">
          Demo build
        </span>
        <button
          type="button"
          onClick={handleResetFreePlays}
          className="text-purple-200 hover:text-white underline underline-offset-2 transition-colors font-medium"
        >
          Reset Demo Free Plays
        </button>
      </div>

      {/* Odds Modal */}
      <ChanceOddsModal
        isOpen={showOddsModal}
        onClose={() => setShowOddsModal(false)}
        game="lucky-dice"
      />

      {/* Paywall Sheet */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Lucky Dice"
      />
    </div>
  );
}
