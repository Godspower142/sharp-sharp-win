'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Toast } from '@/components/ui/Toast';
import { FreePlayBadge } from '@/components/ui/FreePlayBadge';
import { GameTile } from '@/components/games/GameTile';
import { PaywallSheet } from '@/components/ui/PaywallSheet';
import { ResultCard } from '@/components/games/ResultCard';
import { LeaderboardRow } from '@/components/leaderboard/LeaderboardRow';
import { BottomNav } from '@/components/layout/BottomNav';
import { Sidebar } from '@/components/layout/Sidebar';

export default function DevComponentsPage() {
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallState, setPaywallState] = useState<'normal' | 'loading' | 'error'>('normal');

  return (
    <div className="flex min-h-screen bg-gray-50 text-ink">
      {/* Real Desktop Sidebar */}
      <Sidebar currentPath="/dev/components" />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        <OfflineBanner forceOffline={false} />

        <main className="flex-1 p-4 md:p-8 max-w-5xl w-full mx-auto pb-24 md:pb-12">
          {/* Header Banner */}
          <div className="bg-purple-900 text-white rounded-card p-6 shadow-soft mb-8">
            <span className="text-yellow-400 text-xs font-bold uppercase tracking-wider block mb-1">
              Design System Showcase (Milestone 2)
            </span>
            <h1 className="text-2xl md:text-3xl font-black font-heading mb-2">
              Component Library & States
            </h1>
            <p className="text-purple-100 text-sm max-w-2xl leading-relaxed">
              Every component adheres to tokens from <code className="bg-purple-950 px-1.5 py-0.5 rounded text-yellow-400">Design.md</code>.
              Demonstrates default, loading, empty, and error states. All sample data is explicitly labelled.
            </p>
          </div>

          <div className="space-y-12">
            {/* 1. BUTTONS */}
            <section aria-labelledby="section-buttons" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-buttons" className="text-xl font-bold text-purple-900">
                  1. Buttons
                </h2>
                <p className="text-xs text-muted">
                  Minimum 44px touch targets. High-contrast AA compliant colors.
                </p>
              </div>

              {/* Variants */}
              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft space-y-4">
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider">
                  Variants
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary">Primary Purple</Button>
                  <Button variant="secondary">Secondary Outline</Button>
                  <Button variant="cta">CTA Yellow-on-Purple</Button>
                  <Button variant="danger">Danger</Button>
                </div>

                <h3 className="text-xs font-bold text-muted uppercase tracking-wider pt-2">
                  Sizes (44px min for md/lg)
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm">Small (36px)</Button>
                  <Button size="md">Medium (44px target)</Button>
                  <Button size="lg">Large (48px target)</Button>
                </div>

                <h3 className="text-xs font-bold text-muted uppercase tracking-wider pt-2">
                  States
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary" isLoading>
                    Loading
                  </Button>
                  <Button variant="primary" disabled>
                    Disabled
                  </Button>
                  <Button isError errorMessage="Failed to submit" />
                </div>
              </div>
            </section>

            {/* 2. FREE PLAY BADGES */}
            <section aria-labelledby="section-badges" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-badges" className="text-xl font-bold text-purple-900">
                  2. FreePlayBadge
                </h2>
                <p className="text-xs text-muted">
                  Design.md §2: &quot;3 free plays&quot; / &quot;1 free play left&quot; / &quot;Pass needed&quot;.
                </p>
              </div>

              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">3 plays</span>
                    <FreePlayBadge trialsRemaining={3} />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">2 plays</span>
                    <FreePlayBadge trialsRemaining={2} />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">1 play left</span>
                    <FreePlayBadge trialsRemaining={1} />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">0 / Pass needed</span>
                    <FreePlayBadge trialsRemaining={0} />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">Loading state</span>
                    <FreePlayBadge isLoading />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">Empty state</span>
                    <FreePlayBadge isEmpty />
                  </div>
                  <div>
                    <span className="block text-xs text-muted mb-1 font-medium">Error state</span>
                    <FreePlayBadge isError />
                  </div>
                </div>
              </div>
            </section>

            {/* 3. GAME TILE */}
            <section aria-labelledby="section-gametile" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-gametile" className="text-xl font-bold text-purple-900">
                  3. GameTile
                </h2>
                <p className="text-xs text-muted">
                  Card with artwork, category, name, FreePlayBadge, and 44px Play button.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Normal: Card Flip */}
                <GameTile
                  id="card-flip"
                  name="Card Flip"
                  category="Cards"
                  trialsRemaining={3}
                  icon="🃏"
                />

                {/* Normal: 1 play left */}
                <GameTile
                  id="quick-quiz"
                  name="Quick Quiz"
                  category="Trivia"
                  trialsRemaining={1}
                  icon="⚡"
                />

                {/* Pass needed: Gem Match */}
                <GameTile
                  id="gem-match"
                  name="Gem Match"
                  category="Logic"
                  trialsRemaining={0}
                  icon="💎"
                />

                {/* Name rule test: Sweet Match */}
                <GameTile
                  id="sweet-match"
                  name="Candy Boom" // Will automatically render as "Sweet Match"
                  category="Puzzle"
                  trialsRemaining={2}
                  icon="🍬"
                />

                {/* Loading state */}
                <GameTile isLoading />

                {/* Error state */}
                <GameTile isError errorMessage="Could not load game details" onRetry={() => {}} />

                {/* Empty state */}
                <GameTile isEmpty />
              </div>
            </section>

            {/* 4. RESULT CARD */}
            <section aria-labelledby="section-resultcard" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-resultcard" className="text-xl font-bold text-purple-900">
                  4. ResultCard
                </h2>
                <p className="text-xs text-muted">
                  Displays round score, personal best, badges, and remaining plays.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Normal Result */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase mb-2">
                    Standard Result (Sample Data)
                  </h4>
                  <ResultCard
                    score={850}
                    personalBest={920}
                    trialsRemaining={2}
                    badgeEarned="Quick Thinker"
                    onPlayAgain={() => {}}
                    onViewLeaderboard={() => {}}
                  />
                </div>

                {/* New Personal Best Result */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase mb-2">
                    New Personal Best (Sample Data)
                  </h4>
                  <ResultCard
                    score={1050}
                    personalBest={920}
                    isNewPersonalBest
                    trialsRemaining={1}
                    onPlayAgain={() => {}}
                  />
                </div>

                {/* Loading State */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase mb-2">
                    Loading State
                  </h4>
                  <ResultCard isLoading />
                </div>

                {/* Error & Empty States */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase mb-2">
                    Error State
                  </h4>
                  <ResultCard isError errorMessage="Score verification failed." onRetry={() => {}} />
                </div>
              </div>
            </section>

            {/* 5. LEADERBOARD ROW */}
            <section aria-labelledby="section-leaderboard" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-leaderboard" className="text-xl font-bold text-purple-900">
                  5. LeaderboardRow
                </h2>
                <p className="text-xs text-muted">
                  Verified scores, ranked badges, and pinned user position.
                </p>
              </div>

              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft space-y-2.5 max-w-lg">
                <h4 className="text-xs font-bold text-muted uppercase mb-2">
                  Top Players (Sample Data)
                </h4>
                <LeaderboardRow rank={1} displayName="Player #1029" score={1240} />
                <LeaderboardRow rank={2} displayName="Player #3401" score={1180} />
                <LeaderboardRow rank={3} displayName="Player #8822" score={1120} />
                <LeaderboardRow
                  rank={14}
                  displayName="You"
                  score={950}
                  isCurrentUser
                />
                <h4 className="text-xs font-bold text-muted uppercase pt-3 pb-1">
                  States
                </h4>
                <LeaderboardRow isLoading />
                <LeaderboardRow isError errorMessage="Failed to load player position" />
                <LeaderboardRow isEmpty />
              </div>
            </section>

            {/* 6. PAYWALL SHEET */}
            <section aria-labelledby="section-paywall" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-paywall" className="text-xl font-bold text-purple-900">
                  6. PaywallSheet
                </h2>
                <p className="text-xs text-muted">
                  Displays when 3 free plays are complete. Agent.md §2b rule: disabled button labelled &quot;Coming soon&quot;. No payments logic.
                </p>
              </div>

              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft space-y-3">
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    onClick={() => {
                      setPaywallState('normal');
                      setPaywallOpen(true);
                    }}
                  >
                    Open Normal Paywall
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setPaywallState('loading');
                      setPaywallOpen(true);
                    }}
                  >
                    Open Loading State
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setPaywallState('error');
                      setPaywallOpen(true);
                    }}
                  >
                    Open Error State
                  </Button>
                </div>

                <PaywallSheet
                  isOpen={paywallOpen}
                  onClose={() => setPaywallOpen(false)}
                  isLoading={paywallState === 'loading'}
                  isError={paywallState === 'error'}
                  gameName="Card Flip"
                />
              </div>
            </section>

            {/* 7. CARD COMPONENT */}
            <section aria-labelledby="section-card" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-card" className="text-xl font-bold text-purple-900">
                  7. Card (Base Container)
                </h2>
                <p className="text-xs text-muted">
                  16px border-radius, soft shadow, states for loading, empty, and error.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <h3 className="font-bold text-purple-900 mb-1">Standard Card</h3>
                  <p className="text-sm text-muted">
                    This is standard card content with 16px radius and soft shadow.
                  </p>
                </Card>

                <Card isLoading />

                <Card isEmpty emptyTitle="No Sessions Recorded" emptyMessage="Your recent sessions will appear here." />

                <Card isError errorMessage="Could not retrieve game history." onRetry={() => {}} />
              </div>
            </section>

            {/* 8. SKELETON */}
            <section aria-labelledby="section-skeleton" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-skeleton" className="text-xl font-bold text-purple-900">
                  8. Skeleton Placeholders
                </h2>
                <p className="text-xs text-muted">
                  Animated pulse loaders with theme-matched radii.
                </p>
              </div>

              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft space-y-3 max-w-md">
                <Skeleton variant="text" className="h-6 w-3/4" />
                <Skeleton variant="text" className="h-4 w-1/2" />
                <div className="flex gap-3 items-center pt-2">
                  <Skeleton variant="circle" className="w-12 h-12" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="h-4 w-full" />
                    <Skeleton variant="text" className="h-3 w-2/3" />
                  </div>
                </div>
                <Skeleton variant="btn" className="h-11 w-full mt-2" />
              </div>
            </section>

            {/* 9. TOAST */}
            <section aria-labelledby="section-toast" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-toast" className="text-xl font-bold text-purple-900">
                  9. Toast
                </h2>
                <p className="text-xs text-muted">
                  User feedback alerts with info, success, danger, and loading states.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                <Toast
                  type="info"
                  title="Session Saved"
                  message="Your score has been verified by the server."
                  onClose={() => {}}
                />
                <Toast
                  type="success"
                  title="Personal Best"
                  message="You beat your previous best by 120 points!"
                  onClose={() => {}}
                />
                <Toast
                  type="danger"
                  title="Connection Dropped"
                  message="Attempt saved locally. Will sync when online."
                  onClose={() => {}}
                />
                <Toast
                  type="loading"
                  title="Verifying Replay"
                  message="Server is calculating verified score..."
                />
              </div>
            </section>

            {/* 10. EMPTY STATE */}
            <section aria-labelledby="section-emptystate" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-emptystate" className="text-xl font-bold text-purple-900">
                  10. EmptyState
                </h2>
                <p className="text-xs text-muted">
                  Used when tabs or lists have no records.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-card border border-purple-100 shadow-soft">
                  <EmptyState
                    title="No Games Played Yet"
                    description="Pick any game to start your 3 free plays. Scores and personal bests are always free."
                    actionLabel="Explore Games"
                    onAction={() => {}}
                  />
                </div>

                <div className="bg-white p-4 rounded-card border border-purple-100 shadow-soft">
                  <EmptyState
                    title="Error Loading"
                    description=""
                    isError
                    errorMessage="Unable to fetch games catalogue."
                    onRetry={() => {}}
                  />
                </div>
              </div>
            </section>

            {/* 11. OFFLINE BANNER */}
            <section aria-labelledby="section-offline" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-offline" className="text-xl font-bold text-purple-900">
                  11. OfflineBanner
                </h2>
                <p className="text-xs text-muted">
                  Shown when network is disconnected; allows retry without losing session state.
                </p>
              </div>

              <div className="rounded-card overflow-hidden shadow-soft border border-purple-900">
                <OfflineBanner forceOffline />
              </div>
            </section>

            {/* 12. NAVIGATION (MOBILE BOTTOM TABS & DESKTOP SIDEBAR) */}
            <section aria-labelledby="section-nav" className="space-y-4">
              <div className="border-b border-purple-200 pb-2">
                <h2 id="section-nav" className="text-xl font-bold text-purple-900">
                  12. Navigation (Four Items Only)
                </h2>
                <p className="text-xs text-muted">
                  Agent.md §2b: Home, Games, Leaderboard, Profile. No Wallet, no Pass, no Tournaments.
                </p>
              </div>

              <div className="bg-white p-5 rounded-card border border-purple-100 shadow-soft space-y-4">
                <h4 className="text-xs font-bold text-muted uppercase">
                  Mobile Bottom Bar Preview
                </h4>
                <div className="border border-purple-100 rounded-card p-2 bg-gray-50 max-w-md mx-auto">
                  <div className="bg-white rounded-btn border border-purple-100">
                    <BottomNav currentPath="/dev/components" className="!static !shadow-none" />
                  </div>
                </div>

                <h4 className="text-xs font-bold text-muted uppercase pt-2">
                  Navigation Rules Verified
                </h4>
                <ul className="text-xs text-ink space-y-1 list-disc list-inside">
                  <li>Item 1: Home (<code>/</code>)</li>
                  <li>Item 2: Games (<code>/games</code>)</li>
                  <li>Item 3: Leaderboard (<code>/leaderboard</code>)</li>
                  <li>Item 4: Profile (<code>/profile</code>)</li>
                  <li className="text-muted">Wallet item: EXCLUDED (Parked)</li>
                  <li className="text-muted">Pass item: EXCLUDED (Parked)</li>
                  <li className="text-muted">Tournaments item: EXCLUDED (Phase 3 only)</li>
                </ul>
              </div>
            </section>
          </div>
        </main>

        {/* Global Bottom Navigation on Mobile */}
        <BottomNav currentPath="/dev/components" />
      </div>
    </div>
  );
}
