# ARCHITECTURE.md

## 1. Principles
- **Server is the referee.** Client renders and collects input; server issues seeds, counts plays, verifies and stores scores.
- **Deterministic engines.** Each game's rules are a pure TS reducer with a seeded PRNG, shared by client (play) and server (replay/verify).
- **Mobile data first.** Lazy-load every game; small bundles; works on slow 4G and low-end Android.
- **Payments are a black box** behind `getPayments()` (see `PAYMENTS_BOUNDARY.md`).

## 2. Data model (Supabase / Postgres, RLS on all)
**profiles**: id (= auth uid), display_name, phone, phone_verified bool, role ('player'|'admin'), created_at
**games**: id (text pk, e.g. `card-flip`), name, category, enabled bool, premium bool, rules_version, config jsonb
**game_sessions** (the ledger):
id uuid, user_id, game_id, attempt_number int, access_type ('trial'|'pass'), seed text, rules_version, status ('active'|'finished'|'abandoned'|'invalid'), started_at, ended_at, score int, success bool, tiebreak jsonb, integrity_status ('unverified'|'verified'|'flagged'), action_log jsonb, device_hash, ip_hash
Unique(user_id, game_id, attempt_number)
**personal_bests** (view): best verified score per user/game
**achievements / user_achievements**: badge definitions and awards
**competitions / competition_entries**: Phase 3 only; locked rules_version per event
**audit_logs**: actor, action, target, meta, created_at

Not yours (Claude-owned): `payments`, `passes`, `webhook_events`.

## 3. Access gate (`src/server/sessions/gate.ts`)
```
1. game enabled? else GAME_DISABLED
2. if game.premium is false OR pass active (getPayments().getPassStatus) -> access_type 'pass' when active
3. else trials_used = count(game_sessions where user, game, access_type='trial')
   if trials_used < 3 -> access_type 'trial', attempt_number = trials_used + 1
4. else PASS_REQUIRED
```
If a pass is active, do NOT burn a trial. Trial counters are per game and never reset.

## 4. Session flow
1. `POST /api/sessions/start {gameId}` → gate → insert `active` row → return `{sessionId, seed, config, serverTime}`
2. Client plays using the shared engine, recording `actions: {t, ...}[]` (t = ms since start)
3. `POST /api/sessions/:id/finish {actions}` → server loads the seed, replays through the engine, checks timing, **computes score itself**, stores `score/success/tiebreak/integrity_status`
4. Response → result screen (score, personal best, badges, free plays left)
5. Stale `active` rows past time limit + tolerance → `abandoned` (cron). Resume support via `RESUME_GRACE_SECONDS`.

## 5. Engine interface (`packages/engines`)
```ts
export interface GameResult { score: number; success: boolean; tiebreak: Record<string, number>; }
export interface GameEngine<Config, State, Action> {
  id: string;
  rulesVersion: string;
  createConfig(seed: string): Config;            // uses seeded PRNG (e.g. mulberry32)
  init(config: Config): State;
  reduce(state: State, action: Action & { t: number }): State;
  isFinished(state: State, tMs: number): boolean;
  result(state: State): GameResult;
}
```
Rules: no `Math.random`, no `Date.now` inside engines; integer or fixed-step maths only; 100% unit-tested with golden replays.

## 6. Anti-cheat tiers
| Tier | Method | Games | Championship eligible |
|---|---|---|---|
| A: server-authoritative | Server holds answers, times each response | Quick Quiz | Yes, first |
| B: full replay | Server re-simulates the action log | Card Flip, Gem Match, Puzzle Fit | Yes |
| C: replay + plausibility | Replay plus reaction-time and pattern checks | Target Hit, Space Run | Not until proven |
Always: server timestamps bound the session; reject impossible durations; flag superhuman input rates; never accept a client-sent score.

## 7. API list (MVP)
`POST /api/sessions/start`, `POST /api/sessions/:id/finish`, `GET /api/me/summary` (free plays per game, personal bests, badges), `GET /api/games`, `GET /api/leaderboard?game&period`, admin: `GET/PATCH /api/admin/games`, `GET /api/admin/sessions?flagged=1`. Pass endpoints are PROTECTED.

## 8. Leaderboards (MVP)
Daily/weekly/all-time **achievement** boards from verified sessions only. No cash language. Championship boards come in Phase 3 with their own tables.

## 9. Observability
Log structured events: trial_start, trial_complete, paywall_view, session_flagged. These feed the metrics in the spec (trial start rate, completion, free-to-paid). Never log payment data.
