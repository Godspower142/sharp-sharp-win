import { LeaderboardEntry } from './types';

const SAMPLE_ENTRIES: Record<string, LeaderboardEntry[]> = {
  weekly: [
    { rank: 1, userId: 'u101', displayName: 'Chidi_K', score: 1420, isCurrentUser: false },
    { rank: 2, userId: 'u102', displayName: 'Amina_B', score: 1380, isCurrentUser: false },
    { rank: 3, userId: 'u103', displayName: 'Tunde_X', score: 1310, isCurrentUser: false },
    { rank: 4, userId: 'u104', displayName: 'Ngozi_Pro', score: 1240, isCurrentUser: false },
    { rank: 5, userId: 'u105', displayName: 'Emeka_Play', score: 1190, isCurrentUser: false },
    { rank: 6, userId: 'u106', displayName: 'Fatima_99', score: 1150, isCurrentUser: false },
    { rank: 12, userId: 'me', displayName: 'Dare O.', score: 980, isCurrentUser: true },
  ],
  monthly: [
    { rank: 1, userId: 'u201', displayName: 'Amina_B', score: 4850, isCurrentUser: false },
    { rank: 2, userId: 'u202', displayName: 'Chidi_K', score: 4620, isCurrentUser: false },
    { rank: 3, userId: 'u203', displayName: 'Bayo_Swift', score: 4410, isCurrentUser: false },
    { rank: 4, userId: 'u204', displayName: 'Kemi_Star', score: 4200, isCurrentUser: false },
    { rank: 5, userId: 'u205', displayName: 'Tunde_X', score: 3990, isCurrentUser: false },
    { rank: 18, userId: 'me', displayName: 'Dare O.', score: 3120, isCurrentUser: true },
  ],
  allTime: [
    { rank: 1, userId: 'u301', displayName: 'Legend_Ola', score: 12890, isCurrentUser: false },
    { rank: 2, userId: 'u302', displayName: 'Amina_B', score: 11950, isCurrentUser: false },
    { rank: 3, userId: 'u303', displayName: 'Chidi_K', score: 11400, isCurrentUser: false },
    { rank: 4, userId: 'u304', displayName: 'Grace_W', score: 10220, isCurrentUser: false },
    { rank: 5, userId: 'u305', displayName: 'Bayo_Swift', score: 9840, isCurrentUser: false },
    { rank: 34, userId: 'me', displayName: 'Dare O.', score: 6420, isCurrentUser: true },
  ],
};

export function getLeaderboardSync(
  period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
  gameId?: string
): LeaderboardEntry[] {
  const list = SAMPLE_ENTRIES[period] || SAMPLE_ENTRIES.weekly;
  if (!gameId || gameId === 'all') {
    return list;
  }
  // When filtered by game, scale score slightly to simulate game-specific scores
  return list.map((entry) => ({
    ...entry,
    score: Math.round(entry.score * 0.7),
  }));
}

export async function getLeaderboard(
  period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
  gameId?: string
): Promise<LeaderboardEntry[]> {
  return getLeaderboardSync(period, gameId);
}

