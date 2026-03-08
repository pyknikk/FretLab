export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const ENHARMONIC = {
  DB: "C#",
  EB: "D#",
  GB: "F#",
  AB: "G#",
  BB: "A#",
  CB: "B",
  FB: "E",
  "E#": "F",
  "B#": "C",
};

// E A D G B E (low -> high)
export const STRING_TUNING = [4, 9, 2, 7, 11, 4];

export const STRING_NAMES_LOW_TO_HIGH = ["E", "A", "D", "G", "B", "e"];
export const STRING_NAMES_HIGH_TO_LOW = [...STRING_NAMES_LOW_TO_HIGH].reverse();

export const INTERVALS = {
  P1: 0,
  m2: 1,
  M2: 2,
  m3: 3,
  M3: 4,
  P4: 5,
  b5: 6,
  P5: 7,
  m6: 8,
  M6: 9,
  m7: 10,
  M7: 11,
};

export const SCALE_PATTERNS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  majorPent: [0, 2, 4, 7, 9],
  minorPent: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  altered: [0, 1, 3, 4, 6, 8, 10],
};

export const MOOD_PROGRESSIONS = {
  uplifting: ["I", "V", "vi", "IV"],
  moody: ["i", "VI", "III", "VII"],
  jazzy: ["ii7", "V7", "Imaj7", "VI7"],
  cinematic: ["i", "bVI", "bIII", "bVII"],
};

export const ROMAN_MAP = {
  I: { degree: 0, quality: "maj" },
  ii: { degree: 2, quality: "min" },
  iii: { degree: 4, quality: "min" },
  IV: { degree: 5, quality: "maj" },
  V: { degree: 7, quality: "maj" },
  vi: { degree: 9, quality: "min" },
  vii: { degree: 11, quality: "dim" },
  i: { degree: 0, quality: "min" },
  III: { degree: 3, quality: "maj" },
  VI: { degree: 8, quality: "maj" },
  VII: { degree: 10, quality: "maj" },
  bIII: { degree: 3, quality: "maj" },
  bVI: { degree: 8, quality: "maj" },
  bVII: { degree: 10, quality: "maj" },
  ii7: { degree: 2, quality: "m7" },
  V7: { degree: 7, quality: "7" },
  Imaj7: { degree: 0, quality: "maj7" },
  VI7: { degree: 9, quality: "7" },
};

export const CAGED_WINDOWS = {
  C: [0, 4],
  A: [2, 6],
  G: [4, 8],
  E: [7, 11],
  D: [9, 11],
};
