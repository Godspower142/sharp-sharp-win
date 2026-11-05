# Design.md — Sharp Sharp Wins

Style: **modern, simple, clean.** Purple + white + yellow, clean game artwork, generous spacing, rounded cards. Mobile-first (design at **360px**, scale up to tablet and desktop).

## 0. Reference images (style only)
Folder `docs/design-reference/` holds crops of the original concept art.
- `style-reference/` (home, games, leaderboard, profile, `style-sheet-4-screens.png`): **use for look and feel only**: colours, card shapes, spacing, icon style, sidebar styling.
- `phase-3-only/tournaments.png`: do not build until Phase 3.
- `do-not-build/wallet-DO-NOT-BUILD.png`: **never build.** No Wallet screen, balance, Deposit or Withdraw.

**Rule:** where an image disagrees with this document, this document wins. Ignore every number, name and amount in the images ("100+ Games", "500K+ Players", "David Oguns", "Gold Player", scores, prize pool). Ignore the **Wallet** item in every sidebar and the **Tournaments** item until Phase 3. Images are low resolution, so match the style, not the pixels.
Attach only the relevant screen image to each milestone prompt (e.g. `games.png` when building the Games page).

## 1. Tokens (`src/styles/tokens.css` + Tailwind theme)
| Token | Value | Use |
|---|---|---|
| purple-900 | #2A0F5C | headers, hero background |
| purple-700 | #5B21B6 | primary buttons, active nav |
| purple-500 | #7C3AED | accents, links |
| purple-100 | #EDE9FE | tinted surfaces |
| yellow-400 | #FACC15 | highlight, CTA on purple, stars/crown |
| yellow-600 | #CA8A04 | yellow text on white (contrast) |
| white | #FFFFFF | cards, page |
| ink | #1B1033 | body text |
| muted | #6B6485 | secondary text |
| success / danger | #16A34A / #DC2626 | states |

Radius: 16px cards, 12px buttons, 999px pills. Shadow: one soft shadow only (`0 4px 16px rgba(42,15,92,.10)`). Spacing scale: 4/8/12/16/24/32.
Type: **Poppins** 600/700 for headings (subset, `font-display: swap`), system-ui for body. Sizes: 12/14/16/20/24/32. Body never below 14px.
Never use yellow text on white for body copy. Yellow is for fills and highlights on purple.

## 2. Components
Button (primary purple, secondary outline, CTA yellow-on-purple), Card, **GameTile** (icon, name, category, FreePlayBadge, Play), **FreePlayBadge** ("3 free plays" / "1 free play left" / "Pass needed"), **PassStatusPill** (header: "Pass: 5h 12m left" or "Free"), PaywallSheet (bottom sheet), ResultCard, LeaderboardRow, BottomNav, Sidebar (desktop), Toast, Skeleton, EmptyState, OfflineBanner.
Every component has loading, empty, error states.

## 3. Navigation
- **Mobile:** bottom tabs: Home · Games · Leaderboard · Profile (Pass tab is PARKED for now)
- **Desktop:** left sidebar like the concept art, same four items. **No Wallet or Pass item for now.**
- Tournaments tab is hidden until Phase 3.

## 4. Screens
**Home:** hero "Play. Compete. Win." + "Play free" CTA; featured games row; "How it works" (3 steps: try free, ₦100 daily pass, climb the board); real stats only or none.
**Games:** search, category chips (Puzzle, Arcade, Cards, Trivia), grid of GameTiles with free-play counter.
**Game detail:** objective, round timer, scoring summary, trials left, Start, last result.
**Play:** full-screen, minimal chrome, pause/quit, big touch targets, no ads inside gameplay. Warn before start that quitting counts as a play (per spec).
**Result:** score, personal best, badge earned, "Play again" with free plays left, or paywall.
**Pass (replaces Wallet):** status, expiry date/time, "₦100 for 24 hours", buy button (calls contract), renewal choice (opt-in), receipts list. UI only; logic is PROTECTED.
**Leaderboard:** weekly/monthly/all-time tabs, your position pinned, verified-only note.
**Profile:** avatar, display name, personal bests, attempts per game, achievements, receipts link, settings.
**Auth:** email (phone OTP later), clear age line, privacy link.
**Admin:** games on/off, rules versions, flagged sessions, simple metrics. Desktop only.

## 5. Microcopy (use exactly)
- Before first game: "Try Sweet Match free. You have 3 plays available."
- After round: "You scored 850 points. Personal best: 920."
- One left: "1 free play remaining for this game."
- Trials done: "Your free plays are complete. Continue with a ₦100 daily pass."
- Pass active: "Your daily pass is active until [date and time]."
- Expired: "Your daily pass has expired. Your scores and achievements are saved."
- Leaderboard (Phase 3): "Weekly competition: 1 free official entry. Adults 18+ only."

## 6. Removed from the concept art (do not build)
Wallet screen and nav item, wallet balance, Deposit/Withdraw, Wallet Settings, "Payment Methods" as a wallet feature, ₦250,000 prize pool, "Join Now" on tournaments, "100+ Games", "500K+ Players", Gold Player rank, any fabricated player counts or balances.

## 7. Performance budgets (treat as tests)
Home first load JS ≤ 150 KB gzip. Each game bundle ≤ 300 KB gzip, lazy-loaded. Images WebP/SVG, game art as SVG or sprite sheets. LCP ≤ 2.5s on throttled "Slow 4G". Works offline-tolerant: clear error and retry, no lost sessions. Test on a low-end Android profile.

## 8. Behaviour and honesty rules
Price and exact expiry shown before any payment step. No countdown pressure tricks, no hidden renewal. Pass is opt-in renewal only. Show time remaining in header and Profile.
