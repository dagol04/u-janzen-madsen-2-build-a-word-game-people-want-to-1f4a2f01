// sound.js — tiny synthesized sounds, no audio files. A short blip when a
// tile joins the word, a little arpeggio on a forged word, a low buzz on a
// rejected word, a bright chime when a tile quenches. The audio context is
// created lazily on the first gesture so browsers never block it.
let context = null;

function audio() {
  try {
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, startIn, length, type, volume) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ctx.currentTime + startIn;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sound = {
  tile() {
    tone(520, 0, 0.07, "triangle", 0.08);
  },
  forge(met) {
    tone(392, 0, 0.12, "triangle", 0.12);
    tone(523, 0.07, 0.12, "triangle", 0.12);
    tone(659, 0.14, 0.2, "triangle", 0.12);
    if (met) tone(784, 0.22, 0.28, "sine", 0.14);
  },
  quench() {
    tone(880, 0, 0.1, "sine", 0.1);
    tone(1174, 0.06, 0.18, "sine", 0.1);
  },
  error() {
    tone(160, 0, 0.16, "sawtooth", 0.06);
  },
  round() {
    tone(330, 0, 0.12, "triangle", 0.1);
    tone(440, 0.1, 0.2, "triangle", 0.1);
  },
};
