// sound.js — tiny WebAudio forge sounds, no audio files.
// A soft click for a tile, a hammer clang for a forge, a dull thud for a
// rejected word. Everything is synthesized, so the game stays offline.

let ctx = null;
let enabled = true;

function ac() {
  if (ctx === null) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  if (!enabled) return;
  const a = ac();
  const t = a.currentTime + when;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function playTile() { tone(660, 0.06, 'triangle', 0.12); }
export function playRemove() { tone(330, 0.05, 'triangle', 0.08); }
export function playForge() {
  tone(196, 0.18, 'square', 0.10);
  tone(392, 0.22, 'triangle', 0.16, 0.02);
  tone(784, 0.3, 'sine', 0.14, 0.05);
}
export function playReject() { tone(110, 0.22, 'sawtooth', 0.10); }
export function playStoke() { tone(523, 0.12, 'sine', 0.12); tone(880, 0.16, 'sine', 0.10, 0.07); }
export function playEnd() { tone(392, 0.3, 'triangle', 0.14); tone(311, 0.3, 'triangle', 0.14, 0.25); tone(262, 0.5, 'triangle', 0.14, 0.5); }

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}
