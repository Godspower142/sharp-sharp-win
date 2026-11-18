'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AppShell } from '@/components/layout/AppShell';

type TournamentTab = 'live' | 'upcoming' | 'completed';

export default function TournamentsPage() {
  const [activeTab, setActiveTab] = useState<TournamentTab>('live');

  return (
    <AppShell currentPath="/tournaments">
      <div className="space-y-6 sm:space-y-8">
        {/* Header: Page Title */}
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-heading text-purple-950 tracking-tight">
            Tournaments
          </h1>
        </div>

        {/* Filter Tabs: Live Now, Upcoming, Completed */}
        <div
          role="tablist"
          aria-label="Tournament status"
          className="flex flex-wrap items-center gap-2 sm:gap-3"
        >
          <button
            role="tab"
            aria-selected={activeTab === 'live'}
            onClick={() => setActiveTab('live')}
            className={`px-6 sm:px-8 py-2.5 rounded-full font-bold text-sm sm:text-base transition-all ${
              activeTab === 'live'
                ? 'bg-gradient-to-r from-[#9333EA] to-[#7E22CE] text-white shadow-md shadow-purple-900/25'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Live Now
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            onClick={() => setActiveTab('upcoming')}
            className={`px-6 sm:px-8 py-2.5 rounded-full font-bold text-sm sm:text-base transition-all ${
              activeTab === 'upcoming'
                ? 'bg-gradient-to-r from-[#9333EA] to-[#7E22CE] text-white shadow-md shadow-purple-900/25'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Upcoming
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'completed'}
            onClick={() => setActiveTab('completed')}
            className={`px-6 sm:px-8 py-2.5 rounded-full font-bold text-sm sm:text-base transition-all ${
              activeTab === 'completed'
                ? 'bg-gradient-to-r from-[#9333EA] to-[#7E22CE] text-white shadow-md shadow-purple-900/25'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Completed
          </button>
        </div>

        {/* Tab Content: Live Now matches user reference mockup exactly */}
        {activeTab === 'live' && (
          <div className="space-y-6">
            {/* Featured Banner: Weekly Challenge */}
            <section
              aria-label="Weekly Challenge Tournament"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2B0A58] via-[#320470] to-[#5B0F9E] text-white p-6 sm:p-8 md:p-10 shadow-xl"
            >
              {/* Subtle ambient lighting */}
              <div
                className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-purple-500/25 blur-3xl pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute right-36 bottom-0 w-72 h-72 rounded-full bg-yellow-400/10 blur-3xl pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Left Content */}
                <div className="md:col-span-7 space-y-4 text-center md:text-left">
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-heading text-white tracking-tight leading-tight">
                    Weekly Challenge
                  </h2>
                  <p className="text-purple-200 text-sm sm:text-base font-medium max-w-md mx-auto md:mx-0 leading-relaxed">
                    Compete, climb the ranks and win big rewards!
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/games"
                      className="inline-flex items-center justify-center bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 active:scale-95 transition-all text-purple-950 font-black px-8 py-3 rounded-full text-sm sm:text-base shadow-lg hover:shadow-xl hover:scale-102"
                    >
                      Join Now
                    </Link>
                  </div>
                </div>

                {/* Right Content: 3D Trophy with Golden Laurel Wreath */}
                <div className="md:col-span-5 flex justify-center md:justify-end items-center">
                  <div className="relative w-56 sm:w-72 md:w-80 flex items-center justify-center">
                    <Image
                      src="/images/tournament-trophy.png"
                      alt="3D Gold Trophy with Star Emblem and Golden Laurel Wreath"
                      width={380}
                      height={260}
                      priority
                      className="w-full h-auto object-contain drop-shadow-[0_15px_30px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom Row: 3 Highlight / Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-2">
              {/* Card 1: Ends In */}
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-purple-100/60 flex items-center gap-4 transition-all hover:shadow-md">
                <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <svg
                    className="w-8 h-8 text-[#9333EA]"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="4"
                      y="6"
                      width="24"
                      height="22"
                      rx="5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    />
                    <path d="M4 12H28" stroke="currentColor" strokeWidth="2.2" />
                    <path
                      d="M10 3V7M22 3V7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="10" cy="17" r="1.5" fill="currentColor" />
                    <circle cx="16" cy="17" r="1.5" fill="currentColor" />
                    <circle cx="22" cy="17" r="1.5" fill="currentColor" />
                    <circle cx="10" cy="22" r="1.5" fill="currentColor" />
                    <circle cx="16" cy="22" r="1.5" fill="currentColor" />
                    <circle cx="22" cy="22" r="1.5" fill="currentColor" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-gray-500">Ends In</p>
                  <p className="text-xl sm:text-2xl font-black font-heading text-purple-950 tracking-tight">
                    2d 14h
                  </p>
                </div>
              </div>

              {/* Card 2: Live Leaderboard Ranks */}
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-purple-100/60 flex items-center gap-4 transition-all hover:shadow-md">
                <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <svg
                    className="w-8 h-8 text-[#9333EA]"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    {/* Center Leader Avatar */}
                    <circle cx="16" cy="11" r="4" fill="currentColor" />
                    <path
                      d="M8.5 25 C8.5 20, 12 18, 16 18 C20 18, 23.5 20, 23.5 25 Z"
                      fill="currentColor"
                    />
                    {/* Left Flanking Avatar */}
                    <circle cx="8.5" cy="13.5" r="3" fill="#A855F7" />
                    <path
                      d="M3 25 C3 21.2, 5.8 19.8, 8.5 19.8 C10 19.8, 11.4 20.3, 12.3 21 C11.3 22.2, 10.8 23.6, 10.8 25 Z"
                      fill="#A855F7"
                    />
                    {/* Right Flanking Avatar */}
                    <circle cx="23.5" cy="13.5" r="3" fill="#A855F7" />
                    <path
                      d="M29 25 C29 21.2, 26.2 19.8, 23.5 19.8 C22 19.8, 20.6 20.3, 19.7 21 C20.7 22.2, 21.2 23.6, 21.2 25 Z"
                      fill="#A855F7"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-gray-500">Ranking Mode</p>
                  <p className="text-xl sm:text-2xl font-black font-heading text-purple-950 tracking-tight">
                    Live Ranks
                  </p>
                </div>
              </div>

              {/* Card 3: Championship Trophy & Rewards */}
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-purple-100/60 flex items-center gap-4 transition-all hover:shadow-md">
                <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <svg
                    className="w-8 h-8 text-[#9333EA]"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    {/* Gift box base */}
                    <rect
                      x="5"
                      y="14"
                      width="22"
                      height="14"
                      rx="3"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    />
                    {/* Gift box lid */}
                    <rect
                      x="3.5"
                      y="10"
                      width="25"
                      height="4.5"
                      rx="1.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    />
                    {/* Vertical Ribbon */}
                    <path d="M16 10V28" stroke="currentColor" strokeWidth="2.2" />
                    {/* Bow on top */}
                    <path
                      d="M16 10 C13.5 5, 8.5 6, 10.5 9.5 C12 11, 15 10, 16 10 Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      fill="#C084FC"
                      fillOpacity="0.4"
                    />
                    <path
                      d="M16 10 C18.5 5, 23.5 6, 21.5 9.5 C20 11, 17 10, 16 10 Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      fill="#C084FC"
                      fillOpacity="0.4"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-gray-500">Reward</p>
                  <p className="text-xl sm:text-2xl font-black font-heading text-purple-950 tracking-tight">
                    Gold Cup
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming tab state */}
        {activeTab === 'upcoming' && (
          <div className="rounded-3xl border border-dashed border-purple-200 bg-purple-50/50 p-8 sm:p-12 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-purple-950 font-heading">
              Upcoming Tournaments
            </h3>
            <p className="text-sm text-muted max-w-sm mx-auto">
              New daily challenges and weekend championships schedule every Monday.
            </p>
          </div>
        )}

        {/* Completed tab state */}
        {activeTab === 'completed' && (
          <div className="rounded-3xl border border-dashed border-purple-200 bg-purple-50/50 p-8 sm:p-12 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-purple-950 font-heading">
              Past Winners & Results
            </h3>
            <p className="text-sm text-muted max-w-sm mx-auto">
              Previous tournament winners and rankings will be archived here.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
