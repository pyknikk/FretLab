# FretLab

A browser-based guitar and music theory studio: ten practice, analysis, and creation tools in a single page. Plain HTML, CSS, and ES-module JavaScript, with no framework, no build step, and no runtime dependencies.

## Features

**Training**
- **Fretboard trainer**: find target notes on a clickable fretboard, with score and streak tracking.
- **Ear training**: interval drills and chord-quality drills (major, minor, dominant 7, diminished), played back with the Web Audio API.
- **Practice planner**: generates a timed session plan across technique, theory, ear, rhythm, and repertoire, weighted toward the areas you mark as weak. Weakness data is saved in `localStorage`.
- **Rhythm trainer**: tap along to a generated rhythm pattern (button or keyboard) and get an accuracy score that penalizes missed and extra taps.

**Analysis**
- **Chord progression builder**: builds a progression from a key and a mood (uplifting, moody, jazzy, cinematic) and explains each chord's Roman-numeral function.
- **Solo analyzer**: given a key, a progression, solo notes, and a rhythm, it reports the best-fitting scale (major, pentatonics, Dorian), how many phrase anchors land on chord tones, and any rhythmic motif.
- **CAGED and triads visualizer**: shows CAGED shape windows and triad tones on the neck.
- **Song-to-theory breakdown**: detects the likely key center (with alternatives and a confidence score), labels chords as diatonic or borrowed, and flags possible modulations.
- **Chord-to-scale recommender**: for each chord in a progression, lists safe target notes, tension notes, and matching scales.

**Creation**
- **Riff generator**: generates a riff, maps it to playable fret positions, plays a backing groove, and exports the tab as a `.txt` file.

Chord parsing handles common symbols (`C`, `Cm7`, `CM7`, `Cmaj7`, `F#m`, slash chords such as `Bb7/F`) and enharmonic spellings.

## Getting started

The app uses ES modules, so it has to be served over HTTP. Opening `index.html` directly from disk (`file://`) won't work in most browsers.

```bash
git clone https://github.com/pyknikk/FretLab.git
cd FretLab
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Any static file server works; `npx serve` is another option.

Audio starts only after your first click on the page, because browsers block autoplay.

## Tests

You need Node.js 18 or later. Nothing to install.

```bash
npm test        # theory and rhythm regression tests (node:assert)
npm run check   # syntax check of app.js
```

## Project structure

```
index.html              UI layout and the ten feature panels
styles.css              Dark theme and responsive layout
app.js                  Feature wiring and UI interactions
js/core/constants.js    Notes, intervals, tuning, CAGED windows
js/core/theory.js       Chord/note parsing, key detection, harmony analysis, scale recommendations
js/core/audio.js        Web Audio helpers
js/core/rhythm.js       Tap-accuracy scoring
tests/theory.test.mjs   Regression tests for the parser, key detection, and rhythm scoring
```
