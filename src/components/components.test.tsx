import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './ui/Button';
import { FreePlayBadge } from './ui/FreePlayBadge';
import { GameTile } from './games/GameTile';
import { NAV_ITEMS } from './layout/BottomNav';
import { PaywallSheet } from './ui/PaywallSheet';
import { LeaderboardRow } from './leaderboard/LeaderboardRow';
import { ResultCard } from './games/ResultCard';
import { getFilteredGames } from '@/lib/api';

describe('Milestone 2 Design System Components', () => {
  describe('Navigation Rules', () => {
    it('has navigation items: Home, Games, Tournaments, Leaderboard, Profile', () => {
      const labels = NAV_ITEMS.map((item) => item.label);
      expect(labels).toEqual(['Home', 'Games', 'Tournaments', 'Leaderboard', 'Profile']);
      expect(NAV_ITEMS).toHaveLength(5);
    });

    it('strictly excludes Wallet and Pass from navigation', () => {
      const labels = NAV_ITEMS.map((item) => item.label.toLowerCase());
      expect(labels).not.toContain('wallet');
      expect(labels).not.toContain('pass');
    });
  });

  describe('Button Component', () => {
    it('renders children and default classes', () => {
      render(<Button>Click me</Button>);
      const btn = screen.getByRole('button', { name: 'Click me' });
      expect(btn).toBeDefined();
      expect(btn.className).toContain('rounded-btn');
      expect(btn.className).toContain('min-h-[44px]'); // 44px touch target
    });

    it('renders loading state with aria-busy', () => {
      render(<Button isLoading>Submit</Button>);
      const btn = screen.getByRole('button');
      expect(btn.getAttribute('aria-busy')).toBe('true');
      expect(btn.textContent).toContain('Loading...');
    });

    it('renders error state with data-invalid', () => {
      render(<Button isError errorMessage="Network Error">Submit</Button>);
      const btn = screen.getByRole('button');
      expect(btn.getAttribute('data-invalid')).toBe('true');
      expect(btn.textContent).toContain('Network Error');
    });
  });

  describe('FreePlayBadge Component', () => {
    it('renders 3 free plays badge', () => {
      render(<FreePlayBadge trialsRemaining={3} />);
      expect(screen.getByText('3 free plays')).toBeDefined();
    });

    it('renders 1 free play left badge with yellow background', () => {
      render(<FreePlayBadge trialsRemaining={1} />);
      const badge = screen.getByText('1 free play left');
      expect(badge.className).toContain('bg-yellow-400');
    });

    it('renders Pass needed when 0 plays remain', () => {
      render(<FreePlayBadge trialsRemaining={0} />);
      expect(screen.getByText('Pass needed')).toBeDefined();
    });

    it('renders loading state', () => {
      render(<FreePlayBadge isLoading />);
      expect(screen.getByLabelText('Loading content')).toBeDefined();
    });
  });

  describe('GameTile Component', () => {
    it('renames Candy Boom to Sweet Match per Agent.md Rule 10', () => {
      render(<GameTile name="Candy Boom" category="Puzzle" trialsRemaining={3} />);
      expect(screen.getByText('Sweet Match')).toBeDefined();
      expect(screen.queryByText('Candy Boom')).toBeNull();
    });

    it('renders category and free play badge', () => {
      render(<GameTile name="Card Flip" category="Cards" trialsRemaining={2} />);
      expect(screen.getByText('Card Flip')).toBeDefined();
      expect(screen.getByText('Cards')).toBeDefined();
      expect(screen.getByText('2 free plays left')).toBeDefined();
    });

    it('renders loading state', () => {
      render(<GameTile isLoading />);
      expect(screen.getAllByLabelText('Loading content').length).toBeGreaterThan(0);
    });
  });

  describe('PaywallSheet Component (Agent.md §2b compliance)', () => {
    it('renders exact microcopy and disabled Coming soon button', () => {
      render(<PaywallSheet isOpen gameName="Card Flip" />);
      expect(
        screen.getByText('Your free plays are complete. Continue with a ₦100 daily pass.')
      ).toBeDefined();

      const btn = screen.getByRole('button', { name: 'Coming soon' });
      expect(btn).toBeDefined();
      expect(btn.hasAttribute('disabled')).toBe(true);
    });

    it('does not render when closed', () => {
      const { container } = render(<PaywallSheet isOpen={false} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('LeaderboardRow Component', () => {
    it('renders player rank, name, and verified score', () => {
      render(<LeaderboardRow rank={1} displayName="Player #1029" score={1240} />);
      expect(screen.getByText('Player #1029')).toBeDefined();
      expect(screen.getByText('1,240')).toBeDefined();
      expect(screen.getByText('1')).toBeDefined();
    });

    it('highlights current user with "You" badge', () => {
      render(<LeaderboardRow rank={14} displayName="Player #55" score={950} isCurrentUser />);
      expect(screen.getByText('Player #55')).toBeDefined();
      expect(screen.getByText('You')).toBeDefined();
    });
  });

  describe('ResultCard Component', () => {
    it('renders round score and personal best comparison', () => {
      render(
        <ResultCard
          score={850}
          personalBest={920}
          trialsRemaining={2}
          badgeEarned="Quick Thinker"
        />
      );
      expect(screen.getByText('850')).toBeDefined();
      expect(screen.getByText(/Personal best:/)).toBeDefined();
      expect(screen.getByText('920')).toBeDefined();
      expect(screen.getByText(/Badge Unlocked: Quick Thinker/)).toBeDefined();
      expect(screen.getByText('2 free plays left')).toBeDefined();
    });

    it('renders new personal best notification', () => {
      render(
        <ResultCard
          score={1050}
          personalBest={920}
          isNewPersonalBest
          trialsRemaining={1}
        />
      );
      expect(screen.getByText(/New Personal Best!/)).toBeDefined();
    });
  });

  describe('Chance Games Visibility & Kill Switch Flag', () => {
    const origEnv = process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES;

    afterEach(() => {
      process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES = origEnv;
    });

    it('enables all 12 games by default when flag is not set', () => {
      delete process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES;
      const games = getFilteredGames();
      expect(games.length).toBe(12);
      expect(games.some((g) => g.id === 'lucky-dice')).toBe(true);
      expect(games.some((g) => g.id === 'spin-and-win')).toBe(true);
    });

    it('enables all 12 games when flag is true or empty', () => {
      process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES = 'true';
      expect(getFilteredGames().length).toBe(12);

      process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES = '';
      expect(getFilteredGames().length).toBe(12);
    });

    it('hides chance games only when flag is exactly "false"', () => {
      process.env.NEXT_PUBLIC_ENABLE_CHANCE_GAMES = 'false';
      const games = getFilteredGames();
      expect(games.length).toBe(10);
      expect(games.some((g) => g.id === 'lucky-dice')).toBe(false);
      expect(games.some((g) => g.id === 'spin-and-win')).toBe(false);
    });
  });
});
