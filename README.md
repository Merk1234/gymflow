# GymFlow

A mobile-first workout app with animated exercise demos, goal-based sets/reps, rest timers, and guided treadmill intervals. Plain HTML/CSS/JS, so there's no build step and nothing to install.

## Deploy to GitHub Pages
1. Create a new repo (for example `gymflow`) and upload **every file and folder** here, keeping the `icons/` folder.
2. Go to repo **Settings → Pages → Source: Deploy from a branch → `main` / root → Save**.
3. After about a minute your app is at `https://<your-username>.github.io/gymflow/`.

## Install on iPhone (works offline)
1. Open that URL in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Launch it from the icon. It opens full-screen with no browser bar, and after the first load it works without a connection.

Your weights, set progress, and history are saved on the phone (localStorage). Deleting the Home Screen app clears them.

## Customize
- **Exercises, splits, goals, cardio:** edit `data.js`.
  - In a split, wrap two exercise IDs in brackets to make a superset: `['flatBB', 'pullup']`.
  - Cardio segments are `[label, minutes, mph, incline%]`.
- **Animations:** `figure.js` (each one is two poses, A and B, that the app blends between).
- **Colors:** the variables at the top of `styles.css`.
- **After any change,** bump `VERSION` in `sw.js` (for example `gymflow-v2`) so installed phones pick up the update.

## Files
| File | Purpose |
|---|---|
| `index.html` | App shell, tab bar, rest-timer sheet |
| `styles.css` | Light warm theme, orange accent |
| `figure.js` | Block-figure animation engine and the 24 exercise animations |
| `data.js` | Exercise library, goals, splits, cardio sessions |
| `app.js` | Routing, set tracking, rest timer, cardio player, log |
| `sw.js` / `manifest.webmanifest` / `icons/` | Offline support and Home Screen install |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |
