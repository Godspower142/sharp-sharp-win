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
