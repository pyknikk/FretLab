# FretLab

FretLab is a single-page guitar + music theory app with 10 integrated tools:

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

## Run locally

Open `/Users/pyknikk/Documents/New project/index.html` in a browser.

Recommended local server:

```bash
cd /Users/pyknikk/Documents/New\ project
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Project structure

- `index.html` UI layout and app panels
- `styles.css` visual design + responsive behavior + accessibility styles
- `app.js` feature orchestration and UI behavior
- `js/core/constants.js` musical constants and static mappings
- `js/core/theory.js` parsing, harmonic analysis, key detection, recommenders
- `js/core/audio.js` WebAudio utilities
- `js/core/rhythm.js` rhythm-scoring engine
- `tests/theory.test.mjs` parser/theory regression tests

## Quality checks

```bash
node --check app.js
node tests/theory.test.mjs
```

## Notes

- Progress/weakness data is stored in browser localStorage.
- Audio starts after user interaction because of browser autoplay policies.
