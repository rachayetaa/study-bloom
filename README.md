# STUDY BLOOM

**Find your rhythm. Focus on what matters.**

Study Bloom is a quiet, Japanese-inspired Pomodoro timer for focused study sessions. Its visual language takes cues from washi paper, botanical stationery, muted matcha greens and soft sakura pink. The interface is intentionally calm: the timer stays central, while progress and settings remain simple and easy to reach.

## Features

- 25-minute focus, 5-minute short break and 15-minute long break defaults.
- Start, pause, reset and manual session switching.
- Deadline-based countdown using the system clock, so the timer catches up accurately after a background tab becomes active again.
- Automatic transition after a completed session; every fourth completed focus session is followed by a long break.
- Animated circular progress indicator and a completed-focus-session tracker.
- Editable focus, break and daily-goal durations.
- Optional two-tone sound notification generated with the Web Audio API (no audio asset required).
- Daily motivational note, subtle falling sakura petals and reduced-motion support.
- Keyboard shortcuts: `Space` to start/pause and `R` to reset (shortcuts are ignored while typing or while settings are open).
- LocalStorage persistence for preferences and the current day's completed focus sessions.
- Responsive layout, semantic HTML, visible keyboard focus and accessible labels.
- Dynamic browser-tab title while the timer is running.

## Files

```text
study-bloom/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Run locally

1. Download or clone this repository.
2. Keep all four files in the same folder.
3. Open `index.html` in a modern browser.

No build step, package manager, backend or framework is required. A local static server is optional; for example, the VS Code Live Server extension can serve the folder.

## Deploy with GitHub Pages

1. Create a GitHub repository (suggested name: `study-bloom`).
2. Add `index.html`, `style.css`, `script.js` and `README.md` to the repository root.
3. Push or upload the files to the default branch.
4. Open **Settings → Pages** in the repository.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select your default branch and the `/ (root)` folder, then save.
7. Wait for the Pages deployment to finish. Your site will be available at `https://YOUR-USERNAME.github.io/study-bloom/`.

## Customising the design

The palette, typography and spacing tokens are defined near the top of `style.css` in `:root`. Timer defaults and the daily goal are in the `DEFAULTS` object in `script.js`. Users can also adjust durations and sound from the settings dialog; those preferences are stored in their browser.

## Notes on timer behaviour

The countdown is calculated from an absolute deadline (`Date.now()`), rather than subtracting one second per interval. This prevents the timer from drifting when the browser throttles background tabs. The current running state is intentionally not restored after a full page reload; a fresh page load begins with the selected session reset to its configured duration. Completed focus-session count and preferences persist for the local calendar day, and the count resets when a new day is detected.

The long-break rule is one long break after every four completed focus sessions. Completing a break returns the timer to focus.

## Credits

- **Fonts:** [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) and [DM Sans](https://fonts.google.com/specimen/DM+Sans), served by Google Fonts. If the fonts cannot load, the page falls back to system serif and sans-serif fonts.
- **Decorative details:** The Japanese character, CSS-drawn progress ring, inline settings/reset icons, and sakura-petal animation are implemented directly in the project. No third-party illustration or image assets are used.
- **Sound:** Generated in-browser with the Web Audio API; no external audio file is used.

The project is an original implementation and does not use a third-party Pomodoro template.

## Browser support

Designed for current versions of Chrome, Safari, Firefox and Edge. The timer itself works offline after the page assets have loaded; Google Fonts require an internet connection unless cached by the browser.
