'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { getGames, getFilteredGames, type LeaderboardEntry, type GameSummary } from '@/lib/api';
import { LeaderboardRow } from '@/components/leaderboard/LeaderboardRow';

type Period = 'weekly' | 'monthly' | 'allTime';

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<Period>('weekly');
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [games, setGames] = useState<GameSummary[]>(getFilteredGames);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    async function initGames() {
      const g = await getGames();
      setGames(g);
    }
    initGames();
  }, []);

  const loadBoard = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ period, gameId: gameFilter });
      const res = await fetch(`/api/leaderboard?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setEntries(json.entries || []);
        setCurrentUserId(json.currentUserId || null);
      }
    } catch {
      setEntries([]);
    } finally {
      setIsLoading(false);
    }
  }, [period, gameFilter]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!cancelled) {
        await loadBoard();
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [loadBoard]);

  return (
    <AppShell currentPath="/leaderboard" pageTitle="Leaderboard">
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-heading text-purple-900 tracking-tight">
              Leaderboard
            </h1>
            <p className="text-xs text-muted mt-1">
              Real scores from verified sessions — updated live.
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

        {/* Period tabs */}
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

        {/* Leaderboard Table */}
        <div className="space-y-2.5">
          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((idx) => (
                <LeaderboardRow key={idx} isLoading />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-16 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-purple-100 flex items-center justify-center text-2xl">
                🏆
              </div>
              <p className="text-base font-bold text-purple-900">No scores yet — be the first!</p>
              <p className="text-xs text-muted max-w-xs mx-auto">
                Play a game to have your score appear here on the live leaderboard.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <LeaderboardRow
                key={`${entry.rank}-${entry.userId}`}
                rank={entry.rank}
                displayName={entry.displayName}
                score={entry.score}
                isCurrentUser={entry.isCurrentUser || entry.userId === currentUserId}
              />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="text-center pt-4">
          <p className="text-[11px] text-muted leading-relaxed">
            Rankings are based on verified game sessions. Scores update in real time.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
