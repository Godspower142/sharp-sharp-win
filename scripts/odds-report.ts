import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  LUCKY_DICE_ODDS,
  LUCKY_DICE_CATEGORY_ODDS,
  ALL_36_DICE_COMBINATIONS,
} from '../packages/engines/lucky-dice/config.ts';
import {
  SPIN_AND_WIN_ODDS,
  WHEEL_SLICES_ODDS,
} from '../packages/engines/spin-and-win/config.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export function generateOddsMarkdown(): string {
  const md: string[] = [];

  md.push('# Chance Games Odds & Fair Mathematical Models');
  md.push('');
  md.push('This document details the transparent, verifiable odds, probabilities, expected values, and reward distributions for all chance-based casual mini-games (**Lucky Dice** and **Spin & Win**) in Sharp Sharp Wins.');
  md.push('');
  md.push('> [!IMPORTANT]');
  md.push('> **Mandatory Disclosures:**');
  md.push('> 1. Results are random and independent of previous rolls or spins.');
  md.push('> 2. Rewards are virtual, non-cash and non-redeemable.');
  md.push('> 3. Points and badges never count for leaderboards, personal bests or championships.');
  md.push(`> 4. Daily limit: up to ${LUCKY_DICE_ODDS.dailyPlayLimit} plays per day.`);
  md.push('');
  md.push('---');
  md.push('');

  // ───────────────────────────────────────────────────────────────────────────
  // 1. LUCKY DICE
  // ───────────────────────────────────────────────────────────────────────────
  md.push('## 1. Lucky Dice');
  md.push('');
  md.push('- **Rules Version:** `' + LUCKY_DICE_ODDS.rulesVersion + '`');
  md.push('- **Rolls per Play:** ' + LUCKY_DICE_ODDS.totalRollsPerPlay);
  md.push('- **Configured Daily Play Limit:** ' + LUCKY_DICE_ODDS.dailyPlayLimit);
  md.push('- **Random Generator:** Deterministic 32-bit Mulberry32 PRNG with FNV-1a seeded hash.');
  md.push('- **Possible Combinations:** 36 equally likely outcomes ($6 \\times 6$).');
  md.push('');
  md.push('### Category Summary Table');
  md.push('');
  md.push('| Category | Combinations | Fraction | Decimal Probability | Reward Description | Virtual Points Range |');
  md.push('| :--- | :---: | :---: | :---: | :--- | :---: |');
  for (const cat of LUCKY_DICE_CATEGORY_ODDS) {
    const pct = (cat.probability * 100).toFixed(4) + '%';
    md.push(`| **${cat.name}** | ${cat.combinationCount} / 36 | ${cat.fraction} | ${cat.probability.toFixed(6)} (${pct}) | ${cat.rewardDescription} | ${cat.minPoints}–${cat.maxPoints} pts |`);
  }
  md.push('');
  md.push('### Complete 36 Two-Dice Combination Outcomes');
  md.push('');
  md.push('| Dice (D1, D2) | Sum | Classification | Probability | Virtual Points | Awarded Collectible Charm |');
  md.push('| :---: | :---: | :--- | :---: | :---: | :--- |');
  for (const c of ALL_36_DICE_COMBINATIONS) {
    const classLabel = c.isDouble
      ? '✨ Double'
      : c.isLuckySum
      ? '🍀 Lucky Sum'
      : 'Regular Roll';
    const charmLabel = c.charm ?? '—';
    md.push(`| (${c.dice[0]}, ${c.dice[1]}) | ${c.sum} | ${classLabel} | 1/36 (2.7778%) | ${c.virtualPoints} | ${charmLabel} |`);
  }
  md.push('');
  md.push('### Lucky Dice Mathematical Expectations');
  md.push('');
  md.push('- **Expected Virtual Points per Roll:** `' + LUCKY_DICE_ODDS.summary.expectedPointsPerRoll.toFixed(4) + '` virtual points ($313 / 9$)');
  md.push('- **Expected Virtual Points per Play (3 Rolls):** `' + LUCKY_DICE_ODDS.summary.expectedPointsPerPlay.toFixed(4) + '` virtual points ($313 / 3$)');
  md.push('- **Variance per Roll:** `' + LUCKY_DICE_ODDS.summary.variancePerRoll.toFixed(4) + '` (Std Dev $\\approx ' + LUCKY_DICE_ODDS.summary.stdDevPerRoll.toFixed(4) + '` pts)');
  md.push('- **Variance per Play (3 Rolls):** `' + LUCKY_DICE_ODDS.summary.variancePerPlay.toFixed(4) + '` (Std Dev $\\approx ' + LUCKY_DICE_ODDS.summary.stdDevPerPlay.toFixed(4) + '` pts)');
  md.push('- **Minimum Points per Roll / Play:** ' + LUCKY_DICE_ODDS.summary.minPointsPerRoll + ' pts / ' + LUCKY_DICE_ODDS.summary.minPointsPerPlay + ' pts');
  md.push('- **Maximum Points per Roll / Play:** ' + LUCKY_DICE_ODDS.summary.maxPointsPerRoll + ' pts / ' + LUCKY_DICE_ODDS.summary.maxPointsPerPlay + ' pts');
  md.push('');
  md.push('---');
  md.push('');

  // ───────────────────────────────────────────────────────────────────────────
  // 2. SPIN & WIN
  // ───────────────────────────────────────────────────────────────────────────
  md.push('## 2. Spin & Win');
  md.push('');
  md.push('- **Rules Version:** `' + SPIN_AND_WIN_ODDS.rulesVersion + '`');
  md.push('- **Spins per Play:** ' + SPIN_AND_WIN_ODDS.totalSpinsPerPlay);
  md.push('- **Configured Daily Play Limit:** ' + SPIN_AND_WIN_ODDS.dailyPlayLimit);
  md.push('- **Random Generator:** Deterministic 32-bit Mulberry32 PRNG with FNV-1a seeded hash.');
  md.push('- **Slice Count:** 8 equally-sized segments (45° each, $1/8 = 12.5\\%$ probability each).');
  md.push('');
  md.push('### Wheel Segments Probability & Reward Table');
  md.push('');
  md.push('| Index | Segment Label | Badge Collectible | Fraction | Decimal Probability | Awarded Virtual Points | Color |');
  md.push('| :---: | :--- | :---: | :---: | :---: | :---: | :---: |');
  for (const slice of WHEEL_SLICES_ODDS) {
    const pct = (slice.probability * 100).toFixed(2) + '%';
    md.push(`| ${slice.index} | **${slice.label}** | ${slice.badge} | ${slice.fraction} | ${slice.probability.toFixed(4)} (${pct}) | ${slice.virtualPoints} pts | \`${slice.color}\` |`);
  }
  md.push('');
  md.push('### Spin & Win Mathematical Expectations');
  md.push('');
  md.push('- **Expected Virtual Points per Spin:** `' + SPIN_AND_WIN_ODDS.summary.expectedPointsPerSpin.toFixed(4) + '` virtual points ($475 / 8$)');
  md.push('- **Expected Virtual Points per Play (3 Spins):** `' + SPIN_AND_WIN_ODDS.summary.expectedPointsPerPlay.toFixed(4) + '` virtual points ($1425 / 8$)');
  md.push('- **Variance per Spin:** `' + SPIN_AND_WIN_ODDS.summary.variancePerSpin.toFixed(4) + '` (Std Dev $\\approx ' + SPIN_AND_WIN_ODDS.summary.stdDevPerSpin.toFixed(4) + '` pts)');
  md.push('- **Variance per Play (3 Spins):** `' + SPIN_AND_WIN_ODDS.summary.variancePerPlay.toFixed(4) + '` (Std Dev $\\approx ' + SPIN_AND_WIN_ODDS.summary.stdDevPerPlay.toFixed(4) + '` pts)');
  md.push('- **Minimum Points per Spin / Play:** ' + SPIN_AND_WIN_ODDS.summary.minPointsPerSpin + ' pts / ' + SPIN_AND_WIN_ODDS.summary.minPointsPerPlay + ' pts');
  md.push('- **Maximum Points per Spin / Play:** ' + SPIN_AND_WIN_ODDS.summary.maxPointsPerSpin + ' pts / ' + SPIN_AND_WIN_ODDS.summary.maxPointsPerPlay + ' pts');
  md.push('');

  return md.join('\n');
}

export function printOddsReport(): void {
  console.log('================================================================================');
  console.log('              SHARP SHARP WINS — CHANCE GAMES FAIR ODDS REPORT                  ');
  console.log('================================================================================\n');

  console.log('─── 1. LUCKY DICE (Rules: ' + LUCKY_DICE_ODDS.rulesVersion + ') ────────────────────────');
  console.log('Total rolls per play: ' + LUCKY_DICE_ODDS.totalRollsPerPlay);
  console.log('Daily play limit: ' + LUCKY_DICE_ODDS.dailyPlayLimit);
  console.log('Mapped outcomes: 36 combinations\n');
  console.log('Category Overview:');
  for (const c of LUCKY_DICE_CATEGORY_ODDS) {
    console.log(
      `  • ${c.name.padEnd(28)} | ${c.fraction.padEnd(14)} | ${(c.probability * 100).toFixed(2).padStart(6)}% | ${c.rewardDescription}`
    );
  }
  console.log('\nExpected Values:');
  console.log(`  • Mean Points per Roll: ${LUCKY_DICE_ODDS.summary.expectedPointsPerRoll.toFixed(4)} pts`);
  console.log(`  • Mean Points per Play: ${LUCKY_DICE_ODDS.summary.expectedPointsPerPlay.toFixed(4)} pts`);
  console.log(`  • Variance per Roll:    ${LUCKY_DICE_ODDS.summary.variancePerRoll.toFixed(4)} (StdDev: ${LUCKY_DICE_ODDS.summary.stdDevPerRoll.toFixed(2)})`);
  console.log(`  • Range per Play:       ${LUCKY_DICE_ODDS.summary.minPointsPerPlay} to ${LUCKY_DICE_ODDS.summary.maxPointsPerPlay} pts\n`);

  console.log('─── 2. SPIN & WIN (Rules: ' + SPIN_AND_WIN_ODDS.rulesVersion + ') ────────────────────────');
  console.log('Total spins per play: ' + SPIN_AND_WIN_ODDS.totalSpinsPerPlay);
  console.log('Daily play limit: ' + SPIN_AND_WIN_ODDS.dailyPlayLimit);
  console.log('Wheel segments: 8 slices\n');
  console.log('Segment Breakdown:');
  for (const s of WHEEL_SLICES_ODDS) {
    console.log(
      `  • Slice ${s.index}: ${s.label.padEnd(14)} ${s.badge} | ${(s.probability * 100).toFixed(2).padStart(6)}% | ${String(s.virtualPoints).padStart(3)} pts | ${s.color}`
    );
  }
  console.log('\nExpected Values:');
  console.log(`  • Mean Points per Spin: ${SPIN_AND_WIN_ODDS.summary.expectedPointsPerSpin.toFixed(4)} pts`);
  console.log(`  • Mean Points per Play: ${SPIN_AND_WIN_ODDS.summary.expectedPointsPerPlay.toFixed(4)} pts`);
  console.log(`  • Variance per Spin:    ${SPIN_AND_WIN_ODDS.summary.variancePerSpin.toFixed(4)} (StdDev: ${SPIN_AND_WIN_ODDS.summary.stdDevPerSpin.toFixed(2)})`);
  console.log(`  • Range per Play:       ${SPIN_AND_WIN_ODDS.summary.minPointsPerPlay} to ${SPIN_AND_WIN_ODDS.summary.maxPointsPerPlay} pts\n`);
  console.log('================================================================================');
}

// Write markdown documentation
const mdContent = generateOddsMarkdown();
const docPath = path.join(rootDir, 'docs', 'CHANCE_GAMES_ODDS.md');
fs.writeFileSync(docPath, mdContent, 'utf8');

// Print report to terminal
printOddsReport();
console.log('Updated docs/CHANCE_GAMES_ODDS.md successfully.');
