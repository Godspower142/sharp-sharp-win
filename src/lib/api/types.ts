export interface GameSummary {
  id: string;
  name: string;
  category: 'Puzzle' | 'Arcade' | 'Cards' | 'Trivia' | 'Word' | 'Chance';
  description: string;
  objective: string;
  roundTimerSeconds: number;
  scoringSummary: string;
  trialsRemaining: number;
  iconBgColor: string;
  iconType: 'cards' | 'quiz' | 'gem' | 'target' | 'space' | 'dice' | 'bubble' | 'puzzle' | 'word';
  imageSrc?: string;
  cardGradient?: string;
}

export interface FeatureFact {
  label: string;
  value: string;
  description: string;
  iconType: 'games' | 'trials' | 'pass' | 'security' | 'tournaments' | 'players';
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  score: number;
  isCurrentUser: boolean;
  gameId?: string;
  avatarUrl?: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  playerId: string;
  avatarUrl?: string;
  memberSince: string;
  stats: {
    gamesPlayed: number;
    bestScore: number;
  };
  gameTrials: {
    gameId: string;
    gameName: string;
    trialsRemaining: number;
    category: string;
  }[];
}

