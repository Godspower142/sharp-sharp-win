'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

interface ProfileData {
  id: string;
  email: string;
  displayName: string;
  playerId: string;
  memberSince: string;
  role: string;
  stats: {
    gamesPlayed: number;
    bestScore: number;
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/account/profile');
        if (res.status === 401) {
          router.push('/login?redirect=/profile');
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setProfile(data);
      } catch {
        // Safe catch
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [router]);

  if (loading) {
    return (
      <AppShell currentPath="/profile" pageTitle="Player Profile">
        <div className="flex items-center justify-center min-h-[400px] text-purple-900 font-semibold text-sm">
          Loading your profile...
        </div>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell currentPath="/profile" pageTitle="Player Profile">
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <p className="text-sm text-muted">Could not load profile. Please sign in.</p>
          <Link
            href="/login"
            className="px-6 py-2.5 bg-purple-900 text-yellow-400 font-bold rounded-full text-sm"
          >
            Sign In
          </Link>
        </div>
      </AppShell>
    );
  }

  const initials = profile.displayName.substring(0, 2).toUpperCase();

  return (
    <AppShell currentPath="/profile" pageTitle="Player Profile">
      <div className="space-y-6 max-w-2xl mx-auto">
        {/* Avatar Card with display name and Player ID */}
        <div className="bg-purple-100/50 rounded-2xl p-6 border border-purple-100 shadow-2xs flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          {/* Avatar with gold border */}
          <div className="w-20 h-20 rounded-full bg-purple-900 text-yellow-400 font-heading font-black text-2xl flex items-center justify-center border-4 border-white shadow-soft shrink-0">
            {initials}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-black font-heading text-purple-900">
              {profile.displayName}
            </h1>
            <p className="text-xs font-semibold text-muted">
              Player ID: <span className="text-purple-700 font-bold">{profile.playerId}</span>
            </p>
            <p className="text-[11px] text-muted">
              Player since {profile.memberSince}
            </p>
            {profile.email && (
              <p className="text-[11px] text-purple-400 truncate">{profile.email}</p>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-purple-100/70 p-4 shadow-2xs text-center">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block">
              Games Played
            </span>
            <span className="text-3xl font-black font-heading text-purple-900 mt-1 block">
              {profile.stats.gamesPlayed}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-purple-100/70 p-4 shadow-2xs text-center">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block">
              Best Score
            </span>
            <span className="text-3xl font-black font-heading text-purple-900 mt-1 block">
              {profile.stats.bestScore.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Account settings quick links */}
        <div className="bg-white rounded-2xl border border-purple-100/70 p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-bold text-purple-900 uppercase tracking-wide">
            Account &amp; Settings
          </h2>
          <div className="divide-y divide-purple-100/60">
            <Link
              href="/account"
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-purple-50/50 px-2 rounded-xl transition-colors min-h-[44px]"
            >
              <div>
                <h3 className="font-bold text-sm text-ink">Change Display Name</h3>
                <p className="text-xs text-muted">Update your public player name</p>
              </div>
              <span className="text-purple-700 font-bold text-sm pl-2">→</span>
            </Link>

            <Link
              href="/account"
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-purple-50/50 px-2 rounded-xl transition-colors min-h-[44px]"
            >
              <div>
                <h3 className="font-bold text-sm text-ink">Security &amp; Login</h3>
                <p className="text-xs text-muted">Manage email and session credentials</p>
              </div>
              <span className="text-purple-700 font-bold text-sm pl-2">→</span>
            </Link>

            <Link
              href="/leaderboard"
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-purple-50/50 px-2 rounded-xl transition-colors min-h-[44px]"
            >
              <div>
                <h3 className="font-bold text-sm text-ink">View Leaderboard</h3>
                <p className="text-xs text-muted">See how you rank among other players</p>
              </div>
              <span className="text-purple-700 font-bold text-sm pl-2">→</span>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
