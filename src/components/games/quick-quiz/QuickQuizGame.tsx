'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  QuickQuizAction,
  PublicQuestion,
} from '@engines/quick-quiz/types';
import {
  getDemoGameStatus,
  startDemoSession,
  finishDemoSession,
  resetDemoPlays,
  DemoFinishResult,
  submitQuickQuizAnswer,
  submitQuickQuizTimeout,
  getQuickQuizPublicQuestions,
  QuizAnswerSubmissionResult,
} from '@/lib/api';
import { ResultCard } from '../ResultCard';
import { PaywallSheet } from '@/components/ui/PaywallSheet';

interface QuickQuizGameProps {
  onBackToGames?: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

// Web Audio sound synthesizer for Quick Quiz (OFF by default)
class QuickQuizAudio {
  private ctx: AudioContext | null = null;
  public enabled: boolean = false;

  constructor() {
    this.enabled = false;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled && !this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }

  playTap() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.06);
    } catch {}
  }

  playCorrect(streak: number = 0) {
    if (!this.enabled || !this.ctx) return;
    try {
      const baseFreq = 523.25 + Math.min(streak, 6) * 50; // C5 rising with streak
      [0, 0.08].forEach((delay, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(
          baseFreq * (i === 0 ? 1 : 1.25),
          this.ctx!.currentTime + delay
        );
        gain.gain.setValueAtTime(0.12, this.ctx!.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          this.ctx!.currentTime + delay + 0.18
        );
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(this.ctx!.currentTime + delay);
        osc.stop(this.ctx!.currentTime + delay + 0.18);
      });
    } catch {}
  }

  playWrong() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(90, this.ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.22);
    } catch {}
  }

  playTick() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.04);
    } catch {}
  }

  playWin() {
    if (!this.enabled || !this.ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.12, this.ctx!.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          this.ctx!.currentTime + idx * 0.1 + 0.25
        );
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(this.ctx!.currentTime + idx * 0.1);
        osc.stop(this.ctx!.currentTime + idx * 0.1 + 0.25);
      });
    } catch {}
  }
}

const quizAudio = new QuickQuizAudio();

export function QuickQuizGame({ onBackToGames }: QuickQuizGameProps) {
  const router = useRouter();
  // Game lifecycle: 'idle' | 'countdown' | 'playing' | 'revealing' | 'finished'
  const [gameState, setGameState] = useState<
    'idle' | 'countdown' | 'playing' | 'revealing' | 'finished'
  >('idle');
  const [seed, setSeed] = useState<string>('');
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [actions, setActions] = useState<QuickQuizAction[]>([]);
  const [trialsRemaining, setTrialsRemaining] = useState<number>(3);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [finishData, setFinishData] = useState<DemoFinishResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Audio & Vibration State
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // Countdown State before round starts (3-2-1)
  const [countdownValue, setCountdownValue] = useState<number>(3);

  // Question & Timer State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(10);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [showSparkle, setShowSparkle] = useState<boolean>(false);
  const [sparkleText, setSparkleText] = useState<string>('');
  const [shakeCard, setShakeCard] = useState<boolean>(false);

  // Answer dot history: array of 10 entries: null (unanswered), true (correct), false (wrong)
  const [answerHistory, setAnswerHistory] = useState<(boolean | null)[]>(
    Array(10).fill(null)
  );

  // Result of submitted answer (only populated AFTER user submits answer via API)
  const [lastSubmissionResult, setLastSubmissionResult] =
    useState<QuizAnswerSubmissionResult | null>(null);

  // Quit Confirmation Modal
  const [showQuitConfirm, setShowQuitConfirm] = useState<boolean>(false);

  // Refs for timers and exact question start timestamp
  const questionStartTimeRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const advanceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTickSecondRef = useRef<number>(10);

  // Refs for current callbacks to avoid circular closure dependencies
  const advanceToNextQuestionRef = useRef<(nextIndex: number) => void>(() => {});
  const handleTimeoutRef = useRef<(qIndex: number) => void>(() => {});

  // Safe Haptic feedback
  const triggerHaptic = useCallback((pattern: number | number[]) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }, []);

  // Toggle Sound
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    quizAudio.setEnabled(next);
  };

  // Load initial demo status
  const refreshStatus = useCallback(async () => {
    try {
      const status = await getDemoGameStatus('quick-quiz');
      setTrialsRemaining(status.trialsRemaining);
      setPersonalBest(status.personalBest);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
    };
  }, []);

  const stopTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
  }, []);

  // Conclude game session
  const handleGameFinish = useCallback(
    async (finalActions: QuickQuizAction[], currentSeed: string) => {
      stopTimers();
      try {
        const resultData = await finishDemoSession(
          'quick-quiz',
          currentSeed,
          finalActions
        );
        setFinishData(resultData);
        setTrialsRemaining(resultData.trialsRemaining);
        setPersonalBest(resultData.personalBest);
        setGameState('finished');
        if (resultData.result.success) {
          quizAudio.playWin();
        }
      } catch (err) {
        console.error('Error finishing quiz demo session:', err);
        setGameState('finished');
      }
    },
    [stopTimers]
  );

  // Advance to next question (starts timer fresh from current Date.now())
  const advanceToNextQuestion = useCallback(
    (nextIndex: number) => {
      if (nextIndex >= 10) {
        handleGameFinish(actions, seed);
        return;
      }

      setCurrentQuestionIndex(nextIndex);
      setSelectedOption(null);
      setLastSubmissionResult(null);
      setTimeRemainingSeconds(10);
      lastTickSecondRef.current = 10;
      setShowSparkle(false);
      setShakeCard(false);
      setGameState('playing');

      // Crucial: The new question's 10-second timer starts AT THIS EXACT MOMENT.
      // The preceding 1.5s reveal pause has zero effect on this timestamp.
      questionStartTimeRef.current = Date.now();

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        const elapsed = (Date.now() - questionStartTimeRef.current) / 1000;
        const remaining = Math.max(0, 10 - elapsed);
        const wholeSecRemaining = Math.ceil(remaining);
        setTimeRemainingSeconds(wholeSecRemaining);

        // Sound tick in last 3 seconds
        if (
          wholeSecRemaining <= 3 &&
          wholeSecRemaining > 0 &&
          wholeSecRemaining !== lastTickSecondRef.current
        ) {
          lastTickSecondRef.current = wholeSecRemaining;
          quizAudio.playTick();
        }

        if (remaining <= 0) {
          handleTimeoutRef.current(nextIndex);
        }
      }, 100);
    },
    [actions, seed, handleGameFinish]
  );

  // Handle Question Timeout
  const handleTimeout = useCallback(
    (qIndex: number) => {
      stopTimers();
      const action: QuickQuizAction = {
        type: 'TIMEOUT',
        questionIndex: qIndex,
        t: 10000,
      };

      // Call API adapter for submission verification
      const result = submitQuickQuizTimeout(seed, qIndex);
      setLastSubmissionResult(result);

      const nextActions = [...actions, action];
      setActions(nextActions);
      setSelectedOption(-1);
      setStreak(0);
      setShakeCard(true);
      quizAudio.playWrong();
      triggerHaptic([120, 60, 120]);

      // Update answer history dot for this question
      setAnswerHistory((prev) => {
        const updated = [...prev];
        updated[qIndex] = false;
        return updated;
      });

      setGameState('revealing');

      // 1.5s reveal pause before next question
      advanceTimeoutRef.current = setTimeout(() => {
        advanceToNextQuestionRef.current(qIndex + 1);
      }, 1500);
    },
    [stopTimers, seed, actions, triggerHaptic]
  );

  useEffect(() => {
    handleTimeoutRef.current = handleTimeout;
    advanceToNextQuestionRef.current = advanceToNextQuestion;
  }, [handleTimeout, advanceToNextQuestion]);

  // Handle Answer Selection
  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      // Guard against double taps or tapping during reveal
      if (
        gameState !== 'playing' ||
        selectedOption !== null
      ) {
        return;
      }

      stopTimers();
      quizAudio.playTap();

      const elapsedMs = Math.max(0, Date.now() - questionStartTimeRef.current);
      const action: QuickQuizAction = {
        type: 'ANSWER',
        questionIndex: currentQuestionIndex,
        selectedOptionIndex: optionIndex,
        t: elapsedMs,
      };

      // Call API adapter to verify answer without exposing answer key prior
      const result = submitQuickQuizAnswer(
        seed,
        currentQuestionIndex,
        optionIndex,
        elapsedMs
      );
      setLastSubmissionResult(result);

      const nextActions = [...actions, action];
      setActions(nextActions);
      setSelectedOption(optionIndex);
      setGameState('revealing');

      if (result.correct) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setScore((prev) => prev + result.pointsEarned);
        setCorrectCount((prev) => prev + 1);
        setShowSparkle(true);
        setSparkleText(
          `+100 +${result.unusedSeconds * 10} speed`
        );
        quizAudio.playCorrect(nextStreak);
        triggerHaptic(40);
      } else {
        setStreak(0);
        setShakeCard(true);
        quizAudio.playWrong();
        triggerHaptic([120, 60, 120]);
      }

      // Record dot in history
      setAnswerHistory((prev) => {
        const updated = [...prev];
        updated[currentQuestionIndex] = result.correct;
        return updated;
      });

      // 1.5s reveal pause before moving to next question
      advanceTimeoutRef.current = setTimeout(() => {
        advanceToNextQuestionRef.current(currentQuestionIndex + 1);
      }, 1500);
    },
    [
      gameState,
      selectedOption,
      stopTimers,
      seed,
      currentQuestionIndex,
      actions,
      streak,
      triggerHaptic,
    ]
  );

  // Start new game session
  const handleStartGame = async () => {
    if (trialsRemaining <= 0) {
      setShowPaywall(true);
      return;
    }

    try {
      setIsLoading(true);
      const session = await startDemoSession('quick-quiz');
      // Obtain public question set (NO correctIndex, NO explanation)
      const publicQList = getQuickQuizPublicQuestions(session.seed);

      setSeed(session.seed);
      setQuestions(publicQList);
      setActions([]);
      setCurrentQuestionIndex(0);
      setSelectedOption(null);
      setLastSubmissionResult(null);
      setTimeRemainingSeconds(10);
      setScore(0);
      setCorrectCount(0);
      setStreak(0);
      setAnswerHistory(Array(10).fill(null));
      setTrialsRemaining(session.trialsRemaining);

      // Launch 3-2-1 Countdown
      setCountdownValue(3);
      setGameState('countdown');

      let cd = 3;
      const cdInterval = setInterval(() => {
        cd -= 1;
        if (cd > 0) {
          setCountdownValue(cd);
          quizAudio.playTap();
        } else {
          clearInterval(cdInterval);
          setGameState('playing');
          questionStartTimeRef.current = Date.now();

          // Start 10-second timer for Q1
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = setInterval(() => {
            const elapsed = (Date.now() - questionStartTimeRef.current) / 1000;
            const remaining = Math.max(0, 10 - elapsed);
            const wholeSecRemaining = Math.ceil(remaining);
            setTimeRemainingSeconds(wholeSecRemaining);

            if (
              wholeSecRemaining <= 3 &&
              wholeSecRemaining > 0 &&
              wholeSecRemaining !== lastTickSecondRef.current
            ) {
              lastTickSecondRef.current = wholeSecRemaining;
              quizAudio.playTick();
            }

            if (remaining <= 0) {
              handleTimeoutRef.current(0);
            }
          }, 100);
        }
      }, 800);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PASS_REQUIRED') {
        setShowPaywall(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFreePlays = () => {
    resetDemoPlays('quick-quiz');
    refreshStatus();
  };

  const currentQ: PublicQuestion | undefined = questions[currentQuestionIndex];

  // Live speed bonus points falling in real-time
  const liveSpeedBonus = Math.max(0, timeRemainingSeconds - 1) * 10;

  // Circular timer circumference for SVG ring
  const circleRadius = 18;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeOffset =
    circleCircumference * (1 - Math.max(0, timeRemainingSeconds) / 10);

  return (
    <div className="w-full max-w-md mx-auto select-none">
      {/* Paywall sheet when trials are exhausted */}
      <PaywallSheet
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        gameName="Quick Quiz"
      />

      {/* Quit Confirmation Dialog */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-purple-950 border border-purple-700/60 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-white">Quit this round?</h3>
            <p className="text-xs text-purple-200">
              It still counts as a play. Are you sure you want to quit?
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowQuitConfirm(false)}
                className="flex-1 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-black text-sm cursor-pointer shadow-sm"
              >
                Keep Playing
              </button>
              <button
                onClick={() => {
                  setShowQuitConfirm(false);
                  stopTimers();
                  if (onBackToGames) onBackToGames();
                  else router.push('/games');
                }}
                className="flex-1 py-2.5 rounded-full bg-purple-800/80 hover:bg-purple-800 text-purple-200 font-bold text-sm cursor-pointer border border-purple-600/50"
              >
                Quit Round
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          1. IDLE STATE & HOW TO PLAY
          ========================================================================= */}
      {gameState === 'idle' && (
        <div className="bg-gradient-to-b from-purple-900 via-purple-900 to-purple-950 rounded-3xl p-6 sm:p-7 text-white text-center shadow-xl border border-purple-700/40 space-y-5">
          {/* Header Bar */}
          <div className="flex items-center justify-between text-xs font-semibold text-purple-200">
            <span className="bg-yellow-400 text-purple-950 font-black px-3 py-1 rounded-full text-xs shadow-sm">
              3 free plays available
            </span>
            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-800/70 border border-purple-600/40 hover:bg-purple-800 text-purple-200 text-xs font-semibold cursor-pointer"
              title="Toggle sound"
            >
              <span>{soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF'}</span>
            </button>
          </div>

          {/* 3D Quiz Logo Asset */}
          <div className="w-24 h-24 mx-auto flex items-center justify-center relative">
            <Image
              src="/images/games/quick-quiz-3d.png"
              alt="Quick Quiz 3D Sphere"
              width={96}
              height={96}
              priority
              className="w-full h-full object-contain drop-shadow-xl"
            />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-heading text-white tracking-tight">
              Quick Quiz
            </h1>
            <p className="text-xs sm:text-sm text-purple-200 mt-1 max-w-xs mx-auto">
              10 timed questions, 10 seconds each. How fast and sharp is your knowledge?
            </p>
          </div>

          {/* PRD Rules: "How to play" Panel */}
          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-4 text-left space-y-2 border border-white/10 text-xs">
            <div className="text-yellow-400 font-bold uppercase tracking-wider text-2xs mb-1">
              How to Play & Rules
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                <strong>10 Questions:</strong> 4 multiple choice options per question, each with a 10-second timer.
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                <strong>Scoring:</strong> +100 points for correct answer; wrong or time-out earns 0 points.
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                <strong>Speed Bonus:</strong> +10 points for each unused WHOLE second on correct answers.
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                <strong>Round Success:</strong> Answer at least 7 of 10 questions correctly.
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                <strong>Tiebreak:</strong> Higher score, then more correct answers, then faster total response time.
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-100">
              <span className="text-yellow-400 font-bold mt-0.5">•</span>
              <span>
                No lifelines, skips, 50/50, extra time or hints of any kind.
              </span>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 gap-3 bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-center">
              <span className="text-xs text-purple-300 block">Personal Best</span>
              <span className="text-lg font-black text-yellow-400">
                {personalBest !== null ? personalBest.toLocaleString() : 'None'}
              </span>
            </div>
            <div className="text-center">
              <span className="text-xs text-purple-300 block">Free Plays Left</span>
              <span className="text-lg font-black text-white">
                {trialsRemaining} of 3
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="space-y-3 pt-1">
            <button
              onClick={handleStartGame}
              disabled={isLoading}
              className="w-full min-h-[48px] bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-black rounded-pill text-base transition-transform active:scale-95 shadow-md flex items-center justify-center cursor-pointer"
            >
              {trialsRemaining > 0 ? 'Start Quiz' : 'Continue with Pass (₦100)'}
            </button>

            {onBackToGames ? (
              <button
                onClick={onBackToGames}
                className="w-full text-xs font-semibold text-purple-200 hover:text-white transition-colors cursor-pointer"
              >
                Back to Games
              </button>
            ) : (
              <Link
                href="/games"
                className="block text-xs font-semibold text-purple-200 hover:text-white transition-colors"
              >
                Back to Games
              </Link>
            )}
          </div>

          {/* Helper for Playtesting */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-2xs text-purple-300">
            <span className="font-semibold px-2.5 py-0.5 rounded-full bg-purple-900/60 border border-purple-600/40">
              Demo build
            </span>
            <button
              onClick={handleResetFreePlays}
              className="hover:text-white underline cursor-pointer"
            >
              Reset Demo Free Plays
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          2. COUNTDOWN OVERLAY (3-2-1)
          ========================================================================= */}
      {gameState === 'countdown' && (
        <div className="bg-gradient-to-b from-purple-900 to-purple-950 rounded-3xl p-12 text-white text-center shadow-xl border border-purple-700/40 flex flex-col items-center justify-center min-h-[360px] space-y-4">
          <span className="text-xs uppercase font-bold tracking-widest text-purple-200">
            Get Ready
          </span>
          <div className="w-24 h-24 rounded-full bg-yellow-400 text-purple-950 flex items-center justify-center text-5xl font-black shadow-lg animate-bounce">
            {countdownValue}
          </div>
          <p className="text-sm font-semibold text-purple-200">
            10 questions • 10 seconds each
          </p>
        </div>
      )}

      {/* =========================================================================
          3. PLAYING & REVEALING STATE
          ========================================================================= */}
      {(gameState === 'playing' || gameState === 'revealing') && currentQ && (
        <div className="bg-gradient-to-b from-purple-900 via-purple-900 to-purple-950 rounded-3xl p-4 sm:p-5 text-white shadow-xl border border-purple-700/40 space-y-3.5">
          {/* Top Row: Brand Header & Quit Button */}
          <div className="flex items-center justify-between text-xs pb-1 border-b border-purple-800/80">
            <span className="bg-yellow-400 text-purple-950 font-black px-2.5 py-0.5 rounded-full text-2xs shadow-xs">
              Free plays: {trialsRemaining} left
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleSound}
                className="p-1 rounded-full text-purple-200 hover:text-white text-xs cursor-pointer"
                title="Toggle Sound"
              >
                {soundEnabled ? '🔊' : '🔇'}
              </button>
              <button
                onClick={() => setShowQuitConfirm(true)}
                className="text-2xs text-purple-300 hover:text-white font-bold underline cursor-pointer"
              >
                Quit
              </button>
            </div>
          </div>

          {/* Unified HUD in One Row: Score, Correct X/10, Question N/10 */}
          <div className="bg-purple-800/80 rounded-2xl px-4 py-2.5 flex items-center justify-between border border-purple-600/40 shadow-xs">
            <div className="text-left">
              <span className="text-3xs uppercase tracking-wider text-purple-300 block font-bold">
                Score
              </span>
              <span className="text-base sm:text-lg font-black text-yellow-400 leading-none">
                {score}
              </span>
            </div>

            <div className="text-center">
              <span className="text-3xs uppercase tracking-wider text-purple-300 block font-bold">
                Correct
              </span>
              <span className="text-sm sm:text-base font-black text-white leading-none">
                {correctCount} / 10
              </span>
            </div>

            <div className="text-right">
              <span className="text-3xs uppercase tracking-wider text-purple-300 block font-bold">
                Question
              </span>
              <span className="text-sm sm:text-base font-black text-white leading-none">
                {currentQuestionIndex + 1} / 10
              </span>
            </div>
          </div>

          {/* Progress Row of 10 Dots (Right, Wrong, Current, Upcoming) */}
          <div className="flex items-center justify-between px-1 py-1">
            {answerHistory.map((status, dotIdx) => {
              const isCurrent = dotIdx === currentQuestionIndex;
              let dotBg = 'bg-white/20 border-white/10';
              if (status === true) {
                dotBg = 'bg-emerald-400 border-emerald-300 shadow-xs';
              } else if (status === false) {
                dotBg = 'bg-rose-500 border-rose-400 shadow-xs';
              } else if (isCurrent) {
                dotBg = 'bg-yellow-400 border-white ring-2 ring-yellow-300 animate-pulse';
              }

              return (
                <div
                  key={dotIdx}
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center text-3xs font-black transition-all ${dotBg}`}
                >
                  {status === true ? (
                    <span className="text-purple-950 font-bold">✓</span>
                  ) : status === false ? (
                    <span className="text-white font-bold">✗</span>
                  ) : (
                    <span className="text-purple-950 font-bold">{dotIdx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Streak Badge (if streak >= 3) */}
          {streak >= 3 && (
            <div className="flex justify-center -my-1">
              <span className="bg-amber-400 text-purple-950 font-black text-xs px-3 py-0.5 rounded-full shadow-md animate-bounce">
                🔥 {streak}x STREAK
              </span>
            </div>
          )}

          {/* Timer Row: Circular Ring Timer & Live Bonus Falling */}
          <div className="bg-white/10 rounded-2xl p-2.5 flex items-center justify-between border border-white/10">
            {/* Circular Countdown Ring */}
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 flex items-center justify-center">
                <svg className="w-11 h-11 transform -rotate-90" viewBox="0 0 44 44">
                  {/* Background Track */}
                  <circle
                    cx="22"
                    cy="22"
                    r={circleRadius}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.2)"
                    strokeWidth="3.5"
                  />
                  {/* Animated Progress Ring */}
                  <circle
                    cx="22"
                    cy="22"
                    r={circleRadius}
                    fill="none"
                    stroke={
                      timeRemainingSeconds <= 3
                        ? '#EF4444'
                        : timeRemainingSeconds <= 5
                        ? '#FACC15'
                        : '#A855F7'
                    }
                    strokeWidth="3.5"
                    strokeDasharray={circleCircumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                    className="transition-all duration-200"
                  />
                </svg>
                <span
                  className={`absolute text-xs font-black tabular-nums ${
                    timeRemainingSeconds <= 3
                      ? 'text-red-400 animate-pulse'
                      : timeRemainingSeconds <= 5
                      ? 'text-yellow-300'
                      : 'text-white'
                  }`}
                >
                  {timeRemainingSeconds}s
                </span>
              </div>

              <div>
                <span className="text-3xs uppercase tracking-wider text-purple-300 block font-bold">
                  Speed Bonus
                </span>
                <span className="text-xs sm:text-sm font-black text-yellow-400">
                  +{liveSpeedBonus} for speed
                </span>
              </div>
            </div>

            {/* Sparkle Feedback / Floating points */}
            {showSparkle && (
              <div className="animate-bounce bg-emerald-500 text-white font-black text-xs px-3 py-1 rounded-full shadow-lg border border-emerald-300">
                ✨ {sparkleText}
              </div>
            )}
          </div>

          {/* Question Card (Light background with readable text >= 18px) */}
          <div
            className={`bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-purple-100 flex flex-col justify-between min-h-[110px] transition-transform ${
              shakeCard ? 'animate-shake' : ''
            }`}
          >
            {/* Top row: Category chip and Difficulty badge */}
            <div className="flex items-center justify-between pb-2">
              <span className="bg-purple-100 text-purple-900 text-2xs font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {currentQ.category}
              </span>
              <span
                className={`text-2xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                  currentQ.difficulty === 'easy'
                    ? 'bg-emerald-100 text-emerald-800'
                    : currentQ.difficulty === 'medium'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {currentQ.difficulty}
              </span>
            </div>

            {/* Question Text: Large readable text (>= 18px on mobile) */}
            <h2 className="text-base sm:text-lg lg:text-xl font-black text-purple-950 leading-snug">
              {currentQ.text}
            </h2>
          </div>

          {/* 4 Large Answer Buttons (>= 56px tall, lettered A-D) */}
          <div className="space-y-2">
            {currentQ.options.map((optionText, idx) => {
              const isSelected = selectedOption === idx;
              const isRevealing = gameState === 'revealing';
              const correctIdx = lastSubmissionResult?.correctIndex;
              const isCorrectOption = isRevealing && correctIdx === idx;
              const isWrongSelected = isRevealing && isSelected && !lastSubmissionResult?.correct;

              let btnStyle =
                'bg-white text-purple-950 border-white/20 hover:bg-yellow-50 active:scale-98 shadow-sm';
              let badgeStyle = 'bg-purple-100 text-purple-900 font-black';

              if (isRevealing) {
                if (isCorrectOption) {
                  btnStyle =
                    'bg-emerald-500 text-white border-emerald-400 ring-2 ring-emerald-300 shadow-md animate-pulse';
                  badgeStyle = 'bg-white/25 text-white font-black';
                } else if (isWrongSelected) {
                  btnStyle =
                    'bg-rose-500 text-white border-rose-400 ring-2 ring-rose-300 shadow-md';
                  badgeStyle = 'bg-white/25 text-white font-black';
                } else {
                  btnStyle = 'bg-white/50 text-purple-900/50 border-transparent';
                  badgeStyle = 'bg-purple-100/50 text-purple-900/50';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={isRevealing}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={`w-full min-h-[56px] rounded-2xl flex items-center justify-between px-3.5 py-2.5 border transition-all text-left cursor-pointer ${btnStyle}`}
                >
                  <div className="flex items-center gap-3 w-full pr-1">
                    {/* Letter Badge A-D */}
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0 shadow-xs ${badgeStyle}`}
                    >
                      {OPTION_LABELS[idx]}
                    </span>

                    {/* Option Text */}
                    <span className="flex-1 text-sm sm:text-base font-bold leading-tight">
                      {optionText}
                    </span>

                    {/* Status Tick or Cross Icon (never relies on color alone) */}
                    {isCorrectOption && (
                      <span className="w-6 h-6 rounded-full bg-white text-emerald-600 flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                        ✓
                      </span>
                    )}
                    {isWrongSelected && (
                      <span className="w-6 h-6 rounded-full bg-white text-rose-600 flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                        ✗
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explanation Box during reveal */}
          {gameState === 'revealing' && lastSubmissionResult && (
            <div className="bg-purple-950/80 border border-purple-700/60 rounded-2xl p-3 text-xs text-purple-200 animate-fadeIn">
              <span className="font-bold text-yellow-400 block mb-0.5">
                {lastSubmissionResult.correct
                  ? '✓ Correct!'
                  : selectedOption === -1
                  ? '⏰ Time out!'
                  : '✗ Incorrect!'}
              </span>
              <span>{lastSubmissionResult.explanation}</span>
            </div>
          )}

          {/* Footer Bar */}
          <div className="pt-1 flex items-center justify-between text-2xs text-purple-300">
            <span className="font-semibold px-2 py-0.5 rounded-full bg-purple-900/60 border border-purple-600/40">
              Demo build
            </span>
            <button
              onClick={handleResetFreePlays}
              className="hover:text-white underline cursor-pointer"
            >
              Reset Demo Free Plays
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          4. FINISHED STATE (ResultCard)
          ========================================================================= */}
      {gameState === 'finished' && finishData && (
        <div className="space-y-4">
          {/* Success or Failure Banner */}
          <div
            className={`rounded-3xl p-5 text-center text-white border shadow-md ${
              finishData.result.success
                ? 'bg-gradient-to-r from-emerald-600 to-teal-700 border-emerald-400'
                : 'bg-gradient-to-r from-purple-900 to-purple-950 border-purple-700'
            }`}
          >
            <div className="text-2xl mb-1">
              {finishData.result.success ? '🎉' : '📚'}
            </div>
            <h2 className="text-lg sm:text-xl font-black">
              Round Complete
            </h2>
            <p className="text-xs sm:text-sm font-semibold mt-1">
              You answered {correctCount} of 10 (need 7) —{' '}
              {finishData.result.success ? 'Success!' : 'Keep Practicing!'}
            </p>
          </div>

          <ResultCard
            score={finishData.result.score}
            personalBest={finishData.personalBest}
            isNewPersonalBest={finishData.isNewPersonalBest}
            trialsRemaining={finishData.trialsRemaining}
            onPlayAgain={handleStartGame}
            onViewLeaderboard={() => {
              router.push('/leaderboard');
            }}
          />
          {onBackToGames && (
            <div className="text-center pt-1">
              <button
                onClick={onBackToGames}
                className="text-xs font-semibold text-purple-700 hover:text-purple-900 underline cursor-pointer"
              >
                Back to Games
              </button>
            </div>
          )}

          {/* Muted Reset link */}
          <div className="text-center pt-2">
            <button
              onClick={handleResetFreePlays}
              className="text-2xs text-muted hover:text-ink underline cursor-pointer"
            >
              Reset Demo Free Plays (3)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
