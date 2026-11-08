import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { getUserProfile, getSettingsOptions } from '@/lib/api';
import { FreePlayBadge } from '@/components/ui/FreePlayBadge';

export default async function ProfilePage() {
  const [profile, settings] = await Promise.all([
    getUserProfile(),
    getSettingsOptions(),
  ]);

  return (
    <AppShell currentPath="/profile" pageTitle="Player Profile">
      <div className="space-y-6 max-w-2xl mx-auto">
        {/* Avatar Card with display name and Player ID */}
        <div className="bg-purple-100/50 rounded-2xl p-6 border border-purple-100 shadow-2xs flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          {/* Avatar with gold border */}
          <div className="w-20 h-20 rounded-full bg-purple-900 text-yellow-400 font-heading font-black text-2xl flex items-center justify-center border-4 border-white shadow-soft shrink-0">
            {profile.displayName.substring(0, 2).toUpperCase()}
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
          </div>
        </div>

        {/* Stats row (Games played, Best score ONLY - no fake ranks or balances!) */}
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

        {/* Free plays left per game section */}
        <div className="bg-white rounded-2xl border border-purple-100/70 p-5 shadow-2xs space-y-3">
          <div>
            <h2 className="text-sm font-bold text-purple-900 uppercase tracking-wide">
              Free Plays Left Per Game
            </h2>
            <p className="text-xs text-muted">
              Each casual game includes 3 trial plays per account.
            </p>
          </div>

          <div className="divide-y divide-purple-100/60">
            {profile.gameTrials.map((item) => (
              <div
                key={item.gameId}
                className="py-3 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
              >
                <div>
                  <h3 className="font-bold text-sm text-ink">{item.gameName}</h3>
                  <span className="text-[11px] font-semibold text-purple-700 uppercase">
                    {item.category}
                  </span>
                </div>
                <FreePlayBadge trialsRemaining={item.trialsRemaining} />
              </div>
            ))}
          </div>
        </div>

        {/* Settings & Preferences list rows */}
        <div className="bg-white rounded-2xl border border-purple-100/70 p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-bold text-purple-900 uppercase tracking-wide">
            Account & Settings
          </h2>

          <div className="divide-y divide-purple-100/60">
            {settings.map((item) => (
              <button
                key={item.id}
                className="w-full py-3.5 flex items-center justify-between text-left hover:bg-purple-50/50 px-2 rounded-xl transition-colors min-h-[44px]"
              >
                <div>
                  <h3 className="font-bold text-sm text-ink">{item.label}</h3>
                  <p className="text-xs text-muted">{item.description}</p>
                </div>
                <span className="text-purple-700 font-bold text-sm pl-2">→</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

