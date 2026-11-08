import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AppShell } from '@/components/layout/AppShell';

export default function HomePage() {
  return (
    <AppShell currentPath="/" noCardWrapper>
      <div className="space-y-8">
        {/* Unified Purple Gradient Panel covering everything down with a rich gradient towards the end */}
        <section
          aria-label="Welcome banner"
          className="relative overflow-hidden rounded-2xl md:rounded-3xl bg-gradient-to-b from-[#3B1578] via-[#2A0F5C] to-[#120326] text-white p-6 sm:p-8 md:p-10 shadow-soft"
        >
          {/* Subtle decorative glowing background circles */}
          <div
            className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-purple-600/20 blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute right-28 top-32 w-64 h-64 rounded-full bg-yellow-400/15 blur-2xl pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute left-1/3 -bottom-20 w-80 h-80 rounded-full bg-purple-800/30 blur-3xl pointer-events-none"
            aria-hidden="true"
          />

          {/* Top Row: Hero Content & 3D Controller Illustration */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center pb-8 sm:pb-12">
            {/* Left Content */}
            <div className="md:col-span-7 space-y-4 text-center md:text-left">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-heading tracking-tight text-white leading-tight">
                Play Games & <span className="text-yellow-400 block mt-1">Win Rewards</span>
              </h1>
              <p className="text-purple-100 text-sm sm:text-base leading-relaxed max-w-md mx-auto md:mx-0">
                Fun games, exciting challenges and daily tournaments.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
                <Link
                  href="/games"
                  className="w-full sm:w-auto min-h-[46px] px-7 py-3 bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-black rounded-pill text-sm transition-all shadow-soft flex items-center justify-center gap-2.5 transform active:scale-98"
                >
                  <svg className="w-5 h-5 fill-current text-purple-950" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm3-3c-.83 0-1.5-.67-1.5-1.5S17.67 9 18.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
                  </svg>
                  <span>Play Now</span>
                </Link>

                <a
                  href="#how-it-works"
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 bg-white hover:bg-purple-50 text-purple-950 font-bold rounded-pill text-sm transition-colors shadow-soft flex items-center justify-center gap-2.5"
                >
                  <div className="w-5 h-5 rounded-full bg-purple-700 flex items-center justify-center text-white shrink-0">
                    <svg className="w-3 h-3 fill-current ml-0.5" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                  <span>How It Works</span>
                </a>
              </div>

              {/* Carousel indicator dots: pill + 3 dots */}
              <div className="pt-3 flex items-center justify-center md:justify-start gap-1.5" aria-hidden="true">
                <span className="w-6 h-1.5 rounded-full bg-white" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
              </div>
            </div>

            {/* Right: 3D Controller Illustration with Gold Crown and Glowing Energy Trails */}
            <div className="md:col-span-5 flex justify-center items-center">
              <div className="relative w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 flex items-center justify-center">
                <Image
                  src="/images/hero-controller.png"
                  alt="3D Game Controller with Gold Crown and Energy Trails"
                  width={440}
                  height={500}
                  priority
                  className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-105"
                />
              </div>
            </div>
          </div>

          {/* Bottom Row: White Feature Highlights Card Nested Directly Inside the Purple Gradient Panel */}
          <div
            aria-label="Platform highlights"
            className="relative z-10 bg-white rounded-2xl md:rounded-3xl shadow-xl border border-white/20 p-5 sm:p-8 text-ink"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200/80">
              {/* Card 1: 100+ Games */}
              <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center">
                <div className="h-14 w-14 sm:h-16 sm:w-16 flex items-center justify-center mb-3">
                  <svg className="w-14 h-14 sm:w-16 sm:h-16" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path
                      d="M12 13C19 12 29 12 36 13C42 13.8 45 18 44 26C43 33.5 38 36 34 31L30.5 25.5C27 23.5 21 23.5 17.5 25.5L14 31C10 36 5 33.5 4 26C3 18 6 13.8 12 13Z"
                      fill="#6D28D9"
                    />
                    <rect x="13" y="18.5" width="4.5" height="11" rx="1.2" fill="white" />
                    <rect x="9.75" y="21.75" width="11" height="4.5" rx="1.2" fill="white" />
                    <circle cx="34" cy="19" r="1.8" fill="white" />
                    <circle cx="38" cy="23.5" r="1.8" fill="white" />
                    <circle cx="34" cy="28" r="1.8" fill="white" />
                    <circle cx="30" cy="23.5" r="1.8" fill="white" />
                  </svg>
                </div>
                <div className="font-heading font-black text-ink text-2xl sm:text-3xl leading-none tracking-tight">100+</div>
                <div className="font-heading font-bold text-ink text-sm sm:text-base mt-1.5">Games</div>
              </div>

              {/* Card 2: Daily Tournaments */}
              <Link
                href="/tournaments"
                className="p-4 sm:p-6 text-center flex flex-col items-center justify-center hover:bg-purple-50/50 transition-colors rounded-xl group"
              >
                <div className="h-14 w-14 sm:h-16 sm:w-16 flex items-center justify-center mb-3 transition-transform group-hover:scale-105">
                  <svg className="w-14 h-14 sm:w-16 sm:h-16" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path
                      d="M14 15H9C6.5 15 4.5 17 4.5 19.5C4.5 24 8 26.5 13 26.5V23.5C9.5 23.5 8 22 8 19.8C8 18.5 8.6 18 9 18H14V15Z"
                      fill="#F59E0B"
                    />
                    <path
                      d="M34 15H39C41.5 15 43.5 17 43.5 19.5C43.5 24 40 26.5 35 26.5V23.5C38.5 23.5 40 22 40 19.8C40 18.5 39.4 18 39 18H34V15Z"
                      fill="#F59E0B"
                    />
                    <path
                      d="M12 13H36V21C36 28 30.5 31.5 24 31.5C17.5 31.5 12 28 12 21V13Z"
                      fill="#F59E0B"
                    />
                    <path
                      d="M19.5 17L24 22.5L28.5 17H25.8L24 19.5L22.2 17H19.5Z"
                      fill="white"
                      opacity="0.9"
                    />
                    <rect x="21.5" y="31.5" width="5" height="5" fill="#D97706" />
                    <path
                      d="M15 36.5H33L35.5 41H12.5L15 36.5Z"
                      fill="#F59E0B"
                    />
                    <rect x="12" y="41" width="24" height="2.5" rx="1.2" fill="#D97706" />
                  </svg>
                </div>
                <div className="font-heading font-black text-ink text-2xl sm:text-3xl leading-none tracking-tight">Daily</div>
                <div className="font-heading font-bold text-ink text-sm sm:text-base mt-1.5 group-hover:text-purple-700 transition-colors">Tournaments</div>
              </Link>

              {/* Card 3: 500K+ Players */}
              <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center pt-5 md:pt-6">
                <div className="h-14 w-14 sm:h-16 sm:w-16 flex items-center justify-center mb-3">
                  <svg className="w-14 h-14 sm:w-16 sm:h-16" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <circle cx="15.5" cy="18" r="4.8" fill="#F59E0B" opacity="0.9" />
                    <path
                      d="M8.5 32C8.5 27 12 24.5 15.5 24.5C17.5 24.5 19.2 25.2 20.6 26.5C18.6 28 17.2 30.5 17 33H9.5C8.9 33 8.5 32.6 8.5 32Z"
                      fill="#F59E0B"
                      opacity="0.9"
                    />
                    <circle cx="32.5" cy="18" r="4.8" fill="#F59E0B" opacity="0.9" />
                    <path
                      d="M39.5 32C39.5 27 36 24.5 32.5 24.5C30.5 24.5 28.8 25.2 27.4 26.5C29.4 28 30.8 30.5 31 33H38.5C39.1 33 39.5 32.6 39.5 32Z"
                      fill="#F59E0B"
                      opacity="0.9"
                    />
                    <circle cx="24" cy="16" r="6" fill="#F59E0B" />
                    <path
                      d="M14.5 33C14.5 27 18.5 24 24 24C29.5 24 33.5 27 33.5 33C33.5 33.6 33.1 34 32.5 34H15.5C14.9 34 14.5 33.6 14.5 33Z"
                      fill="#F59E0B"
                    />
                  </svg>
                </div>
                <div className="font-heading font-black text-ink text-2xl sm:text-3xl leading-none tracking-tight">500K+</div>
                <div className="font-heading font-bold text-ink text-sm sm:text-base mt-1.5">Players</div>
              </div>

              {/* Card 4: Safe & Secure */}
              <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center pt-5 md:pt-6">
                <div className="h-14 w-14 sm:h-16 sm:w-16 flex items-center justify-center mb-3">
                  <svg className="w-14 h-14 sm:w-16 sm:h-16" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path
                      d="M24 9C31 9 37.5 11.5 37.5 11.5V24C37.5 33 30 38.8 24 40.5C18 38.8 10.5 33 10.5 24V11.5C10.5 11.5 17 9 24 9Z"
                      fill="#F59E0B"
                    />
                    <path
                      d="M19.5 24.5L23 28L29.5 20.5"
                      stroke="white"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="font-heading font-black text-ink text-2xl sm:text-3xl leading-none tracking-tight">Safe &</div>
                <div className="font-heading font-bold text-ink text-sm sm:text-base mt-1.5">Secure</div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works anchor section */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="rounded-2xl md:rounded-3xl bg-white border border-purple-100/70 p-6 sm:p-8 space-y-6 shadow-sm"
        >
          <div className="text-center max-w-md mx-auto">
            <span className="text-xs font-bold text-purple-700 uppercase tracking-widest">
              Simple & Transparent
            </span>
            <h2 id="how-heading" className="text-xl sm:text-2xl font-black font-heading text-purple-900 mt-1">
              How Sharp Sharp Wins Works
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-purple-50/50 rounded-card border border-purple-100/60 shadow-2xs">
              <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center mb-2.5">
                1
              </div>
              <h3 className="font-bold text-sm text-ink">Try Free</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Receive 3 free trial plays per game. Test your skills with no initial payment.
              </p>
            </div>

            <div className="p-4 bg-purple-50/50 rounded-card border border-purple-100/60 shadow-2xs">
              <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center mb-2.5">
                2
              </div>
              <h3 className="font-bold text-sm text-ink">Daily Pass</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Continue playing with a ₦100 daily pass for a full 24 hours. No pay-to-win boosts.
              </p>
            </div>

            <div className="p-4 bg-purple-50/50 rounded-card border border-purple-100/60 shadow-2xs">
              <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center mb-2.5">
                3
              </div>
              <h3 className="font-bold text-sm text-ink">Climb the Board</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Earn achievement badges, record personal bests, and prepare for free weekly skill competitions.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
