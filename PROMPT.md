# Rebuild / Extend Prompt

Paste this into Claude, along with the current files if you're extending the app.

---

**Role:** You are a senior front-end engineer and product designer building a mobile-first Progressive Web App (PWA).

**Goal:** Build "GymFlow," a workout app I will host on GitHub Pages and install on my iPhone with Add to Home Screen. It must work offline.

**Hard constraints**
- Plain HTML, CSS, and vanilla JS. No frameworks, no build step, no CDN dependencies. Use relative paths so it works under `/<repo>/`.
- Files: `index.html`, `styles.css`, `app.js`, `data.js`, `figure.js`, `sw.js`, `manifest.webmanifest`, `icons/` (PNG 192, 512, 180 apple-touch), `.nojekyll`, `README.md`.
- iPhone: `viewport-fit=cover`, safe-area insets, `apple-mobile-web-app-capable`, 44px tap targets, no hover-only interactions.
- Persist the goal, weights per exercise, in-progress sets, and history in localStorage.

**Design system**
- Light theme: warm off-white `#FAF7F2` background, charcoal `#1E1E22` text, single vivid orange accent `#F05A28`, and a soft orange radial glow.
- Rounded cards (20px) with thin `#ECE6DE` borders, a geometric system sans-serif, generous whitespace, and minimal clutter.
- A frosted bottom tab bar: Train, Cardio, Log.

**Exercise visuals**
- An SVG "block figure" engine: limbs are thick rounded line segments driven by forward kinematics (torso, upper arm, forearm, thigh, shin angles).
- Each exercise is two poses (A and B) eased back and forth. Working limbs are orange, the rest charcoal, and equipment is drawn as simple shapes (plates, dumbbells, cables, benches, treadmill).
- Support side and front views, a pinned joint (feet on the floor, hands on the bar), and far-side limbs for walking and alternating curls.
- Run a single requestAnimationFrame loop at about 30fps and respect `prefers-reduced-motion`.

**Features**
1. **Goal selector** (Strength, Hypertrophy, Endurance) that sets sets, reps, and rest separately for compound and accessory lifts.
2. **Splits:** Upper/Lower (4 days), Push/Pull/Legs, and Arnold (Chest+Back as antagonist supersets, Shoulders+Arms, Legs).
3. **Workout screen:** animated demo, muscles, form cue, tappable set buttons, a weight stepper (±5 lb), progress bar, superset grouping, and an auto rest timer (+15s/skip, based on timestamps so it survives screen lock, with a beep or vibration).
4. **Cardio:** incline walk (3.5 mph at 6, 7, or 8% incline, 30–45 min selectable), Easy run (6.0 mph), Tempo (7.0 mph), and Interval Levels 1–4 that build up to 9.0 mph sprints. The guided player shows the current speed and incline, a countdown, the next segment, and a timeline, and keeps the screen awake with the Wake Lock API.
5. **Log:** saved sessions and 7-day stats.

**Exercises:** [paste exercise list]

**Deliverable:** Complete file contents for each file, then deploy and iPhone-install steps. Before finishing, test at 390×844 and check that there are no console errors.

---

### Extension ideas
- Per-exercise progression suggestions (for example, add 5 lb when all sets hit the top of the rep range).
- Swap an exercise for an alternative on the fly.
- Export or import history as JSON for backups.
