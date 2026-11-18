import React from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { getGameById, getGames } from '@/lib/api';
import { FreePlayBadge } from '@/components/ui/FreePlayBadge';
import { GameCardVisual } from '@/components/games/GameCardVisual';
import { GameStage } from '@/components/games/GameStage';
import { GameLoadingScreen } from '@/components/games/GameLoadingScreen';

// Lazy-load all 12 games for maximum mobile performance & 60fps budget
const CardFlipGame = dynamic(
  () => import('@/components/games/card-flip/CardFlipGame').then((m) => m.CardFlipGame),
  { loading: () => <GameLoadingScreen gameName="Card Flip" gameCategory="Memory" /> }
);

const QuickQuizGame = dynamic(
  () => import('@/components/games/quick-quiz/QuickQuizGame').then((m) => m.QuickQuizGame),
  { loading: () => <GameLoadingScreen gameName="Quick Quiz" gameCategory="Trivia" /> }
);

const GemMatchGame = dynamic(
  () => import('@/components/games/gem-match/GemMatchGame').then((m) => m.GemMatchGame),
  { loading: () => <GameLoadingScreen gameName="Gem Match" gameCategory="Match-3" /> }
);

const TargetHitGame = dynamic(
  () => import('@/components/games/target-hit/TargetHitGame').then((m) => m.TargetHitGame),
  { loading: () => <GameLoadingScreen gameName="Target Hit" gameCategory="Arcade" /> }
);

const SpaceRunGame = dynamic(
  () => import('@/components/games/space-run/SpaceRunGame').then((m) => m.SpaceRunGame),
  { loading: () => <GameLoadingScreen gameName="Space Run" gameCategory="Runner" /> }
);

const SweetMatchGame = dynamic(
  () => import('@/components/games/sweet-match/SweetMatchGame').then((m) => m.SweetMatchGame),
  { loading: () => <GameLoadingScreen gameName="Sweet Match" gameCategory="Match-3" /> }
);

const FruitSmashGame = dynamic(
  () => import('@/components/games/fruit-smash/FruitSmashGame').then((m) => m.FruitSmashGame),
  { loading: () => <GameLoadingScreen gameName="Fruit Smash" gameCategory="Match-3" /> }
);

const BubbleShooterGame = dynamic(
  () => import('@/components/games/bubble-shooter/BubbleShooterGame').then((m) => m.BubbleShooterGame),
  { loading: () => <GameLoadingScreen gameName="Bubble Pop" gameCategory="Arcade" /> }
);

const PuzzleFitGame = dynamic(
  () => import('@/components/games/puzzle-fit/PuzzleFitGame').then((m) => m.PuzzleFitGame),
  { loading: () => <GameLoadingScreen gameName="Puzzle Fit" gameCategory="Jigsaw" /> }
);

const WordHuntGame = dynamic(
  () => import('@/components/games/word-hunt/WordHuntGame').then((m) => m.WordHuntGame),
  { loading: () => <GameLoadingScreen gameName="Word Hunt" gameCategory="Word Puzzle" /> }
);

const SpinAndWinGame = dynamic(
  () => import('@/components/games/spin-and-win/SpinAndWinGame').then((m) => m.SpinAndWinGame),
  { loading: () => <GameLoadingScreen gameName="Spin & Win" gameCategory="Chance" /> }
);

const LuckyDiceGame = dynamic(
  () => import('@/components/games/lucky-dice/LuckyDiceGame').then((m) => m.LuckyDiceGame),
  { loading: () => <GameLoadingScreen gameName="Lucky Dice" gameCategory="Chance" /> }
);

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

  // 1. Card Flip
  if (id === 'card-flip') {
    return (
      <AppShell currentPath="/games" pageTitle="Card Flip" immersive>
        <GameStage
          gameId="card-flip"
          gameTitle="Card Flip"
          gameCategory="Memory"
          isPlayMode
        >
          <CardFlipGame />
        </GameStage>
      </AppShell>
    );
  }

  // 2. Quick Quiz
  if (id === 'quick-quiz') {
    return (
      <AppShell currentPath="/games" pageTitle="Quick Quiz" immersive>
        <GameStage
          gameId="quick-quiz"
          gameTitle="Quick Quiz"
          gameCategory="Trivia"
          isPlayMode
        >
          <QuickQuizGame />
        </GameStage>
      </AppShell>
    );
  }

  // 3. Gem Match
  if (id === 'gem-match') {
    return (
      <AppShell currentPath="/games" pageTitle="Gem Match" immersive>
        <GameStage
          gameId="gem-match"
          gameTitle="Gem Match"
          gameCategory="Match-3"
          isPlayMode
        >
          <GemMatchGame />
        </GameStage>
      </AppShell>
    );
  }

  // 4. Target Hit
  if (id === 'target-hit') {
    return (
      <AppShell currentPath="/games" pageTitle="Target Hit" immersive>
        <TargetHitGame />
      </AppShell>
    );
  }

  // 5. Space Run
  if (id === 'space-run') {
    return (
      <AppShell currentPath="/games" pageTitle="Space Run" immersive>
        <GameStage
          gameId="space-run"
          gameTitle="Space Run"
          gameCategory="Runner"
          isPlayMode
          baseWidth={360}
        >
          <SpaceRunGame />
        </GameStage>
      </AppShell>
    );
  }

  // 6. Sweet Match
  if (id === 'sweet-match') {
    return (
      <AppShell currentPath="/games" pageTitle="Sweet Match" immersive>
        <GameStage
          gameId="sweet-match"
          gameTitle="Sweet Match"
          gameCategory="Match-3"
          isPlayMode
        >
          <SweetMatchGame />
        </GameStage>
      </AppShell>
    );
  }

  // 7. Fruit Smash
  if (id === 'fruit-smash') {
    return (
      <AppShell currentPath="/games" pageTitle="Fruit Smash" immersive>
        <GameStage
          gameId="fruit-smash"
          gameTitle="Fruit Smash"
          gameCategory="Match-3"
          isPlayMode
        >
          <FruitSmashGame />
        </GameStage>
      </AppShell>
    );
  }

  // 8. Bubble Pop / Bubble Shooter
  if (id === 'bubble-shooter' || id === 'bubble-pop') {
    return (
      <AppShell currentPath="/games" pageTitle="Bubble Pop" immersive>
        <GameStage
          gameId="bubble-shooter"
          gameTitle="Bubble Pop"
          gameCategory="Arcade"
          isPlayMode
        >
          <BubbleShooterGame />
        </GameStage>
      </AppShell>
    );
  }

  // 9. Puzzle Fit
  if (id === 'puzzle-fit') {
    return (
      <AppShell currentPath="/games" pageTitle="Puzzle Fit" immersive>
        <GameStage
          gameId="puzzle-fit"
          gameTitle="Puzzle Fit"
          gameCategory="Jigsaw"
          isPlayMode
          baseWidth={360}
        >
          <PuzzleFitGame />
        </GameStage>
      </AppShell>
    );
  }

  // 10. Word Hunt
  if (id === 'word-hunt') {
    return (
      <AppShell currentPath="/games" pageTitle="Word Hunt" immersive>
        <GameStage
          gameId="word-hunt"
          gameTitle="Word Hunt"
          gameCategory="Word Puzzle"
          isPlayMode
        >
          <WordHuntGame />
        </GameStage>
      </AppShell>
    );
  }

  // 11. Spin & Win
  if (id === 'spin-and-win') {
    return (
      <AppShell currentPath="/games" pageTitle="Spin & Win" immersive>
        <GameStage
          gameId="spin-and-win"
          gameTitle="Spin & Win"
          gameCategory="Chance"
          isPlayMode
        >
          <SpinAndWinGame />
        </GameStage>
      </AppShell>
    );
  }

  // 4. Target Hit
  if (id === 'target-hit') {
    return (
      <AppShell currentPath="/games" pageTitle="Target Hit" immersive>
        <TargetHitGame />
      </AppShell>
    );
  }

  // 12. Lucky Dice
  if (id === 'lucky-dice') {
    return (
      <AppShell currentPath="/games" pageTitle="Lucky Dice" immersive>
        <GameStage
          gameId="lucky-dice"
          gameTitle="Lucky Dice"
          gameCategory="Chance"
          isPlayMode
          className="bg-gradient-to-b from-[#1E0B40] via-[#2A0F5C] to-[#1E0B40]"
        >
          <LuckyDiceGame />
        </GameStage>
      </AppShell>
    );
  }

  return (
    <AppShell currentPath="/games" pageTitle={game.name}>
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/games"
          className="inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900 min-h-[44px]"
        >
          <span>← Back to all games</span>
        </Link>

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
      </div>
    </AppShell>
  );
}
