export const RULES_VERSION = 'lucky-dice-v1.0';

export const DAILY_PLAY_LIMIT = 10;

export const LUCKY_DICE_DEFAULTS = {
  rulesVersion: RULES_VERSION,
  totalRolls: 3,
  doubleBonus: 100,
  luckySumBonus: 50,
  dailyPlayLimit: DAILY_PLAY_LIMIT,
} as const;

export interface DiceCombinationOdds {
  dice: [number, number];
  sum: number;
  isDouble: boolean;
  isLuckySum: boolean;
  fraction: '1/36';
  probability: number;
  virtualPoints: number;
  charm: string | null;
  category: 'double' | 'lucky-sum' | 'regular';
}

export interface LuckyDiceCategoryOdds {
  category: 'double' | 'lucky-sum' | 'regular';
  name: string;
  combinationCount: number;
  fraction: string;
  probability: number;
  rewardDescription: string;
  minPoints: number;
  maxPoints: number;
  charmOrBadge: string | null;
}

// All 36 combinations explicitly mapped
export const ALL_36_DICE_COMBINATIONS: DiceCombinationOdds[] = (() => {
  const combos: DiceCombinationOdds[] = [];
  for (let d1 = 1; d1 <= 6; d1++) {
    for (let d2 = 1; d2 <= 6; d2++) {
      const sum = d1 + d2;
      const isDouble = d1 === d2;
      const isLuckySum = sum === 7 || sum === 11;
      let virtualPoints = sum;
      let charm: string | null = null;
      let category: 'double' | 'lucky-sum' | 'regular' = 'regular';

      if (isDouble) {
        virtualPoints += LUCKY_DICE_DEFAULTS.doubleBonus;
        charm = '✨ Double Charm';
        category = 'double';
      } else if (isLuckySum) {
        virtualPoints += LUCKY_DICE_DEFAULTS.luckySumBonus;
        charm = '🍀 Lucky Roll';
        category = 'lucky-sum';
      }

      combos.push({
        dice: [d1, d2],
        sum,
        isDouble,
        isLuckySum,
        fraction: '1/36',
        probability: 1 / 36,
        virtualPoints,
        charm,
        category,
      });
    }
  }
  return combos;
})();

export const LUCKY_DICE_CATEGORY_ODDS: LuckyDiceCategoryOdds[] = [
  {
    category: 'double',
    name: 'Doubles (Matching Dice)',
    combinationCount: 6,
    fraction: '6/36 (1/6)',
    probability: 6 / 36,
    rewardDescription: 'Sum + 100 Bonus Virtual Points + ✨ Double Charm',
    minPoints: 102,
    maxPoints: 112,
    charmOrBadge: '✨ Double Charm',
  },
  {
    category: 'lucky-sum',
    name: 'Lucky Sums (7 or 11)',
    combinationCount: 8,
    fraction: '8/36 (2/9)',
    probability: 8 / 36,
    rewardDescription: 'Sum + 50 Bonus Virtual Points + 🍀 Lucky Roll',
    minPoints: 57,
    maxPoints: 61,
    charmOrBadge: '🍀 Lucky Roll',
  },
  {
    category: 'regular',
    name: 'Regular Rolls',
    combinationCount: 22,
    fraction: '22/36 (11/18)',
    probability: 22 / 36,
    rewardDescription: 'Sum of Dice in Virtual Points',
    minPoints: 3,
    maxPoints: 10,
    charmOrBadge: null,
  },
];

export const LUCKY_DICE_ODDS = {
  gameId: 'lucky-dice',
  gameName: 'Lucky Dice',
  rulesVersion: RULES_VERSION,
  totalRollsPerPlay: LUCKY_DICE_DEFAULTS.totalRolls,
  dailyPlayLimit: DAILY_PLAY_LIMIT,
  combinations: ALL_36_DICE_COMBINATIONS,
  categories: LUCKY_DICE_CATEGORY_ODDS,
  summary: {
    expectedPointsPerRoll: 313 / 9, // 34.77777778
    expectedPointsPerPlay: 313 / 3, // 104.33333333
    variancePerRoll: 1478.6716049382717,
    variancePerPlay: 4436.014814814815,
    stdDevPerRoll: Math.sqrt(1478.6716049382717), // 38.4535
    stdDevPerPlay: Math.sqrt(4436.014814814815), // 66.6034
    minPointsPerRoll: 3,
    maxPointsPerRoll: 112,
    minPointsPerPlay: 9,
    maxPointsPerPlay: 336,
  },
  disclosures: [
    'Results are random and independent of previous rolls or spins.',
    'Rewards are virtual, non-cash and non-redeemable.',
    'Points and badges never count for leaderboards, personal bests or championships.',
    `Daily limit: up to ${DAILY_PLAY_LIMIT} plays per day.`,
  ],
} as const;
