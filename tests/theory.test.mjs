import assert from "node:assert/strict";
import {
  detectBestKey,
  normalizeNoteName,
  parseChordSymbol,
  parseNoteToken,
  splitTokens,
} from "../js/core/theory.js";
import { scoreTapAccuracy } from "../js/core/rhythm.js";

// Enharmonic and flat parsing
assert.equal(normalizeNoteName("Bb"), "A#");
assert.equal(normalizeNoteName("Eb"), "D#");
assert.equal(parseNoteToken("Gb"), "F#");

// Chord quality parsing
assert.equal(parseChordSymbol("CM7")?.quality, "maj7");
assert.equal(parseChordSymbol("Cmaj7")?.quality, "maj7");
assert.equal(parseChordSymbol("Cm7")?.quality, "m7");
assert.equal(parseChordSymbol("Bb7/F")?.root, "A#");
assert.equal(parseChordSymbol("F#m")?.quality, "min");

// Key detection should identify a plausible center
const progression = splitTokens("Em C G D").map(parseChordSymbol).filter(Boolean);
const bestKey = detectBestKey(progression);
assert.ok(bestKey);
assert.ok(["G major", "E minor"].includes(bestKey.label));

// Rhythm scoring should penalize missed and extra taps
const rhythmResult = scoreTapAccuracy({
  pattern: ["x", "-", "x", "-", "x", "-", "x", "-"],
  tapOffsets: [0, 500, 1010, 1800],
  subdivisionMs: 250,
});
assert.ok(rhythmResult.score < 100);
assert.ok(rhythmResult.missed >= 1 || rhythmResult.extra >= 1);

console.log("theory tests passed");
