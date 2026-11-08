'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem {
  label: string;
  href: string;
  icon: (active: boolean) => React.ReactNode;
}

// Navigation items matching style reference (Wallet excluded per rule)
export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Home',
    href: '/',
    icon: (active) => (
      <svg
        className={`w-6 h-6 ${active ? 'text-white md:text-white' : 'text-purple-200'}`}
        fill="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
      </svg>
    ),
  },
  {
    label: 'Games',
    href: '/games',
    icon: (active) => (
      <svg
        className={`w-6 h-6 ${active ? 'text-white md:text-white' : 'text-purple-200'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <rect x="2" y="6" width="20" height="12" rx="6" />
        <path d="M6 12h4m-2-2v4" strokeLinecap="round" />
        <circle cx="15.5" cy="10.5" r="1" fill="currentColor" />
        <circle cx="17.5" cy="12.5" r="1" fill="currentColor" />
        <circle cx="15.5" cy="14.5" r="1" fill="currentColor" />
        <circle cx="13.5" cy="12.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: 'Tournaments',
    href: '/tournaments',
    icon: (active) => (
      <svg
        className={`w-6 h-6 ${active ? 'text-white md:text-white' : 'text-purple-200'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-6.75a1.125 1.125 0 01-1.125 1.125v3.375m9 0h-9m12-12.75h2.25a2.25 2.25 0 012.25 2.25v.75a4.5 4.5 0 01-4.5 4.5h-.75m-9-7.5H4.5A2.25 2.25 0 002.25 8.25v.75a4.5 4.5 0 004.5 4.5h.75m10.5-7.5v6a5.25 5.25 0 01-10.5 0v-6h10.5z"
        />
      </svg>
    ),
  },
  {
    label: 'Leaderboard',
    href: '/leaderboard',
    icon: (active) => (
      <svg
        className={`w-6 h-6 ${active ? 'text-white md:text-white' : 'text-purple-200'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 20h16M7 20v-7a1 1 0 011-1h2a1 1 0 011 1v7M13 20V5a1 1 0 011-1h2a1 1 0 011 1v15"
        />
      </svg>
    ),
  },
  {
    label: 'Profile',
    href: '/profile',
    icon: (active) => (
      <svg
        className={`w-6 h-6 ${active ? 'text-white md:text-white' : 'text-purple-200'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
        />
      </svg>
    ),
  },
];

export interface BottomNavProps {
  currentPath?: string;
  className?: string;
}

export function BottomNav({ currentPath, className = '' }: BottomNavProps) {
  const actualPathname = usePathname();
  const activePath = currentPath || actualPathname;

  return (
    <nav
      role="navigation"
      aria-label="Mobile navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-purple-100 shadow-soft safe-area-bottom ${className}`}
    >
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? activePath === '/'
              : activePath.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-h-[44px] min-w-[44px] flex-1 py-1 transition-colors ${
                isActive
                  ? 'text-purple-700 font-bold'
                  : 'text-muted hover:text-ink font-medium'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={`relative mb-0.5 transition-transform ${
                  isActive ? 'scale-110 text-purple-700' : 'text-muted'
                }`}
              >
                {/* On mobile bottom nav, active icon is purple-700 */}
                <div className={isActive ? '[&_svg]:text-purple-700' : ''}>
                  {item.icon(isActive)}
                </div>
              </div>
              <span className="text-[11px] leading-tight tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
