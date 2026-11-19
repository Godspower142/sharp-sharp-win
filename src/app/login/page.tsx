'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { HeroGamesShowcase } from '@/components/layout/HeroGamesShowcase';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';
  const urlError = searchParams.get('error');
  const isSignedOut = searchParams.get('signedOut') === 'true';

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || 'dummy-site-key';
  const isTurnstileConfigured =
    siteKey !== 'dummy-site-key' &&
    siteKey !== 'your-turnstile-site-key' &&
    siteKey.length > 5;

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(() => {
    return searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  });
  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [email, setEmail] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string>(() => (isTurnstileConfigured ? '' : 'mock-turnstile-token'));
  const [loading, setLoading] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (urlError === 'expired') {
      return 'This sign-in link expired or is invalid. Please request a fresh one below.';
    }
    if (urlError) {
      return decodeURIComponent(urlError);
    }
    return null;
  });
  const [infoMessage, setInfoMessage] = useState<string | null>(() => {
    if (isSignedOut) {
      return 'You have been safely signed out. Sign in anytime to resume playing!';
    }
    return null;
  });
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [guestLoading, setGuestLoading] = useState(false);

  const handleGuestAccess = async () => {
    try {
      setGuestLoading(true);
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      if (res.ok) {
        window.location.href = redirectTo || '/';
      } else {
        setErrorMessage('Failed to start guest session. Please try again.');
      }
    } catch {
      setErrorMessage('Failed to start guest session. Please try again.');
    } finally {
      setGuestLoading(false);
    }
  };

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  // Directly capture #access_token and #refresh_token from URL hash on the current page
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hash = window.location.hash;
    if (!hash) return;

    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const errorDesc = params.get('error_description') || params.get('error');

    if (errorDesc) {
      const cleanMsg = decodeURIComponent(errorDesc).replace(/\+/g, ' ');
      window.history.replaceState(null, '', window.location.pathname);
      const timer = setTimeout(() => {
        setErrorMessage(cleanMsg);
      }, 0);
      return () => clearTimeout(timer);
    }

    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (accessToken) {
      const timer = setTimeout(() => {
        setVerifyingToken(true);
      }, 0);

      fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          refresh_token: refreshToken || '',
        }),
      })
        .then((res) => {
          if (res.ok) {
            window.location.replace(redirectTo);
          } else {
            setVerifyingToken(false);
            setErrorMessage('Sign-in link expired or invalid. Please request a fresh link below.');
            window.history.replaceState(null, '', window.location.pathname);
          }
        })
        .catch(() => {
          setVerifyingToken(false);
          setErrorMessage('Network error completing sign-in. Please try again.');
        });

      return () => clearTimeout(timer);
    }
  }, [redirectTo]);

  // Mount Turnstile widget if site key is configured
  useEffect(() => {
    if (step !== 'email') return;
    if (!isTurnstileConfigured) return;

    let isMounted = true;
    const scriptId = 'cf-turnstile-script';

    const renderWidget = () => {
      if (!window.turnstile || !turnstileContainerRef.current || !isMounted) return;
      try {
        if (widgetIdRef.current) {
          window.turnstile.remove(widgetIdRef.current);
        }
        widgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
          sitekey: siteKey,
          callback: (token: string) => {
            if (isMounted) setCaptchaToken(token);
          },
          'error-callback': () => {
            if (isMounted) setErrorMessage('Security check failed. Please refresh.');
          },
        });
      } catch {
        // Safe catch
      }
    };

    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => renderWidget();
      document.head.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    }

    return () => {
      isMounted = false;
    };
  }, [step, siteKey, isTurnstileConfigured]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleRequestCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          captchaToken: captchaToken || undefined,
          mode: authMode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setErrorMessage(
            data?.error?.message || 'Too many requests. Please wait a few moments before trying again.'
          );
        } else if (data?.error?.code === 'USER_NOT_FOUND') {
          setErrorMessage(
            data?.error?.message || 'No player account found with this email. Switch to Sign Up above to register!'
          );
        } else if (data?.error?.code === 'USER_EXISTS') {
          setErrorMessage(
            data?.error?.message || 'An account already exists with this email. Switch to Sign In above!'
          );
        } else {
          setErrorMessage(data?.error?.message || 'Failed to send verification email. Please try again.');
        }
        return;
      }

      setStep('sent');
      setResendCooldown(30);
      setInfoMessage(
        authMode === 'signup'
          ? 'A confirmation link has been sent to activate your new player account.'
          : 'A secure sign-in link has been sent to your email.'
      );
    } catch {
      setErrorMessage('Network error connecting to authentication service. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const scrollToForm = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        const el = document.getElementById('auth-form-card');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        const input = document.getElementById('email');
        if (input) {
          input.focus({ preventScroll: true });
        }
      }, 50);
    }
  };

  return (
    <div className="min-h-screen bg-[#13072E] text-white flex flex-col justify-between selection:bg-yellow-400 selection:text-purple-950">
      {/* Top Brand Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-300 flex items-center justify-center shadow-lg shadow-yellow-500/20 group-hover:scale-105 transition-transform">
            <span className="text-lg">👑</span>
          </div>
          <span className="font-heading font-black text-xl sm:text-2xl tracking-tight text-white group-hover:text-yellow-400 transition-colors">
            Blizz<span className="text-yellow-400">play</span>
          </span>
        </Link>

        {/* Auth Mode Header Switch */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => {
              setAuthMode('signin');
              setStep('email');
              setErrorMessage(null);
              scrollToForm();
            }}
            className={`min-h-[36px] sm:min-h-[38px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-heading font-bold uppercase tracking-wider transition-all cursor-pointer ${
              authMode === 'signin'
                ? 'bg-yellow-400 text-purple-950 shadow-md shadow-yellow-500/20'
                : 'text-purple-200 hover:text-white bg-purple-900/40 border border-purple-700/50 hover:bg-purple-800/60'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setStep('email');
              setErrorMessage(null);
              scrollToForm();
            }}
            className={`min-h-[36px] sm:min-h-[38px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-heading font-bold uppercase tracking-wider transition-all cursor-pointer ${
              authMode === 'signup'
                ? 'bg-yellow-400 text-purple-950 shadow-md shadow-yellow-500/20'
                : 'text-yellow-300 hover:text-white bg-purple-900/80 border border-yellow-400/30 hover:bg-purple-800'
            }`}
          >
            Sign Up
          </button>
        </div>
      </header>

      {/* Main 2-Column Claude-style Hero Layout */}
      <main className="w-full max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center flex-1">
        
        {/* Left Column on Desktop / Bottom on Mobile: Headline & Auth Card */}
        <div id="auth-form-card" className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-center max-w-md mx-auto lg:mx-0 w-full scroll-mt-6">
          <div className="mb-4 sm:mb-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 text-[11px] font-semibold mb-2">
              <span>⚡</span> Play 12 instant games in 60 seconds
            </div>
            <h1 className="font-heading font-black text-2xl sm:text-3xl lg:text-3xl text-white tracking-tight leading-tight">
              {authMode === 'signin' ? (
                <>
                  Welcome Back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500">Sign In</span>
                </>
              ) : (
                <>
                  Create Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500">Player Account</span>
                </>
              )}
            </h1>
            <p className="text-purple-200/80 mt-1.5 text-xs sm:text-sm font-normal">
              {authMode === 'signin'
                ? 'Sign in to access your personal best scores, daily tournament rankings, and player stats.'
                : 'Sign up for free casual play. No password needed — we email you a secure 1-click magic link.'}
            </p>
          </div>

          {/* Auth Card Box */}
          <div className="bg-[#1C0D42]/90 border border-purple-600/40 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl shadow-purple-950/80 backdrop-blur-md relative overflow-hidden">
            {/* Ambient gold glow accent */}
            <div className="absolute -top-16 -right-16 w-36 h-36 bg-yellow-400/10 rounded-full blur-2xl pointer-events-none" />

            {/* Segmented Sign In / Sign Up Tabs */}
            <div className="flex rounded-xl bg-purple-950/90 p-1 mb-4 sm:mb-5 border border-purple-700/60 shadow-inner">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setStep('email');
                  setErrorMessage(null);
                }}
                className={`flex-1 min-h-[38px] py-1.5 rounded-lg text-xs font-heading font-black uppercase tracking-wider transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-gradient-to-r from-yellow-400 to-amber-400 text-purple-950 shadow-md shadow-yellow-500/20'
                    : 'text-purple-300 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setStep('email');
                  setErrorMessage(null);
                }}
                className={`flex-1 min-h-[38px] py-1.5 rounded-lg text-xs font-heading font-black uppercase tracking-wider transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-gradient-to-r from-yellow-400 to-amber-400 text-purple-950 shadow-md shadow-yellow-500/20'
                    : 'text-purple-300 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs sm:text-sm font-medium flex flex-col gap-1.5 animate-fadeIn">
                <div className="flex items-start gap-2.5">
                  <span className="text-base leading-none">⚠️</span>
                  <span>{errorMessage}</span>
                </div>
                {(errorMessage.toLowerCase().includes('rate limit') ||
                  errorMessage.toLowerCase().includes('limit exceeded') ||
                  errorMessage.toLowerCase().includes('too many')) && (
                  <div className="mt-1 pt-1.5 border-t border-red-500/30 text-[11px] text-yellow-300 flex items-center justify-between gap-2">
                    <span>💡 Email service is busy. Tap <strong>Play as Guest</strong> below to play now!</span>
                  </div>
                )}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-medium flex items-start gap-2.5 animate-fadeIn">
                <span className="text-base leading-none">✉️</span>
                <span>{infoMessage}</span>
              </div>
            )}

            {verifyingToken ? (
              <div className="py-10 text-center space-y-3 animate-fadeIn">
                <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-yellow-500/20" />
                <h3 className="font-heading font-black text-xl text-white">Logging You In...</h3>
                <p className="text-xs text-purple-200">Setting up your session, taking you straight to games...</p>
              </div>
            ) : step === 'email' ? (
              <form onSubmit={handleRequestCode} className="space-y-3.5">
                <div>
                  <label htmlFor="email" className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-purple-300 mb-1.5">
                    Enter your Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. player@example.com"
                    className="w-full h-11 sm:h-12 px-3.5 rounded-xl bg-purple-950/90 border border-purple-700/80 text-white placeholder-purple-400/50 text-sm sm:text-base focus:outline-hidden focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 transition-all"
                  />
                </div>

                {isTurnstileConfigured && (
                  <div className="flex justify-center my-2">
                    <div ref={turnstileContainerRef} />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="w-full h-11 sm:h-12 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:brightness-105 active:scale-[0.99] text-purple-950 font-heading font-black text-xs sm:text-sm uppercase tracking-wider transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-yellow-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-purple-950 border-t-transparent rounded-full animate-spin" />
                      <span>{authMode === 'signin' ? 'Signing In...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <span>{authMode === 'signin' ? 'Sign In with Email →' : 'Create Free Account →'}</span>
                  )}
                </button>

                {/* Instant Guest Play Divider & Button */}
                <div className="relative my-4 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-purple-700/60" />
                  </div>
                  <span className="relative px-3 bg-[#1C0D42] text-[10px] sm:text-[11px] font-heading font-bold uppercase tracking-wider text-purple-300">
                    Or Play Instantly
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGuestAccess}
                  disabled={guestLoading}
                  className="w-full h-11 sm:h-12 rounded-xl bg-purple-900/90 hover:bg-purple-800 border-2 border-purple-500/60 hover:border-yellow-400 text-white hover:text-yellow-300 font-heading font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.99]"
                >
                  {guestLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                      <span>Entering Arcade...</span>
                    </>
                  ) : (
                    <>
                      <span className="text-base">🎮</span>
                      <span>Play as Guest (Instant Access) →</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-purple-300/70 text-center font-medium">
                  No email or password needed • Unlimited free plays unlocked
                </p>

                {/* Switch between Sign In and Sign Up */}
                <div className="pt-1 text-center">
                  {authMode === 'signin' ? (
                    <p className="text-xs text-purple-300">
                      Don&apos;t have an account yet?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('signup');
                          setErrorMessage(null);
                        }}
                        className="font-bold text-yellow-400 hover:text-yellow-300 underline cursor-pointer"
                      >
                        Sign Up Here
                      </button>
                    </p>
                  ) : (
                    <p className="text-xs text-purple-300">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('signin');
                          setErrorMessage(null);
                        }}
                        className="font-bold text-yellow-400 hover:text-yellow-300 underline cursor-pointer"
                      >
                        Sign In Here
                      </button>
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-purple-300/70 text-center pt-0.5">
                  By continuing, you agree to our{' '}
                  <Link href="/privacy" className="underline hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                  . 100% free casual play.
                </p>
              </form>
            ) : (
              <div className="space-y-5 animate-fadeIn">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-3xl mb-3 shadow-lg shadow-yellow-500/10 animate-bounce">
                    📬
                  </div>
                  <h3 className="font-heading font-black text-2xl text-white">
                    {authMode === 'signin' ? 'Check Your Email to Sign In' : 'Confirm Your New Account'}
                  </h3>
                  <p className="text-xs text-purple-200 mt-1">
                    We sent your {authMode === 'signin' ? 'sign-in' : 'sign-up'} link to:
                    <br />
                    <span className="font-bold text-yellow-300 text-sm">{email}</span>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-purple-900/60 border border-purple-700/60 text-xs text-purple-200 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-400 text-purple-950 font-bold flex items-center justify-center shrink-0 text-xs">✓</span>
                    <span>Click the <strong>Confirm email address</strong> link in your email.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-400 text-purple-950 font-bold flex items-center justify-center shrink-0 text-xs">🚀</span>
                    <span>You will be instantly verified and brought straight into the games lobby!</span>
                  </div>
                </div>

                <p className="text-xs text-purple-300/70 text-center font-medium">
                  💡 Check your spam or promotions folder if you don&apos;t see it within a minute.
                </p>

                <div className="flex items-center justify-between pt-2 text-xs border-t border-purple-700/40">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setErrorMessage(null);
                    }}
                    className="text-purple-300 hover:text-white transition-colors cursor-pointer"
                  >
                    ← Change email
                  </button>

                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={() => handleRequestCode()}
                    className="text-yellow-400 hover:text-yellow-300 font-semibold disabled:text-purple-400/50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend email'}
                  </button>
                </div>

                <div className="pt-2 text-center border-t border-purple-700/30">
                  <button
                    type="button"
                    onClick={handleGuestAccess}
                    disabled={guestLoading}
                    className="text-xs text-yellow-400 hover:text-yellow-300 font-bold underline cursor-pointer"
                  >
                    Email delayed? Play as Guest instantly instead →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column on Desktop / Top on Mobile: Cartoon & 3D Arcade Game Showcase Panel */}
        <div className="order-1 lg:order-2 flex lg:col-span-6 relative flex-col items-center justify-center w-full mb-4 lg:mb-0">
          <div className="w-full max-w-md bg-gradient-to-b from-purple-900/40 via-purple-950/60 to-[#180A36]/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-purple-500/20 shadow-2xl relative overflow-hidden">
            
            {/* Background radial glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

            {/* Dynamic 3D Arcade Games Showcase */}
            <HeroGamesShowcase size="normal" />

            {/* Quick jump to form on mobile */}
            <div className="flex lg:hidden justify-center mt-3 pt-2">
              <button
                type="button"
                onClick={scrollToForm}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-purple-950 font-heading font-black text-xs uppercase tracking-wider shadow-lg shadow-yellow-500/25 flex items-center justify-center gap-1.5 active:scale-98 transition-all cursor-pointer"
              >
                <span>{authMode === 'signin' ? 'Sign In Below' : 'Create Free Account Below'}</span>
                <span>↓</span>
              </button>
            </div>

            {/* Feature Highlights List */}
            <div className="mt-4 pt-4 border-t border-purple-700/40 space-y-2 text-xs text-purple-200/90 font-medium">
              <div className="flex items-center gap-2">
                <span className="text-yellow-400 font-bold">✓</span>
                <span>Instant casual gameplay right in your browser</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-400 font-bold">✓</span>
                <span>Track personal best scores &amp; live leaderboard ranks</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-400 font-bold">✓</span>
                <span>Fast, frictionless 1-click email sign-in</span>
              </div>
            </div>

          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 py-3 sm:py-4 text-center text-[11px] sm:text-xs text-purple-400/60 border-t border-purple-800/30">
        &copy; {new Date().getFullYear()} Blizzplay. All rights reserved. Virtual arcade collectibles only.
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#13072E] flex items-center justify-center text-purple-200 font-heading">Loading Blizzplay...</div>}>
      <LoginForm />
    </Suspense>
  );
}
