import React from 'react';
import Link from 'next/link';

export interface TopBarProps {
  title?: string;
  onSearchClick?: () => void;
}

export function TopBar({ title }: TopBarProps) {
  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-3.5 bg-transparent shrink-0">
      {/* Mobile brand / Page Title */}
      <div className="flex items-center gap-3">
        <Link href="/" className="md:hidden flex items-center gap-2">
          {/* Small Crown SVG */}
          <div className="w-8 h-8 rounded-full bg-purple-900 flex items-center justify-center text-yellow-400">
            <svg
              className="w-4 h-4 fill-current text-yellow-400"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
            </svg>
          </div>
          <span className="font-heading font-black text-purple-900 text-base tracking-tight">
            Sharp Sharp <span className="text-yellow-600">Wins</span>
          </span>
        </Link>
        {title && (
          <p className="hidden md:block font-heading font-bold text-xl text-purple-900">
            {title}
          </p>
        )}
      </div>

      {/* Right utility items: Search, Notifications, Avatar */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Search button / bar */}
        <div className="relative">
          <div className="hidden sm:flex items-center bg-white rounded-pill border border-purple-100 shadow-xs px-3 py-1.5 w-48 lg:w-64">
            <svg
              className="w-4 h-4 text-muted mr-2 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search casual games..."
              className="bg-transparent text-xs text-ink placeholder-muted focus:outline-hidden w-full"
              readOnly
            />
          </div>
          <button
            className="sm:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white text-purple-900 shadow-xs border border-purple-100"
            aria-label="Search games"
          >
            <svg
              className="w-5 h-5 text-purple-900"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </button>
        </div>

        {/* Bell / Notifications */}
        <button
          className="min-h-[44px] min-w-[44px] flex items-center justify-center relative rounded-full bg-white text-purple-900 shadow-xs border border-purple-100 hover:bg-purple-50 transition-colors"
          aria-label="Notifications"
        >
          <svg
            className="w-5 h-5 text-purple-900"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
          {/* Notification indicator dot */}
          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-red-500 border border-white" />
        </button>

        {/* Round Avatar */}
        <Link
          href="/profile"
          className="min-h-[44px] flex items-center gap-2 pl-1 rounded-full hover:opacity-90 transition-opacity"
          aria-label="View profile"
        >
          <div className="w-10 h-10 rounded-full bg-purple-900 text-yellow-400 border-2 border-white shadow-soft flex items-center justify-center font-bold text-sm">
            DO
          </div>
        </Link>
      </div>
    </header>
  );
}

