# Lucky Dice Audio Files Specification

This document details the audio asset specification for **Lucky Dice** in Sharp Sharp Wins. 

When audio files matching the exact filenames listed below are placed in `public/audio/lucky-dice/`, the shared `SoundManager` preloads them and automatically prioritizes them over the procedural Web Audio API synthesis fallback. If any file is absent, `SoundManager` seamlessly uses the physical procedural synthesizer with zero dropped frames or errors.

## Audio Event Manifest (`public/audio/lucky-dice/`)

| Event Name | Filename | Ideal Duration | Format & Specs | Plain Description / Search Keywords |
| :--- | :--- | :--- | :--- | :--- |
| `cup-shake` | `cup-shake.mp3` | 0.8s - 1.2s (loopable) | 44.1kHz, 16-bit, stereo MP3 | Wooden dice shaking and rattling inside a thick leather dice cup. Muffled, dry wooden clicks and leather friction. |
| `throw` | `throw.mp3` | 0.25s - 0.4s | 44.1kHz, 16-bit, stereo MP3 | Whoosh of dice cast into the air with a soft leather cup release snap. |
| `bounce` | `bounce.mp3` | 0.08s - 0.15s | 44.1kHz, 16-bit, stereo MP3 | Sharp wooden die hitting a thick felt-covered craps or casino gaming table. Solid wooden impact without plastic click. |
| `settle` | `settle.mp3` | 0.15s - 0.25s | 44.1kHz, 16-bit, stereo MP3 | Low, warm felt thump as tumbling dice lose momentum and slide into a flat rest. |
| `result-tick` | `result-tick.mp3` | 0.05s - 0.08s | 44.1kHz, 16-bit, stereo MP3 | Crisp, clean wooden count tick or peg click for rolling score animations. |
| `double` | `double.mp3` | 0.7s - 1.0s | 44.1kHz, 16-bit, stereo MP3 | Jazzy Ab major piano chord flourish with a warm shaker swirl celebrating matching dice. |
| `lucky-7-or-11` | `lucky-7-or-11.mp3` | 0.6s - 0.9s | 44.1kHz, 16-bit, stereo MP3 | Warm electric piano chime with an upright bass thump on Ab celebrating a Lucky 7 or 11 roll. |
| `charm-collected` | `charm-collected.mp3` | 0.5s - 0.8s | 44.1kHz, 16-bit, stereo MP3 | Delicate wooden xylophone or marimba glissando climbing to Ab5 upon collecting a virtual charm. |
| `points-count` | `points-count.mp3` | 0.3s - 0.5s | 44.1kHz, 16-bit, stereo MP3 | Rhythmic series of rapid wooden clicks counting up round total points. |
| `done` | `done.mp3` | 0.9s - 1.4s | 44.1kHz, 16-bit, stereo MP3 | Gentle, warm jazz cadence in Ab major (Eb7 to Abmaj7) signaling round completion. |
| `ui-tap` | `ui-tap.mp3` | 0.04s - 0.08s | 44.1kHz, 16-bit, stereo MP3 | Subtle, tactile wooden button press on felt. |
| `music-swing-loop` | `music-swing-loop.mp3` | 10.0s - 30.0s (seamless loop) | 44.1kHz, 16-bit, stereo MP3 | 96 BPM medium swing lounge jazz loop: upright walking bass, brushed snare shuffle, electric piano comping in Ab Major. |
| `dice-rattle` | `dice-rattle.mp3` | 0.2s - 0.4s | 44.1kHz, 16-bit, stereo MP3 | Short clash of two wooden dice tumbling against each other in mid-air. |
| `dice-clack` | `dice-clack.mp3` | 0.06s - 0.12s | 44.1kHz, 16-bit, stereo MP3 | Single dry wooden clack of die edge making table contact. |
| `felt-impact` | `felt-impact.mp3` | 0.12s - 0.2s | 44.1kHz, 16-bit, stereo MP3 | Subdued, bassy thump of dice landing flat on dense wool casino felt. |

## Fallback Priority Rule

1. `SoundManager.preloadGameAudio('lucky-dice')` queries `public/audio/lucky-dice/` for each file in the manifest.
2. If an audio file is decoded successfully into `AudioBuffer`, it is cached in `bufferCache`.
3. At playback time, if `soundManager.hasBuffer('lucky-dice', event)` returns `true`, the cached audio buffer is dispatched directly to the SFX bus.
4. If the buffer is not in cache (missing or failed to fetch), `LuckyDiceAudioEngine` falls back dynamically to the procedural physical Web Audio API synthesis engine (using noise grains, wood bandpasses, decaying sine knocks at 180-320Hz, and the 150ms felt-table ConvolverNode ambience).
