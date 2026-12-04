// LEXFALL tiny WebAudio bleeps — generated, no audio files needed.
let ctx = null;
function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } } return ctx; }
export function blip(freq, dur = 0.07, type = "sine", gain = 0.05) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = gain;
  o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export function soundSelect() { blip(660, 0.05, "sine", 0.04); }
export function soundGood(len) { blip(523, 0.08); setTimeout(() => blip(659, 0.08), 60); setTimeout(() => blip(784 + len * 20, 0.12), 120); }
export function soundBad() { blip(160, 0.15, "sawtooth", 0.04); }
