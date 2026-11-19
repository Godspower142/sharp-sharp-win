'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface AuthMeResponse {
  authenticated: boolean;
  isGuest?: boolean;
  user: {
    id: string;
    email?: string | null;
  } | null;
  profile: {
    id: string;
    display_name: string;
    role: string;
  } | null;
}

export function AccountMenu() {
  const router = useRouter();
  const [data, setData] = useState<AuthMeResponse | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) return;
        const json = await res.json();
        if (mounted) setData(json);
      } catch {
        // Fallback signed out
      }
    }
    checkAuth();
    return () => {
      mounted = false;
    };
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/signout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'local' }),
      });
      setData({ authenticated: false, user: null, profile: null });
      setIsOpen(false);
      router.push('/login?signedOut=true');
      router.refresh();
    } catch {
      router.push('/login?signedOut=true');
    }
  };

  // If not authenticated, render "Sign In" button
  if (!data?.authenticated || !data.user) {
    return (
      <Link
        href="/login"
        className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-pill bg-purple-900 hover:bg-purple-800 text-yellow-400 font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
          />
        </svg>
        <span>Sign In</span>
      </Link>
    );
  }

  const isGuest = data.isGuest;
  const displayName = isGuest ? 'Guest Player' : data.profile?.display_name || 'Player';
  const initials = isGuest ? '🎮' : displayName.substring(0, 2).toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="min-h-[44px] flex items-center gap-2 pl-1 pr-2.5 rounded-full hover:bg-purple-50 transition-colors cursor-pointer"
        aria-label="Account menu"
        aria-expanded={isOpen}
      >
        <div className="w-9 h-9 rounded-full bg-purple-900 text-yellow-400 border-2 border-white shadow-soft flex items-center justify-center font-bold text-xs">
          {initials}
        </div>
        <span className="hidden md:inline-block font-heading font-bold text-xs text-purple-900 max-w-[120px] truncate">
          {displayName}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-purple-900 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-purple-100 py-2 z-50 text-left">
          <div className="px-4 py-2 border-b border-purple-50">
            <p className="font-heading font-bold text-xs text-purple-950 truncate">{displayName}</p>
            <p className="text-[11px] text-muted truncate">
              {isGuest ? 'Playing in Guest Mode' : data.user.email || 'Signed in'}
            </p>
          </div>

          {isGuest && (
            <div className="p-2 border-b border-purple-50">
              <Link
                href="/login"
                onClick={() => setIsOpen(false)}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 text-purple-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm hover:brightness-105 transition-all text-center"
              >
                <span>⭐ Sign In with Email</span>
              </Link>
            </div>
          )}

          <Link
            href="/account"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-purple-900 hover:bg-purple-50 transition-colors"
          >
            <svg className="w-4 h-4 text-purple-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>My Account</span>
          </Link>

          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-purple-900 hover:bg-purple-50 transition-colors"
          >
            <svg className="w-4 h-4 text-purple-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span>My Profile</span>
          </Link>

          <div className="border-t border-purple-50 my-1" />

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span>{isGuest ? 'Exit Guest Mode' : 'Sign Out'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
