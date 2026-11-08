import { GameSummary, FeatureFact } from './types';

// The 12 official games in BUILD_PLAN.md
const ALL_GAMES: GameSummary[] = [
  {
    id: 'card-flip',
    name: 'Card Flip',
    category: 'Cards',
    description: 'Flip cards and match all 8 pairs before time runs out.',
    objective: 'Match 8 pairs within 90 seconds. Memorize positions to make fewer flips.',
    roundTimerSeconds: 90,
    scoringSummary: '100 per pair + 1 per unused second. Tiebreaker: fewer flips.',
    trialsRemaining: 3,
    iconBgColor: '#EDE9FE',
    iconType: 'cards',
    imageSrc: '/images/games/card-flip-3d.png',
    cardGradient: 'from-[#FEF3C7] to-[#FDE68A]',
  },
  {
    id: 'quick-quiz',
    name: 'Quick Quiz',
    category: 'Trivia',
    description: 'Fast-paced trivia challenge. 10 questions, 10 seconds each.',
    objective: 'Answer at least 7 of 10 questions correctly. Faster answers earn bonus points.',
    roundTimerSeconds: 100,
    scoringSummary: '100 per correct + 10 per unused whole second. Tiebreaker: speed.',
    trialsRemaining: 3,
    iconBgColor: '#FEF08A',
    iconType: 'quiz',
    imageSrc: '/images/games/quick-quiz-3d.png',
    cardGradient: 'from-[#FEF08A] to-[#FDE047]',
  },
  {
    id: 'gem-match',
    name: 'Gem Match',
    category: 'Puzzle',
    description: 'Match 3 or more gems to clear the target score in 30 moves.',
    objective: 'Score at least 700 points within 30 moves. Create combos of 4+ for big bonuses.',
    roundTimerSeconds: 120,
    scoringSummary: '10 per gem, +50 for groups of 4+, +10 per unused move after target.',
    trialsRemaining: 3,
    iconBgColor: '#BAE6FD',
    iconType: 'gem',
    imageSrc: '/images/games/gem-match-3d.png',
    cardGradient: 'from-[#BAE6FD] to-[#7DD3FC]',
  },
  {
    id: 'target-hit',
    name: 'Target Hit',
    category: 'Arcade',
    description: 'Tap moving targets with precision and rapid reaction time.',
    objective: 'Hit at least 15 of 20 moving targets in 45 seconds. Avoid misclicks.',
    roundTimerSeconds: 45,
    scoringSummary: '+50 per hit, -10 per miss. Tiebreaker: higher accuracy percentage.',
    trialsRemaining: 3,
    iconBgColor: '#FED7AA',
    iconType: 'target',
    imageSrc: '/images/games/target-hit-3d.png',
    cardGradient: 'from-[#FED7AA] to-[#FDBA74]',
  },
  {
    id: 'space-run',
    name: 'Space Run',
    category: 'Arcade',
    description: 'Dodge galactic obstacles and collect energy tokens.',
    objective: 'Survive the full 60-second obstacle course without crashing.',
    roundTimerSeconds: 60,
    scoringSummary: '+10 per second survived, +5 per token collected.',
    trialsRemaining: 3,
    iconBgColor: '#BBF7D0',
    iconType: 'space',
    imageSrc: '/images/games/space-run-3d.png',
    cardGradient: 'from-[#BBF7D0] to-[#86EFAC]',
  },
  {
    id: 'sweet-match',
    name: 'Sweet Match',
    category: 'Puzzle',
    description: 'Match delicious candies in a 90-second sugar rush.',
    objective: 'Score at least 500 points within 90 seconds. Match 4+ for big bonuses and combos.',
    roundTimerSeconds: 90,
    scoringSummary: '10 per candy, +20 for groups of 4+, +20 per combo cascade. Tiebreaker: speed.',
    trialsRemaining: 3,
    iconBgColor: '#FDF2F8',
    iconType: 'gem',
    cardGradient: 'from-[#FDF2F8] to-[#FCE7F3]',
  },
  {
    id: 'fruit-smash',
    name: 'Fruit Smash',
    category: 'Puzzle',
    description: 'Tap connected groups of matching fruits to smash them.',
    objective: 'Score at least 600 points in 60 seconds. Clear groups of 5+ for +50 bonus.',
    roundTimerSeconds: 60,
    scoringSummary: '15 per fruit, +50 for groups of 5+. Tiebreaker: speed.',
    trialsRemaining: 3,
    iconBgColor: '#DCFCE7',
    iconType: 'gem',
    cardGradient: 'from-[#DCFCE7] to-[#BBF7D0]',
  },
  {
    id: 'bubble-shooter',
    name: 'Bubble Pop',
    category: 'Arcade',
    description: 'Aim and pop colorful bubbles in clusters of 3 or more.',
    objective: 'Pop matching bubble clusters and clear the board within 30 shots.',
    roundTimerSeconds: 60,
    scoringSummary: '20 per bubble, +100 for clearing board. Tiebreaker: fewer shots.',
    trialsRemaining: 3,
    iconBgColor: '#EDE9FE',
    iconType: 'bubble',
    imageSrc: '/images/games/bubble-pop-3d.png',
    cardGradient: 'from-[#EDE9FE] to-[#DDD6FE]',
  },
  {
    id: 'puzzle-fit',
    name: 'Puzzle Fit',
    category: 'Puzzle',
    description: 'Fit jigsaw pieces into the target board in record time.',
    objective: 'Fit all 12 pieces into the frame before the 120-second countdown expires.',
    roundTimerSeconds: 120,
    scoringSummary: '+100 per piece, -5 for wrong placements, +1 per unused second. Tiebreaker: speed.',
    trialsRemaining: 3,
    iconBgColor: '#FEF3C7',
    iconType: 'puzzle',
    imageSrc: '/images/games/puzzle-fit-3d.png',
    cardGradient: 'from-[#BAE6FD] to-[#7DD3FC]',
  },
  {
    id: 'word-hunt',
    name: 'Word Hunt',
    category: 'Word',
    description: 'Search and find hidden words in a letter grid in 90 seconds.',
    objective: 'Find at least 7 of 10 hidden target words in the grid.',
    roundTimerSeconds: 90,
    scoringSummary: '20 per accepted letter, +100 for finding all 10 words. Tiebreaker: words found & speed.',
    trialsRemaining: 3,
    iconBgColor: '#F0FDF4',
    iconType: 'quiz',
    cardGradient: 'from-[#F0FDF4] to-[#DCFCE7]',
  },
  {
    id: 'spin-and-win',
    name: 'Spin & Win',
    category: 'Chance',
    description: 'Spin the fortune wheel for badges and collectible points.',
    objective: 'Virtual non-cash mini-game. Spin the wheel to collect virtual badges.',
    roundTimerSeconds: 30,
    scoringSummary: 'Virtual tokens and non-cash collectible badges only.',
    trialsRemaining: 3,
    iconBgColor: '#FDF4FF',
    iconType: 'target',
    cardGradient: 'from-[#FDF4FF] to-[#FAE8FF]',
  },
  {
    id: 'lucky-dice',
    name: 'Lucky Dice',
    category: 'Chance',
    description: 'Roll the lucky dice to match numbers and collect virtual charms.',
    objective: 'Virtual non-cash mini-game. Roll the dice for bonus combinations.',
    roundTimerSeconds: 45,
    scoringSummary: 'Virtual non-cash collectible charms only.',
    trialsRemaining: 3,
    iconBgColor: '#FCE7F3',
    iconType: 'dice',
    imageSrc: '/images/games/lucky-dice-3d.png',
    cardGradient: 'from-[#FCE7F3] to-[#FBCFE8]',
  },
];

const CHANCE_GAME_IDS = ['spin-and-win', 'lucky-dice'];

export function getFilteredGames(): GameSummary[] {
  // Enabled by default unless explicitly set to "false" (kill switch)
  const isHidden = process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES === 'false';

  if (isHidden) {
    return ALL_GAMES.filter((g) => !CHANCE_GAME_IDS.includes(g.id));
  }
  return ALL_GAMES;
}

// Feature facts matching reference mockup
const REAL_FACTS: FeatureFact[] = [
  {
    label: 'Games',
    value: '100+',
    description: '100+ Games',
    iconType: 'games',
  },
  {
    label: 'Tournaments',
    value: 'Daily',
    description: 'Daily Tournaments',
    iconType: 'tournaments',
  },
  {
    label: 'Players',
    value: '500K+',
    description: '500K+ Players',
    iconType: 'players',
  },
  {
    label: 'Secure',
    value: 'Safe &',
    description: 'Safe & Secure',
    iconType: 'security',
  },
];

export async function getAllGames(): Promise<GameSummary[]> {
  return ALL_GAMES;
}

export async function getGames(category?: string): Promise<GameSummary[]> {
  const games = getFilteredGames();
  if (!category || category === 'All') {
    return games;
  }
  return games.filter((g) => g.category.toLowerCase() === category.toLowerCase());
}

export async function getGameById(id: string): Promise<GameSummary | null> {
  const games = getFilteredGames();
  const game = games.find((g) => g.id === id);
  return game || null;
}

export async function getFeatureFacts(): Promise<FeatureFact[]> {
  return REAL_FACTS;
}
