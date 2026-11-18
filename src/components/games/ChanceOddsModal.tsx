'use client';

import React, { useState } from 'react';
import {
  LUCKY_DICE_ODDS,
  LUCKY_DICE_CATEGORY_ODDS,
  ALL_36_DICE_COMBINATIONS,
} from '@engines/lucky-dice';
import {
  SPIN_AND_WIN_ODDS,
  WHEEL_SLICES_ODDS,
} from '@engines/spin-and-win';

interface ChanceOddsModalProps {
  isOpen: boolean;
  onClose: () => void;
  game: 'lucky-dice' | 'spin-and-win';
}

export function ChanceOddsModal({ isOpen, onClose, game }: ChanceOddsModalProps) {
  const [showAll36, setShowAll36] = useState(false);

  if (!isOpen) return null;

  const isLuckyDice = game === 'lucky-dice';
  const title = isLuckyDice ? 'Lucky Dice Odds & Fairness' : 'Spin & Win Odds & Fairness';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-purple-950 border-2 border-purple-700/80 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="p-4 border-b border-purple-800/60 flex items-center justify-between shrink-0 bg-purple-900/40">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-yellow-300">
              {isLuckyDice ? (
                <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="4" />
                  <circle cx="8" cy="8" r="1.5" fill="currentColor" />
                  <circle cx="16" cy="16" r="1.5" fill="currentColor" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                </svg>
              ) : (
                <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 3v18M3 12h18" />
                </svg>
              )}
            </div>
            <div>
              <h2 className="text-base font-black font-heading tracking-wide">{title}</h2>
              <span className="text-[10px] text-purple-300 font-mono block">
                {isLuckyDice ? LUCKY_DICE_ODDS.rulesVersion : SPIN_AND_WIN_ODDS.rulesVersion} • Pure Random PRNG
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-purple-800/80 hover:bg-purple-700 text-purple-200 hover:text-white flex items-center justify-center font-bold text-sm transition-colors"
            aria-label="Close odds panel"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs text-purple-200">
          {/* Mandatory Disclosures Panel */}
          <div className="bg-purple-900/40 border border-purple-700/50 rounded-2xl p-3 space-y-2">
            <span className="text-[10px] uppercase font-bold text-yellow-400 tracking-wider block">
              Fair Play & Transparency Disclosures:
            </span>
            <ul className="space-y-1.5 text-[11px] list-disc list-inside text-purple-100">
              <li>Results are random and independent of previous rolls or spins.</li>
              <li>Rewards are virtual, non-cash and non-redeemable.</li>
              <li>Points and badges never count for leaderboards, personal bests or championships.</li>
              <li>
                <strong>Daily limit: up to</strong>{' '}
                <span className="text-yellow-400 font-bold">
                  {isLuckyDice ? LUCKY_DICE_ODDS.dailyPlayLimit : SPIN_AND_WIN_ODDS.dailyPlayLimit} plays per day
                </span>.
              </li>
            </ul>
          </div>

          {/* Lucky Dice Odds Content */}
          {isLuckyDice ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs uppercase tracking-wider">
                  Outcomes & Probabilities (36 Combinations)
                </span>
                <button
                  type="button"
                  onClick={() => setShowAll36((prev) => !prev)}
                  className="text-[11px] font-bold text-yellow-400 hover:underline"
                >
                  {showAll36 ? '← View Category Summary' : 'View All 36 Combinations →'}
                </button>
              </div>

              {!showAll36 ? (
                /* Category Summary Table */
                <div className="rounded-xl border border-purple-800 overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-purple-900/80 text-[10px] text-purple-300 font-bold uppercase">
                      <tr>
                        <th className="p-2">Category</th>
                        <th className="p-2 text-center">Odds</th>
                        <th className="p-2 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-800/50 text-[11px]">
                      {LUCKY_DICE_CATEGORY_ODDS.map((cat) => (
                        <tr key={cat.category} className="hover:bg-purple-900/30">
                          <td className="p-2 font-medium text-white">
                            <div>{cat.name}</div>
                            <div className="text-[10px] text-purple-300">{cat.rewardDescription}</div>
                          </td>
                          <td className="p-2 text-center font-mono">
                            <span className="text-yellow-400 font-bold">{cat.fraction}</span>
                            <div className="text-[10px] text-purple-400">{(cat.probability * 100).toFixed(1)}%</div>
                          </td>
                          <td className="p-2 text-right font-black text-emerald-400 whitespace-nowrap">
                            {cat.minPoints}–{cat.maxPoints} pts
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                /* Full 36 Combinations Table */
                <div className="rounded-xl border border-purple-800 overflow-hidden max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-purple-900/80 text-[10px] text-purple-300 font-bold uppercase sticky top-0">
                      <tr>
                        <th className="p-2">Dice</th>
                        <th className="p-2 text-center">Sum</th>
                        <th className="p-2">Type</th>
                        <th className="p-2 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-800/50 text-[11px] font-mono">
                      {ALL_36_DICE_COMBINATIONS.map((c, i) => (
                        <tr key={i} className="hover:bg-purple-900/30">
                          <td className="p-2 text-white font-bold">
                            🎲 ({c.dice[0]}, {c.dice[1]})
                          </td>
                          <td className="p-2 text-center text-yellow-300">{c.sum}</td>
                          <td className="p-2 text-[10px]">
                            {c.isDouble ? (
                              <span className="text-amber-400 font-bold">Double</span>
                            ) : c.isLuckySum ? (
                              <span className="text-emerald-400 font-bold">Lucky</span>
                            ) : (
                              <span className="text-purple-400">Regular</span>
                            )}
                          </td>
                          <td className="p-2 text-right font-bold text-white">{c.virtualPoints} pts</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Statistical Expectations */}
              <div className="bg-purple-900/30 rounded-xl p-3 border border-purple-800/60 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-purple-400 block text-[10px]">Expected Points / Roll:</span>
                  <span className="font-bold text-white text-sm">
                    {LUCKY_DICE_ODDS.summary.expectedPointsPerRoll.toFixed(2)} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Expected Points / Play (3 Rolls):</span>
                  <span className="font-bold text-yellow-400 text-sm">
                    {LUCKY_DICE_ODDS.summary.expectedPointsPerPlay.toFixed(2)} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Points Range / Play:</span>
                  <span className="font-medium text-purple-200">
                    {LUCKY_DICE_ODDS.summary.minPointsPerPlay} to {LUCKY_DICE_ODDS.summary.maxPointsPerPlay} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Play Variance:</span>
                  <span className="font-medium text-purple-200">
                    σ = {LUCKY_DICE_ODDS.summary.stdDevPerPlay.toFixed(1)} pts
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Spin & Win Odds Content */
            <div className="space-y-3">
              <span className="font-bold text-white text-xs uppercase tracking-wider block">
                Wheel Segments & Rewards (8 Slices)
              </span>

              <div className="rounded-xl border border-purple-800 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-purple-900/80 text-[10px] text-purple-300 font-bold uppercase">
                    <tr>
                      <th className="p-2">Segment</th>
                      <th className="p-2 text-center">Odds</th>
                      <th className="p-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-800/50 text-[11px]">
                    {WHEEL_SLICES_ODDS.map((slice) => (
                      <tr key={slice.index} className="hover:bg-purple-900/30">
                        <td className="p-2 font-medium text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                          <span>{slice.badge} {slice.label}</span>
                        </td>
                        <td className="p-2 text-center font-mono text-yellow-400">
                          {slice.fraction} (12.5%)
                        </td>
                        <td className="p-2 text-right font-black text-emerald-400 whitespace-nowrap">
                          +{slice.virtualPoints} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Statistical Expectations */}
              <div className="bg-purple-900/30 rounded-xl p-3 border border-purple-800/60 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-purple-400 block text-[10px]">Expected Points / Spin:</span>
                  <span className="font-bold text-white text-sm">
                    {SPIN_AND_WIN_ODDS.summary.expectedPointsPerSpin.toFixed(2)} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Expected Points / Play (3 Spins):</span>
                  <span className="font-bold text-yellow-400 text-sm">
                    {SPIN_AND_WIN_ODDS.summary.expectedPointsPerPlay.toFixed(2)} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Points Range / Play:</span>
                  <span className="font-medium text-purple-200">
                    {SPIN_AND_WIN_ODDS.summary.minPointsPerPlay} to {SPIN_AND_WIN_ODDS.summary.maxPointsPerPlay} pts
                  </span>
                </div>
                <div>
                  <span className="text-purple-400 block text-[10px]">Play Variance:</span>
                  <span className="font-medium text-purple-200">
                    σ = {SPIN_AND_WIN_ODDS.summary.stdDevPerPlay.toFixed(1)} pts
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-purple-800/60 bg-purple-900/30 text-center">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-purple-800 hover:bg-purple-700 text-white font-bold text-xs transition-colors"
          >
            Understood & Close
          </button>
        </div>
      </div>
    </div>
  );
}
