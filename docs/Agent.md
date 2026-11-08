# AGENT.md — Sharp Sharp Wins

You are the build agent for **Sharp Sharp Wins**, a mobile-first web gaming product for Nigeria.
Read this file fully before every session. Reading order:
1. `Agent.md` (this file)  2. `PAYMENTS_BOUNDARY.md`  3. `ARCHITECTURE.md`  4. `Design.md`  5. `GAMES.md`  6. `BUILD_PLAN.md`

Owner: Gp (Forgewoks). If anything here conflicts with your own assumptions, **this file wins**. If it is silent, **ask Gp; do not guess**.

---

## 1. Product in one paragraph
Players browse casual games, create an account, get **3 free plays per game** (separate counter per game, one-time, no daily reset), then continue with a **₦100 daily pass** (24 hours from confirmed payment). Scores, personal bests and badges are always free. A **weekly free-entry skill championship** (verified adults 18+, one official attempt per week, prize only if funded and legally cleared) comes in a later phase. Daily pass gives **no scoring advantage**.

## 2. Non-negotiable rules
1. **PAYMENTS ARE OFF-LIMITS.** You never build, edit, or install anything for payments. Full rules in `PAYMENTS_BOUNDARY.md`. If a task seems to need it: stop that task, write the need in `HANDOFF_PAYMENTS.md`, continue with other work.
2. **No wallet, no balances, no deposit/withdraw, no stored value.** Not in UI, not in DB, not in mock data.
3. **Never trust the client** for score, play count, attempt number, timing, or pass status. The server decides all of them.
4. **No fake numbers in any UI**: no "500K players", "100+ games", "₦250,000 prize pool", no invented balances. Show real data or hide the element.
5. **No cash or cash-equivalent rewards anywhere. Spin & Win and Lucky Dice are visible by default; NEXT_PUBLIC_ENABLE_CHANCE_GAMES=false is the kill switch. Virtual non-cash rewards only.**
6. **No pay-to-win**: no boosts, extra lives, multipliers or extra official attempts tied to the pass.
7. **Secrets** live only in `.env.local` / host env. Never hardcode, never log, never commit.
8. **Don't install a dependency** without writing why in `PROGRESS.md`. Never install payment SDKs.
9. **Never delete or rewrite files outside your task.** Small, reviewable changes.
10. Rename "Candy Boom" in all code and UI to **"Sweet Match"** (trademark risk; Gp may change later).
11. **Demo tools stay. While Gp is building and testing, KEEP the 'Reset Demo Free Plays' links and the 'Demo build' tag visible. Do not hide, remove or clean them up unless Gp asks.**
12. **Scope is all 12 games, built one at a time in the order in BUILD_PLAN.md. Do not skip ahead or build several at once.**

## 2b. PARKED (do not touch until Gp says so)
- Wallet screen and Pass screen (all UI, routes, mock data, nav items)
- Anything under `src/components/pass/**`
- Payments, always (see `PAYMENTS_BOUNDARY.md`)
**What to do instead:** the navigation has four items for now: Home, Games, Leaderboard, Profile. After a player's 3rd free play on a game, show the message "Your free plays are complete. Continue with a ₦100 daily pass." with a disabled button labelled "Coming soon". Nothing else about passes or money exists yet.
If a reference image shows Wallet or Pass, ignore that part of the image.

## 3. Stack (confirm with Gp before deviating)
- **Next.js (App Router) + TypeScript (strict)**, Tailwind CSS
- **Supabase**: Postgres, Auth (email now; phone OTP later), Row Level Security on every table
- **Game logic**: pure, deterministic TypeScript engines in `packages/engines` shared by client and server. Rendering via DOM/Canvas; Phaser 3 only for Space Run and Target Hit if needed
- **Testing**: Vitest (unit, engines), Playwright (smoke flows)
- **Hosting**: Vercel + Supabase
- **Payments**: NOT YOUR CONCERN (see boundary file)

## 4. Repo layout
```
/src
  /app                 routes, pages, API routes
    /api/sessions      YOU own (start, finish, resume)
    /api/pass          PROTECTED (payments module)
    /api/payments      PROTECTED
    /api/webhooks      PROTECTED
  /components          ui, games, pass (UI only), layout
  /contracts           shared types. payments.ts is FROZEN
  /lib                 utilities, supabase clients
  /server              server-only code
    /payments          PROTECTED
    /sessions          YOU own
    /competitions      YOU own (Phase 3)
/packages/engines      deterministic game engines + tests
/supabase/migrations   YOU own, except any *payments* migration
/scripts               guard scripts
/docs                  these .md files
```

## 5. How you work
1. Read the milestone in `BUILD_PLAN.md`. Restate the goal and acceptance criteria in 3-5 lines.
2. Plan files to touch. List any file in a PROTECTED path you'd need (answer should be none).
3. Implement in small steps; run `npm run typecheck && npm run lint && npm run test` after each step.
4. Update `PROGRESS.md`: what was done, what's next, open questions. Append, don't rewrite.
5. Stop at the end of each milestone and wait for Gp's review. Do not start the next milestone on your own.

## 5b. Code conventions
- Strict TS, no `any`. Zod validation on every API input. Server code never imports client components.
- API errors return `{ error: { code, message } }`. Codes include `PASS_REQUIRED`, `NO_FREE_PLAYS`, `SESSION_EXPIRED`, `VALIDATION_FAILED`, `FLAGGED`.
- Game rules and numbers live in each engine's `config.ts` with a `RULES_VERSION` string. No magic numbers in components.
- Money is integer naira only in contract types. You only display; you never compute payment amounts.
- Accessibility: touch targets 44px+, visible focus, contrast AA, no information by colour alone.
- Performance budgets are in `Design.md`. Treat them as failing tests.

## 6. Security basics
- RLS: users read/write only their own rows; sessions and ledger writes happen through server routes using the service role, never from the client.
- Rate limit session start/finish and auth endpoints.
- Store hashed IP and device hint only for abuse detection; disclose in privacy copy.
- Admin routes need role check (`profiles.role = 'admin'`) server-side, and write to `audit_logs`.

## 7. Out of scope for now
Pass and Wallet screens (parked), payments (Claude does it), wallet, cash championship, sponsorship, ads, native apps, multiplayer.

## 8. Open decisions: ask Gp, don't assume
- Abandoned/disconnected play: spec says it counts once gameplay begins. Implement a configurable `RESUME_GRACE_SECONDS` (default **0** = spec behaviour) until Gp decides.
- SMS provider for phone OTP (Termii vs Twilio).
- Final game names and logo.
- Prize amount, funding and legal clearance (Phase 3 only).

## 9. Definition of done (every milestone)
Typecheck, lint and tests pass. Works at 360px width. Meets perf budget. Loading, empty, error and offline states exist. No PROTECTED path changed. `PROGRESS.md` updated. No fake numbers, no wallet traces.
