import {
  CAGED_WINDOWS,
  INTERVALS,
  NOTES,
  STRING_NAMES_HIGH_TO_LOW,
  STRING_NAMES_LOW_TO_HIGH,
  STRING_TUNING,
} from "./js/core/constants.js";
import {
  annotateChordStatus,
  buildProgressionFromMood,
  chordIntervals,
  chordTones,
  detectBestKey,
  detectLikelyKeys,
  detectModulation,
  detectRhythmicMotif,
  explainRoman,
  intervalTarget,
  noteAt,
  noteIndex,
  parseChordSymbol,
  parseNoteToken,
  qualitySuffix,
  recommendForChord,
  scaleNotes,
  splitTokens,
} from "./js/core/theory.js";
import { beep, midiToFreq } from "./js/core/audio.js";
import { scoreTapAccuracy } from "./js/core/rhythm.js";

const WEAKNESS_KEY = "fretlab-weakness";
const MAX_SESSION_SCORE = 9999;

const dom = {
  streakBadge: byId("streakBadge"),
  sessionBadge: byId("sessionBadge"),
  focusBadge: byId("focusBadge"),

  challengeType: byId("challengeType"),
  startTrainer: byId("startTrainer"),
  trainerPrompt: byId("trainerPrompt"),
  trainerTime: byId("trainerTime"),
  trainerScore: byId("trainerScore"),
  trainerStreak: byId("trainerStreak"),
  fretboardGrid: byId("fretboardGrid"),

  progKey: byId("progKey"),
  progMood: byId("progMood"),
  buildProgression: byId("buildProgression"),
  progressionOutput: byId("progressionOutput"),
  progressionExplain: byId("progressionExplain"),

  soloKey: byId("soloKey"),
  soloProg: byId("soloProg"),
  soloNotes: byId("soloNotes"),
  soloRhythm: byId("soloRhythm"),
  analyzeSolo: byId("analyzeSolo"),
  soloResult: byId("soloResult"),

  earMode: byId("earMode"),
  earNew: byId("earNew"),
  earPlay: byId("earPlay"),
  earPrompt: byId("earPrompt"),
  earChoices: byId("earChoices"),
  earFeedback: byId("earFeedback"),

  cagedKey: byId("cagedKey"),
  cagedShape: byId("cagedShape"),
  triadType: byId("triadType"),
  renderCaged: byId("renderCaged"),
  cagedBoard: byId("cagedBoard"),
  cagedNote: byId("cagedNote"),

  practiceMinutes: byId("practiceMinutes"),
  practiceLevel: byId("practiceLevel"),
  generatePractice: byId("generatePractice"),
  practicePlan: byId("practicePlan"),

  songChords: byId("songChords"),
  analyzeSong: byId("analyzeSong"),
  songResult: byId("songResult"),

  riffKey: byId("riffKey"),
  riffScale: byId("riffScale"),
  riffFeel: byId("riffFeel"),
  riffDifficulty: byId("riffDifficulty"),
  generateRiff: byId("generateRiff"),
  playGroove: byId("playGroove"),
  exportTab: byId("exportTab"),
  riffTab: byId("riffTab"),

  scaleProg: byId("scaleProg"),
  recommendScales: byId("recommendScales"),
  scaleResult: byId("scaleResult"),

  rhythmBpm: byId("rhythmBpm"),
  rhythmDiff: byId("rhythmDiff"),
  startRhythm: byId("startRhythm"),
  tapRhythm: byId("tapRhythm"),
  rhythmPattern: byId("rhythmPattern"),
  rhythmStatus: byId("rhythmStatus"),
};

const appState = {
  sessionScore: 0,
  streak: 0,
  fretTrainer: {
    time: 60,
    timer: null,
    score: 0,
    streak: 0,
    running: false,
    challenge: null,
  },
  ear: {
    answer: null,
    mode: "interval",
  },
  practiceWeakness: loadWeakness(),
  lastRiffTab: "",
  grooveTimer: null,
  rhythm: {
    pattern: [],
    startMs: 0,
    tapOffsets: [],
    metronomeTimer: null,
    finishTimer: null,
    running: false,
    bpm: 90,
    gridSize: 12,
    subdivisionMs: 0,
  },
};

bootstrap();

function bootstrap() {
  [dom.progKey, dom.soloKey, dom.cagedKey, dom.riffKey].forEach((select) => fillKeyOptions(select));

  bindFretboardTrainer();
  bindProgressionBuilder();
  bindSoloAnalyzer();
  bindEarTrainer();
  bindCagedVisualizer();
  bindPracticePlanner();
  bindSongBreakdown();
  bindRiffGenerator();
  bindScaleRecommender();
  bindRhythmTrainer();
  bindInterfaceExperience();

  renderFretboardBase();
  renderCagedBoard();

  dom.progressionOutput.textContent = "Pick a key and mood, then generate a progression.";
  dom.scaleResult.textContent = "Enter a progression to get per-chord scale guidance.";
  dom.songResult.textContent = "Paste chords and run breakdown for key and harmony insights.";

  updateHeader();
}

function byId(id) {
  return document.getElementById(id);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomItem(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function fillKeyOptions(select) {
  select.innerHTML = "";
  NOTES.forEach((note) => {
    const option = document.createElement("option");
    option.value = note;
    option.textContent = note;
    select.appendChild(option);
  });
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function applySessionScore(delta) {
  appState.sessionScore = clamp(appState.sessionScore + delta, 0, MAX_SESSION_SCORE);
  updateHeader();
}

function updateHeader() {
  dom.streakBadge.textContent = `Streak: ${appState.streak}`;
  dom.sessionBadge.textContent = `Session Score: ${appState.sessionScore}`;

  const maxWeakness = Object.entries(appState.practiceWeakness).sort((a, b) => b[1] - a[1])[0]?.[0] || "balanced";
  dom.focusBadge.textContent = `Focus: ${capitalize(maxWeakness)}`;
}

/* -----------------------------
   1) Fretboard Trainer
----------------------------- */

function bindFretboardTrainer() {
  dom.startTrainer.addEventListener("click", startTrainer);
}

function renderFretboardBase() {
  dom.fretboardGrid.innerHTML = "";

  for (let stringIdx = 5; stringIdx >= 0; stringIdx -= 1) {
    for (let fret = 0; fret <= 11; fret += 1) {
      const note = noteAt(STRING_TUNING[stringIdx] + fret);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "fret-cell";
      cell.dataset.note = note;
      cell.dataset.string = `${stringIdx + 1}`;
      cell.dataset.fret = `${fret}`;
      cell.textContent = note;
      cell.setAttribute("aria-label", `String ${stringIdx + 1} fret ${fret}, note ${note}`);
      cell.addEventListener("click", () => handleFretGuess(cell));
      dom.fretboardGrid.appendChild(cell);
    }
  }
}

function clearFretFeedback() {
  dom.fretboardGrid.querySelectorAll(".fret-cell").forEach((cell) => {
    cell.classList.remove("hit", "miss");
  });
}

function startTrainer() {
  if (appState.fretTrainer.timer) clearInterval(appState.fretTrainer.timer);

  appState.fretTrainer.time = 60;
  appState.fretTrainer.score = 0;
  appState.fretTrainer.streak = 0;
  appState.fretTrainer.running = true;

  dom.trainerTime.textContent = "60";
  dom.trainerScore.textContent = "0";
  dom.trainerStreak.textContent = "0";
  clearFretFeedback();
  renderTrainerPrompt();

  appState.fretTrainer.timer = setInterval(() => {
    appState.fretTrainer.time -= 1;
    dom.trainerTime.textContent = `${appState.fretTrainer.time}`;

    if (appState.fretTrainer.time <= 0) {
      clearInterval(appState.fretTrainer.timer);
      appState.fretTrainer.running = false;
      dom.trainerPrompt.textContent = `Round complete. Final score: ${appState.fretTrainer.score}`;
    }
  }, 1000);
}

function renderTrainerPrompt() {
  const type = dom.challengeType.value;
  const root = randomItem(NOTES) || "C";

  if (type === "note") {
    const target = randomItem(NOTES) || "C";
    appState.fretTrainer.challenge = {
      type,
      targetNotes: [target],
      text: `Find note: ${target}`,
    };
  } else if (type === "interval") {
    const intervalNames = ["m3", "M3", "P4", "P5", "m7", "M2"];
    const intervalName = randomItem(intervalNames) || "P5";
    const target = intervalTarget(root, intervalName);
    appState.fretTrainer.challenge = {
      type,
      targetNotes: [target],
      text: `From ${root}, locate interval ${intervalName} (target note ${target})`,
    };
  } else {
    const quality = randomItem(["maj", "min", "7"]) || "maj";
    const chord = { root, rootIndex: noteIndex(root), quality };
    const tones = chordTones(chord);
    appState.fretTrainer.challenge = {
      type,
      targetNotes: tones,
      text: `Hit any ${root}${quality === "maj" ? "" : quality} chord tone (${tones.join(" / ")})`,
    };
  }

  dom.trainerPrompt.textContent = appState.fretTrainer.challenge.text;
}

function handleFretGuess(cell) {
  if (!appState.fretTrainer.running || !appState.fretTrainer.challenge) return;

  const isHit = appState.fretTrainer.challenge.targetNotes.includes(cell.dataset.note);
  cell.classList.remove("hit", "miss");
  void cell.offsetWidth;
  cell.classList.add(isHit ? "hit" : "miss");

  if (isHit) {
    appState.fretTrainer.score += 1;
    appState.fretTrainer.streak += 1;
    appState.streak = Math.max(appState.streak, appState.fretTrainer.streak);
    applySessionScore(2);
  } else {
    appState.fretTrainer.streak = 0;
    applySessionScore(-1);
  }

  dom.trainerScore.textContent = `${appState.fretTrainer.score}`;
  dom.trainerStreak.textContent = `${appState.fretTrainer.streak}`;
  updateHeader();
  renderTrainerPrompt();
}

/* -----------------------------
   2) Progression Builder
----------------------------- */

function bindProgressionBuilder() {
  dom.buildProgression.addEventListener("click", () => {
    const key = dom.progKey.value;
    const mood = dom.progMood.value;
    const progression = buildProgressionFromMood(key, mood);

    dom.progressionOutput.textContent = `${key} ${mood}: ${progression.chords.join(" - ")}`;
    dom.progressionExplain.textContent = explainRoman(progression.romans);
  });
}

/* -----------------------------
   3) Solo Analyzer
----------------------------- */

function bindSoloAnalyzer() {
  dom.analyzeSolo.addEventListener("click", () => {
    const key = dom.soloKey.value;
    const chords = splitTokens(dom.soloProg.value).map(parseChordSymbol).filter(Boolean);
    const notes = splitTokens(dom.soloNotes.value).map(parseNoteToken).filter(Boolean);
    const rhythm = splitTokens(dom.soloRhythm.value);

    if (!notes.length) {
      dom.soloResult.textContent = "No valid solo notes found.";
      return;
    }

    const pools = {
      major: new Set(scaleNotes(key, "major")),
      minorPent: new Set(scaleNotes(key, "minorPent")),
      majorPent: new Set(scaleNotes(key, "majorPent")),
      dorian: new Set(scaleNotes(key, "dorian")),
    };

    const fit = Object.entries(pools)
      .map(([name, noteSet]) => {
        const insideCount = notes.filter((note) => noteSet.has(note)).length;
        return { name, pct: Math.round((insideCount / notes.length) * 100) };
      })
      .sort((a, b) => b.pct - a.pct);

    let chordToneAnchors = 0;
    chords.forEach((chord, idx) => {
      const tones = chordTones(chord);
      const phraseNote = notes[idx % notes.length];
      if (tones.includes(phraseNote)) chordToneAnchors += 1;
    });

    const motif = detectRhythmicMotif(rhythm);
    const strongest = fit[0];

    dom.soloResult.textContent = [
      `Best scale fit: ${strongest.name} (${strongest.pct}% notes inside)`,
      `Chord-tone targeting: ${chordToneAnchors}/${Math.max(chords.length, 1)} phrase anchors`,
      `Motif check: ${motif}`,
      `Takeaway: The line works by emphasizing stable notes and returning to ${notes[0]}.`,
    ].join("\n");
  });
}

/* -----------------------------
   4) Ear Training
----------------------------- */

function bindEarTrainer() {
  dom.earNew.addEventListener("click", generateEarPrompt);
  dom.earPlay.addEventListener("click", playEarPrompt);
}

function generateEarPrompt() {
  const mode = dom.earMode.value;
  appState.ear.mode = mode;
  appState.ear.answer = null;
  dom.earFeedback.textContent = "";
  dom.earChoices.innerHTML = "";

  const root = randomItem(NOTES) || "C";

  if (mode === "interval") {
    const choices = ["m2", "M2", "m3", "M3", "P4", "P5", "m7"];
    const answer = randomItem(choices) || "P4";
    appState.ear.answer = {
      type: "interval",
      root,
      answer,
      target: intervalTarget(root, answer),
    };
    dom.earPrompt.textContent = `Interval drill: identify the distance from ${root}.`;
    choices.forEach((choice) => renderEarChoice(choice));
  } else {
    const choices = ["major", "minor", "dominant7", "diminished"];
    const answer = randomItem(choices) || "major";
    appState.ear.answer = {
      type: "quality",
      root,
      answer,
    };
    dom.earPrompt.textContent = `Chord quality drill on root ${root}.`;
    choices.forEach((choice) => renderEarChoice(choice));
  }
}

function renderEarChoice(label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice-btn";
  button.textContent = label;
  button.addEventListener("click", () => {
    if (!appState.ear.answer) return;

    const isCorrect = label === appState.ear.answer.answer;
    dom.earFeedback.textContent = isCorrect
      ? `Correct. Fretboard tie-in: play around ${shapeHint(appState.ear.answer.root)}.`
      : `Not quite. Correct answer: ${appState.ear.answer.answer}.`;

    applySessionScore(isCorrect ? 2 : -1);
  });
  dom.earChoices.appendChild(button);
}

function shapeHint(root) {
  const idx = noteIndex(root);
  const fret = (idx + 5) % 12;
  return `5th string, fret ${fret}`;
}

async function playEarPrompt() {
  const prompt = appState.ear.answer;
  if (!prompt) {
    dom.earFeedback.textContent = "Generate a prompt first.";
    return;
  }

  const rootMidi = 57 + noteIndex(prompt.root); // around A3
  beep({ freq: midiToFreq(rootMidi), startOffset: 0, length: 0.4, type: "triangle" });

  if (prompt.type === "interval") {
    beep({
      freq: midiToFreq(rootMidi + INTERVALS[prompt.answer]),
      startOffset: 0.55,
      length: 0.4,
      type: "triangle",
    });
    return;
  }

  const chordSteps =
    prompt.answer === "major"
      ? [0, 4, 7]
      : prompt.answer === "minor"
      ? [0, 3, 7]
      : prompt.answer === "dominant7"
      ? [0, 4, 7, 10]
      : [0, 3, 6];

  chordSteps.forEach((step, idx) => {
    beep({
      freq: midiToFreq(rootMidi + step),
      startOffset: idx * 0.1,
      length: 0.55,
      type: "sawtooth",
      gain: 0.1,
    });
  });
}

/* -----------------------------
   5) CAGED + Triad Visualizer
----------------------------- */

function bindCagedVisualizer() {
  dom.renderCaged.addEventListener("click", renderCagedBoard);
}

function renderCagedBoard() {
  const key = dom.cagedKey.value || "C";
  const shape = dom.cagedShape.value || "C";
  const triadType = dom.triadType.value || "maj";
  const rootIdx = noteIndex(key);

  const [minFret, maxFret] = CAGED_WINDOWS[shape] || CAGED_WINDOWS.C;
  const tones = chordIntervals(triadType).map((interval) => noteAt(rootIdx + interval));

  dom.cagedBoard.innerHTML = "";

  for (let stringIdx = 5; stringIdx >= 0; stringIdx -= 1) {
    for (let fret = 0; fret <= 11; fret += 1) {
      const note = noteAt(STRING_TUNING[stringIdx] + fret);
      const cell = document.createElement("div");
      cell.className = "fret-cell";
      cell.textContent = note;

      const inWindow = fret >= minFret && fret <= maxFret;
      if (tones.includes(note) && inWindow) {
        cell.classList.add("target");
        if (note === key) cell.textContent = `${note}*`;
      }

      dom.cagedBoard.appendChild(cell);
    }
  }

  dom.cagedNote.textContent = `${shape}-shape window ${minFret}-${maxFret}: triad tones ${tones.join(", ")}.`;
}

/* -----------------------------
   6) Practice Planner
----------------------------- */

function bindPracticePlanner() {
  dom.generatePractice.addEventListener("click", generatePracticePlan);
}

function defaultWeakness() {
  return {
    technique: 1,
    theory: 1,
    ear: 1,
    rhythm: 1,
    repertoire: 1,
  };
}

function sanitizeWeakness(raw) {
  const safe = defaultWeakness();
  if (!raw || typeof raw !== "object") return safe;

  Object.keys(safe).forEach((key) => {
    const value = Number(raw[key]);
    if (Number.isFinite(value)) {
      safe[key] = clamp(value, 0.5, 2.5);
    }
  });
  return safe;
}

function loadWeakness() {
  try {
    const raw = localStorage.getItem(WEAKNESS_KEY);
    return sanitizeWeakness(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultWeakness();
  }
}

function saveWeakness() {
  localStorage.setItem(WEAKNESS_KEY, JSON.stringify(appState.practiceWeakness));
}

function generatePracticePlan() {
  const minutes = clamp(Number(dom.practiceMinutes.value) || 45, 10, 180);
  const level = dom.practiceLevel.value;
  const slots = Math.max(3, Math.round(minutes / 10));

  const taskCatalog = {
    technique: ["Alternate picking ladder", "Legato burst drill", "String-skipping sequence"],
    theory: ["Diatonic chord spelling", "Arpeggio mapping in 3 positions", "Secondary dominant quick study"],
    ear: ["Interval call-and-response", "Chord quality recognition", "Sing then play target tones"],
    rhythm: ["16th-note grid accents", "Metronome on 2 and 4", "Displaced accent loop"],
    repertoire: ["Transcribe 4 bars", "Clean up yesterday's riff", "Play song sections without backing"],
  };

  const rankedAreas = Object.entries(appState.practiceWeakness)
    .sort((a, b) => b[1] - a[1])
    .map(([area]) => area)
    .filter((area) => Array.isArray(taskCatalog[area]) && taskCatalog[area].length > 0);

  const plan = [];
  for (let i = 0; i < slots; i += 1) {
    const area = rankedAreas[i % rankedAreas.length] || "technique";
    const task = randomItem(taskCatalog[area]) || "Chromatic warm-up";
    plan.push({
      area,
      task,
      minutes: Math.round(minutes / slots),
      level,
    });
  }

  dom.practicePlan.innerHTML = "";
  plan.forEach((item) => {
    const wrapper = document.createElement("div");
    wrapper.className = "task";

    const textGroup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = item.task;

    const meta = document.createElement("div");
    meta.className = "mini";
    meta.textContent = `${capitalize(item.area)} - ${item.minutes} min (${item.level})`;

    textGroup.appendChild(title);
    textGroup.appendChild(meta);

    const controls = document.createElement("div");
    ["easy", "hard"].forEach((rating) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = rating;
      button.addEventListener("click", () => {
        if (controls.dataset.rated === "1") return;

        const delta = rating === "hard" ? 0.2 : -0.15;
        appState.practiceWeakness[item.area] = clamp(appState.practiceWeakness[item.area] + delta, 0.5, 2.5);

        controls.dataset.rated = "1";
        controls.querySelectorAll("button").forEach((btn) => {
          btn.disabled = true;
        });

        saveWeakness();
        updateHeader();
      });
      controls.appendChild(button);
    });

    wrapper.appendChild(textGroup);
    wrapper.appendChild(controls);
    dom.practicePlan.appendChild(wrapper);
  });
}

/* -----------------------------
   7) Song-to-Theory Breakdown
----------------------------- */

function bindSongBreakdown() {
  dom.analyzeSong.addEventListener("click", analyzeSongHarmony);
}

function analyzeSongHarmony() {
  const chords = splitTokens(dom.songChords.value).map(parseChordSymbol).filter(Boolean);
  if (!chords.length) {
    dom.songResult.textContent = "No recognizable chords.";
    return;
  }

  const candidates = detectLikelyKeys(chords, 3);
  const best = candidates[0] || detectBestKey(chords);

  if (!best) {
    dom.songResult.textContent = "Unable to determine key center.";
    return;
  }

  const annotations = chords.map((chord) => {
    const status = annotateChordStatus(chord, best);
    return `${chord.root}${qualitySuffix(chord.quality)}(${status})`;
  });

  const alternatives = candidates.slice(1).map((item) => `${item.label} (${item.score})`);

  dom.songResult.textContent = [
    `Likely key center: ${best.label} (confidence ${best.score})`,
    `Chord functions: ${annotations.join(" | ")}`,
    alternatives.length ? `Also plausible: ${alternatives.join(", ")}` : "Also plausible: none",
    detectModulation(chords),
  ].join("\n");
}

/* -----------------------------
   8) Riff Generator + Tab Export
----------------------------- */

function bindRiffGenerator() {
  dom.generateRiff.addEventListener("click", generateRiff);
  dom.playGroove.addEventListener("click", playGroove);
  dom.exportTab.addEventListener("click", exportTab);
}

function generateRiff() {
  const key = dom.riffKey.value;
  const scaleName = dom.riffScale.value;
  const feel = dom.riffFeel.value;
  const difficulty = dom.riffDifficulty.value;

  const pool = scaleNotes(key, scaleName);
  const length = difficulty === "easy" ? 8 : difficulty === "medium" ? 12 : 16;
  const jumps = difficulty === "hard" ? [1, 2, 3] : [1, 2];

  let current = Math.floor(Math.random() * pool.length);
  const riff = [];

  for (let i = 0; i < length; i += 1) {
    const jump = (randomItem(jumps) || 1) * (Math.random() > 0.5 ? 1 : -1);
    current = (current + jump + pool.length) % pool.length;
    riff.push(pool[current]);
  }

  const tab = notesToTab(riff, feel);
  appState.lastRiffTab = tab;
  dom.riffTab.textContent = tab;
}

function findPlayablePositions(note) {
  const idx = noteIndex(note);
  if (idx < 0) return [];

  const positions = [];
  for (let stringIdx = 0; stringIdx < STRING_TUNING.length; stringIdx += 1) {
    for (let fret = 0; fret <= 12; fret += 1) {
      const fretNote = (STRING_TUNING[stringIdx] + fret) % 12;
      if (fretNote === idx) {
        positions.push({
          stringIdx,
          stringName: STRING_NAMES_LOW_TO_HIGH[stringIdx],
          fret,
        });
      }
    }
  }
  return positions;
}

function chooseBestPosition(positions, previous) {
  if (!positions.length) return null;

  return positions
    .map((position) => {
      const anchorFret = previous ? previous.fret : 5;
      const anchorString = previous ? previous.stringIdx : 2;
      const moveCost = Math.abs(position.fret - anchorFret) + Math.abs(position.stringIdx - anchorString) * 1.8;
      const openPenalty = position.fret === 0 ? 0.6 : 0;
      return {
        ...position,
        cost: moveCost + openPenalty,
      };
    })
    .sort((a, b) => a.cost - b.cost)[0];
}

function padFret(fret) {
  return fret.toString().padStart(2, "-");
}

function notesToTab(notes, feel) {
  const lines = Object.fromEntries(STRING_NAMES_HIGH_TO_LOW.map((name) => [name, []]));
  let previous = null;

  notes.forEach((note) => {
    const positions = findPlayablePositions(note);
    const best = chooseBestPosition(positions, previous);

    if (best) {
      previous = best;
    }

    STRING_NAMES_HIGH_TO_LOW.forEach((name) => {
      lines[name].push(best && name === best.stringName ? padFret(best.fret) : "--");
    });
  });

  const grooveTag = feel === "swing" ? "(swing)" : feel === "syncopated" ? "(syncopated)" : "(straight)";

  return [
    grooveTag,
    ...STRING_NAMES_HIGH_TO_LOW.map((name) => `${name}|${lines[name].join("-")}|`),
  ].join("\n");
}

function playGroove() {
  if (appState.grooveTimer) {
    clearInterval(appState.grooveTimer);
    appState.grooveTimer = null;
    return;
  }

  const bpm = 92;
  const beatMs = 60000 / bpm;
  let beat = 0;

  appState.grooveTimer = setInterval(() => {
    const rootMidi = 40 + noteIndex(dom.riffKey.value);
    const pitch = rootMidi + (beat % 4 === 0 ? 0 : 7);
    beep({
      freq: midiToFreq(pitch),
      startOffset: 0,
      length: 0.14,
      type: beat % 4 === 0 ? "square" : "triangle",
      gain: 0.1,
    });

    beat += 1;
    if (beat > 16) {
      clearInterval(appState.grooveTimer);
      appState.grooveTimer = null;
    }
  }, beatMs);
}

function exportTab() {
  if (!appState.lastRiffTab) {
    dom.riffTab.textContent = "Generate a riff first.";
    return;
  }

  const blob = new Blob([appState.lastRiffTab], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "fretlab-riff-tab.txt";
  link.click();
  URL.revokeObjectURL(url);
}

/* -----------------------------
   9) Chord-to-Scale Recommender
----------------------------- */

function bindScaleRecommender() {
  dom.recommendScales.addEventListener("click", () => {
    const chords = splitTokens(dom.scaleProg.value).map(parseChordSymbol).filter(Boolean);
    if (!chords.length) {
      dom.scaleResult.textContent = "No recognizable chords.";
      return;
    }

    const output = chords.map((chord) => {
      const recommendation = recommendForChord(chord);
      return `${chord.root}${qualitySuffix(chord.quality)}\n  safe: ${recommendation.safe.join(", ")}\n  tension: ${recommendation.tension.join(", ")}\n  scales: ${recommendation.scales.join(" | ")}`;
    });

    dom.scaleResult.textContent = output.join("\n\n");
  });
}

/* -----------------------------
   10) Rhythm Reading + Groove Trainer
----------------------------- */

function bindRhythmTrainer() {
  dom.startRhythm.addEventListener("click", startRhythmDrill);
  dom.tapRhythm.addEventListener("click", registerRhythmTap);

  window.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    event.preventDefault();
    registerRhythmTap();
  });
}

function makeRhythmPattern(gridSize, density = 0.65) {
  const pattern = Array.from({ length: gridSize }, (_, idx) => {
    if (idx === 0) return "x";
    return Math.random() < density ? "x" : "-";
  });

  if (!pattern.includes("x")) pattern[0] = "x";
  return pattern;
}

function clearRhythmTimers() {
  if (appState.rhythm.metronomeTimer) {
    clearInterval(appState.rhythm.metronomeTimer);
    appState.rhythm.metronomeTimer = null;
  }
  if (appState.rhythm.finishTimer) {
    clearTimeout(appState.rhythm.finishTimer);
    appState.rhythm.finishTimer = null;
  }
}

function startRhythmDrill() {
  clearRhythmTimers();

  const bpm = clamp(Number(dom.rhythmBpm.value) || 90, 50, 180);
  const diff = dom.rhythmDiff.value;
  const gridSize = diff === "easy" ? 8 : diff === "medium" ? 12 : 16;
  const density = diff === "easy" ? 0.45 : diff === "medium" ? 0.62 : 0.76;

  const beatMs = 60000 / bpm;
  const subdivisionMs = (beatMs * 4) / gridSize;
  const durationMs = subdivisionMs * gridSize;

  appState.rhythm.pattern = makeRhythmPattern(gridSize, density);
  appState.rhythm.tapOffsets = [];
  appState.rhythm.running = true;
  appState.rhythm.startMs = performance.now();
  appState.rhythm.bpm = bpm;
  appState.rhythm.gridSize = gridSize;
  appState.rhythm.subdivisionMs = subdivisionMs;

  dom.rhythmPattern.textContent = `Pattern: ${appState.rhythm.pattern.join(" ")}`;
  dom.rhythmStatus.textContent = "Drill running. Tap where pattern has x.";

  let beatCount = 0;
  beep({ freq: 1300, startOffset: 0, length: 0.08, type: "square", gain: 0.1 });

  appState.rhythm.metronomeTimer = setInterval(() => {
    beatCount += 1;
    const accent = beatCount % 4 === 0;
    beep({
      freq: accent ? 1300 : 900,
      startOffset: 0,
      length: 0.08,
      type: "square",
      gain: 0.1,
    });
  }, beatMs);

  appState.rhythm.finishTimer = setTimeout(() => {
    finishRhythmDrill();
  }, durationMs + 80);
}

function registerRhythmTap() {
  if (!appState.rhythm.running) return;

  const offset = performance.now() - appState.rhythm.startMs;
  appState.rhythm.tapOffsets.push(offset);
}

function finishRhythmDrill() {
  appState.rhythm.running = false;
  clearRhythmTimers();

  if (!appState.rhythm.tapOffsets.length) {
    dom.rhythmStatus.textContent = "No taps registered.";
    return;
  }

  const result = scoreTapAccuracy({
    pattern: appState.rhythm.pattern,
    tapOffsets: appState.rhythm.tapOffsets,
    subdivisionMs: appState.rhythm.subdivisionMs,
  });

  dom.rhythmStatus.textContent = `Score: ${result.score}/100 | matched ${result.matched}, missed ${result.missed}, extra ${result.extra}, avg err ${Math.round(result.avgDeviation)}ms`;
  applySessionScore(Math.round(result.score / 20));
}

/* -----------------------------
   UI Experience Layer
----------------------------- */

function bindInterfaceExperience() {
  const filterWrap = byId("panelFilters");
  const filterButtons = Array.from(document.querySelectorAll(".chip"));
  const panels = Array.from(document.querySelectorAll(".panel"));
  const toggleAtmosphere = byId("toggleAtmosphere");

  if (filterWrap) {
    filterWrap.addEventListener("click", (event) => {
      const target = event.target.closest(".chip");
      if (!target) return;

      const filter = target.dataset.filter || "all";
      filterButtons.forEach((button) => {
        button.classList.toggle("is-active", button === target);
      });

      panels.forEach((panel) => {
        const panelGroup = panel.dataset.group || "analysis";
        const show = filter === "all" || panelGroup === filter;
        panel.classList.toggle("is-hidden", !show);
      });
    });
  }

  panels.forEach((panel) => {
    const spotlightOn = () => panel.classList.add("is-spotlit");
    const spotlightOff = () => panel.classList.remove("is-spotlit");

    panel.addEventListener("mouseenter", spotlightOn);
    panel.addEventListener("mouseleave", spotlightOff);
    panel.addEventListener("focusin", spotlightOn);
    panel.addEventListener("focusout", spotlightOff);
  });

  if (toggleAtmosphere) {
    document.body.dataset.atmosphere = "on";
    toggleAtmosphere.addEventListener("click", () => {
      const current = document.body.dataset.atmosphere === "off" ? "on" : "off";
      document.body.dataset.atmosphere = current;
      toggleAtmosphere.textContent = `Atmosphere: ${current === "on" ? "On" : "Off"}`;
    });
  }
}
