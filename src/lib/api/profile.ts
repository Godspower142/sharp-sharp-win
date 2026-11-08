import { UserProfile } from './types';

const MOCK_PROFILE: UserProfile = {
  id: 'usr_mock_123',
  displayName: 'Dare O.',
  playerId: 'SSW-4821',
  memberSince: 'October 2026',
  stats: {
    gamesPlayed: 14,
    bestScore: 980,
  },
  gameTrials: [
    { gameId: 'card-flip', gameName: 'Card Flip', trialsRemaining: 3, category: 'Cards' },
    { gameId: 'quick-quiz', gameName: 'Quick Quiz', trialsRemaining: 2, category: 'Trivia' },
    { gameId: 'gem-match', gameName: 'Gem Match', trialsRemaining: 1, category: 'Puzzle' },
    { gameId: 'target-hit', gameName: 'Target Hit', trialsRemaining: 3, category: 'Arcade' },
    { gameId: 'space-run', gameName: 'Space Run', trialsRemaining: 0, category: 'Arcade' },
  ],
};

export interface SettingsOption {
  id: string;
  label: string;
  description: string;
  iconType: 'profile' | 'security' | 'notifications';
}

const SETTINGS_OPTIONS: SettingsOption[] = [
  {
    id: 'edit-profile',
    label: 'Edit Profile',
    description: 'Update display name and public avatar',
    iconType: 'profile',
  },
  {
    id: 'security',
    label: 'Security & Login',
    description: 'Manage email and session credentials',
    iconType: 'security',
  },
  {
    id: 'notifications',
    label: 'Notification Preferences',
    description: 'Game alerts, trial reminders, and weekly results',
    iconType: 'notifications',
  },
];

export async function getUserProfile(): Promise<UserProfile> {
  return MOCK_PROFILE;
}

export async function getSettingsOptions(): Promise<SettingsOption[]> {
  return SETTINGS_OPTIONS;
}

