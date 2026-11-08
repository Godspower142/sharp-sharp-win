import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

export default function NotFound() {
  return (
    <AppShell currentPath="/404" pageTitle="Page Not Found">
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
        <span className="text-6xl font-black font-heading text-purple-900">404</span>
        <h1 className="text-2xl font-black font-heading text-purple-950">
          Page Not Found
        </h1>
        <p className="text-sm text-muted max-w-sm">
          This page could not be found. It may be inactive or unavailable.
        </p>
        <Link
          href="/games"
          className="min-h-[44px] px-6 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-purple-950 font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center"
        >
          Back to Games
        </Link>
      </div>
    </AppShell>
  );
}

