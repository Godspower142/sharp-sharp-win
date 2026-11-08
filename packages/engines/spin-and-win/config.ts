export const RULES_VERSION = 'spin-and-win-v1.0';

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
} as const;

