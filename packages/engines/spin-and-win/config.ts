export const RULES_VERSION = 'spin-and-win-v1.0';

export const DAILY_PLAY_LIMIT = 10;

export interface WheelSlice {
  index: number;
  label: string;
  badge: string;
  virtualPoints: number;
  color: string;
}

export const WHEEL_SLICES: WheelSlice[] = [
  { index: 0, label: 'Lucky Star', badge: '🌟', virtualPoints: 50, color: '#F59E0B' },
  { index: 1, label: 'Booster', badge: '🔥', virtualPoints: 20, color: '#EF4444' },
  { index: 2, label: 'Lightning', badge: '⚡', virtualPoints: 40, color: '#3B82F6' },
  { index: 3, label: 'Gem', badge: '💎', virtualPoints: 100, color: '#8B5CF6' },
  { index: 4, label: 'Clover', badge: '🍀', virtualPoints: 30, color: '#10B981' },
  { index: 5, label: 'Crown', badge: '👑', virtualPoints: 150, color: '#EC4899' },
  { index: 6, label: 'Bullseye', badge: '🎯', virtualPoints: 25, color: '#06B6D4' },
  { index: 7, label: 'Rocket', badge: '🚀', virtualPoints: 60, color: '#84CC16' },
];

export const SPIN_AND_WIN_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  totalSpins: 3,
  dailyPlayLimit: DAILY_PLAY_LIMIT,
} as const;

export interface WheelSliceOdds {
  index: number;
  label: string;
  badge: string;
  fraction: '1/8';
  probability: number;
  virtualPoints: number;
  color: string;
  rewardDescription: string;
}

export const WHEEL_SLICES_ODDS: WheelSliceOdds[] = WHEEL_SLICES.map((s) => ({
  ...s,
  fraction: '1/8',
  probability: 1 / 8,
  rewardDescription: `${s.virtualPoints} Virtual Points + ${s.badge} ${s.label} Badge`,
}));

export const SPIN_AND_WIN_ODDS = {
  gameId: 'spin-and-win',
  gameName: 'Spin & Win',
  rulesVersion: RULES_VERSION,
  totalSpinsPerPlay: SPIN_AND_WIN_DEFAULTS.totalSpins,
  dailyPlayLimit: DAILY_PLAY_LIMIT,
  slices: WHEEL_SLICES_ODDS,
  summary: {
    expectedPointsPerSpin: 475 / 8, // 59.375
    expectedPointsPerPlay: (475 / 8) * 3, // 178.125
    variancePerSpin: 1740.234375,
    variancePerPlay: 5220.703125,
    stdDevPerSpin: Math.sqrt(1740.234375), // 41.716
    stdDevPerPlay: Math.sqrt(5220.703125), // 72.254
    minPointsPerSpin: 20,
    maxPointsPerSpin: 150,
    minPointsPerPlay: 60,
    maxPointsPerPlay: 450,
  },
  disclosures: [
    'Results are random and independent of previous rolls or spins.',
    'Rewards are virtual, non-cash and non-redeemable.',
    'Points and badges never count for leaderboards, personal bests or championships.',
    `Daily limit: up to ${DAILY_PLAY_LIMIT} plays per day.`,
  ],
} as const;
