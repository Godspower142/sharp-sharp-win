'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import {
  getLeaderboard,
  getLeaderboardSync,
  getGames,
  getFilteredGames,
  LeaderboardEntry,
  GameSummary,
} from '@/lib/api';
import { LeaderboardRow } from '@/components/leaderboard/LeaderboardRow';

type Period = 'weekly' | 'monthly' | 'allTime';

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<Period>('weekly');
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() =>
    getLeaderboardSync('weekly', 'all')
  );
  const [games, setGames] = useState<GameSummary[]>(getFilteredGames);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function initGames() {
      const g = await getGames();
      setGames(g);
    }
    initGames();
  }, []);

  useEffect(() => {
    async function loadBoard() {
      setIsLoading(true);
      const data = await getLeaderboard(period, gameFilter);
      setEntries(data);
      setIsLoading(false);
    }
    loadBoard();
  }, [period, gameFilter]);

  return (
    <AppShell currentPath="/leaderboard" pageTitle="Leaderboard">
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* Header & Sample data tag */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black font-heading text-purple-900 tracking-tight">
                Leaderboard
              </h1>
              {/* Small "Sample data" tag per prompt */}
              <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-900 px-2 py-0.5 rounded-pill border border-purple-200">
                Sample data
              </span>
            </div>
            <p className="text-xs text-muted mt-1">
              Top scores from verified sessions. Personal bests and achievements only.
            </p>
          </div>

          {/* Game filter dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="game-filter" className="text-xs font-bold text-muted shrink-0">
              Game:
            </label>
            <select
              id="game-filter"
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              className="bg-white border border-purple-200 text-xs font-semibold rounded-pill px-3 py-2 text-ink min-h-[44px] shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-purple-700"
            >
              <option value="all">All Games</option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Period tabs (Weekly, Monthly, All Time) */}
        <div
          role="tablist"
          aria-label="Leaderboard timeframe"
          className="bg-purple-100/50 p-1 rounded-pill flex max-w-md mx-auto"
        >
          {(
            [
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'allTime', label: 'All Time' },
            ] as const
          ).map((tab) => {
            const isActive = period === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setPeriod(tab.id)}
                className={`flex-1 min-h-[44px] py-2 text-xs font-bold rounded-pill transition-all ${
                  isActive
                    ? 'bg-purple-700 text-white shadow-soft'
                    : 'text-purple-900 hover:text-purple-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Leaderboard Table / Rows */}
        <div className="space-y-2.5">
          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((idx) => (
                <LeaderboardRow key={idx} isLoading />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-12 bg-purple-50/50 rounded-2xl border border-purple-100">
              <p className="text-sm text-muted">No leaderboard scores recorded for this period yet.</p>
            </div>
          ) : (
            entries.map((entry) => (
              <LeaderboardRow
                key={`${entry.rank}-${entry.userId}`}
                rank={entry.rank}
                displayName={entry.displayName}
                score={entry.score}
                isCurrentUser={entry.isCurrentUser}
              />
            ))
          )}
        </div>

        {/* Footer honesty notice */}
        <div className="text-center pt-4">
          <p className="text-[11px] text-muted leading-relaxed">
            All ranks displayed are based on verified game replay logs. Free official championship attempts unlock in Phase 3.
          </p>
        </div>
      </div>
    </AppShell>
  );
}

