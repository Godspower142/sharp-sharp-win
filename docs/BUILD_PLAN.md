# BUILD_PLAN.md

> **Current track: UI first, one step at a time. M10 (Pass UI) is PARKED. Skip it. Do not build or modify anything Wallet/Pass related until Gp unlocks it.**

One milestone at a time. After each, stop for Gp's review. Always start a session with:
> "Read Agent.md, PAYMENTS_BOUNDARY.md, ARCHITECTURE.md, Design.md, GAMES.md. Then do Milestone N from BUILD_PLAN.md. Do not touch protected payment paths."

## Before M1 (Gp, not Antigravity)
- Create repo, add the six docs to `/docs`, add `PROGRESS.md` and `HANDOFF_PAYMENTS.md` (empty).
- Place the payment shell and frozen contract from `PAYMENTS_BOUNDARY.md` §4-5. Add CODEOWNERS, guard script, CI check.
- Create the Supabase project. Decide on legal review and payment provider timeline (parallel, with Claude).

## Milestones
**M1 Scaffold:** Next.js + TS strict + Tailwind, tokens from Design.md, Vitest, Playwright, lint, CI, Supabase clients. *Done when:* app boots, tokens applied, CI green.

**M2 Design system:** all components in Design.md §2 with states, a `/dev/components` page, nav (bottom tabs + desktop sidebar, no Wallet). *Done when:* renders at 360px and 1280px, AA contrast.

**M3 Auth + profiles:** email sign-up/login/recovery, profile row on sign-up, RLS, age line. *Done when:* user can register, log in, see Profile.

**M4 Games catalogue + ledger:** migrations for `profiles, games, game_sessions, audit_logs`, `/api/games`, gate logic (reads `getPayments().getPassStatus`), start/finish routes with Zod, free-play counters. *Done when:* trial counting per game proven by tests, PASS_REQUIRED returned after 3 plays, pass active skips trials (using mock).

**M5 Engine toolkit + Card Flip (the template):** seeded PRNG, engine interface, replay verifier, Card Flip engine + UI + tests + golden replay. *Done when:* server recomputes score from action log; tampered logs are rejected.

**M6 Quick Quiz:** server-authoritative flow, question seed (Gp-approved bank), UI. 

**M7 Gem Match:** engine + replay + UI.

**M8 Target Hit and Space Run:** engines, replay, plausibility flags, UI.

**M9 Results, bests, badges, leaderboards:** result screen, personal bests, basic achievements, achievement leaderboards (verified only).

**M10 [PARKED, DO NOT START] Pass UI (against the contract, mock mode):** PassStatusPill, PaywallSheet, My Pass screen, expiry display, receipts list. *Done when:* works end to end with `PAYMENTS_MODE=mock`; no payment logic written.

**M11 Admin:** enable/disable games, rules versions, flagged sessions, metrics events.

**M12 Hardening:** performance budgets, Slow-4G tests, offline handling, rate limits, RLS audit, accessibility pass, privacy/terms placeholders.

## In parallel (Claude, via Gp)
Payment module behind `PaymentsFacade`: gateway, signed webhooks, idempotency, passes, receipts, failure handling. Swap the mock out when ready.

## Prompts for tricky steps
**M4:** "Implement the access gate exactly as ARCHITECTURE.md §3. Write tests for: new user (3 trials), 4th attempt blocked, per-game independence, active pass doesn't consume trials. Use the mock payments facade only."
**M5:** "Build the engine toolkit and Card Flip. No Math.random or Date.now in engines. Server must recompute the score from the action log; add tests with a tampered log."
**M10:** "Build Pass UI only against src/contracts/payments.ts. Do not create or edit any file in a protected path. If something is missing, add it to HANDOFF_PAYMENTS.md."

## Review checklist for Gp after each milestone
Protected paths untouched • no fake numbers • no wallet traces • server decides scores • tests pass • 360px works • PROGRESS.md updated.
