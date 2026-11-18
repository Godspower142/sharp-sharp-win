import type { LeaderboardEntry } from './types';

export function getLeaderboardSync(): LeaderboardEntry[] {
  // Synchronous fallback: empty until real data loads
  return [];
}

export async function getLeaderboard(
  period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
  gameId?: string
): Promise<LeaderboardEntry[]> {
  try {
    const params = new URLSearchParams({ period, gameId: gameId || 'all' });
    const res = await fetch(`/api/leaderboard?${params.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.entries as LeaderboardEntry[]) || [];
  } catch {
    return [];
  }
}
