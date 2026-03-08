let audioCtx = null;

function ensureAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

export async function ensureAudioReady() {
  const ctx = ensureAudioContext();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  return ctx;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export async function beep({ freq, startOffset = 0, length = 0.2, type = "sine", gain = 0.12 }) {
  const ctx = await ensureAudioReady();
  const start = ctx.currentTime + Math.max(0, startOffset);

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;

  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);

  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.03);
}
