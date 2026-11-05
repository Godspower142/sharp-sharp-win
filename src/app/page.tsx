export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-white text-ink">
      {/* Top Hero Section */}
      <section className="bg-purple-900 text-white px-6 py-12 flex flex-col items-center text-center">
        <div className="w-full max-w-md flex flex-col items-center">
          <span className="text-yellow-400 font-semibold text-sm tracking-wider uppercase mb-2">
            Sharp Sharp Wins
          </span>
          <h1 className="text-3xl font-bold tracking-tight mb-4">
            Play. Compete. Win.
          </h1>
          <p className="text-purple-100 text-base mb-8 max-w-xs">
            Casual games with instant skill challenges. 3 free plays per game.
          </p>
          <a
            href="/games"
            className="w-full max-w-xs bg-yellow-400 hover:bg-yellow-500 text-purple-900 font-bold py-3 px-6 rounded-btn text-center shadow-soft transition-colors"
          >
            Play free
          </a>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-10 max-w-md mx-auto w-full">
        <h2 className="text-xl font-bold text-purple-900 mb-6 text-center">
          How it works
        </h2>
        <div className="space-y-4">
          <div className="p-4 bg-purple-100/50 rounded-card border border-purple-100">
            <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">
              Step 1
            </span>
            <h3 className="font-bold text-ink mt-1">Try free</h3>
            <p className="text-sm text-muted mt-1">
              Every player gets 3 free plays on every game. No payment needed.
            </p>
          </div>
          <div className="p-4 bg-purple-100/50 rounded-card border border-purple-100">
            <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">
              Step 2
            </span>
            <h3 className="font-bold text-ink mt-1">Daily pass</h3>
            <p className="text-sm text-muted mt-1">
              Continue playing with a ₦100 daily pass for 24 hours of access.
            </p>
          </div>
          <div className="p-4 bg-purple-100/50 rounded-card border border-purple-100">
            <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">
              Step 3
            </span>
            <h3 className="font-bold text-ink mt-1">Climb the board</h3>
            <p className="text-sm text-muted mt-1">
              Track personal bests, earn badges, and compete on the leaderboard.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
