'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { getFilteredGames } from '@/lib/api';
import { GameCardVisual } from '@/components/games/GameCardVisual';

const CATEGORIES = ['All', 'Cards', 'Trivia', 'Puzzle', 'Arcade', 'Chance'] as const;

export default function GamesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const games = getFilteredGames();

  const filteredGames =
    selectedCategory === 'All'
      ? games
      : games.filter((g) => g.category.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <AppShell currentPath="/games" pageTitle="Casual Games">
      <div className="space-y-6">
        {/* Header & Subtitle */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-black font-heading text-purple-900 tracking-tight">
            Casual Games
          </h1>
          <p className="text-sm text-muted mt-1">
            Pick any casual game to start. 3 free plays tracked per game on your account.
          </p>
        </div>

        {/* Category filter chips that really filter */}
        <div
          role="tablist"
          aria-label="Filter games by category"
          className="flex flex-wrap items-center gap-2 pb-1"
        >
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[44px] px-4 py-2 rounded-pill text-xs sm:text-sm font-bold transition-all ${
                  isSelected
                    ? 'bg-purple-700 text-white shadow-soft scale-102'
                    : 'bg-purple-100/60 text-purple-900 hover:bg-purple-100 border border-purple-200/50'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Games Grid */}
        {filteredGames.length === 0 ? (
          <div className="text-center py-12 bg-purple-50/50 rounded-2xl border border-purple-100">
            <p className="text-sm text-muted">No games found in category &quot;{selectedCategory}&quot;.</p>
            <button
              onClick={() => setSelectedCategory('All')}
              className="mt-3 text-xs font-bold text-purple-700 underline"
            >
              Show all games
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                className={`bg-gradient-to-b ${
                  game.cardGradient || 'from-purple-100 to-purple-200'
                } rounded-3xl p-5 sm:p-6 shadow-xs hover:shadow-soft transition-all hover:scale-102 flex flex-col items-center justify-between text-center border border-black/5 min-h-[250px] sm:min-h-[270px]`}
              >
                {/* 3D Game Icon Matching Reference */}
                <div className="w-full flex-1 flex items-center justify-center py-1">
                  <GameCardVisual game={game} />
                </div>

                {/* Game Title */}
                <div className="my-2.5 sm:my-3">
                  <h2 className="text-base sm:text-lg font-black font-heading text-purple-950 leading-tight">
                    {game.name}
                  </h2>
                </div>

                {/* White Rounded Play Button matching reference */}
                <div className="w-full flex justify-center pt-1">
                  <Link
                    href={`/games/${game.id}`}
                    className="min-h-[40px] px-8 py-2 rounded-full font-bold text-sm bg-white hover:bg-gray-50 text-purple-950 transition-all hover:scale-105 active:scale-95 shadow-sm border border-black/5 flex items-center justify-center"
                  >
                    Play
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

