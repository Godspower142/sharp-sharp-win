'use client';

import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { soundManager } from '@/lib/audio/SoundManager';
import { calculateStageScale, StageScaleResult } from './game-stage-math';
import { deviceTierManager, DeviceTier } from '@/lib/perf/deviceTier';

const subscribeFullscreen = () => () => {};
const getFullscreenSnapshot = () =>
  typeof document !== 'undefined' &&
  !!(
    document.fullscreenEnabled ||
    (document as unknown as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled
  );
const getFullscreenServerSnapshot = () => false;

export interface GameStageProps {
  gameId: string;
  gameTitle: string;
  gameCategory?: string;
  isPlayMode?: boolean;
  onQuit?: () => void;
  preferredOrientation?: 'portrait' | 'landscape' | 'any';
  children: React.ReactNode;
  className?: string;
  baseWidth?: number;
  baseHeight?: number;
  maxDesktopWidth?: number;
}

export function GameStage({
  gameId,
  gameTitle,
  gameCategory,
  isPlayMode = false,
  onQuit,
  preferredOrientation = 'portrait',
  children,
  className = '',
  baseWidth = 420,
  baseHeight = 680,
  maxDesktopWidth = 1100,
}: GameStageProps) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);

  // Audio mute state
  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.isMuted());

  useEffect(() => {
    const handleMuteChange = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      setIsMuted(custom.detail.muted);
    };
    window.addEventListener('ssw:sound-mute-change', handleMuteChange);
    return () => {
      window.removeEventListener('ssw:sound-mute-change', handleMuteChange);
    };
  }, []);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const fullscreenSupported = useSyncExternalStore(
    subscribeFullscreen,
    getFullscreenSnapshot,
    getFullscreenServerSnapshot
  );

  // Quit modal confirmation (triggered by UI back button or Android hardware back button)
  const [showQuitConfirm, setShowQuitConfirm] = useState<boolean>(false);

  // Runtime Device Tier & Performance monitoring
  const [tier, setTier] = useState<DeviceTier>(() => deviceTierManager.getTier());
  const [fps, setFps] = useState<number>(60);
  const [droppedFrames, setDroppedFrames] = useState<number>(0);
  const [memoryMb, setMemoryMb] = useState<number | null>(null);
  const [showDevPerfPanel, setShowDevPerfPanel] = useState<boolean>(false);

  // Responsive scale dimensions — initial value computed from viewport without calling setState inside effect
  const [scaleResult, setScaleResult] = useState<StageScaleResult>(() => {
    if (typeof window === 'undefined') {
      return {
        scale: 1,
        width: 420,
        height: 680,
        isScaled: false,
        topBarHeight: 48,
      };
    }
    const vp = window.visualViewport;
    const vpW = vp ? Math.round(vp.width) : window.innerWidth;
    const vpH = vp ? Math.round(vp.height) : window.innerHeight;
    return calculateStageScale(vpW, vpH, {
      baseWidth,
      baseHeight,
      topBarHeight: 48,
      horizontalPadding: 32,
      verticalPadding: 24,
      maxDesktopWidth,
    });
  });

  // Dynamic VisualViewport listener to prevent layout jumps from Chrome Android address bar
  const updateScale = useCallback(() => {
    if (typeof window === 'undefined') return;
    const vp = window.visualViewport;
    const vpW = vp ? Math.round(vp.width) : window.innerWidth;
    const vpH = vp ? Math.round(vp.height) : window.innerHeight;

    const res = calculateStageScale(vpW, vpH, {
      baseWidth,
      baseHeight,
      topBarHeight: 48,
      horizontalPadding: 32,
      verticalPadding: 24,
      maxDesktopWidth,
    });
    setScaleResult(res);
  }, [baseWidth, baseHeight, maxDesktopWidth]);

  useEffect(() => {
    // Register resize and visualViewport listeners to keep viewport scale driven reactively
    window.addEventListener('resize', updateScale);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateScale);
      window.visualViewport.addEventListener('scroll', updateScale);
    }
    return () => {
      window.removeEventListener('resize', updateScale);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', updateScale);
        window.visualViewport.removeEventListener('scroll', updateScale);
      }
    };
  }, [updateScale]);

  // Performance FPS monitoring lifecycle
  useEffect(() => {
    if (isPlayMode) {
      deviceTierManager.startRound();
    } else {
      deviceTierManager.endRound();
    }

    const stopMonitoring = deviceTierManager.startMonitoring();
    const unsubscribe = deviceTierManager.subscribe((newTier) => setTier(newTier));

    const perfInterval = setInterval(() => {
      setFps(deviceTierManager.getCurrentFps());
      setDroppedFrames(deviceTierManager.getDroppedFrames());
      const mem = deviceTierManager.getMemoryUsage();
      if (mem && mem.usedJSHeapSize) {
        setMemoryMb(mem.usedJSHeapSize);
      }
    }, 1000);

    return () => {
      stopMonitoring();
      unsubscribe();
      clearInterval(perfInterval);
      deviceTierManager.endRound();
    };
  }, [isPlayMode]);

  // Android Back-Button Hardware Interception during active round
  useEffect(() => {
    if (!isPlayMode || typeof window === 'undefined') return;

    // Push a dummy history state so hardware back key can be intercepted
    window.history.pushState({ sswInRound: true }, '');

    const handlePopState = () => {
      // Re-push state so user doesn't leave without confirmation
      window.history.pushState({ sswInRound: true }, '');
      setShowQuitConfirm(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isPlayMode]);

  // Fullscreen change listener
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const handleFsChange = () => {
        setIsFullscreen(
          !!(
            document.fullscreenElement ||
            (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
          )
        );
      };

      document.addEventListener('fullscreenchange', handleFsChange);
      document.addEventListener('webkitfullscreenchange', handleFsChange);
      return () => {
        document.removeEventListener('fullscreenchange', handleFsChange);
        document.removeEventListener('webkitfullscreenchange', handleFsChange);
      };
    }
  }, []);

  // Preload audio for this game
  useEffect(() => {
    soundManager.preloadGameAudio(gameId);
  }, [gameId]);

  // Toggle Fullscreen & Screen Orientation Lock (fails silently on unsupported devices)
  const handleToggleFullscreen = async () => {
    if (!stageRef.current) return;

    if (!isFullscreen) {
      const elem = stageRef.current;
      try {
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if ((elem as unknown as { webkitRequestFullscreen?: () => Promise<void> }).webkitRequestFullscreen) {
          await (elem as unknown as { webkitRequestFullscreen: () => Promise<void> }).webkitRequestFullscreen();
        }

        // Try locking orientation if supported and requested
        const scrOrientation = (screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
        if (scrOrientation && typeof scrOrientation.lock === 'function') {
          if (preferredOrientation === 'landscape') {
            await scrOrientation.lock('landscape').catch(() => {});
          } else if (preferredOrientation === 'portrait') {
            await scrOrientation.lock('portrait').catch(() => {});
          }
        }
      } catch {
        // Fullscreen or orientation lock permission denied
      }
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as unknown as { webkitExitFullscreen?: () => Promise<void> }).webkitExitFullscreen) {
          await (document as unknown as { webkitExitFullscreen: () => Promise<void> }).webkitExitFullscreen();
        }

        const scrOrientation = (screen as unknown as { orientation?: { unlock?: () => void } }).orientation;
        if (scrOrientation && typeof scrOrientation.unlock === 'function') {
          scrOrientation.unlock();
        }
      } catch {
        // Exit fullscreen fallback
      }
    }
  };

  // Toggle Sound
  const handleToggleSound = () => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  };

  // Back Button Navigation with Confirmation
  const handleBackClick = () => {
    if (isPlayMode) {
      setShowQuitConfirm(true);
    } else {
      if (onQuit) {
        onQuit();
      } else {
        router.push('/games');
      }
    }
  };

  const confirmQuit = () => {
    setShowQuitConfirm(false);
    if (onQuit) {
      onQuit();
    } else {
      router.push('/games');
    }
  };

  const isDemoToolsEnabled =
    typeof process !== 'undefined' &&
    process.env.NEXT_PUBLIC_DEMO_TOOLS === 'true';

  return (
    <div
      ref={stageRef}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative w-full overflow-hidden flex flex-col bg-slate-950 text-white select-none ${
        isPlayMode ? 'fixed inset-0 z-50 h-[100dvh]' : 'min-h-[500px] rounded-2xl md:rounded-3xl'
      } ${className}`}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
        touchAction: 'manipulation',
        overscrollBehavior: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {/* Slim Immersive Top Bar */}
      <header
        role="toolbar"
        aria-label="Game controls"
        className="w-full h-12 bg-purple-950/95 border-b border-purple-800/40 px-3 sm:px-6 flex items-center justify-between z-30 shrink-0 select-none shadow-sm backdrop-blur-md"
      >
        {/* Left: Back button & Title (48px touch target) */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBackClick}
            aria-label="Back to casual games"
            className="min-w-[48px] min-h-[48px] rounded-full text-yellow-400 flex items-center justify-center transition-transform active:scale-95 shrink-0"
          >
            <div className="w-8 h-8 rounded-full bg-purple-900/80 hover:bg-purple-800 flex items-center justify-center">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
              </svg>
            </div>
          </button>

          <div className="min-w-0 flex items-center gap-2">
            <h1 className="text-xs sm:text-sm font-black font-heading tracking-tight text-white truncate">
              {gameTitle}
            </h1>
            {gameCategory && (
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-pill border border-yellow-400/30 whitespace-nowrap shrink-0">
                {gameCategory}
              </span>
            )}
          </div>
        </div>

        {/* Right: Sound toggle & Fullscreen button (each >= 48px target) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={isMuted ? 'Sound is OFF. Tap to unmute' : 'Sound is ON. Tap to mute'}
            className="min-h-[48px] px-2 flex items-center justify-center"
          >
            <div
              className={`min-h-[32px] px-2.5 py-1 rounded-pill text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
                !isMuted
                  ? 'bg-yellow-400 hover:bg-yellow-500 text-purple-950'
                  : 'bg-purple-900/80 hover:bg-purple-800 text-purple-200'
              }`}
            >
              <span aria-hidden="true">{!isMuted ? '🔊' : '🔇'}</span>
              <span className="hidden xs:inline">{!isMuted ? 'Sound ON' : 'Sound OFF'}</span>
            </div>
          </button>

          {/* Fullscreen Button */}
          {fullscreenSupported && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center text-purple-200 hover:text-white transition-transform active:scale-95"
            >
              <div className="w-8 h-8 rounded-full bg-purple-900/80 hover:bg-purple-800 flex items-center justify-center">
                {isFullscreen ? (
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-14v3h3v2h-5V5h2z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                  </svg>
                )}
              </div>
            </button>
          )}

          {/* Dev-Only Performance Panel Toggle */}
          {isDemoToolsEnabled && (
            <button
              type="button"
              onClick={() => setShowDevPerfPanel((prev) => !prev)}
              title="Toggle Dev Performance Monitor"
              aria-label="Toggle Dev Performance Monitor"
              className="min-w-[48px] min-h-[48px] flex items-center justify-center text-xs text-yellow-300 font-mono"
            >
              <span className="text-[10px] bg-yellow-400/20 px-1.5 py-0.5 rounded border border-yellow-400/40">
                {tier.toUpperCase()}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Dev-Only Performance Floating Bar (Visible when enabled) */}
      {isDemoToolsEnabled && showDevPerfPanel && (
        <div
          role="region"
          aria-label="Developer performance metrics"
          className="w-full bg-black/90 border-b border-yellow-400/40 px-3 py-1 text-[11px] font-mono text-yellow-300 flex items-center justify-between z-30"
        >
          <div className="flex items-center gap-3">
            <span>Tier: <strong>{tier.toUpperCase()}</strong></span>
            <span>FPS: <strong>{fps}</strong></span>
            <span>Dropped: <strong>{droppedFrames}</strong></span>
            {memoryMb !== null && <span>Heap: <strong>{memoryMb} MB</strong></span>}
          </div>
          <button
            type="button"
            onClick={() => setShowDevPerfPanel(false)}
            className="text-muted hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Game Stage Content Area */}
      <main
        className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col items-center justify-center p-2 sm:p-4 md:p-6"
      >
        <div
          className="w-full flex flex-col items-center justify-center transition-all duration-150"
          style={
            scaleResult.isScaled
              ? {
                  maxWidth: `${scaleResult.width}px`,
                  minHeight: `${Math.min(scaleResult.height, 900)}px`,
                }
              : undefined
          }
        >
          {children}
        </div>
      </main>

      {/* Quit Confirmation Modal */}
      {showQuitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <div className="bg-purple-900 text-white rounded-2xl border border-purple-700/60 p-6 max-w-sm w-full space-y-4 shadow-xl text-center">
            <h3 id="quit-confirm-title" className="text-base font-black font-heading text-white">
              Quit this round?
            </h3>
            <p className="text-xs text-purple-200 leading-relaxed">
              Quitting this round still counts as one of your free plays. Are you sure you want to exit?
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                className="w-full min-h-[48px] py-2.5 px-4 bg-purple-800 hover:bg-purple-700 text-white font-bold rounded-pill text-xs transition-colors"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={confirmQuit}
                className="w-full min-h-[48px] py-2.5 px-4 bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-black rounded-pill text-xs transition-colors"
              >
                Quit Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
