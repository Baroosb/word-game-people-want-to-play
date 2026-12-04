// LEXFALL state — deterministic seeded game state, no DOM here.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const COLS = 7;
export const ROWS = 6;
export const LETTER_VALUES = { A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:4,I:1,J:8,K:5,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:1,V:4,W:4,X:8,Y:4,Z:10 };
const BAG = "EEEEEEEEAAAAAAAIIIIIIOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ";
export function createState(seed) {
  const rand = mulberry32(seed || 42);
  return {
    rand, seed: seed || 42,
    phase: "start", // start | play | end
    tiles: [], selected: [],
    score: 0, best: 0, wordsFound: [], lastWord: "", lastGain: 0,
    combo: 0, maxCombo: 0, streak: 0,
    flood: 18, timeLeft: 120, level: 1, wordsCount: 0,
    freezeUntil: 0, shake: 0, message: "Tap letters to spell a word!",
    messageKind: "info", endReason: "",
    nextId: 1,
  };
}
export function drawLetter(state) {
  const ch = BAG[Math.floor(state.rand() * BAG.length)];
  const roll = state.rand();
  const kind = roll < 0.045 ? "gold" : roll < 0.075 ? "ice" : "normal";
  return { id: state.nextId++, ch, kind, fresh: true };
}
export function fillBoard(state) {
  state.tiles = [];
  for (let i = 0; i < COLS * ROWS; i++) state.tiles.push(drawLetter(state));
  ensureVowels(state);
}
export function ensureVowels(state) {
  const vowels = "AEIOU";
  let count = state.tiles.filter(t => vowels.includes(t.ch)).length;
  let idx = 0;
  while (count < 10 && idx < state.tiles.length) {
    if (!vowels.includes(state.tiles[idx].ch)) { state.tiles[idx].ch = vowels[Math.floor(state.rand() * 5)]; count++; }
    idx += 3;
  }
}
export function currentWord(state) {
  return state.selected.map(id => state.tiles.find(t => t.id === id)).filter(Boolean).map(t => t.ch).join("");
}
export function scoreWord(state, word) {
  let base = 0; let mult = 1;
  for (const id of state.selected) {
    const t = state.tiles.find(x => x.id === id);
    if (!t) continue;
    base += LETTER_VALUES[t.ch] || 1;
    if (t.kind === "gold") mult *= 2;
  }
  const lenBonus = word.length >= 7 ? 2 : word.length >= 5 ? 1.5 : word.length === 4 ? 1.2 : 1;
  const comboMult = 1 + Math.min(state.combo, 8) * 0.25;
  return Math.round(base * lenBonus * comboMult * mult);
}
