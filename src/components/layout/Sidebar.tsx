'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from './BottomNav';

export interface SidebarProps {
  currentPath?: string;
  className?: string;
}

export function Sidebar({ currentPath, className = '' }: SidebarProps) {
  const actualPathname = usePathname();
  const activePath = currentPath || actualPathname;

  return (
    <aside
      role="navigation"
      aria-label="Desktop sidebar"
      className={`hidden md:flex flex-col w-64 h-screen sticky top-0 overflow-y-auto bg-purple-900 text-white p-6 border-r border-purple-950 shrink-0 select-none ${className}`}
    >
      {/* Logo block: Big glossy golden crown directly above stacked "Sharp Sharp" (white) + "Wins" (yellow) */}
      <div className="mb-8 text-center flex flex-col items-center">
        <Link href="/" className="group flex flex-col items-center transition-transform hover:scale-102">
          {/* Big Glossy SVG Crown */}
          <div className="flex items-center justify-center mb-1">
            <svg
              className="w-20 h-14 drop-shadow-lg"
              viewBox="0 0 80 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Crown Body with 5 points */}
              <path
                d="M10 43 L16 18 L30 29 L40 10 L50 29 L64 18 L70 43 Z"
                fill="url(#sidebar-crown-gold)"
                stroke="#B45309"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Crown Curved Rim Base */}
              <path
                d="M8 43 C8 43 24 47 40 47 C56 47 72 43 72 43 L70 51 C70 51 55 54 40 54 C25 54 10 51 10 51 Z"
                fill="url(#sidebar-crown-base)"
                stroke="#B45309"
                strokeWidth="1"
              />
              {/* Jewels on tips of points */}
              <circle cx="16" cy="17" r="4.2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
              <circle cx="40" cy="9" r="5.2" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
              <circle cx="64" cy="17" r="4.2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
              {/* Base Rim Jewels */}
              <circle cx="28" cy="48" r="2.5" fill="#FFFFFF" opacity="0.9" />
              <circle cx="40" cy="49" r="3" fill="#FFFFFF" opacity="0.9" />
              <circle cx="52" cy="48" r="2.5" fill="#FFFFFF" opacity="0.9" />
              <defs>
                <linearGradient id="sidebar-crown-gold" x1="10" y1="10" x2="70" y2="48" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FDE047" />
                  <stop offset="0.3" stopColor="#FACC15" />
                  <stop offset="0.7" stopColor="#EAB308" />
                  <stop offset="1" stopColor="#CA8A04" />
                </linearGradient>
                <linearGradient id="sidebar-crown-base" x1="10" y1="43" x2="70" y2="54" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#EAB308" />
                  <stop offset="0.5" stopColor="#FACC15" />
                  <stop offset="1" stopColor="#CA8A04" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Stacked Wordmark: Sharp Sharp (white) + Wins (yellow) - Big, Bold & Title Case */}
          <div className="text-center mt-1">
            <span className="block font-heading font-black text-2xl text-white tracking-tight leading-tight">
              Sharp Sharp
            </span>
            <span className="block font-heading font-black text-2xl text-yellow-400 tracking-tight leading-tight">
              Wins
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation menu: Home, Games, Leaderboard, Profile */}
      <nav className="flex-1 space-y-2" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? activePath === '/'
              : activePath.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3.5 px-5 min-h-[50px] rounded-pill font-semibold text-base transition-all ${isActive
                  ? 'bg-gradient-to-r from-[#9333EA] to-[#A855F7] text-white font-bold shadow-md shadow-purple-950/40'
                  : 'text-purple-100/80 hover:bg-purple-800/80 hover:text-white'
                }`}
            >
              <div
                className={`w-6 h-6 flex items-center justify-center shrink-0 transition-colors ${isActive ? 'text-white' : 'text-purple-200'
                  }`}
              >
                {item.icon(isActive)}
              </div>
              <span className="font-heading tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Honest footer note */}
      <div className="pt-6 border-t border-purple-800/60 text-center text-xs text-purple-200/70 space-y-1">
        <p className="font-semibold text-purple-100">3 free plays per game</p>
        <p className="text-[11px] leading-relaxed text-purple-300/80">
          ₦100 daily pass. Skill championship coming soon.
        </p>
      </div>
    </aside>
  );
}
