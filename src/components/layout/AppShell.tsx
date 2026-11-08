'use client';

import React from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { TopBar } from './TopBar';
import { OfflineBanner } from '../ui/OfflineBanner';

export interface AppShellProps {
  children: React.ReactNode;
  currentPath?: string;
  pageTitle?: string;
  showOfflineBanner?: boolean;
  noCardWrapper?: boolean;
}

export function AppShell({
  children,
  currentPath,
  pageTitle,
  showOfflineBanner = true,
  noCardWrapper = false,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-[#F5F2FB] text-ink font-sans">
      {/* Desktop left sidebar */}
      <Sidebar currentPath={currentPath} />

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {showOfflineBanner && <OfflineBanner />}

        {/* Global Top Bar (search, bell, avatar) */}
        <TopBar title={pageTitle} />

        {/* Main Content Area */}
        <div className="flex-1 px-3 sm:px-6 md:px-8 pb-20 md:pb-8 flex flex-col">
          {noCardWrapper ? (
            children
          ) : (
            <div className="flex-1 bg-white rounded-2xl md:rounded-3xl shadow-sm border border-purple-100/70 p-4 sm:p-6 md:p-8">
              {children}
            </div>
          )}
        </div>

        {/* Mobile bottom navigation */}
        <BottomNav currentPath={currentPath} />
      </div>
    </div>
  );
}
