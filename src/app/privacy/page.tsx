import React from 'react';
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#13072E] text-white flex flex-col justify-between selection:bg-yellow-400 selection:text-purple-950">
      {/* Top Header - Outside Game Environment */}
      <header className="w-full max-w-4xl mx-auto px-6 py-6 flex items-center justify-between border-b border-purple-800/30">
        <Link href="/login" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-300 flex items-center justify-center shadow-lg shadow-yellow-500/20 group-hover:scale-105 transition-transform">
            <span className="text-xl">👑</span>
          </div>
          <span className="font-heading font-black text-2xl tracking-tight text-white group-hover:text-yellow-400 transition-colors">
            Blizz<span className="text-yellow-400">play</span>
          </span>
        </Link>
        <Link
          href="/login"
          className="px-4 py-2 rounded-xl bg-purple-900/80 hover:bg-purple-800 border border-purple-700/60 text-yellow-400 hover:text-yellow-300 font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2"
        >
          <span>←</span>
          <span>Back to Sign In</span>
        </Link>
      </header>

      {/* Main Privacy Notice Card */}
      <main className="w-full max-w-3xl mx-auto px-6 py-10 flex-1">
        <div className="bg-[#1C0D42]/90 border border-purple-600/40 rounded-3xl p-6 sm:p-10 shadow-2xl shadow-purple-950/80 backdrop-blur-md space-y-6 text-purple-100">
          <div>
            <span className="text-xs uppercase tracking-widest font-heading font-bold px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-300">
              Legal &amp; Privacy
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-black text-white mt-3">
              Privacy Notice &amp; Data Collection
            </h1>
            <p className="text-xs text-purple-300 mt-1">Last updated: November 2026</p>
          </div>

          <p className="text-sm leading-relaxed text-purple-200">
            Blizzplay values your privacy and is strictly engineered around data-minimisation principles.
            We collect only the bare minimum information required to authenticate your gameplay, prevent abuse,
            and maintain fair leaderboards.
          </p>

          <hr className="border-purple-700/50" />

          {/* Section 1 */}
          <section className="space-y-2">
            <h2 className="text-base font-heading font-bold text-yellow-400">1. Information We Collect</h2>
            <ul className="list-disc list-inside space-y-2 text-xs text-purple-200 leading-relaxed">
              <li>
                <strong className="text-white">Email Address:</strong> Used solely to deliver secure sign-in links. We never store or ask for passwords.
              </li>
              <li>
                <strong className="text-white">Display Name:</strong> A public nickname of your choice (3 to 20 characters) displayed on arcade leaderboards and score cards.
              </li>
              <li>
                <strong className="text-white">Gameplay Data:</strong> High scores, game completion timestamps, and tournament stats to verify arcade records.
              </li>
              <li>
                <strong className="text-white">Security &amp; Abuse Prevention:</strong> Cryptographic hashes of IP addresses and device hints used strictly for rate limiting and bot defense. Raw IP addresses, tokens, and secret keys are never stored.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-2 pt-2">
            <h2 className="text-base font-heading font-bold text-yellow-400">2. What We Never Collect</h2>
            <ul className="list-disc list-inside space-y-2 text-xs text-purple-200 leading-relaxed">
              <li>No banking or credit card details.</li>
              <li>No stored cash balances or payment credentials.</li>
              <li>No GPS or continuous location tracking.</li>
              <li>We never sell or rent your personal data to advertisers or third parties.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-2 pt-2">
            <h2 className="text-base font-heading font-bold text-yellow-400">3. Your Data Rights &amp; Deletion</h2>
            <p className="text-xs text-purple-200 leading-relaxed">
              You maintain complete ownership of your player account. You can change your display name or
              permanently erase your account and all associated game records at any time from your Account page.
              Account deletion completely cascades and removes all personal records from our database.
            </p>
          </section>

          <div className="pt-4 border-t border-purple-700/50 flex justify-center">
            <Link
              href="/login"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 hover:brightness-105 text-purple-950 font-heading font-black text-xs uppercase tracking-wider shadow-lg shadow-yellow-500/20 transition-all flex items-center gap-2"
            >
              <span>← Back to Sign In</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-4xl mx-auto px-6 py-6 text-center text-xs text-purple-400/60 border-t border-purple-800/30">
        &copy; {new Date().getFullYear()} Blizzplay. All rights reserved. Public privacy disclosure.
      </footer>
    </div>
  );
}
