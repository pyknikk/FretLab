import {
  ENHARMONIC,
  INTERVALS,
  MOOD_PROGRESSIONS,
  NOTES,
  ROMAN_MAP,
  SCALE_PATTERNS,
} from "./constants.js";

const ROMAN_ROLE = {
  I: "home base",
  i: "tonic center",
  ii: "predominant",
  ii7: "smooth setup",
  IV: "lift",
  V: "dominant pull",
  V7: "strong tension",
  vi: "relative minor color",
  VI: "dramatic color",
  VII: "modal edge",
  bVI: "borrowed darkness",
  bIII: "heroic color",
  bVII: "anthemic release",
  Imaj7: "lush resolution",
  VI7: "turnaround tension",
};

export function normalizeNoteName(raw) {
  if (!raw) return null;
  const m = `${raw}`.trim().match(/^([A-Ga-g])([#bB]?)/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const accidental = m[2] === "#" ? "#" : m[2] ? "B" : "";
  const key = `${letter}${accidental}`;

  if (accidental === "B") return ENHARMONIC[key] || null;
  if (accidental === "#") return ENHARMONIC[key] || (NOTES.includes(key) ? key : null);
  return NOTES.includes(letter) ? letter : null;
}

export function noteIndex(note) {
  const normalized = normalizeNoteName(note);
  return normalized ? NOTES.indexOf(normalized) : -1;
}

export function noteAt(index) {
  return NOTES[(index + 120) % 12];
}

export function splitTokens(text) {
  return (text || "")
    .trim()
    .split(/[\s,|]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function parseNoteToken(token) {
  const m = `${token || ""}`.trim().match(/^([A-Ga-g])([#bB]?)/);
  if (!m) return null;
  return normalizeNoteName(`${m[1]}${m[2] || ""}`);
}

export function parseChordSymbol(raw) {
  const symbol = `${raw || ""}`.trim();
  if (!symbol) return null;

  // Ignore slash-bass when determining chord quality/root function.
  const bare = symbol.split("/")[0].trim();
  const m = bare.match(/^([A-Ga-g])([#bB]?)(.*)$/);
  if (!m) return null;

  const root = normalizeNoteName(`${m[1]}${m[2] || ""}`);
  if (!root) return null;

  const token = `${m[3] || ""}`.replace(/[()]/g, "").trim();
  const tokenLower = token.toLowerCase();

  let quality = "maj";
  if (/maj7|ma7|Δ7/.test(token) || /M7/.test(token)) {
    quality = "maj7";
  } else if (/m7|min7|mi7|-7/.test(tokenLower)) {
    quality = "m7";
  } else if (/dim|o/.test(tokenLower)) {
    quality = "dim";
  } else if (/^m(?!aj)|^min|^-/.test(tokenLower)) {
    quality = "min";
  } else if (/7|9|11|13/.test(tokenLower)) {
    quality = "7";
  }

  return {
    root,
    rootIndex: noteIndex(root),
    quality,
    token,
    symbol: bare,
  };
}

export function chordIntervals(quality) {
  switch (quality) {
    case "min":
      return [0, 3, 7];
    case "dim":
      return [0, 3, 6];
    case "maj7":
      return [0, 4, 7, 11];
    case "m7":
      return [0, 3, 7, 10];
    case "7":
      return [0, 4, 7, 10];
    default:
      return [0, 4, 7];
  }
}

export function chordTones(chordObj) {
  if (!chordObj) return [];
  return chordIntervals(chordObj.quality).map((step) => noteAt(chordObj.rootIndex + step));
}

export function scaleNotes(key, scaleName) {
  const root = noteIndex(key);
  const pattern = SCALE_PATTERNS[scaleName] || SCALE_PATTERNS.major;
  return pattern.map((step) => noteAt(root + step));
}

export function qualitySuffix(quality) {
  if (quality === "maj") return "";
  if (quality === "min") return "m";
  if (quality === "dim") return "dim";
  if (quality === "maj7") return "maj7";
  if (quality === "m7") return "m7";
  if (quality === "7") return "7";
  return "";
}

export function buildProgressionFromMood(key, mood) {
  const romans = MOOD_PROGRESSIONS[mood] || MOOD_PROGRESSIONS.uplifting;
  const chords = romans
    .map((roman) => {
      const spec = ROMAN_MAP[roman];
      if (!spec) return null;
      const root = noteAt(noteIndex(key) + spec.degree);
      return `${root}${qualitySuffix(spec.quality)}`;
    })
    .filter(Boolean);

  return {
    romans,
    chords,
  };
}

export function explainRoman(romans) {
  return romans.map((roman) => `${roman}: ${ROMAN_ROLE[roman] || "function"}`).join(" | ");
}

export function detectRhythmicMotif(parts) {
  if (!parts.length) return "No rhythm input, assumed free phrasing.";
  const joined = parts.join(" ");
  const half = Math.floor(parts.length / 2);

  if (half > 1 && parts.slice(0, half).join(" ") === parts.slice(half, half * 2).join(" ")) {
    return "Repeating motif in first two cells.";
  }
  if (/(1\/16)/.test(joined)) return "Dense subdivision injects urgency.";
  if (parts.includes("1/4")) return "Quarter-note anchors create phrasing clarity.";
  return "Mostly through-composed rhythm.";
}

function qualityFamily(quality) {
  if (quality === "maj" || quality === "maj7") return "maj";
  if (quality === "min" || quality === "m7") return "min";
  if (quality === "7") return "dom";
  return "dim";
}

function modeProfile(tonic, mode) {
  const tonicIdx = noteIndex(tonic);
  const dominant = noteAt(tonicIdx + 7);

  if (mode === "minor") {
    const roots = [0, 2, 3, 5, 7, 8, 10].map((step) => noteAt(tonicIdx + step));
    const expectedFamilies = ["min", "dim", "maj", "min", "min|dom", "maj", "maj"];
    return {
      scaleSet: new Set(scaleNotes(tonic, "minor")),
      expected: Object.fromEntries(roots.map((root, idx) => [root, expectedFamilies[idx]])),
      tonic,
      dominant,
      mode,
    };
  }

  const roots = [0, 2, 4, 5, 7, 9, 11].map((step) => noteAt(tonicIdx + step));
  const expectedFamilies = ["maj", "min", "min", "maj", "maj|dom", "min", "dim"];
  return {
    scaleSet: new Set(scaleNotes(tonic, "major")),
    expected: Object.fromEntries(roots.map((root, idx) => [root, expectedFamilies[idx]])),
    tonic,
    dominant,
    mode,
  };
}

function isFamilyCompatible(expectedGroup, actualFamily) {
  if (!expectedGroup) return false;
  return expectedGroup.split("|").includes(actualFamily);
}

function scoreKeyCandidate(chords, tonic, mode) {
  if (!chords.length) return null;

  const profile = modeProfile(tonic, mode);
  let score = 0;

  chords.forEach((chord, idx) => {
    const inScale = profile.scaleSet.has(chord.root);
    const family = qualityFamily(chord.quality);

    if (inScale) score += 2;
    else score -= 1;

    if (isFamilyCompatible(profile.expected[chord.root], family)) score += 1.2;
    else if (inScale) score -= 0.4;

    if (chord.root === profile.tonic) score += 0.8;
    if (family === "dom" && chord.root === profile.dominant) score += 0.8;

    if (idx === 0 && chord.root === profile.tonic) score += 1.5;
    if (idx === chords.length - 1 && chord.root === profile.tonic) score += 2.2;
  });

  const chordCount = Math.max(1, chords.length);
  return {
    tonic,
    mode,
    label: `${tonic} ${mode}`,
    score: Number((score / chordCount).toFixed(2)),
    scaleSet: profile.scaleSet,
    expected: profile.expected,
  };
}

export function detectLikelyKeys(chords, limit = 3) {
  const candidates = [];
  NOTES.forEach((tonic) => {
    candidates.push(scoreKeyCandidate(chords, tonic, "major"));
    candidates.push(scoreKeyCandidate(chords, tonic, "minor"));
  });

  return candidates
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function detectBestKey(chords) {
  return detectLikelyKeys(chords, 1)[0] || null;
}

export function annotateChordStatus(chord, keyCandidate) {
  if (!chord || !keyCandidate) return "unknown";
  return keyCandidate.scaleSet.has(chord.root) ? "diatonic" : "borrowed";
}

export function detectModulation(chords) {
  if (chords.length < 4) return "No clear modulation.";

  const half = Math.floor(chords.length / 2);
  const first = detectBestKey(chords.slice(0, half));
  const second = detectBestKey(chords.slice(half));

  if (!first || !second) return "No clear modulation.";
  if (first.label !== second.label && Math.abs(first.score - second.score) <= 2.5) {
    return `Possible modulation: ${first.label} -> ${second.label}`;
  }
  return "No clear modulation.";
}

export function recommendForChord(chord) {
  const tones = chordTones(chord);
  if (chord.quality === "maj" || chord.quality === "maj7") {
    return {
      safe: tones,
      tension: [noteAt(chord.rootIndex + 2), noteAt(chord.rootIndex + 6)],
      scales: ["Ionian", "Lydian", "Major Pentatonic"],
    };
  }
  if (chord.quality === "min" || chord.quality === "m7") {
    return {
      safe: tones,
      tension: [noteAt(chord.rootIndex + 2), noteAt(chord.rootIndex + 9)],
      scales: ["Dorian", "Aeolian", "Minor Pentatonic"],
    };
  }
  if (chord.quality === "7") {
    return {
      safe: tones,
      tension: [noteAt(chord.rootIndex + 1), noteAt(chord.rootIndex + 8)],
      scales: ["Mixolydian", "Altered", "Half-Whole Diminished"],
    };
  }
  return {
    safe: tones,
    tension: [noteAt(chord.rootIndex + 1), noteAt(chord.rootIndex + 9)],
    scales: ["Locrian", "Chromatic Approach"],
  };
}

export function intervalTarget(root, intervalName) {
  return noteAt(noteIndex(root) + INTERVALS[intervalName]);
}
