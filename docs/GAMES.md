# GAMES.md

All numbers come from the blueprint (v3.1) and are **initial values to be tuned by playtesting**. Keep them in each engine's `config.ts` with a `RULES_VERSION`. Every game: 3 free plays per account, tracked per game.

## MVP games (build these five)

### 1. Card Flip — Memory (Tier B)
- 8 pairs, 90 s. Flip two at a time; matches stay up.
- Score: 100 per pair + 1 per unused second. **Success:** all 8 pairs in 90 s. **Tiebreak:** fewer flips.
- Verify: seed → deck order; client logs `{t, index}` flips; server replays; rejects flips faster than ~150 ms apart or beyond the time limit.

### 2. Quick Quiz — Knowledge (Tier A)
- 10 questions, 4 options, 10 s each.
- Score: 100 per correct + 10 per unused whole second on a correct answer. **Success:** ≥7 correct. **Tiebreak:** more correct, then lower total response time.
- Verify: server serves one question at a time and never sends the answer key; server times each answer. Needs a vetted question bank (`supabase/seed/questions`), tagged by topic and difficulty, with Nigerian-relevant and general topics. Gp reviews content.

### 3. Gem Match — Logic (Tier B)
- 30 moves, swap to match 3+. 10 per gem; +50 for groups of 4+; after reaching target, +10 per unused move.
- **Success:** ≥700 within 30 moves. **Tiebreak:** fewer moves.
- Verify: seeded board and refills; server re-simulates the move log with the shared engine.

### 4. Target Hit — Accuracy (Tier C)
- 45 s, 20 moving targets. +50 per hit, −10 per miss. Accuracy = hits / 20.
- **Success:** ≥15 of 20. **Tiebreak:** higher accuracy.
- Verify: seeded spawn schedule; client sends `{t, x, y}` taps; server re-runs hit detection; plausibility checks on reaction times and perfect streaks.

### 5. Space Run — Arcade (Tier C)
- Up to 60 s; collision ends the run. +10 per second survived, +5 per token.
- **Success:** survive full 60 s. **Tiebreak:** survival time. Championship runs use an identical seeded course.
- Verify: fixed-timestep deterministic simulation shared by client and server; input log replay.

## Remaining games (build next, one at a time, in order)
| Game | Key rules | Phase |
|---|---|---|
| Sweet Match (was Candy Boom, rename) | 90 s, 10/candy, +20 for 4+, +20 per combo; success 500; tiebreak faster | 2 |
| Fruit Smash | 60 s, 15/fruit, +50 for 5+ cleared; success 600; tiebreak faster | 2 |
| Bubble Shooter | 30 shots, 20/bubble, +100 board clear; success clear in 30 shots; tiebreak fewer shots | 2 |
| Puzzle Fit | 12 pieces, 120 s, +100/piece, −5 wrong, +1 per unused second; success all 12; tiebreak faster | 2 |
| Word Hunt | 90 s, 10 targets, 20 per letter, +100 all ten; success ≥7; needs dictionary | 2 |
| Spin & Win | Spin & Win and Lucky Dice are visible by default; NEXT_PUBLIC_ENABLE_CHANCE_GAMES=false is the kill switch. Virtual non-cash rewards only. | Chance |
| Lucky Dice | Spin & Win and Lucky Dice are visible by default; NEXT_PUBLIC_ENABLE_CHANCE_GAMES=false is the kill switch. Virtual non-cash rewards only. | Chance |

## Championship rules (Phase 3, for later)
Free entry, verified adults 18+, one official attempt per week, one designated game announced in advance (Tier A or B only at first), locked rules version, published tiebreakers, no paid advantage, appeal process. Prize only if funded, announced and legally cleared. Chance games never affect eligibility.

## Per-game checklist
Engine with tests and golden replay • rules screen • result screen • free-play counter • server verification • 360px playable with touch • bundle within budget • RULES_VERSION set.
