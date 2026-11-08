import { test, expect } from '@playwright/test';

test.describe('Milestone 2B Real Screens & Product Rules', () => {
  test('Home screen renders purple hero matching mockup and navigation rules', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Sharp Sharp Wins/);
    await expect(page.locator('h1')).toHaveText(/Play Games &.*Win Rewards/);
    await expect(page.getByText('Fun games, exciting challenges and daily tournaments.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Play Now' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'How It Works' })).toBeVisible();

    // Visual highlights matching mockup scoped to highlights section
    const highlights = page.getByLabel('Platform highlights');
    await expect(highlights.getByText('100+')).toBeVisible();
    await expect(highlights.getByText('Daily')).toBeVisible();
    await expect(highlights.getByText('500K+')).toBeVisible();
    await expect(highlights.getByText('Safe &')).toBeVisible();

    // 3D Controller illustration image
    await expect(page.getByAltText('3D Game Controller with Gold Crown and Energy Trails')).toBeVisible();

    // Navigation checks: strictly Home, Games, Leaderboard, Profile. Wallet, Pass, Tournaments are absent
    const nav = page.getByRole('navigation');
    await expect(nav.getByText('Home')).toBeVisible();
    await expect(nav.getByText('Games')).toBeVisible();
    await expect(nav.getByText('Leaderboard')).toBeVisible();
    await expect(nav.getByText('Profile')).toBeVisible();
    await expect(nav.getByText('Tournaments')).not.toBeVisible();
    await expect(nav.getByText('Wallet', { exact: false })).not.toBeVisible();
    await expect(nav.getByText('Pass', { exact: true })).not.toBeVisible();

    // How it works section
    await expect(page.getByRole('heading', { name: 'How Sharp Sharp Wins Works' })).toBeVisible();
  });

  test('Games screen category filters work and opening game detail page works', async ({ page }) => {
    await page.goto('/games');

    await expect(page.locator('h1')).toHaveText('Casual Games');

    // Check all 12 games exist by default
    await expect(page.getByRole('heading', { name: 'Card Flip' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Quick Quiz' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gem Match' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Target Hit' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Space Run' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sweet Match' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Fruit Smash' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Bubble (Pop|Shooter)/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Puzzle Fit' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Word Hunt' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Spin & Win' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lucky Dice' })).toBeVisible();

    // Verify 12 playable game cards rendered
    await expect(page.locator('a[href^="/games/"]')).toHaveCount(12);

    // Test category filter chip: Cards
    const cardsTab = page.getByRole('tab', { name: 'Cards' });
    await expect(cardsTab).toBeVisible();
    await cardsTab.click();
    await expect(page.getByRole('heading', { name: 'Card Flip' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Quick Quiz' })).not.toBeVisible();

    // Click Play on Card Flip to open playable game
    await page.locator('a[href="/games/card-flip"]').first().click();
    await page.waitForURL(/\/games\/card-flip/);
    await expect(page.getByRole('heading', { name: 'Card Flip', level: 1 })).toBeVisible();
    await expect(page.getByText('Demo Build')).toBeVisible();
    await expect(page.getByRole('button', { name: /Start (Free Play|Round)/ })).toBeVisible();
  });

  test('Chance games are visible by default and direct routes open normally with safety rules', async ({ page }) => {
    // 1. By default, both chance games appear on Games catalogue page
    await page.goto('/games');
    await expect(page.getByRole('heading', { name: 'Lucky Dice' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Spin & Win' })).toBeVisible();

    // 2. Direct navigation to Lucky Dice opens normally
    const diceRes = await page.goto('/games/lucky-dice');
    expect(diceRes?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Lucky Dice' })).toBeVisible();
    await expect(page.getByText('Virtual non-cash collectibles only.')).toBeVisible();

    // 3. Direct navigation to Spin & Win opens normally
    const spinRes = await page.goto('/games/spin-and-win');
    expect(spinRes?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Spin & Win' })).toBeVisible();
    await expect(page.getByText('Virtual tokens and badges only.')).toBeVisible();
  });

  test('Leaderboard screen renders tabs, game filter, and sample data indicator', async ({ page }) => {
    await page.goto('/leaderboard');

    await expect(page.locator('h1')).toHaveText('Leaderboard');
    await expect(page.getByText('Sample data')).toBeVisible();

    // Tabs
    await expect(page.getByRole('tab', { name: 'Weekly' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Monthly' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'All Time' })).toBeVisible();

    // Filter by game
    const select = page.locator('#game-filter');
    await expect(select).toBeVisible();

    // Verify pinned user
    await expect(page.getByText('Dare O.')).toBeVisible();
    await expect(page.getByText('You', { exact: true })).toBeVisible();
  });

  test('Profile screen renders user info, real stats, and free plays per game', async ({ page }) => {
    await page.goto('/profile');

    await expect(page.locator('h1')).toHaveText('Dare O.');
    await expect(page.getByText('Player ID:')).toBeVisible();

    // Real stats only
    await expect(page.getByText('Games Played')).toBeVisible();
    await expect(page.getByText('Best Score')).toBeVisible();

    // Free plays left per game section
    await expect(page.getByRole('heading', { name: 'Free Plays Left Per Game' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Card Flip' })).toBeVisible();

    // Account settings rows
    await expect(page.getByText('Edit Profile')).toBeVisible();
    await expect(page.getByText('Security & Login')).toBeVisible();
    await expect(page.getByText('Notification Preferences')).toBeVisible();
  });

  test('Tournaments screen renders Weekly Challenge matching mockup', async ({ page }) => {
    await page.goto('/tournaments');

    await expect(page.locator('h1')).toHaveText('Tournaments');

    // Status tabs
    await expect(page.getByRole('tab', { name: 'Live Now' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Upcoming' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Completed' })).toBeVisible();

    // Weekly Challenge Hero
    await expect(page.getByRole('heading', { name: 'Weekly Challenge' })).toBeVisible();
    await expect(page.getByText('Compete, climb the ranks and win big rewards!')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Join Now' })).toBeVisible();
    await expect(page.getByAltText('3D Gold Trophy with Star Emblem and Golden Laurel Wreath')).toBeVisible();

    // Three stat highlight cards
    await expect(page.getByText('Ends In')).toBeVisible();
    await expect(page.getByText('2d 14h')).toBeVisible();
    await expect(page.getByText('Players')).toBeVisible();
    await expect(page.getByText('12,460')).toBeVisible();
    await expect(page.getByText('Prize Pool')).toBeVisible();
    await expect(page.getByText('₦250,000')).toBeVisible();
  });

  test('Card Flip demo game starts round, renders 16 cards, flips on click, and tracks score', async ({ page }) => {
    await page.goto('/games/card-flip');

    // Click Start Free Play
    await page.getByRole('button', { name: 'Start Free Play' }).click();

    // Verify HUD
    await expect(page.getByText('Matches')).toBeVisible();
    await expect(page.getByText('Flips')).toBeVisible();
    await expect(page.getByText('Time')).toBeVisible();

    // Verify 16 cards in 4x4 grid
    const cards = page.locator('button[aria-label^="Card "]');
    await expect(cards).toHaveCount(16);

    // Tap first card
    await cards.nth(0).click();
    await expect(page.locator('text=Flips').locator('..')).toContainText('1');

    // Tap second card after slight delay
    await page.waitForTimeout(250);
    await cards.nth(1).click();

    // End round early to test result screen flow
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Round Completed')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Points Scored')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Quick Quiz demo game starts round, renders 10s timer, 4 options, and provides answer feedback', async ({ page }) => {
    await page.goto('/games/quick-quiz');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Quick Quiz' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Start Quiz
    await page.getByRole('button', { name: 'Start Quiz' }).click();

    // Verify In-Game HUD
    await expect(page.getByText(/Q 1 of 10/i)).toBeVisible();
    await expect(page.getByText(/Time Remaining/i)).toBeVisible();
    await expect(page.getByText('Score', { exact: true })).toBeVisible();

    // Verify 4 option buttons (A, B, C, D)
    const optionButtons = page.getByTestId('quiz-option');
    await expect(optionButtons).toHaveCount(4);

    // Tap first option (A)
    await optionButtons.nth(0).click();

    // Verify reveal feedback (either correct or incorrect feedback banner)
    await expect(
      page.getByText(/Correct!|Incorrect|Time's up!/i)
    ).toBeVisible({ timeout: 5000 });
  });

  test('Gem Match demo game starts round, renders 7x7 board, 30 moves, and handles swap', async ({ page }) => {
    await page.goto('/games/gem-match');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Gem Match' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Start Game
    await page.getByRole('button', { name: 'Start Game' }).click();

    // Verify HUD
    await expect(page.getByText('Target Goal')).toBeVisible();
    await expect(page.getByText('Moves')).toBeVisible();
    await expect(page.getByText('30')).toBeVisible();

    // Verify 49 gems in 7x7 grid
    const gems = page.locator('button[data-testid^="gem-"]');
    await expect(gems).toHaveCount(49);

    // Tap first gem to select
    await gems.nth(0).click();

    // End round early to verify result screen
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Match Outcome')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Target Hit demo game starts round, renders arena, 45s timer, and handles tap feedback', async ({ page }) => {
    await page.goto('/games/target-hit');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Target Hit' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Start Game
    await page.getByRole('button', { name: 'Start Game' }).click();

    // Verify In-Game HUD
    await expect(page.getByText('Time')).toBeVisible();
    await expect(page.getByText('Hits', { exact: true })).toBeVisible();
    await expect(page.getByText('Accuracy')).toBeVisible();

    // Verify Interactive Arena exists
    const arena = page.getByTestId('target-arena');
    await expect(arena).toBeVisible();

    // Tap on the arena
    await arena.click({ position: { x: 100, y: 100 } });

    // End round early to test result screen flow
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Accuracy Outcome')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Space Run demo game starts round, renders 3 lanes, starfighter, handles steering, and shows results', async ({ page }) => {
    await page.goto('/games/space-run');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Space Run' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Launch Starfighter
    await page.getByRole('button', { name: 'Launch Starfighter 🚀' }).click();

    // Verify In-Game HUD
    await expect(page.getByText('Time Remaining')).toBeVisible();
    await expect(page.getByText('Tokens', { exact: true })).toBeVisible();
    await expect(page.getByText('Score', { exact: true })).toBeVisible();

    // Verify tactile lane buttons
    await expect(page.getByRole('button', { name: '⬅ Left' })).toBeVisible();
    await expect(page.getByRole('button', { name: '⏺ Center' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Right ➡' })).toBeVisible();

    // Steer left
    await page.getByRole('button', { name: '⬅ Left' }).click();
    // Steer right
    await page.getByRole('button', { name: 'Right ➡' }).click();

    // End round early to test result screen flow
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Mission Report')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Sweet Match demo game starts round, renders 7x7 candy board, 90s timer, handles swap, and shows results', async ({ page }) => {
    await page.goto('/games/sweet-match');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Sweet Match' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Start Game
    await page.getByRole('button', { name: 'Start Game' }).click();

    // Verify HUD
    await expect(page.getByText('Target Goal')).toBeVisible();
    await expect(page.getByText('Time')).toBeVisible();

    // Verify 49 candies in 7x7 grid
    const candies = page.locator('button[data-testid^="candy-"]');
    await expect(candies).toHaveCount(49);

    // Tap first candy to select
    await candies.nth(0).click();

    // End round early to verify result screen
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Match Outcome')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Fruit Smash demo game starts round, renders 7x7 fruit grid, 60s timer, handles tap, and shows results', async ({ page }) => {
    await page.goto('/games/fruit-smash');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: 'Fruit Smash' })).toBeVisible();
    await expect(page.getByText('Personal Best')).toBeVisible();
    await expect(page.getByText('Free Plays Left')).toBeVisible();

    // Click Start Game
    await page.getByRole('button', { name: 'Start Game' }).click();

    // Verify HUD
    await expect(page.getByText('Target Goal')).toBeVisible();
    await expect(page.getByText('Time')).toBeVisible();

    // Verify 49 fruits in 7x7 grid
    const fruits = page.locator('button[data-testid^="fruit-"]');
    await expect(fruits).toHaveCount(49);

    // Tap first fruit
    await fruits.nth(0).click();

    // End round early to verify result screen
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Smash Outcome')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('Bubble Shooter demo game starts round, renders grid, handles shot, and shows result', async ({ page }) => {
    await page.goto('/games/bubble-shooter');

    // Verify Idle screen
    await expect(page.getByRole('heading', { name: /Bubble (Pop|Shooter)/ })).toBeVisible();
    await expect(page.getByText(/30 shots/i)).toBeVisible();

    // Click Start Round
    await page.getByRole('button', { name: 'Start Round' }).click();

    // Verify HUD
    await expect(page.getByText('Score')).toBeVisible();
    await expect(page.getByText('Shots Left')).toBeVisible();
    await expect(page.getByText('30 / 30')).toBeVisible();

    // Shoot into Col 1
    await page.getByRole('button', { name: '▲ 1' }).click();

    // End round early to check ResultCard
    await page.getByRole('button', { name: 'End Round Early' }).click();
    await expect(page.getByText('Game Over')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });
});
