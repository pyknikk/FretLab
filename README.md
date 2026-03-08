# FretLab

FretLab is a single-page guitar + music theory studio with 10 integrated tools:

1. Fretboard trainer game
2. Chord progression builder + explainer
3. Solo phrase analyzer
4. Ear training (intervals + chord quality)
5. CAGED + triads visualizer
6. Smart practice planner with adaptive weakness tracking
7. Song chord theory breakdown
8. Riff generator with tab export + backing groove
9. Chord-to-scale recommender
10. Rhythm reading + groove trainer

## Getting started

### Option A: Open directly
Open `index.html` in any modern browser.

### Option B: Run a local server (recommended)
From the project root:

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

## Scripts

```bash
npm run check
npm run test
```

## Project structure

- `index.html` UI layout and feature panels
- `styles.css` theme, responsive design, and component styling
- `app.js` feature orchestration and UI interactions
- `js/core/constants.js` shared music constants and mappings
- `js/core/theory.js` parsing, harmony analysis, and recommendation logic
- `js/core/audio.js` WebAudio helpers
- `js/core/rhythm.js` rhythm scoring logic
- `tests/theory.test.mjs` theory/parser regression tests

## Notes

- User progress is stored in browser `localStorage`.
- Audio playback requires user interaction first due browser autoplay policies.
