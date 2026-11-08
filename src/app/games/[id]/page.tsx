import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { getGameById, getGames } from '@/lib/api';
import { FreePlayBadge } from '@/components/ui/FreePlayBadge';
import { GameCardVisual } from '@/components/games/GameCardVisual';
import { CardFlipGame } from '@/components/games/card-flip/CardFlipGame';
import { QuickQuizGame } from '@/components/games/quick-quiz/QuickQuizGame';
import { GemMatchGame } from '@/components/games/gem-match/GemMatchGame';
import { TargetHitGame } from '@/components/games/target-hit/TargetHitGame';
import { SpaceRunGame } from '@/components/games/space-run/SpaceRunGame';
import { SweetMatchGame } from '@/components/games/sweet-match/SweetMatchGame';
import { FruitSmashGame } from '@/components/games/fruit-smash/FruitSmashGame';
import { BubbleShooterGame } from '@/components/games/bubble-shooter/BubbleShooterGame';
import { PuzzleFitGame } from '@/components/games/puzzle-fit/PuzzleFitGame';
import { WordHuntGame } from '@/components/games/word-hunt/WordHuntGame';
import { SpinAndWinGame } from '@/components/games/spin-and-win/SpinAndWinGame';
import { LuckyDiceGame } from '@/components/games/lucky-dice/LuckyDiceGame';

export async function generateStaticParams() {
  const games = await getGames();
  return games.map((game) => ({
    id: game.id,
  }));
}

interface GameDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { id } = await params;
  const game = await getGameById(id);

  if (!game) {
    notFound();
  }

  // If this is Card Flip, render the fully playable Card Flip Game!
  if (id === 'card-flip') {
    return (
      <AppShell currentPath="/games" pageTitle="Card Flip">
        <div className="py-2">
          <CardFlipGame />
        </div>
      </AppShell>
    );
  }

  // If this is Quick Quiz, render the fully playable Quick Quiz Game!
  if (id === 'quick-quiz') {
    return (
      <AppShell currentPath="/games" pageTitle="Quick Quiz">
        <div className="py-2">
          <QuickQuizGame />
        </div>
      </AppShell>
    );
  }

  // If this is Gem Match, render the fully playable Gem Match Game!
  if (id === 'gem-match') {
    return (
      <AppShell currentPath="/games" pageTitle="Gem Match">
        <div className="py-2">
          <GemMatchGame />
        </div>
      </AppShell>
    );
  }

  // If this is Target Hit, render the fully playable Target Hit Game!
  if (id === 'target-hit') {
    return (
      <AppShell currentPath="/games" pageTitle="Target Hit">
        <div className="py-2">
          <TargetHitGame />
        </div>
      </AppShell>
    );
  }

  // If this is Space Run, render the fully playable Space Run Game!
  if (id === 'space-run') {
    return (
      <AppShell currentPath="/games" pageTitle="Space Run">
        <div className="py-2">
          <SpaceRunGame />
        </div>
      </AppShell>
    );
  }

  // If this is Sweet Match, render the fully playable Sweet Match Game!
  if (id === 'sweet-match') {
    return (
      <AppShell currentPath="/games" pageTitle="Sweet Match">
        <div className="py-2">
          <SweetMatchGame />
        </div>
      </AppShell>
    );
  }

  // If this is Fruit Smash, render the fully playable Fruit Smash Game!
  if (id === 'fruit-smash') {
    return (
      <AppShell currentPath="/games" pageTitle="Fruit Smash">
        <div className="py-2">
          <FruitSmashGame />
        </div>
      </AppShell>
    );
  }

  // If this is Bubble Pop / Bubble Shooter, render the fully playable Bubble Shooter Game!
  if (id === 'bubble-shooter' || id === 'bubble-pop') {
    return (
      <AppShell currentPath="/games" pageTitle="Bubble Pop">
        <div className="py-2">
          <BubbleShooterGame />
        </div>
      </AppShell>
    );
  }

  // If this is Puzzle Fit, render the fully playable Puzzle Fit Game!
  if (id === 'puzzle-fit') {
    return (
      <AppShell currentPath="/games" pageTitle="Puzzle Fit">
        <div className="py-2">
          <PuzzleFitGame />
        </div>
      </AppShell>
    );
  }

  // If this is Word Hunt, render the fully playable Word Hunt Game!
  if (id === 'word-hunt') {
    return (
      <AppShell currentPath="/games" pageTitle="Word Hunt">
        <div className="py-2">
          <WordHuntGame />
        </div>
      </AppShell>
    );
  }

  // If this is Spin & Win, render the Spin & Win Game (behind chance flag)
  if (id === 'spin-and-win') {
    return (
      <AppShell currentPath="/games" pageTitle="Spin & Win">
        <div className="py-2">
          <SpinAndWinGame />
        </div>
      </AppShell>
    );
  }

  // If this is Lucky Dice, render the Lucky Dice Game (behind chance flag)
  if (id === 'lucky-dice') {
    return (
      <AppShell currentPath="/games" pageTitle="Lucky Dice">
        <div className="py-2">
          <LuckyDiceGame />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell currentPath="/games" pageTitle={game.name}>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Back navigation */}
        <Link
          href="/games"
          className="inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900 min-h-[44px]"
        >
          <span>← Back to all games</span>
        </Link>

        {/* Game Title & Header */}
        <div className="bg-purple-100/50 rounded-2xl p-6 border border-purple-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center p-1.5 shadow-xs border border-white overflow-hidden"
              style={{ backgroundColor: game.iconBgColor }}
            >
              <GameCardVisual game={game} className="w-12 h-12" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
                {game.category}
              </span>
              <h1 className="text-2xl font-black font-heading text-purple-900 mt-0.5">
                {game.name}
              </h1>
            </div>
          </div>

          <FreePlayBadge trialsRemaining={game.trialsRemaining} />
        </div>

        {/* Objective & Rules Card */}
        <div className="bg-white rounded-2xl border border-purple-100/70 p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-purple-900 uppercase tracking-wide">
              Objective
            </h2>
            <p className="text-sm text-ink mt-1 leading-relaxed">
              {game.objective}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-purple-100/60">
            <div>
              <span className="text-xs font-semibold text-muted block">Round Duration</span>
              <span className="text-lg font-bold text-ink">
                {game.roundTimerSeconds} seconds
              </span>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted block">Free Plays Left</span>
              <span className="text-lg font-bold text-purple-900">
                {game.trialsRemaining} of 3
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-purple-100/60">
            <h3 className="text-xs font-bold text-purple-900 uppercase tracking-wide">
              Scoring Summary
            </h3>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {game.scoringSummary}
            </p>
          </div>
        </div>

        {/* Actions for games currently in development */}
        <div className="space-y-3 pt-2">
          <div className="bg-purple-50 rounded-2xl p-4 text-center border border-purple-100">
            <span className="text-xs uppercase font-bold text-purple-700 block">
              In Development
            </span>
            <p className="text-xs text-muted mt-1">
              {game.name} is scheduled for rollout in Milestone 3. Try our playable demos below!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/games/quick-quiz"
              className="w-full min-h-[48px] bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-black rounded-pill text-sm transition-transform active:scale-95 shadow-soft flex items-center justify-center text-center"
            >
              Play Quick Quiz (Demo)
            </Link>
            <Link
              href="/games/card-flip"
              className="w-full min-h-[48px] bg-purple-900 hover:bg-purple-950 text-white font-bold rounded-pill text-sm transition-transform active:scale-95 shadow-soft flex items-center justify-center text-center"
            >
              Play Card Flip (Demo)
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
