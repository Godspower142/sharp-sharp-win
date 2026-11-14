# Android Performance & Feel Test Plan — Sharp Sharp Wins

This checklist verifies the performance, responsive scaling, touch feel, audio latency, and battery/thermal stability across budget and flagship Android devices (tested targeting Chrome on Android 10+, 2GB-3GB RAM devices e.g. Tecno Spark, Infinix Hot, Samsung Galaxy A03/A14, and high-end devices).

---

## 1. General System Verification

| Test Area | Pass Criteria | How to Verify |
|---|---|---|
| **PWA Installation & Manifest** | Web app installs as standalone PWA with purple-900 status bar | Chrome menu &rarr; "Add to Home screen" or "Install App". Inspect `/manifest.json`. |
| **Viewport & Address Bar** | Zero layout shifts or hidden buttons when Chrome address bar collapses/expands | Scroll up/down in game stage; visualViewport adapts dynamically. |
| **Touch Ergonomics** | Zero delay, no double-tap zoom, no pull-to-refresh during game | Tap rapidly across screen. `touch-action: manipulation`, `overscroll-behavior: none`. |
| **Hardware Back Button** | Pressing Android back button opens "Quit this round?" modal without page unload | During any active round, tap Android back button or gesture back. |
| **Audio Backgrounding** | Audio suspends immediately when tab hidden or phone locked; resumes on return | Switch apps or press power button while music/SFX active; verify silence. |
| **Data Cost & Offline Replay** | Replaying a game uses 0 KB of game assets | Open Chrome DevTools Network tab &rarr; reload game after initial play &rarr; 0 network transfers for assets. |

---

## 2. Per-Game Checklist

### 1. Card Flip
- [ ] **Touch Accuracy:** 4x4 card grid tap targets ≥ 48px; no mis-taps between adjacent cards.
- [ ] **Sound Latency:** `flip` sound triggers in < 30ms upon pointerdown.
- [ ] **Thermal Stability:** 10 minutes of repeated rounds maintains ≥ 55 FPS with no device heating.
- [ ] **App Switching:** Minimizing Chrome during a game pauses audio; resumes cleanly on focus.

### 2. Quick Quiz
- [ ] **Touch Accuracy:** All 4 option buttons have touch targets > 48px height.
- [ ] **Audio Feedback:** Correct/wrong tones sound immediately upon answer tap.
- [ ] **Back Button:** Back gesture while countdown is running prompts quit confirm.

### 3. Gem Match
- [ ] **Touch Drag/Swipe:** Pointer gesture allows smooth drag swapping across cells without page scrolling.
- [ ] **Combo Effects:** Cascades respect device tier particle limits (low: 8, mid: 20, high: 40).
- [ ] **Data Used:** Game bundle lazy-loaded under 300 KB.

### 4. Target Hit
- [ ] **Touch Accuracy:** Target hit detection registers accurately on fast taps.
- [ ] **Orientation:** Supports both portrait and landscape mode cleanly via `GameStage`.
- [ ] **Thermal Stability:** Shatter animations maintain 60 FPS on low-tier phones.

### 5. Space Run
- [ ] **Touch Responsiveness:** Sliding ship across 3 lanes responds immediately to pointer events.
- [ ] **Orientation:** Playable in portrait or landscape with responsive 3D runway projection.
- [ ] **Audio Concurrency:** Ship glide, laser, and token sounds remain within 8-voice concurrency cap.

### 6. Sweet Match
- [ ] **Touch Drag:** Smooth drag-and-drop candy swaps with touch-action isolation.
- [ ] **Glow & Shake:** Screen shake and glow pulse degrade smoothly on low-tier devices.

### 7. Fruit Smash
- [ ] **Touch Accuracy:** Selecting adjacent fruit groups highlights without browser context menu.
- [ ] **Juice Particles:** Splash effects respect adaptive tier particle constraints.

### 8. Bubble Shooter
- [ ] **Touch Drag Aim:** Cannon drag aiming follows pointer smoothly on mobile without stutter.
- [ ] **Launch Path:** Bubble flight straight up column animates at solid 60 FPS.

### 9. Puzzle Fit
- [ ] **Touch Drag & Drop:** Jigsaw pieces drag and drop onto 4x3 grid with touch-action: none.
- [ ] **Landscape Mode:** Board and piece trays adapt when device is rotated.

### 10. Word Hunt
- [ ] **Grid Swiping:** Diagonal and straight letter drags track pointer accurately.
- [ ] **Orientation:** Grid scales up on tablets/landscape without clipping.

### 11. Spin & Win
- [ ] **Central Hub:** 76px center SPIN button is easily tapped with one thumb.
- [ ] **Audio Ticks:** Mechanical wheel ticks fire with low latency and cut off cleanly on landing.

### 12. Lucky Dice
- [ ] **Shake & Toss:** 3D dice tumble animation renders with zero frame drops on mid/low tier.
- [ ] **Haptics:** Device vibrates with distinct tactile feedback on landing.

---

## 3. Dev Performance Panel Verification
1. Enable demo tools by setting `NEXT_PUBLIC_DEMO_TOOLS=true` in `.env.local`.
2. Open any game on Android Chrome.
3. Observe floating top-bar badge (`HIGH`, `MID`, or `LOW`).
4. Tap badge to expand performance drawer:
   - Verify `FPS` displays live frame rate.
   - Verify `Dropped` counts frames below 60 FPS.
   - Verify `Heap` displays Chrome JS heap memory usage.

