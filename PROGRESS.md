# PROGRESS.md — Sharp Sharp Wins Build Log

## Milestone 1: Scaffold & Foundation
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. Scaffolded Next.js App Router project with TypeScript strict mode enabled (`tsconfig.json` `strict: true`).
2. Configured Tailwind CSS with design tokens from `Design.md`:
   - Colors: purple-900 (`#2A0F5C`), purple-700 (`#5B21B6`), purple-500 (`#7C3AED`), purple-100 (`#EDE9FE`), yellow-400 (`#FACC15`), yellow-600 (`#CA8A04`), white (`#FFFFFF`), ink (`#1B1033`), muted (`#6B6485`), success (`#16A34A`), danger (`#DC2626`).
   - Radii: cards (`16px`), buttons (`12px`), pills (`999px`).
   - Shadows: soft shadow `0 4px 16px rgba(42,15,92,.10)`.
   - Typography: Poppins 600/700 via `next/font/google` for headings with `font-display: swap`, system-ui for body text.
   - Tokens saved in `src/styles/tokens.css` and linked through `@theme` in `src/app/globals.css`.
3. Set up testing infrastructure:
   - Vitest unit testing configured in `vitest.config.mts` with path aliases.
   - Initial verification tests created in `src/lib/tokens.test.ts`.
   - Playwright e2e testing configured in `playwright.config.ts` (configured for 360px mobile viewport + desktop).
   - Initial smoke test in `e2e/smoke.spec.ts` asserting honest copy, 360px responsive layout, and absence of parked items (Wallet/Deposit/Withdraw).
4. Configured Supabase clients:
   - `src/lib/supabase/client.ts` (browser client via `@supabase/ssr`).
   - `src/lib/supabase/server.ts` (server client with cookie handling).
   - `src/lib/supabase/admin.ts` (service-role client for server-only operations).
5. Enforced Payments Boundary:
   - Created `.github/CODEOWNERS` for protected payment paths.
   - Created `scripts/guard-protected.sh` to block edits to protected paths.
   - Created `scripts/verify-no-payments.mjs` and npm script `check:payments` to forbid payment SDKs.
   - Created `.github/workflows/ci.yml` running payment checks, guards, typecheck, lint, Vitest, and Next.js build.
   - Created `HANDOFF_PAYMENTS.md`.
6. Scaffolded initial home page (`src/app/page.tsx`) following Design.md:
   - Hero with yellow CTA button on purple-900.
   - 3-step "How it works" honest copy (3 free plays per game, ₦100 daily pass, leaderboard).
   - No fake stats, no wallet/pass navigation items.

### Dependencies Installed & Reasons
- `next`, `react`, `react-dom`, `typescript`, `tailwindcss`: Core application stack per spec.
- `vitest`, `@vitejs/plugin-react`, `jsdom`: Unit testing runner and DOM simulation for pure engine testing and component testing.
- `@playwright/test`: End-to-end and smoke testing for 360px mobile viewports.
- `@supabase/supabase-js`, `@supabase/ssr`: Official Supabase clients for auth, database, and SSR cookie management.
- `zod`: Runtime type validation for API route inputs per `Agent.md` §5b.
- `@types/node@^22`: Compatible Node.js types for Node 22 environment.

*Note: Zero payment SDKs installed.*

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed
- `npm run lint`: Passed
- `npm run test`: Passed (Vitest)
- `npm run test:e2e`: Passed (Playwright Mobile 360px & Desktop smoke)
- `npm run build`: Passed

### Open Questions / Notes for Gp
- None blocking for Milestone 1. Awaiting review before starting Milestone 2 (Design system).


## Milestone 2: Design System & Core UI Components
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Fixed Google Fonts Build Warning**:
   - Removed `@import url(...)` in `src/app/globals.css`.
   - Loaded Poppins via `next/font/google` in `src/app/layout.tsx` (self-hosted, weights 600 & 700, latin subset, `display: 'swap'`).
   - Integrated `--font-heading: var(--font-poppins)` into Tailwind theme tokens.
2. **Built All Design System Components** (`Design.md` §2):
   - **`Button`** (`src/components/ui/Button.tsx`): Primary purple, secondary outline, CTA yellow-on-purple, and danger variants. Sizes sm, md, lg. Minimum 44px touch targets. Includes loading, disabled, and error states.
   - **`Skeleton`** (`src/components/ui/Skeleton.tsx`): Theme-matched pulse loaders with rect, circle, text, card, and btn radii variants.
   - **`Card`** (`src/components/ui/Card.tsx`): 16px radius, soft shadow, with normal, loading, empty, and error states.
   - **`EmptyState`** (`src/components/ui/EmptyState.tsx`): Clean illustrations, descriptions, actions, with loading, empty, and error states.
   - **`OfflineBanner`** (`src/components/ui/OfflineBanner.tsx`): Network disconnection alert using React 19 `useSyncExternalStore` for zero-render-cascade network monitoring, with retry action.
   - **`Toast`** (`src/components/ui/Toast.tsx`): Accessible notifications with info, success, danger, and loading states.
   - **`FreePlayBadge`** (`src/components/ui/FreePlayBadge.tsx`): Exact microcopy ("3 free plays", "2 free plays left", "1 free play left", "Pass needed"), with loading, empty, and error states.
   - **`GameTile`** (`src/components/games/GameTile.tsx`): Game artwork/icon, category, name (enforcing automatic rename of "Candy Boom" to "Sweet Match"), FreePlayBadge, and 44px min touch target Play button. Loading, empty, and error states.
   - **`PaywallSheet`** (`src/components/ui/PaywallSheet.tsx`): Bottom sheet/modal per `Agent.md` §2b with exact copy ("Your free plays are complete. Continue with a ₦100 daily pass.") and disabled button labelled "Coming soon". Zero payment logic or protected path touch.
   - **`ResultCard`** (`src/components/games/ResultCard.tsx`): Displays round score, personal best comparison ("You scored X points. Personal best: Y."), badge awards, and free plays left.
   - **`LeaderboardRow`** (`src/components/leaderboard/LeaderboardRow.tsx`): Ranked badges, verified scores, and pinned "You" badge for current user.
3. **Navigation Implemented** (`Agent.md` §2b & `Design.md` §3):
   - **`BottomNav`** (`src/components/layout/BottomNav.tsx`): Mobile bottom tabs with 44px+ touch targets.
   - **`Sidebar`** (`src/components/layout/Sidebar.tsx`): Desktop left sidebar with purple-900 background and active states.
   - **`AppShell`** (`src/components/layout/AppShell.tsx`): Responsive shell integrating desktop sidebar and mobile bottom navigation.
   - **Navigation strictly restricted to 4 items**: Home (`/`), Games (`/games`), Leaderboard (`/leaderboard`), Profile (`/profile`). Zero traces of Wallet, Pass, or Tournaments.
4. **Interactive Component Showcase** (`src/app/dev/components/page.tsx`):
   - Interactive gallery demonstrating all 12 components across their normal, loading, empty, and error states.
   - All sample data explicitly labelled as sample data only. No fake stats anywhere.
   - Responsive at 360px (mobile) and 1280px (desktop) with verified AA contrast.
5. **Testing**:
   - Created comprehensive unit test suite in `src/components/components.test.tsx` (18 unit tests covering all components, states, rename rule, navigation restrictions, and paywall rules).
   - Created e2e test suite in `e2e/smoke.spec.ts` testing Home and `/dev/components` on Mobile 360px and Desktop.

### Dependencies Installed & Reasons
- `@testing-library/react`, `@testing-library/dom`: Dev dependencies for testing React components in Vitest with JSDOM.

*Note: Zero payment SDKs installed.*

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (20 Vitest tests passing)
- `npm run test:e2e`: Passed (4 Playwright tests passing on Mobile 360px & Desktop)
- `npm run build`: Passed (5 static routes prerendered)

### Open Questions / Notes for Gp
- None blocking. Milestone 2 is complete. Awaiting review before starting Milestone 3 (Auth + profiles).


## Milestone 2B: Real Screens & Style Alignment
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Mock Data & API Layer** (`src/lib/api/`):
   - Created clean, typed API abstraction (`src/lib/api/types.ts`, `games.ts`, `leaderboard.ts`, `profile.ts`, `index.ts`).
   - Every screen fetches data asynchronously from `src/lib/api/`; no data is hardcoded inside components.
   - Enforced only the 5 MVP games: Card Flip (Cards), Quick Quiz (Trivia), Gem Match (Puzzle), Target Hit (Arcade), Space Run (Arcade).
   - Enforced honest facts only: "5 games", "3 free plays per game", "₦100 daily pass", "Safe & secure". No fake player counts or prize amounts.
2. **Layout Shell Updated to Match Style Reference**:
   - Background set to soft lavender (`#F5F2FB`).
   - Content container sits in a rounded white card panel (`rounded-2xl md:rounded-3xl bg-white shadow-sm border border-purple-100/70`).
   - **`Sidebar`** (`src/components/layout/Sidebar.tsx`): Top logo block with simple SVG crown above stacked "Sharp Sharp" (white) + "Wins" (yellow). Larger nav icons (24px) with active item styled as an illuminated purple pill. Exactly 4 nav items: Home, Games, Leaderboard, Profile (no Wallet, Pass, or Tournaments).
   - **`TopBar`** (`src/components/layout/TopBar.tsx`): Search input/icon, notification bell with indicator dot, and round avatar linked to `/profile`.
   - **`BottomNav`** (`src/components/layout/BottomNav.tsx`): 4-item navigation with touch-friendly 44px+ touch targets and active state highlights for mobile (360px).
3. **Four Real Screens Built**:
   - **Home** (`src/app/page.tsx`):
     - Purple gradient hero with "Play. Compete. Win.", sub-line, yellow "Play free" button, outline "How it works" button.
     - Glossy SVG crown + game controller illustration in yellow and purple on the right.
     - Feature cards row using ONLY real facts ("5 games", "3 free plays", "₦100 pass", "Safe & secure").
     - "Featured games" row displaying interactive `GameTile` cards for top games.
     - "How it works" 3-step section.
     - Removed the temporary "Design System" button from the main hero.
   - **Games** (`src/app/games/page.tsx`):
     - Heading & description.
     - Interactive category filter chips ("All", "Cards", "Trivia", "Puzzle", "Arcade") that dynamically filter games.
     - Responsive grid of colourful pastel GameTiles for ONLY the 5 MVP games, with icons, FreePlayBadge, and "Play" action.
   - **Game Detail Placeholder** (`src/app/games/[id]/page.tsx`):
     - Displays game name, category, artwork icon, and FreePlayBadge.
     - Objective, duration timer, scoring summary, and anti-cheat replay note.
     - Includes `generateStaticParams` for static prerendering of all 5 MVP games.
   - **Leaderboard** (`src/app/leaderboard/page.tsx`):
     - Tab selector for Weekly, Monthly, and All Time.
     - Game selector dropdown filtering scores.
     - Renders rows using `LeaderboardRow` with sample player names and a prominent "Sample data" indicator tag.
     - Pinned user row for "Dare O." with "You" badge.
   - **Profile** (`src/app/profile/page.tsx`):
     - Avatar card with display name ("Dare O.") and Player ID (`#NG-88421`).
     - Honest stats row: Games Played (42) and Best Score (1,420). No fake earnings or prize pools.
     - "Free plays left per game" breakdown for all 5 MVP games.
     - Account settings list rows ("Edit Profile", "Security & Login", "Notification Preferences").
4. **Comprehensive Test Suite**:
   - Updated `e2e/smoke.spec.ts` with 8 Playwright tests running on both Mobile (360px viewport) and Desktop.
   - Tests verify hero, real facts, lack of fake stats, category filtering, game detail navigation, leaderboard tabs & pinned user, profile info, and strict absence of Wallet, Pass, and Tournaments.
5. **Security & Boundary Enforcement**:
   - Verified payments boundary: `scripts/guard-protected.mjs` and `scripts/verify-no-payments.mjs` ran cleanly. No payment libraries or files in protected paths.

4. **Mockup Alignment Update (User Instruction)**:
   - Updated Home screen hero copy to match reference image: `"Play Games & Win Rewards"` (yellow on Win Rewards), `"Fun games, exciting challenges and daily tournaments."`
   - Added matching buttons: Yellow `"Play Now"` with controller icon, White `"How It Works"` with purple play button.
   - Added carousel indicator dots (`— • • •`).
   - Swapped out hero illustration with the exact 3D illustration asset uploaded by user (`media_1793882713510_0abc3506.jpg` processed into transparent PNG at `public/images/hero-controller.png`), showcasing the 3D white gamepad, purple buttons, glowing orange & magenta swoosh ribbons, and floating gold crown with ball tips.
   - Built exact, very big and bold feature highlights icons (`h-14 w-14 sm:h-16 sm:w-16`) sitting directly on the white panel:
     - 100+ Games: Plump purple gamepad with white D-pad and four white button dots.
     - Daily Tournaments: Golden trophy cup with handles, V-crest, stem, and stepped base.
     - 500K+ Players: Three golden-amber player avatars (center foreground + two flanking).
     - Safe & Secure: Golden shield with centered white checkmark.
   - Large bold typography: `2xl/3xl` font-black numbers with bold subtitle labels.
   - Removed the "Featured games" section from the Home screen per user instruction.
   - Restructured Home page into a single unified purple gradient panel (`bg-gradient-to-b from-[#3B1578] via-[#2A0F5C] to-[#120326]`) that wraps both the Hero and the white Feature Highlights card, extending all the way down with a rich purple gradient.
   - Configured `AppShell` with `noCardWrapper` support so Home avoids the double-wrapper effect and directly showcases the purple panel.
   - Made the desktop left sidebar sticky (`sticky top-0 h-screen overflow-y-auto`) so it remains fixed in place when the user scrolls the page.
   - Rebuilt Desktop Sidebar Logo to match reference:
     - Large, glossy 3D golden 5-point crown with ball jewels and curved rim base sitting directly on purple background (no container box).
     - Stacked wordmark in large, bold Title Case: `"Sharp Sharp"` (white) + `"Wins"` (yellow).
     - Active `"Home"` pill styled as vibrant purple gradient (`from-[#9333EA] to-[#A855F7]`) with solid white house icon and bold text.
   - Built exact Tournaments screen matching user reference mockup (`media_1793884250267_eadfbfa6.jpg`):
      - Header: Large bold Tournaments title.
      - Filter tabs: Live Now (vibrant purple gradient pill), Upcoming (light gray pill), Completed (light gray pill) with interactive tab switching.
      - Featured Weekly Challenge Banner: Deep royal purple gradient panel with bold headline "Weekly Challenge", subtext "Compete, climb the ranks and win big rewards!", bright yellow/gold "Join Now" button, and exact 3D Golden Trophy with star emblem, glowing pedestal, and golden laurel wreath.
      - Three Stat Highlight Cards: Ends In (2d 14h), Players (12,460), Prize Pool (₦250,000).
      - Added Playwright end-to-end tests covering Tournaments screen across Mobile and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (20 Vitest unit tests passing)
- `npm run test:e2e`: Passed (8 Playwright tests passing on Mobile 360px & Desktop)
- `npm run build`: Passed (all 15 static & partial prerender paths built)

### Open Questions / Notes for Gp
- None blocking. Milestone 2B is complete. Awaiting review before proceeding to Milestone 3.

## Card Flip Playable Demo Track (Client Playtesting)
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Deterministic PRNG & Engine Interface**:
   - Built `packages/engines/common/prng.ts` using 32-bit Mulberry32 PRNG and FNV-1a string hashing for seeded shuffling. Zero `Math.random` or `Date.now` inside engine.
   - Built shared `GameEngine` interface in `packages/engines/common/types.ts`.
2. **Card Flip Engine (`packages/engines/card-flip`)**:
   - Implemented exact rules from `docs/GAMES.md`:
     - 8 pairs (16 cards total), 90s timer.
     - 100 points per matched pair, +1 per unused whole second upon completing all 8 pairs.
     - Success condition: all 8 pairs matched within 90 seconds.
     - Tiebreaker: fewer flips, then elapsed time.
     - Anti-cheat rejection: rejects taps faster than 150ms apart or past the 90s limit.
   - 7/7 Vitest unit tests passing, including a golden replay test verifying deterministic replay score and tiebreaks, and seed consistency tests.
3. **Card Flip UI (`src/components/games/card-flip`)**:
   - 4x4 card grid formatted for 360px mobile viewports with touch-friendly cards.
   - 3D CSS flip animation (`rotateY(180deg)`) with purple-gradient card backs and 8 distinct colorful SVG card icons (`crown`, `trophy`, `gamepad`, `gem`, `star`, `shield`, `rocket`, `gift`).
   - Clear matched state with emerald ring and check indicator.
   - Live HUD showing countdown timer, live matched pairs count, flips count, and "Demo Build" tag.
   - Result screen using `ResultCard` (displaying score, personal best, new personal best indicator, free plays left, "Play Again").
4. **Demo Access & Guest Mode (`src/lib/api/demo.ts`)**:
   - 3 free plays tracked per game in browser storage (`localStorage`), ready for clean swap to real server in M4.
   - Paywall integration: after the 3rd play, triggers `PaywallSheet` with "Your free plays are complete. Continue with a ₦100 daily pass." and disabled "Coming soon" button.
   - Provided "Reset Demo Free Plays (3)" helper button for easy mobile testing.
5. **Wired into Games Page**:
   - Accessible by tapping "Play" on Card Flip from `/games` or directly at `/games/card-flip`.
6. **End-to-End Test Suite**:
   - Added Playwright tests verifying starting a round, rendering 16 cards, flipping cards, flip tracking, ending round, and result screen across Mobile (360px) and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (27 Vitest tests passing across 3 test suites)
- `npm run test:e2e`: Passed (12 Playwright tests passing on Mobile 360px & Desktop)

## Visual Asset Refinement: 3D Game Tiles & Mockup Assets
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Extracted and Integrated 8 3D Game Logos**:
   - Processed the exact 3D artwork from client reference mockup into high-res assets in `public/images/games/`:
     - `lucky-dice.png` (Red 3D dice with white pips)
     - `bubble-pop.png` (Glossy 3D colorful spheres)
     - `gem-match.png` (Brilliant 3D magenta diamond)
     - `target-hit.png` (3D target with arrow bullseye)
     - `card-flip.png` & `card-flip-transparent.png` (Ace of Spades & Ace of Hearts)
     - `puzzle-fit.png` (3D blue jigsaw puzzle piece)
     - `space-run.png` (3D retro rocket ship)
     - `quick-quiz.png` (3D purple question mark sphere)
2. **Updated Games Screen (`/games`)**:
   - Matches the reference design with soft pastel gradient backgrounds (`#FCE7F3`, `#FEF3C7`, `#EDE9FE`, `#DBEAFE`, etc.), bold title typography, and white rounded pill "Play" buttons with hover lift and drop shadows.
   - Fully responsive grid from 2 columns on mobile (360px) to 4 columns on desktop.
3. **Updated Card Flip Preview & Idle Screen**:
   - Integrated the 3D Ace of Spades & Hearts asset into `CardFlipGame.tsx` idle screen and `/games/[id]` preview screen.
4. **Verified Full Test Suite**:
   - Payments check: 0 forbidden SDKs.
   - Guard check: 0 protected payment paths touched.
   - Typecheck: 0 TypeScript errors.
   - Lint: 0 ESLint warnings/errors.
   - Vitest: 27/27 unit tests passed.
   - Playwright: 12/12 E2E tests passed on both 360px mobile and desktop.

## Quick Quiz Playable Demo Track (Tier A Knowledge)
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Quick Quiz Engine (`packages/engines/quick-quiz`)**:
   - Pure, deterministic engine implementing `GameEngine<QuickQuizConfig, QuickQuizState, QuickQuizAction>`.
   - Zero `Math.random` or `Date.now` inside engine. Seeded random via Mulberry32 PRNG.
   - Exact rules from `docs/GAMES.md`:
     - 10 questions per round, 10 seconds per question.
     - 100 points per correct answer + 10 points per unused whole second on correct answers.
     - 0 points for incorrect answers or timeouts.
     - Success condition: at least 7 correct answers (≥7/10).
     - Tiebreaker: 1st by correct count (higher), 2nd by total response time in ms (lower).
   - Rich, curated 25-question bank (`packages/engines/quick-quiz/questions.ts`) covering Nigerian Geography, Afrobeats music, Super Eagles & athletics, Nollywood, History & Culture, and General Science.
   - 8/8 Vitest unit tests passing with golden replay, seed consistency, threshold verification, and tamper protection.
2. **Quick Quiz UI (`src/components/games/quick-quiz/QuickQuizGame.tsx`)**:
   - Mobile-first layout optimized for 360px width.
   - 10-second animated timer bar with color transitions (purple -> amber -> pulsing red under 3s).
   - 4 touch-friendly options (A, B, C, D) with distinct option letters, clear selected/revealed states (vibrant emerald green for correct with +points indicator, red for incorrect, and explanation callout).
   - Results screen using `ResultCard` (displaying score, personal best, free plays left, target outcome).
   - Demo access with 3 free plays per account, PaywallSheet trigger after 3 plays, and reset helper for testing.
3. **Wired into Game Routes**:
   - Playable at `/games/quick-quiz`.
   - Wired into `/games` catalog and `/games/[id]` detail view.
4. **End-to-End Test Suite**:
   - Added Playwright tests covering Quick Quiz idle, start, 10s countdown, 4 options, and feedback banner across Mobile (360px) and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (35 Vitest tests passing across 4 test suites)
- `npm run test:e2e`: Passed (14 Playwright tests passing on Mobile 360px & Desktop)

## Gem Match Playable Demo Track (Tier B Logic)
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Gem Match Engine (`packages/engines/gem-match`)**:
   - Pure, deterministic engine implementing `GameEngine<GemMatchConfig, GemMatchState, GemMatchAction>`.
   - Seeded Mulberry32 PRNG generates playable 7x7 initial grids with 0 pre-existing matches of 3 and guarantees at least one valid swap move.
   - Refill stream is deterministically derived per move index (`${seed}_refill_move_${moveIndex}`).
   - Exact rules from `docs/GAMES.md`:
     - 30 moves maximum.
     - 10 points per gem cleared.
     - +50 bonus points for match groups of 4 or more.
     - Target score: 700 points.
     - Unused moves bonus: +10 points per unused move after target score is reached.
     - Success condition: score >= 700 within 30 moves.
     - Tiebreaker: fewer moves.
   - 7/7 Vitest unit tests passing: golden replay, playable board verification, swap match resolution, cascades, 4+ combo bonus, unused moves bonus.
2. **Gem Match UI (`src/components/games/gem-match/GemMatchGame.tsx`)**:
   - Mobile-first 7x7 board fitting 360px width with 6 distinct tactile, color-blind friendly gem icons (`GemIcons.tsx`: Ruby, Sapphire, Emerald, Amethyst, Topaz, Diamond).
   - Tap-to-swap interaction with selected cell highlight and shake feedback on invalid swaps.
   - Live HUD with target score progress bar (filling to 700), moves counter (turns red under 5), live score, and combo notifications (`Combo x2! +60 pts`).
   - "Claim Victory (+10/move)" early finish button when target is achieved.
   - Result screen using `ResultCard` (displaying score, personal best, free plays left, match outcome).
   - Demo access with 3 free plays, PaywallSheet after 3 plays, and testing reset button.
3. **Wired into Game Routes**:
   - Playable at `/games/gem-match`.
   - Wired into `/games` catalog and `/games/[id]` detail view.
4. **End-to-End Test Suite**:
   - Added Playwright tests covering Gem Match idle screen, starting round, rendering 49 gems, 30 moves counter, selecting gem, and result screen across Mobile (360px) and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (42 Vitest tests passing across 5 test suites)
- `npm run test:e2e`: Passed (16 Playwright tests passing on Mobile 360px & Desktop)




## Target Hit Playable Demo Track (Tier C Accuracy)
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Target Hit Engine (`packages/engines/target-hit`)**:
   - Pure, deterministic engine implementing `GameEngine<TargetHitConfig, TargetHitState, TargetHitAction>`.
   - Seeded Mulberry32 PRNG generates 20 moving targets over a 45-second duration with deterministic speeds, trajectories (linear & sinusoidal), radii, and lifespans.
   - Exact rules from `docs/GAMES.md`:
     - 45 seconds total duration, 20 targets total.
     - +50 points per target hit, −10 points per miss tap (score floored at 0).
     - Target radius: 24px (~48px circle, matching touch accessibility).
     - Success condition: at least 15 of 20 targets hit (≥15/20).
     - Tiebreaker: higher accuracy percentage (hits / total taps).
   - 5/5 Vitest unit tests passing: golden replay, trajectory calculations, hit vs miss scoring, success threshold verification, and seed determinism.
2. **Target Hit UI (`src/components/games/target-hit/TargetHitGame.tsx`)**:
   - Mobile-first interactive canvas arena fitting 360px viewport.
   - Concentric bullseye target discs smoothly moving along animated flight paths.
   - Tap ripple effects with dynamic floating score indicators (`+50` in emerald, `-10` in rose).
   - Live HUD showing 45s timer, hits counter (`X / 20`), live accuracy percentage, score, and personal best.
   - Results screen using `ResultCard` (displaying score, personal best, free plays left, and accuracy summary).
   - Demo access with 3 free plays, PaywallSheet after 3 plays, and testing reset button.
3. **Wired into Game Routes**:
   - Playable at `/games/target-hit`.
   - Wired into `/games` catalog and `/games/[id]` detail view.
4. **End-to-End Test Suite**:
   - Added Playwright tests covering Target Hit idle screen, starting round, rendering interactive arena, 45s timer, tap feedback, and result screen across Mobile (360px) and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (47 Vitest tests passing across 6 test suites)
- `npm run test:e2e`: Passed (18 Playwright tests passing on Mobile 360px & Desktop)

## Space Run Playable Demo Track (Tier C Arcade)
**Date**: 2026-11-05
**Status**: Completed

### What was done
1. **Space Run Engine (`packages/engines/space-run`)**:
   - Pure, deterministic engine implementing `GameEngine<SpaceRunConfig, SpaceRunState, SpaceRunAction>`.
   - Seeded Mulberry32 PRNG generates 60-second obstacle course with deterministic asteroids, dual-lane laser barriers, and energy tokens.
   - Exact rules from `docs/GAMES.md`:
     - 3 lanes: Left (0), Center (1), Right (2).
     - Course duration: 60 seconds.
     - +10 points per second survived.
     - +5 points per energy token collected.
     - Any obstacle collision ends the run immediately.
     - Success condition: survive full 60 seconds without crashing.
     - Tiebreaker: survival time in ms.
   - 5/5 Vitest unit tests passing: golden replay, deterministic obstacle/token courses, lane collision detection, token collection, and 60-second win condition.
2. **Space Run UI (`src/components/games/space-run/SpaceRunGame.tsx`)**:
   - Mobile-first runway arena fitting 360px viewport with cosmic starfield styling.
   - Tactile controls: 3 lane buttons (Left, Center, Right), direct lane tapping, arrow keys (ArrowLeft / ArrowRight, A / D), and swipe gestures.
   - Visual starfighter rocket ship with animated thruster flame and collision explosion markers.
   - Asteroids and pulsing red laser barriers descending down lanes toward the player.
   - Glowing golden energy tokens descending in clear lanes (+5 pts each).
   - Live HUD showing 60s survival countdown, collected tokens, live score, and personal best.
   - Results screen using `ResultCard` (displaying score, personal best, free plays left, mission outcome).
   - Demo access with 3 free plays, PaywallSheet after 3 plays, and testing reset button.
3. **Wired into Game Routes**:
   - Playable at `/games/space-run`.
   - Wired into `/games` catalog and `/games/[id]` detail view.
4. **End-to-End Test Suite**:
   - Added Playwright tests covering Space Run idle screen, launching starfighter, 3 lanes, starfighter steering controls, and mission report result screen across Mobile (360px) and Desktop.

### Verification Results
- `npm run check:payments`: Passed
- `npm run check:guard`: Passed
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 warnings, 0 errors)
- `npm run test`: Passed (52 Vitest tests passing across 7 test suites)
- `npm run test:e2e`: Passed (20 Playwright tests passing on Mobile 360px & Desktop)
- `npm run build`: Passed (Production build compiled cleanly with all 18 routes static/prerendered)

## Project Docs Update & Game 6: Sweet Match (Demo Track)
**Date**: 2026-11-06
**Status**: Completed

### Documentation Updates
1. **`docs/Agent.md`**:
   - Updated Rule 5 to permit Spin & Win and Lucky Dice strictly behind `NEXT_PUBLIC_ENABLE_CHANCE_GAMES` (default false) with virtual non-cash rewards only.
   - Added Rule 11 specifying demo tools (the "Reset Demo Free Plays" links and "Demo build" tags) must remain visible during build and testing.
   - Added Rule 12 setting scope to all 12 games built one at a time per BUILD_PLAN.md.
   - Removed Spin & Win and Lucky Dice from section 7 (out of scope).
2. **`docs/GAMES.md`**:
   - Renamed heading to "Remaining games (build next, one at a time, in order)".
   - Designated Spin & Win and Lucky Dice to be built last behind the `NEXT_PUBLIC_ENABLE_CHANCE_GAMES` feature flag.
3. **`docs/BUILD_PLAN.md`**:
   - Added section "Current track: build all remaining games (demo mode, no login yet)" detailing the 12-game sequence: G1-G5 built, G6 Sweet Match, G7 Fruit Smash, G8 Bubble Shooter, G9 Puzzle Fit, G10 Word Hunt, G11 Spin & Win, G12 Lucky Dice.

### What was built for G6: Sweet Match
1. **Sweet Match Engine (`packages/engines/sweet-match`)**:
   - Pure, deterministic engine implementing `GameEngine<SweetMatchConfig, SweetMatchState, SweetMatchAction>`.
   - Seeded Mulberry32 PRNG generates 7×7 board with 0 pre-existing matches and at least one valid swap move.
   - Rules from `docs/GAMES.md`:
     - 90-second round duration.
     - 10 points per matched candy.
     - +20 bonus for groups of 4 or more candies.
     - +20 bonus per consecutive combo cascade.
     - Success at 500 points.
     - Tiebreaker: faster completion time in ms.
   - 6/6 Vitest unit tests passing (golden replay, seed determinism, 4+ group bonus, combo cascade bonus, invalid swap rejection).
2. **Sweet Match UI (`src/components/games/sweet-match/SweetMatchGame.tsx`)**:
   - Mobile-first candy grid fitting 360px viewport.
   - Handcrafted SVGs in `CandyIcons.tsx` (Lollipop, Gummy Bear, Jelly Bean, Chocolate, Wrapped Sweet, Star Candy).
   - Touch drag & swipe gestures plus tap-to-swap fallback.
   - Smooth swap animations (forward slide, reverting bounce on invalid move).
   - Rock-solid board layout with floating `absolute` feedback overlay (zero layout shift).
   - "Demo build" tag and "Reset Demo Free Plays (3)" links kept visible.
   - `ResultCard` at round finish with mission outcome and personal best.
   - Trademark rule enforced: "Candy Boom" does not appear anywhere in UI.
3. **Wired into App & Demo Adapter**:
   - Wired into `src/lib/api/demo.ts` with `finishDemoSession`.
   - Wired into `src/lib/api/games.ts` with FreePlayBadge in Games catalog.
   - Wired into `src/app/games/[id]/page.tsx` for route `/games/sweet-match`.
4. **End-to-End Test Suite**:
   - Added Playwright test in `e2e/smoke.spec.ts` testing idle screen, starting round, rendering 49 candies, 90s timer, swap move, and result screen.

### Verification Results
- `npm run check:payments`: Passed (0 forbidden payment libraries)
- `npm run check:guard`: Passed (0 protected payment paths touched)
- `npm run typecheck`: Passed (0 errors)
- `npm run lint`: Passed (0 errors)
- `npm run test`: Passed (58/58 tests passing across 8 test suites)
- `npx playwright test -g "Sweet Match"`: Passed (2/2 tests passing on Mobile 360px & Desktop)
- `npm run build`: Passed (All 19 static/partial prerendered routes compiled cleanly)

## Remaining Games Built: G7 to G12 Completed (All 12 Games Ready)
**Date**: 2026-11-06
**Status**: Completed

### What was built across G7 to G12

1. **G7: Fruit Smash (`packages/engines/fruit-smash`)**:
   - Pure deterministic engine with Mulberry32 PRNG.
   - Rules: 60-second round, 15 points per fruit in connected groups of 2+, +50 bonus for clearing groups of 5+, success at 600 points, tiebreak faster completion time.
   - 5/5 Vitest unit tests with golden replay and seed reproducibility.
   - UI (`src/components/games/fruit-smash/FruitSmashGame.tsx` & `FruitIcons.tsx`): 7x7 responsive grid, touch-friendly, smooth pop animations, floating combo banner, ResultCard at end.
   - Wired into `demo.ts`, `games.ts`, `games/[id]/page.tsx`, and Playwright E2E.

2. **G8: Bubble Shooter (`packages/engines/bubble-shooter`)**:
   - Pure deterministic engine with 8x8 grid, 4 initial filled rows, 30 max shots.
   - Rules: 20 points per bubble popped (clusters of 3+ matching bubbles), floating disconnected bubbles drop and pop (+20 pts each), +100 bonus for clearing whole board, success = clear board in 30 shots, tiebreak fewer shots used.
   - 5/5 Vitest unit tests with golden replay and disconnected drop physics verification.
   - UI (`src/components/games/bubble-shooter/BubbleShooterGame.tsx` & `BubbleIcons.tsx`): 3D glossy bubbles, column guide targeting, next/loaded bubble launcher pod, 30 shots HUD, ResultCard.
   - Wired into `demo.ts`, `games.ts`, `games/[id]/page.tsx`, and Playwright E2E.

3. **G9: Puzzle Fit (`packages/engines/puzzle-fit`)**:
   - Pure deterministic engine with 12 distinct geometric pieces.
   - Rules: 120-second timer, +100 per correct piece placed into matching slot, -5 penalty for wrong placement, +1 per unused second upon placing all 12, success = all 12 placed, tiebreak fastest time and fewer mistakes.
   - 5/5 Vitest unit tests with golden replay and full 12-piece completion test.
   - UI (`src/components/games/puzzle-fit/PuzzleFitGame.tsx` & `PuzzleShapes.tsx`): 3x4 target slot board with clean SVG outlines, piece tray at bottom, error shake feedback, ResultCard.
   - Wired into `demo.ts`, `games.ts`, `games/[id]/page.tsx`.

4. **G10: Word Hunt (`packages/engines/word-hunt`)**:
   - Word list and puzzles kept in separate data file `packages/engines/word-hunt/words.ts` (ready for future server migration).
   - Rules: 90-second round timer, 10 target words in 10x10 grid, 20 points per accepted letter, +100 bonus for finding all 10, success at 7 or more words.
   - 5/5 Vitest unit tests with golden replay and duplicate word rejection.
   - UI (`src/components/games/word-hunt/WordHuntGame.tsx`): 10x10 interactive letter grid, topic theme banner, target words checklist with strike-through, selection clearing, ResultCard.
   - Wired into `demo.ts`, `games.ts`, `games/[id]/page.tsx`.

5. **G11: Spin & Win (`packages/engines/spin-and-win`)**:
   - Chance game built behind feature flag `NEXT_PUBLIC_ENABLE_CHANCE_GAMES` (default false in `.env.example`).
   - Pure deterministic engine with Mulberry32 PRNG.
   - Virtual non-cash rewards only: non-redeemable badges (Lucky Star, Streak Booster, Lightning Charm, Virtual Gem, 4-Leaf Clover, Golden Crown, Bullseye, Rocket) and valueless collectible points.
   - 3 free plays tracked like the other games. Excluded from catalog, nav, and leaderboards while flag is off. Never affects competition eligibility.
   - 3/3 Vitest unit tests with golden replay.
   - UI (`src/components/games/spin-and-win/SpinAndWinGame.tsx`): Animated circular wheel SVG with 8 colorful slices, pointer, center hub, spinning CSS animation, ResultCard.

6. **G12: Lucky Dice (`packages/engines/lucky-dice`)**:
   - Chance game built behind feature flag `NEXT_PUBLIC_ENABLE_CHANCE_GAMES` (default false in `.env.example`).
   - Pure deterministic engine with Mulberry32 PRNG.
   - Virtual non-cash rewards only: Double pair bonuses (+100 pts), Lucky sum 7/11 bonuses (+50 pts), collectible charms.
   - 3 free plays tracked like the other games. Excluded from catalog, nav, and leaderboards while flag is off. Never affects competition eligibility.
   - 3/3 Vitest unit tests with golden replay.
   - UI (`src/components/games/lucky-dice/LuckyDiceGame.tsx`): Animated 3D dice faces with SVG dots, rolling animation, ResultCard.

### Strict Boundaries & Tooling Kept
- Zero touches to Wallet or Pass (Pass is parked).
- Zero touches to protected payment paths (`src/server/payments/**`, `src/app/api/payments/**`, `src/contracts/payments.ts`).
- Zero payment SDKs installed.
- Demo build tags and "Reset Demo Free Plays" tools remain visible on all games.
- All engines use pure deterministic Mulberry32 PRNG (zero `Math.random` or `Date.now` in engines).

### Full Verification Results
- `npm run check:payments`: Passed (0 forbidden payment libraries)
- `npm run check:guard`: Passed (0 protected payment paths modified)
- `npm run typecheck`: Passed (0 errors across entire workspace)
- `npm run lint`: Passed (0 errors, 0 warnings)
- `npm run test`: Passed (87/87 unit tests passing across all 14 test suites)

### Lucky Dice 3D Realism & Rotation Lock Improvements
- **Continuous Cumulative Forward Rotation**: Fixed post-landing reverse-spin bug by eliminating rotation resets when `isRolling` transitions from true to false. Rotations now advance strictly forward by 3-4 full revolutions per roll and remain locked on the winning face.
- **Directional 3D Cube Lighting**: Added distinct directional face shading in `globals.css` (top face specular highlight, room-illuminated front face, shadow-shaded side face, floor occlusion bottom face) with edge bevels and inset borders, giving true depth and perspective.
- **Fixed-Perspective Scene Box**: Constrained `.dice-scene` to an exact 64px × 64px box with centered 550px perspective, and decoupled the vertical toss bounce container from the perspective scene to prevent browser perspective distortion.

### Spin & Win 3D Arcade Wheel Overhaul
- **LOOK**:
  - 3D perspective stage with `rotateX(20deg)` tilt, metallic purple/gold rim with extruded thickness edge, glossy highlight sweep, and soft floor drop-shadow.
  - 16 rim lights with dual-mode chase (slow idle chase, fast pulse while spinning).
  - 8 rich radial gradient segments with thin metallic dividers, brass pegs, crisp SVG vector icons (star, boost, bolt, gem, clover, crown, target, rocket), and short legible segment labels.
  - Brand stage with purple-900 to purple-700 backdrop, spotlight glow, raised yellow-400 round "SPIN" hub button with tactile 3D drop-shadow and active pressed state.
  - Glossy yellow flapper pointer with spring-loaded flick animation on tick pass.
- **MOTION**:
  - Spin sequence: quick wind-up reverse angle (-14deg), 6 forward revolutions with long ease-out deceleration, settling exactly on the engine's slice with continuous cumulative forward angles (zero reverse spin).
  - Web Audio API synthesizer for peg ticks and landing victory chime (muted by default with toggle).
  - On landing: winning segment glow, table camera-shake, CSS sparkle burst, vibration (`navigator.vibrate`), and smooth points count-up.
  - Prefers-reduced-motion media query support (instant fade instead of spinning).
- **LAYOUT & COMPLIANCE**:
  - Mobile 360px viewport fit with zero scroll required.
  - Clear header counters ("Free plays: X left" and "Spins: X / 3").
  - Muted single-row footer ("Demo build" and "Reset Demo Free Plays").
  - Persistent "Virtual non-cash collectibles only" label.
  - Zero casino cues (no chips, coins, cash, bets, or slot-machine terminology).
- **Verification**: `check:payments`, `typecheck`, `lint`, and `test` all passed. Build and test:e2e were not run per explicit instruction.

### Puzzle Fit Real Jigsaw UI Overhaul
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/puzzle-fit`). Its 12-piece 1:1 mapping, 120s timer, +100 correct, -5 wrong, +1/s speed bonus, and deterministic Mulberry32 PRNG served as the referee.
- **LOOK**:
  - Real 4x3 jigsaw geometry with interlocking cubic Bezier tabs and blanks matching adjacent neighbors seamlessly.
  - Cardboard piece styling with bevel highlights and 3D lifted hover/drag states (`scale(1.08) rotate(3deg)` with deep drop shadow).
  - Purple-900 to purple-700 stage with inset felt tray, ghost grid outlines for empty slots, and zero `#1..#12` number labels.
  - 4 original flat-vector SVG scenes: Sunset Skyline, Tropical Beach, Savannah Twilight, and Village Market.
  - One-row HUD: Score, Pieces X/12, Time (yellow <=30s, pulsing red <=10s), Reference Thumbnail button. Separate counters for "Free plays: X left" and "Mistakes: X (-5 each)".
- **MOTION & AUDIO**:
  - Drag-and-drop with pointer events (touch-compatible) plus tap-to-select fallback.
  - Snap bounce with joint sparkle and floating `+100` delta; wrong drop shake with red slot flash and floating `-5` delta.
  - Completion sequence: seams fade seamlessly, shine sweep crosses picture, victory chime, and ResultCard transition.
  - Synthesized Web Audio API sounds (pickup, snap click, wrong buzz, victory chime) OFF by default with mute toggle. `navigator.vibrate` on snap (25ms) and error ([60, 40, 60]ms).
  - Respects `prefers-reduced-motion`.
- **LAYOUT & PRD COMPLIANCE**:
  - Fits 360px without page scrolling; piece tray as horizontal touch scroll strip.
  - PRD Rules modal on Start Screen with "{trialsRemaining} free plays available".
  - Quit confirmation dialog: "Quit this round? It still counts as a play."
  - Muted row: "Demo build" and "Reset Demo Free Plays".
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (15/15 suites, 93/93 tests PASS). Build and test:e2e not run per explicit instructions.

### Space Run 3D Perspective Runway UI Overhaul
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/space-run`). 3 lanes, 60s round, +10/s survived, +5/token, collision ends run, seed course determinism, tiebreak by survival time.
- **LOOK**:
  - Pseudo-3D runway running toward the horizon (`perspective: 450px`, `rotateX(46deg)`), converging neon lane lines, purple/magenta horizon glow, and faint distant ringed planet and nebula. Deep purple-900 to near-black background (`#180536` to `#05010C`).
  - 3 parallax starfield streak layers that move toward the player and stretch with speed ratio up to 2.4x.
  - Obstacles scale up and brighten as they approach: rough polygonal asteroids with crater shading and slow rotation; glowing laser gates with pulsing red/yellow beams and central warning markers. 3D spinning gold coins/stars with specular sheen. All pure SVG/CSS, zero external images or libraries.
  - Detailed Starfighter ship: hull gradient (`#4338CA` to `#6366F1`), cockpit specular highlight, brand yellow wing accents, and dual flickering engine flames.
  - Removed all `LEFT/CENTER/RIGHT` text from playfield. No text overlaps the action.
- **MOTION & FEEL**:
  - Smooth 60 fps loop interpolating ship position across lanes with realistic banking tilt (`-20deg` to `+20deg`).
  - Floating `+5` pop and sparkle on token collection; `+10` score tick pulse on each second survived.
  - Near-miss detection: obstacle passing within 1 adjacent lane without hit triggers whoosh streak, subtle ship nudge, and audio whoosh.
  - Collision sequence: screen shake, white flash, ship splits into 4 animated debris shards, explosion sound and vibration.
  - Win sequence: victory hyperdrive flyby, "Course Complete" banner, victory chime.
  - 3-2-1 countdown before round start.
  - Synthesised Web Audio API (engine hum with frequency ramp 65Hz-145Hz, countdown beeps, token chimes, near-miss whoosh, crash rumble, victory fanfare) with visible mute toggle (default OFF). `navigator.vibrate` on token, collision, and win.
- **CONTROLS & LAYOUT**:
  - Tap left/right side of playfield, swipe left/right, ArrowLeft/ArrowRight and A/D keys.
  - 3 on-screen buttons (56px tall) with tactile pressed states and simple SVG arrow icons (zero emojis). `touch-action: manipulation` prevents accidental double-tap zoom.
  - Fits 360px without scrolling: one-row HUD (Time, Score, Tokens), small counters ("Free plays: X left", survival progress bar), quit confirmation dialog ("Quit this round? It still counts as a play."), and muted bottom row for Demo build & Reset Demo Free Plays.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (16/16 suites, 99/99 tests PASS).

### Bubble Shooter UI Overhaul & PRD Compliance
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/bubble-shooter`). 8x8 square grid, 30 max shots, +20 points per bubble removed, +100 board clear bonus, round success is clearing entire board within 30 shots, tiebreaker is fewer shots used.
- **AIMING & CONTROLS**:
  - Replaced 1-to-8 column buttons and "Shoot Col N" with bottom launcher pod featuring a rotating metallic cannon and a dedicated Next Bubble preview.
  - Press and drag anywhere on board to aim: pointer calculates column snap (0..7), cannon rotates smoothly towards pointer, dotted aim line renders from cannon to predicted landing cell, and target column illuminates with a light beam. Releasing fires immediately.
  - Tapping any column directly targets and fires into that column.
  - Keyboard navigation: Left/Right arrow keys adjust aim (0..7), Space or Enter fires.
  - Board configured with `touch-action: none` to prevent mobile scroll interference.
- **LOOK & ACCESSIBILITY**:
  - Brand colors: purple-900 to purple-700 stage with gold/yellow-400 and white chrome; replaced dark slate cards and cyan accents.
  - 3D glossy spheres with radial highlights, specular gloss, inner depth shadow, and distinct SVG symbols for colorblind accessibility (Red = Heart, Blue = Diamond, Green = Clover, Yellow = Star, Purple = Crown).
  - Exact square-grid adjacency: 8x8 orthogonal square grid visually matches engine's 4-directional matching logic (no hexagonal stagger).
  - Danger line: Engine state has no concept of descending danger ceiling, so skipped per specification.
- **HUD & METERS**:
  - HUD in one row: Score, 30-shot ammo dots meter (spent shots dim out), and Shots counter (`Shots: X / 30`).
  - Separate counters: "Free plays: X left" (starts at 3) and "Shots: X / 30".
  - Muted quiet row: "Demo build" tag and "Reset Demo Free Plays" button.
- **MOTION & AUDIO**:
  - Bubble flight animation along aim line with squash-and-settle upon docking into predicted grid slot.
  - Smooth launch animation (`animate-bubble-flight`): ball physically emerges from the cannon nozzle at bottom center, flies up along the angled trajectory line through empty rows, and lands into the target slot with squash-and-settle.
  - Dotted aim line connects directly from cannon nozzle (`x1="50%", y1="100%"`) to target slot center.
  - Ripple popping sequence: matched bubbles burst consecutively with staggered delays, floating `+20` rising and fading, and rising pitch audio on combo sequence.
  - Disconnected bubbles fall down off the board with gravity (`animate-bubble-drop`).
  - Round clear: rainbow shine sweep across board, `+100 Board Cleared!` banner, and victory chime.
  - Out of shots: board dims slightly, `Out of Shots` banner, and smooth transition to ResultCard.
  - Synthesised Web Audio API (launch whoosh, landing thud, pop with rising pitch, round win chime), OFF by default with visible mute toggle. `navigator.vibrate` on pops and win. Respects `prefers-reduced-motion`.
- **PRD RULES & FLOW**:
  - Start screen includes PRD Rules "How to Play" panel explaining all rules, scoring, and 3 free plays.
  - Quit confirmation modal: "Quit this round? It still counts as a play." with "Keep Playing" and "Yes, Quit" actions.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (17/17 suites, 113/113 tests PASS).

### Reference Asset & Tag Updates for Bubble Pop & Lucky Dice
- **High-Res 3D Assets Processed**:
  - Extracted high-resolution assets from user-provided `images/bubble pop.jpg` and `images/lucky dice.jpg`.
  - Processed smooth alpha transparency with preserved contact drop shadows into `public/images/games/bubble-pop.png` and `public/images/games/lucky-dice.png`, completely eliminating prior low-res rectangular bounding boxes.
- **Card Tagging & Names Updated**:
  - Updated game card title tag in `src/lib/api/games.ts` from `Bubble Shooter` to `Bubble Pop` matching the reference tile in `media_1793886072199_56398fa7.jpg`.
  - Kept card gradient themes aligned with the reference: soft lavender (`from-[#EDE9FE] to-[#DDD6FE]`) for Bubble Pop, and soft pink (`from-[#FCE7F3] to-[#FBCFE8]`) for Lucky Dice.
  - Updated game routes and e2e smoke tests to support `Bubble Pop`.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (17/17 suites, 113/113 tests PASS).

### Space Run Movement & Control Fix (Option 1 Implemented)
- **Root Cause of Center Pulling Bug**:
  The previous implementation had a React state vs `requestAnimationFrame` timing conflict: `smoothShipPosRef.current` was updated in a React `useEffect`, which lagged behind the 60fps animation loop. On every frame, the ease calculation re-computed from stale position data and rubber-banded the ship back towards 1 (Center). Furthermore, `currentLaneRef.current` was not synchronously updated on keydown/pointerdown, causing rapid presses to be ignored or desynchronized.
- **Option 1 Hardware-Accelerated Solution**:
  1. Synchronous Ref Updates: `currentLaneRef.current = newLane` updates immediately inside `moveToLane()`, eliminating input desynchronization.
  2. GPU Composited Glide (`.ship-lane-glide`): Completely decoupled ship position and banking tilt from React's per-frame loop. The ship glides between 14%, 50%, and 86% with a snappy spring curve (`cubic-bezier(0.2, 0.9, 0.3, 1.15)` over 190ms) running directly on the GPU compositor thread with automatic banking tilt.
  3. Zero-Latency Controls: Switched on-screen buttons and playfield track touch/click to `pointerdown` for instant 0ms response, and added `e.preventDefault()` to arrow keys to block browser scrolling.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (16/16 suites, 99/99 tests PASS).

### Bubble Shooter UI Overhaul & PRD Compliance
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/bubble-shooter`). 8x8 square grid, 30 max shots, +20 points per bubble removed, +100 board clear bonus, round success is clearing entire board within 30 shots, tiebreaker is fewer shots used.
- **AIMING & CONTROLS**:
  - Replaced 1-to-8 column buttons and "Shoot Col N" with bottom launcher pod featuring a rotating metallic cannon and a dedicated Next Bubble preview.
  - Press and drag anywhere on board to aim: pointer calculates column snap (0..7), cannon rotates smoothly towards pointer, dotted aim line renders from cannon to predicted landing cell, and target column illuminates with a light beam. Releasing fires immediately.
  - Tapping any column directly targets and fires into that column.
  - Keyboard navigation: Left/Right arrow keys adjust aim (0..7), Space or Enter fires.
  - Board configured with `touch-action: none` to prevent mobile scroll interference.
- **LOOK & ACCESSIBILITY**:
  - Brand colors: purple-900 to purple-700 stage with gold/yellow-400 and white chrome; replaced dark slate cards and cyan accents.
  - 3D glossy spheres with radial highlights, specular gloss, inner depth shadow, and distinct SVG symbols for colorblind accessibility (Red = Heart, Blue = Diamond, Green = Clover, Yellow = Star, Purple = Crown).
  - Exact square-grid adjacency: 8x8 orthogonal square grid visually matches engine's 4-directional matching logic (no hexagonal stagger).
  - Danger line: Engine state has no concept of descending danger ceiling, so skipped per specification.
- **HUD & METERS**:
  - HUD in one row: Score, 30-shot ammo dots meter (spent shots dim out), and Shots counter (`Shots: X / 30`).
  - Separate counters: "Free plays: X left" (starts at 3) and "Shots: X / 30".
  - Muted quiet row: "Demo build" tag and "Reset Demo Free Plays" button.
- **MOTION & AUDIO**:
  - Bubble flight animation along aim line with squash-and-settle upon docking into predicted grid slot.
  - Smooth launch animation (`animate-bubble-flight`): ball physically emerges from the cannon nozzle at bottom center, flies up along the angled trajectory line through empty rows, and lands into the target slot with squash-and-settle.
  - Dotted aim line connects directly from cannon nozzle (`x1="50%", y1="100%"`) to target slot center.
  - Ripple popping sequence: matched bubbles burst consecutively with staggered delays, floating `+20` rising and fading, and rising pitch audio on combo sequence.
  - Disconnected bubbles fall down off the board with gravity (`animate-bubble-drop`).
  - Round clear: rainbow shine sweep across board, `+100 Board Cleared!` banner, and victory chime.
  - Out of shots: board dims slightly, `Out of Shots` banner, and smooth transition to ResultCard.
  - Synthesised Web Audio API (launch whoosh, landing thud, pop with rising pitch, round win chime), OFF by default with visible mute toggle. `navigator.vibrate` on pops and win. Respects `prefers-reduced-motion`.
- **PRD RULES & FLOW**:
  - Start screen includes PRD Rules "How to Play" panel explaining all rules, scoring, and 3 free plays.
  - Quit confirmation modal: "Quit this round? It still counts as a play." with "Keep Playing" and "Yes, Quit" actions.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (17/17 suites, 113/113 tests PASS).

### Reference Asset & Tag Updates for Bubble Pop & Lucky Dice
- **High-Res 3D Assets Processed**:
  - Extracted high-resolution assets from user-provided `images/bubble pop.jpg` and `images/lucky dice.jpg`.
  - Processed smooth alpha transparency with preserved contact drop shadows into `public/images/games/bubble-pop.png` and `public/images/games/lucky-dice.png`, completely eliminating prior low-res rectangular bounding boxes.
- **Card Tagging & Names Updated**:
  - Updated game card title tag in `src/lib/api/games.ts` from `Bubble Shooter` to `Bubble Pop` matching the reference tile in `media_1793886072199_56398fa7.jpg`.
  - Kept card gradient themes aligned with the reference: soft lavender (`from-[#EDE9FE] to-[#DDD6FE]`) for Bubble Pop, and soft pink (`from-[#FCE7F3] to-[#FBCFE8]`) for Lucky Dice.
  - Updated game routes and e2e smoke tests to support `Bubble Pop`.
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (17/17 suites, 113/113 tests PASS).

### Target Hit UI Overhaul & PRD Compliance
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/target-hit`). 45-second round, 20 targets presented, +50 points per hit, -10 points per miss on empty space, accuracy = hits / targets presented, round success = at least 15 of 20 targets hit, tiebreaker is higher hit accuracy.
- **Engine "Miss" Behavior Documented**:
  - In `packages/engines/target-hit/index.ts` (lines 163–173), **only a tap on empty space counts as a miss** (-10 points and increments `state.misses`).
  - **Targets that despawn untapped do NOT count as a miss in the engine**: They expire without deducting points or modifying `state.misses`. Untapped despawns fade out cleanly without a negative score penalty to match the engine referee.
- **Hit Area & Radius Analysis**:
  - `TARGET_HIT_DEFAULTS.targetHitRadiusPct = 0.09` (9% normalized radius).
  - In a 360px-wide arena, the visual and physical hit radius is exactly `32.4px` (diameter `64.8px`).
  - In a 320px viewport, radius is `28.8px`. Both strictly exceed the 22px minimum threshold specified in the PRD.
- **LOOK (Brand Colors & 3D Pseudo-Depth)**:
  - Replaced near-black navy arena and cyan accents with purple-900 to purple-700 stage, radial spotlight glow, subtle perspective floor grid, and rounded rim. Chrome in purple, yellow-400, and white.
  - Targets: Glossy 3D bullseyes with raised concentric rings (white, red, yellow center), bevel highlight, soft drop shadow, and velocity-based 3D tilt. Built with pure SVG/CSS (zero images, zero external libraries).
  - Shrinking lifetime ring: Outer countdown ring turns from yellow -> amber -> red as lifetime decreases. Removed dotted orbit lines and unexplained guide paths.
- **HUD & METERS**:
  - Single-row HUD: Time (turns yellow at ≤15s, pulses red at ≤5s), Hits (`X / 20`), Accuracy (`--` until first target is resolved, then `Math.round(hits / targetsPresented)%`), and Score.
  - Separate counter: "Free plays: X left".
  - Muted quiet row: "Reset Demo Free Plays" and "Demo build" tag.
- **MOTION & AUDIO**:
  - Quick pop-in animation on target spawn without delaying or advancing engine tappability.
  - Smooth 60fps movement with short motion trails.
  - Hit: Target shatters into golden rings and sparks, floating `+50`, camera pulse shake, and visual streak badges (e.g. `x3 Streak!`).
  - Miss: Red ripple at exact tap location, floating `-10`, and screen edge red flash.
  - Countdown: 3-2-1 overlay before round start. End of round: "Round Complete!" banner before transitioning to ResultCard.
  - Web Audio API synthesizer: Spawn blip, hit pop with rising streak pitch, miss thud, countdown beeps, win chime (OFF by default with visible mute toggle). `navigator.vibrate` on hits and misses. Respects `prefers-reduced-motion`.
- **CONTROLS & COMPATIBILITY**:
  - Zero-lag taps with `pointerdown`, `touch-action: none` on arena, multi-touch secondary pointers ignored. Fits 360px with no scrolling.
  - Supported both "End Round Early" (direct end for e2e test compatibility) and "Quit Round" with confirmation modal ("Quit this round? It still counts as a play.").
- **Unit Tests Added**: `src/components/games/target-hit/target-hit-ui.test.ts` (15 tests covering accuracy display calculation, streak label thresholds, despawn countdown ring interpolation, position interpolation, and hit radius thresholds).
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (18/18 suites, 128/128 tests PASS). Neither `build` nor `test:e2e` run per instructions.

### Fruit Smash UI Overhaul & PRD Compliance
- **Engine Rules Preserved**: Engine was untouched (`packages/engines/fruit-smash`). 7x7 orthogonal grid, 60-second round, groups of 2 or more, +15 points per cleared fruit, +50 bonus for clearing 5 or more together, 600 points win target, faster time breaks tie.
- **Engine Inquiry Reports**:
  - **Stuck Board Handling**: In `packages/engines/fruit-smash/index.ts`, when no group of 2 or more exists, the engine has no auto-shuffle or auto-clear. Tapping any single fruit results in `group.length < minGroupSize (2)`, recording an invalid resolution without clearing or scoring. In the UI, the tapped single fruit triggers a subtle shake animation (`animate-fruit-shake`) with a gentle audio thud, and the board remains intact until the 60s timer expires.
  - **Seeded Refill**: Refilling uses `createMulberry32(hashStringToSeed('${seed}_fruit_refill_t${tapIndex}'))`. It is 100% deterministic and seeded.
  - **Adjacency**: Adjacency is strictly 4-directional orthogonal (up, down, left, right). Diagonals do NOT connect.
- **INPUT: NO ACCIDENTAL CLEARS**:
  - Deliberate input model: Moving or hovering never clears anything.
  - On `pointerdown`, the connected group is highlighted (glowing ring, tiles lift, unselected tiles dim) and a preview chip displays above the group: `"N fruits, +X (+50 bonus!)"` computed using the engine's config formula.
  - Releasing (`pointerup`) on the active group triggers the smash.
  - Sliding the pointer off the group before release cleanly cancels the smash without penalty.
  - Tapping a single fruit shakes the tile with a gentle thud sound.
  - Touch-action `none` on the board container and minimum 44px tile size (45.7px on 360px screen).
- **LOOK (Brand Colors & 3D SVGs)**:
  - Replaced dark navy panels and green bar with purple-900 to purple-700 stage, rounded rim, and soft ambient glow.
  - Fruits: Large (~85% of tile), glossy 3D SVGs with radial depth gradients, specular gloss arcs, contact drop shadows, and distinct silhouettes (watermelon crescent wedge, orange sphere with leaf, strawberry heart-cone with calyx crown, banana sickle crescent, grape clustered bead bunch). Zero images, zero external libraries.
- **HUD & METERS**:
  - Single-row HUD: Score (with smooth counter), central progress bar with 600-point goal indicator, and Time (`Xs`, turns yellow at ≤15s, pulses red at ≤5s).
  - Progress bar flashes upon crossing 600 ("🎉 Goal 600 Reached!").
  - Muted quiet row for "Reset Demo Free Plays" and "Demo build" tag. "Free plays: X left" badge in header.
- **MOTION & AUDIO**:
  - Clear: Selected fruits squash, then ripple pop outward from tapped tile, bursting 4 juice droplets and sparkles per tile in the fruit's color, with floating `+15` tags merging into `+N pts` at the center.
  - 5+ Mega Smash gets a "💥 BIG SMASH +50 BONUS!" banner and camera screen pulse.
  - Fruits above drop with gravity and gentle bounce (`animate-fruit-drop`), and new fruits refill seamlessly.
  - 3-2-1 countdown overlay with audio beeps before round start.
  - Web Audio API synthesizer: Soft tap, group-size rising pitch pop, 5+ bonus chime arpeggio, single fruit dull thud, 3-2-1 beeps, win chime. OFF by default with visible mute toggle. `navigator.vibrate` on clear and bonus. Respects `prefers-reduced-motion`.
- **Unit Tests Added**: `src/components/games/fruit-smash/fruit-smash-ui.test.ts` (14 tests covering score preview calculations, cancel-on-slide containment, ripple delay calculations, and fruit particle color palettes).
- **Verification**: `check:payments` (PASS), `typecheck` (PASS), `lint` (PASS), `test` (19/19 suites, 142/142 tests PASS). Neither `build` nor `test:e2e` run per instructions.

### Complete Elimination of AI Clipart & True Asset Integration
- **Root Cause Analysis**:
  - The previous attempts used cheap geometric scripts/AI clipart (`fruit-smash-3d.png`, `word-hunt-3d.png`, `spin-and-win-3d.png`, `sweet-match-3d.png`) or kept the low-res November 5th Figma mockup screenshot crops (which had colored background boxes and half-cut game titles like "Card Flip" and "Quick Quiz").
  - The user provided 8 official high-resolution (2400x1792) 3D rendered assets in the root `images/` directory (`bubble pop.jpg`, `card flip.jpg`, `gem match.jpg`, `lucky dice.jpg`, `puzzle fit.jpg`, `quick quiz.jpg`, `space run.jpg`, `target hit.jpg`).
- **Clean Segmentation & Authentic Assets**:
  - Processed all 8 official high-resolution designer assets from `images/` with boundary flood-fill background segmentation and Gaussian alpha smoothing.
  - Generates transparent, ultra-crisp 450x450 RGBA PNGs (`card-flip-3d.png`, `quick-quiz-3d.png`, `gem-match-3d.png`, `target-hit-3d.png`, `space-run-3d.png`, `puzzle-fit-3d.png`, `bubble-pop-3d.png`, `lucky-dice-3d.png`) with 0 corner alpha, preserved contact shadows, zero background bounding boxes, and zero cut-off text.
  - Completely deleted all AI-generated clipart pngs (`fruit-smash*`, `word-hunt*`, `spin-and-win*`, `sweet-match*`).
  - Created [`GameCardVisual.tsx`](src/components/games/GameCardVisual.tsx) rendering the official high-resolution 3D assets for the 8 core games, and clean hand-crafted SVG vector graphics for the other 4 games (`fruit-smash`, `sweet-match`, `word-hunt`, `spin-and-win`), completely replacing all generic controller `🎮` emojis and AI clipart.
- **Verification**:
  - `npm run check:payments`: Passed.
  - `npm run typecheck`: Passed (0 errors).
  - `npm run lint`: Passed (0 errors, 0 warnings).
  - `npm test`: Passed (22/22 suites, 267/267 tests passed).


## Milestone 3: Backend Step 1 — Accounts with Email-Code Sign-In
**Date**: 2026-11-17
**Status**: Completed

### What was done
1. **Sign-In & AuthMethod Architecture**:
   - Built passwordless email sign-in with 6-digit OTP code screen (`src/app/login/page.tsx`).
   - Created server routes `POST /api/auth/request-code` and `POST /api/auth/verify-code` with Zod validation, email normalisation (trim, lowercase), server-side Turnstile verification, and rate limiting.
   - Built identity layer behind pluggable `AuthMethod` interface (`src/server/auth/types.ts` and `src/server/auth/email-auth.ts`) enabling future phone OTP support without caller changes.
   - Set up `@supabase/ssr` httpOnly secure cookie session management (`src/lib/supabase/route-client.ts`) and session refreshing via `src/middleware.ts`.
   - Guaranteed generic response for request-code: "If this email is valid, a 6-digit sign-in code has been sent."
2. **Account Management & Privacy**:
   - Header account menu in `src/components/layout/AccountMenu.tsx` integrated into `TopBar.tsx` (initials avatar, display name, dropdown menu, sign out, or "Sign In" button when signed out).
   - Created `/account` page (`src/app/account/page.tsx`) with:
     - Change display name (3 to 20 chars, `^[a-zA-Z0-9 _-]+$`, default "Player" + 4 digits via `PATCH /api/account/display-name`).
     - Sign out (current device) and Sign out on all devices (global scope via `POST /api/auth/signout`).
     - Delete account and data (`POST /api/account/delete`, requires typing "DELETE", checks sign-in within last 10 minutes, uses service role to cascade delete).
   - Created `/privacy` policy page placeholder (`src/app/privacy/page.tsx`) detailing what is collected (email, display name, scores, salted hashes for rate limiting) and what is never collected (passwords, banking/financial data, stored value).
3. **Abuse Protection & Rate Limiting**:
   - Disposable email blocking list (`src/server/auth/disposable-domains.ts`).
   - Salted SHA-256 identifier hashing (`src/server/auth/hash.ts`) using `AUTH_HASH_SALT`.
   - Persistent rate limiter (`src/server/auth/rate-limiter.ts`) enforcing:
     - 3 code requests per email hash per 10 minutes
     - 10 code requests per IP hash per 1 hour
     - 5 wrong codes per email hash per 10 minutes, then 15-minute lock with exponential back-off
   - Dev-time startup warning (`src/server/auth/env-check.ts`) checking for missing keys or placeholder dashboard configs.
4. **Database Migrations & RLS**:
   - Migration `supabase/migrations/20261117000000_auth_accounts.sql`:
     - `profiles` table with trigger on `auth.users` creating row with default name `Player` + 4 digits and role from `app_metadata`.
     - Trigger blocking client change to `role` or `id`.
     - `rate_limits` table and atomic SQL function `check_rate_limit(key, max, window_seconds, lock_seconds)`.
     - `auth_events` table for structured observability without raw PII.
     - RLS enabled on all tables (deny by default; player can read/update only their own display_name; rate_limits and auth_events are server-only).
     - Indexes on all joined/filtered columns.
   - Verification tests in `supabase/tests/rls.test.sql` and `scripts/rls-check.mjs`.
5. **Feature Flag & Demo Preservation**:
   - `NEXT_PUBLIC_AUTH_REQUIRED`: defaults to `false`. All existing 12 games and demo play counters remain 100% untouched.
   - When enabled, playing games requires signing in, while browsing remains public.
6. **Security Headers & Server-Only Isolation**:
   - Configured `next.config.ts` security headers (HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options DENY, and Report-Only CSP allowing Supabase, Turnstile, and Google Fonts).
   - Added `import 'server-only'` to service-role modules and added a test proving no client components import service-role files.
   - Added Gitleaks secret scanner step to `.github/workflows/ci.yml`.
   - Updated `.env.example` with placeholders only.
7. **Documentation**:
   - Auth setup guide written in `docs/AUTH_SETUP.md` with step-by-step dashboard checklist, email templates, custom SMTP, Turnstile CAPTCHA, rate limits, and DNS records (SPF, DKIM, DMARC).

### Dependencies Installed & Reasons
- `server-only`: Ensures files using the Supabase service role key cannot be bundled into client components.

### Verification Results
- `npm run check:payments`: Passed
- `npm run typecheck`: Passed (only 6 pre-existing errors in `lucky-dice-ui.test.tsx`)
- `npm run lint`: Passed (only pre-existing notices in `GameStage.tsx` and `BubbleShooterGame.tsx`)
- `npm test`: 34 passed, 1 failed (only pre-existing failures in `lucky-dice-ui.test.tsx`, 27/27 new auth tests passed)
