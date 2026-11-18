# Audio Credits & Licences — Sharp Sharp Wins

Every audio asset used in Sharp Sharp Wins must be documented in this table with its verified source and licence.

| File Path | Event / Purpose | Source / Origin | Licence | Description |
|---|---|---|---|---|
| Procedural Synthesis | `tap`, `click` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Procedural 800Hz-400Hz frequency downward sweep (12ms) |
| Procedural Synthesis | `flip`, `card-flip` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Dual sine tone rapid arpeggio (350Hz -> 520Hz, 40ms) |
| Procedural Synthesis | `match`, `gem-match` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | High chime chord (C6-E6-G6, 120ms decaying shimmer) |
| Procedural Synthesis | `pop`, `bubble-pop` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Resonant bubble pop bandpass pulse (450Hz -> 900Hz, 35ms) |
| Procedural Synthesis | `win`, `victory` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Ascending triumphal fanfare (C5-E5-G5-C6, 450ms) |
| Procedural Synthesis | `lose`, `game-over` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Descending minor triad tone (A4-F4-D4, 300ms) |
| Procedural Synthesis | `tick`, `countdown` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Wooden metronome click / short percussive blip (880Hz, 15ms) |
| Procedural Synthesis | `bonus`, `streak` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Shimmering bell harmonic run with exponential gain decay (220ms) |
| Procedural Synthesis | `countdown-go` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Bright double chime (1046Hz, 180ms) |
| Procedural Synthesis | `spin`, `wheel-tick` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Mechanical wheel flapper tick (1200Hz high-pass impulse, 8ms) |
| Procedural Synthesis | `land`, `drop` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Soft tactile wooden thud (180Hz low-pass thud, 45ms) |
| Procedural Synthesis | `roll`, `dice-tumble` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Multi-bounce rattling percussion impulse train (95ms) |
| Procedural Synthesis | `shoot`, `laser` | Built-in Web Audio API Synthesizer (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Retro arcade pitch sweep (1200Hz -> 200Hz sawtooth, 60ms) |
| Procedural Synthesis | `ambient-loop` | Built-in Web Audio API Ambient Generator (`SoundManager.ts`) | CC0 1.0 Universal / Public Domain | Sub-bass harmonic drone with gentle low-pass filter LFO |
| Procedural Synthesis | `engine-loop` (space-run) | Built-in Web Audio API — SpaceRunAudio.ts | CC0 1.0 Universal / Public Domain | 3-layer jet engine: brown-noise lowpass + sawtooth tremolo + bandpass hiss, panned to lane |
| Procedural Synthesis | `lane-shift` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | 180 ms bandpass noise whoosh sweeping 400→2200→600 Hz |
| Procedural Synthesis | `token-pickup` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Two stacked sine/triangle tones a fifth apart sweeping upward (~250 ms), pitch-jittered ±3% |
| Procedural Synthesis | `near-miss` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Fast Doppler whoosh, bandpass noise 3500→180 Hz over 300 ms |
| Procedural Synthesis | `gate-warning` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Quiet sonar-style double ping (1760→880 Hz, two pulses 100 ms apart) |
| Procedural Synthesis | `asteroid-rumble` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Short 200 ms noise burst through 220 Hz lowpass |
| Procedural Synthesis | `collision` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Layered explosion: falling lowpass noise (3kHz→120Hz/600ms) + 70→30 Hz sub sine + crackle grains, ~1.2 s |
| Procedural Synthesis | `win` (space-run) | Built-in Web Audio API — SoundManager.ts (generic `win` case) | CC0 1.0 Universal / Public Domain | Ascending heroic fanfare (C5-E5-G5-C6, stacked fifths, 450 ms) |
| Procedural Synthesis | `countdown-tick` (space-run) | Built-in Web Audio API — SoundManager.ts `playSynthesized` | CC0 1.0 Universal / Public Domain | Radar-style sine ping (1200→900 Hz, 55 ms) |
| Procedural Synthesis | `countdown-go` (space-run) | Built-in Web Audio API — SoundManager.ts (generic `countdown-go` case) | CC0 1.0 Universal / Public Domain | Bright single chime (1046 Hz, 190 ms) |
| Procedural Synthesis | `ui-tap` (space-run) | Built-in Web Audio API — SoundManager.ts (generic `ui-tap` case) | CC0 1.0 Universal / Public Domain | Short 700→320 Hz sine blip (25 ms) |
| public/audio/space-run/engine-loop.ogg | `engine-loop` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Loop-ready OGG of jet turbine (seamless 2–4 s loop) |
| public/audio/space-run/lane-shift.ogg | `lane-shift` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 180 ms whoosh SFX |
| public/audio/space-run/token-pickup.ogg | `token-pickup` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 250 ms energy chime SFX |
| public/audio/space-run/near-miss.ogg | `near-miss` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 300 ms Doppler whoosh |
| public/audio/space-run/gate-warning.ogg | `gate-warning` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Repeating sonar ping |
| public/audio/space-run/asteroid-rumble.ogg | `asteroid-rumble` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 200 ms low rumble |
| public/audio/space-run/collision.ogg | `collision` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 1.2 s explosion SFX |
| public/audio/space-run/win.ogg | `win` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 1.5 s heroic fanfare |
| public/audio/space-run/countdown-tick.ogg | `countdown-tick` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Radar ping (short) |
| public/audio/space-run/countdown-go.ogg | `countdown-go` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Rising "GO!" sweep |
| public/audio/space-run/ui-tap.ogg | `ui-tap` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Menu tap click |
| Procedural Synthesis | `swap` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Soft airy tick 1400→750 Hz (24 ms) |
| Procedural Synthesis | `invalid-swap` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Low rounded "bonk" 190→85 Hz (90 ms) |
| Procedural Synthesis | `match-pop` (sweet-match) | Built-in Web Audio API — SweetMatchAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Bubble pop (420→920 Hz) + glass chime partial on C-major pentatonic ladder |
| Procedural Synthesis | `group-4` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Sparkle arpeggio (C5-E5-G5-C6 ascending, 280 ms) |
| Procedural Synthesis | `cascade-tier-2`..`cascade-tier-6` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Stacked fifths shimmer stingers + soft 32-65 Hz sub thump for tier 4+ (450 ms) |
| Procedural Synthesis | `gravity-land` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Quiet wooden tick 480→140 Hz (20 ms) |
| Procedural Synthesis | `goal-reached` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Bright pentatonic shimmer fanfare (C5-D5-E5-G5-A5, 1.25 s) |
| Procedural Synthesis | `time-warning` (sweet-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Wooden double metronome blip (80 ms) |
| Procedural Synthesis | `gem-swap` (gem-match) | Built-in Web Audio API — GemMatchAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Crisp stone/glass slide click (1800→820 Hz, 20 ms) |
| Procedural Synthesis | `crystal-shatter` (gem-match) | Built-in Web Audio API — GemMatchAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Glass ping on pentatonic pitch ladder + 2.76x non-harmonic glass overtone + crystal shatter transient |
| Procedural Synthesis | `unused-move-tick` (gem-match) | Built-in Web Audio API — GemMatchAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Rising crystalline tick ascending from 659 Hz upwards (+10 pts per pip finale) |
| Procedural Synthesis | `target-reached` (gem-match) | Built-in Web Audio API — SoundManager.ts | CC0 1.0 Universal / Public Domain | Ascending crystalline major bell fanfare (1.25 s) |
| Procedural Synthesis | `music` (gem-match) | Built-in Web Audio API — GemMatchAudio.ts | CC0 1.0 Universal / Public Domain | Calm ambient dual-sine/triangle warm pad + light pentatonic glass arpeggio loop |
| Procedural Synthesis | `deal` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Soft paper slide per card (50 ms) |
| Procedural Synthesis | `flip-up` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Light snap frequency upward sweep (320→680 Hz, 40 ms) |
| Procedural Synthesis | `flip-back` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Softer felt thud (240→120 Hz, 55 ms) |
| Procedural Synthesis | `match` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Bright chime with C-major pentatonic pitch ladder + harmonic overtone |
| Procedural Synthesis | `mismatch` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Low soft thud downward sweep (160→80 Hz, 90 ms) |
| Procedural Synthesis | `time-warning-tick` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Woodblock tick (980→620 Hz, 35 ms) |
| Procedural Synthesis | `time-up` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Gentle descending mellow chime (C5→G4→E4→C4, 450 ms) |
| Procedural Synthesis | `music` (card-flip) | Built-in Web Audio API — CardFlipAudio.ts | CC0 1.0 Universal / Public Domain | 100 BPM light upbeat marimba pluck melody + simple bass + shaker loop |
| Procedural Synthesis | `wind-up` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Rising mechanical ratchet click train (350→720 Hz ascending, 280 ms) |
| Procedural Synthesis | `peg-tick` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Wooden-plastic flapper snap on peg (1400→480 Hz with ±3% jitter, 15 ms) |
| Procedural Synthesis | `landing` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Heavy mechanical landing thud (240→70 Hz) + resonant Bb major bell (1174.66 Hz D6, 420 ms) |
| Procedural Synthesis | `reward-badge` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | 3-note glockenspiel motif in Bb major (Bb5→D6→F6, 350 ms) |
| Procedural Synthesis | `reward-points` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Warm Bb major brass stab chord + rising glockenspiel run (550 ms) |
| Procedural Synthesis | `done` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Celebratory Bb major brass fanfare stabs (750 ms) |
| Procedural Synthesis | `music` (spin-and-win) | Built-in Web Audio API — SpinAndWinAudio.ts | CC0 1.0 Universal / Public Domain | 100 BPM Bb-major festive carnival loop with muted brass bass & glockenspiel accents |
| Procedural Synthesis | `cup-shake` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Dry wooden dice rattle in leather cup with oscillating stereo panning |
| Procedural Synthesis | `throw` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Short air whoosh (highpass noise sweep) and leather cup slap (180 ms) |
| Procedural Synthesis | `bounce` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Solid wooden clack on felt table per actual bounce, decaying in volume & pitch, panned per die |
| Procedural Synthesis | `settle` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Muffled felt table landing thump (75→35 Hz, 85 ms) |
| Procedural Synthesis | `result-tick` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Tactile wood/felt tick for sum count (24 ms) |
| Procedural Synthesis | `double` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Piano chord and shaker flourish in Ab major (Ab3-C4-Eb4-Ab4, 450 ms) |
| Procedural Synthesis | `lucky-7-or-11` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Upright acoustic walking-bass lick in Ab major (Ab2→C3→Eb3→F3, 500 ms) |
| Procedural Synthesis | `charm-collected` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Warm vibraphone ting in Ab major with natural tremolo (Eb5/Ab5, 600 ms) |
| Procedural Synthesis | `points-count` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Soft swing tick ladder with ascending pentatonic intervals |
| Procedural Synthesis | `done` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts & SoundManager.ts | CC0 1.0 Universal / Public Domain | Brief celebratory swing horn lick in Ab major (Eb4→F4→Ab4, 650 ms) |
| Procedural Synthesis | `music` (lucky-dice) | Built-in Web Audio API — LuckyDiceAudio.ts | CC0 1.0 Universal / Public Domain | 96 BPM Ab-major medium swing loop with walking upright bass, brushed snare, and electric piano comping |

| public/audio/lucky-dice/cup-shake.mp3 | `cup-shake` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Looping wooden dice shake in leather cup |
| public/audio/lucky-dice/throw.mp3 | `throw` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 180 ms air whoosh & leather slap |
| public/audio/lucky-dice/bounce.mp3 | `bounce` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Wooden dice clack on felt table |
| public/audio/lucky-dice/settle.mp3 | `settle` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Muffled felt table thump |
| public/audio/lucky-dice/result-tick.mp3 | `result-tick` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Short sum counter tick |
| public/audio/lucky-dice/double.mp3 | `double` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Ab major piano flourish |
| public/audio/lucky-dice/lucky-7-or-11.mp3 | `lucky-7-or-11` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Walking bass lick |
| public/audio/lucky-dice/charm-collected.mp3 | `charm-collected` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Vibraphone ting |
| public/audio/lucky-dice/points-count.mp3 | `points-count` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Swing points tick ladder |
| public/audio/lucky-dice/done.mp3 | `done` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | Swing horn completion lick |
| public/audio/lucky-dice/music.mp3 | `music` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 96 BPM medium swing loop |

| public/audio/spin-and-win/wind-up.mp3 | `wind-up` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 280 ms ratchet click train |
| public/audio/spin-and-win/peg-tick.mp3 | `peg-tick` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 15 ms flapper click |
| public/audio/spin-and-win/landing.mp3 | `landing` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 450 ms thud + bell |
| public/audio/spin-and-win/reward-badge.mp3 | `reward-badge` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 350 ms glockenspiel motif |
| public/audio/spin-and-win/reward-points.mp3 | `reward-points` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 550 ms brass stab + glock run |
| public/audio/spin-and-win/done.mp3 | `done` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 750 ms brass fanfare |

| public/audio/sweet-match/swap.mp3 | `swap` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 25 ms airy tick |
| public/audio/sweet-match/invalid-swap.mp3 | `invalid-swap` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 90 ms wooden bonk |
| public/audio/sweet-match/match-pop.mp3 | `match-pop` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 180 ms bubble chime pop |
| public/audio/sweet-match/group-4.mp3 | `group-4` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 280 ms sparkle arpeggio |
| public/audio/sweet-match/cascade-tier-2.mp3 | `cascade-tier-2` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 350 ms Nice stinger |
| public/audio/sweet-match/cascade-tier-3.mp3 | `cascade-tier-3` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 380 ms Great stinger |
| public/audio/sweet-match/cascade-tier-4.mp3 | `cascade-tier-4` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 420 ms Super stinger |
| public/audio/sweet-match/cascade-tier-5.mp3 | `cascade-tier-5` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 450 ms Mega stinger |
| public/audio/sweet-match/cascade-tier-6.mp3 | `cascade-tier-6` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 480 ms Epic stinger |
| public/audio/sweet-match/gravity-land.mp3 | `gravity-land` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 25 ms wooden tick |
| public/audio/sweet-match/goal-reached.mp3 | `goal-reached` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 1.2 s shimmer fanfare |
| public/audio/sweet-match/time-warning.mp3 | `time-warning` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 80 ms soft tick |
| public/audio/sweet-match/win.mp3 | `win` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 1.2 s victory jingle |
| public/audio/sweet-match/lose.mp3 | `lose` file override | TEMPLATE — no file added yet | — MUST be recorded before adding file — | 1.0 s gentle soft jingle |

> **Licence Standard:** No external audio file may be added to `public/audio/` unless it is CC0, Public Domain, or licensed under an open MIT/Apache 2.0 asset grant with no non-commercial restrictions, and documented in this file prior to commit.

