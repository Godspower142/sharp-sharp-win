import { test, expect } from '@playwright/test';

test.describe('Smoke Test & Product Rules', () => {
  test('home page renders with proper branding and 360px layout', async ({ page }) => {
    await page.goto('/');

    // Check branding
    await expect(page).toHaveTitle(/Sharp Sharp Wins/);
    await expect(page.locator('h1')).toHaveText('Play. Compete. Win.');

    // Ensure parked / prohibited items are NOT in UI
    await expect(page.getByText('Wallet', { exact: false })).not.toBeVisible();
    await expect(page.getByText('Deposit', { exact: false })).not.toBeVisible();
    await expect(page.getByText('Withdraw', { exact: false })).not.toBeVisible();

    // Check honest copy & no fake stats
    await expect(page.getByText('500K', { exact: false })).not.toBeVisible();
    await expect(page.getByText('100+ Games', { exact: false })).not.toBeVisible();

    // Check CTA button
    const cta = page.getByRole('link', { name: 'Play free' });
    await expect(cta).toBeVisible();
  });
});

