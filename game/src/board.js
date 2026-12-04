// LEXFALL board logic — selection, submission, flood and refill.
import { WORDS } from "./words.min.js";
import { currentWord, scoreWord, drawLetter, ensureVowels } from "./state.js";
export function toggleTile(state, id) {
  if (state.phase !== "play") return;
  const at = state.selected.indexOf(id);
  if (at >= 0) state.selected = state.selected.slice(0, at);
  else if (state.selected.length < 10) state.selected.push(id);
}
export function undoLast(state) { state.selected.pop(); }
export function clearSelection(state) { state.selected = []; }
export function submitWord(state, nowMs) {
  const word = currentWord(state);
  const lower = word.toLowerCase();
  if (word.length < 3) { state.message = "Words need at least 3 letters."; state.messageKind = "bad"; state.shake = 1; return false; }
  if (!WORDS.has(lower)) { state.message = `"${word}" is not in the Lexfall dictionary.`; state.messageKind = "bad"; state.shake = 1; state.combo = 0; return false; }
  if (state.wordsFound.includes(word)) { state.message = `"${word}" already found — find a new one!`; state.messageKind = "bad"; return false; }
  const gain = scoreWord(state, word);
  let froze = false;
  for (const id of state.selected) { const t = state.tiles.find(x => x.id === id); if (t && t.kind === "ice") froze = true; }
  if (froze) state.freezeUntil = nowMs + 5000;
  state.score += gain; state.lastWord = word; state.lastGain = gain;
  state.wordsFound.unshift(word); state.wordsCount++;
  state.combo++; state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.flood = Math.max(0, state.flood - (word.length * 3 + (froze ? 8 : 0)));
  state.level = 1 + Math.floor(state.wordsCount / 5);
  state.message = froze ? `${word} +${gain} — ICE! Flood frozen 5s ❄` : `${word} +${gain}${state.combo > 1 ? ` — COMBO x${(1 + Math.min(state.combo, 8) * 0.25).toFixed(2)}` : ""}`;
  state.messageKind = "good";
  const used = new Set(state.selected);
  state.tiles = state.tiles.map(t => used.has(t.id) ? drawLetter(state) : t);
  ensureVowels(state);
  state.selected = [];
  return true;
}
export function tickState(state, dtSec, nowMs) {
  if (state.phase !== "play") return;
  state.timeLeft -= dtSec;
  const frozen = nowMs < state.freezeUntil;
  if (!frozen) state.flood += dtSec * (1.1 + state.level * 0.35);
  if (state.flood >= 100) { state.flood = 100; state.phase = "end"; state.endReason = "The flood reached the top!"; }
  if (state.timeLeft <= 0) { state.timeLeft = 0; state.phase = "end"; state.endReason = "Time! You held the flood for 2 minutes."; }
}
