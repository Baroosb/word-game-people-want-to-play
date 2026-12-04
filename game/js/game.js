// game.js — WORDSMITH's state machine and input.
// Screens: how-to (title) -> the forge (90 seconds) -> the fire dies (score).
// A word is laid on the anvil letter by letter, from the keyboard or by
// clicking rack tiles; ENTER forges it. The molten tile is wild: type a
// letter your rack lacks and the molten tile becomes that letter.

import { WORDS } from '../words.min.js';
import { dealRack, drawLetter, findWord, letterValue } from './rack.js';
import { scoreWord, gradeFor } from './scoring.js';
import { burst } from './effects.js';
import * as sfx from './sound.js';

const RACK_SIZE = 9;
const ROUND_SECONDS = 90;
const COMBO_WINDOW_MS = 7000;

const el = (id) => document.getElementById(id);
const ui = {
  hud: el('hud'), score: el('score'), clock: el('clock'), timefill: el('timefill'),
  combo: el('combo'), start: el('screen-start'), game: el('screen-game'), end: el('screen-end'),
  feedback: el('feedback'), anvil: el('anvil'), anvilScore: el('anvil-score'),
  rack: el('rack'), log: el('forged-log'),
  endGrade: el('end-grade'), endScore: el('end-score'), endStats: el('end-stats'), endBest: el('end-best'),
};

let state = null;

function newState() {
  const rack = dealRack(RACK_SIZE, WORDS);
  return {
    tiles: rack.letters.map((ch, i) => ({ ch, molten: i === rack.molten, used: false })),
    placed: [], // [{ tileIndex, ch, molten }]
    score: 0,
    combo: 0,
    bestCombo: 0,
    lastForgeAt: 0,
    timeLeft: ROUND_SECONDS,
    forged: [], // [{ word, points }]
    over: false,
    timer: null,
  };
}

// ---------- rendering ----------

function renderRack() {
  ui.rack.innerHTML = '';
  state.tiles.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'tile' + (t.molten ? ' molten' : '') + (t.used ? ' used' : '');
    d.innerHTML = t.molten ? '✦<span class="pts">×2</span>' : `${t.ch}<span class="pts">${letterValue(t.ch)}</span>`;
    d.title = t.molten ? 'Molten tile — wild, double points' : '';
    d.addEventListener('click', () => onTileClick(i));
    ui.rack.appendChild(d);
  });
}

function renderAnvil() {
  ui.anvil.innerHTML = '';
  for (const p of state.placed) {
    const d = document.createElement('div');
    d.className = 'tile' + (p.molten ? ' molten' : '');
    d.innerHTML = `${p.ch}<span class="pts">${letterValue(p.ch) * (p.molten ? 2 : 1)}</span>`;
    d.addEventListener('click', () => removePlaced(p.tileIndex));
    ui.anvil.appendChild(d);
  }
  if (state.placed.length >= 3) {
    const { total } = scoreWord(state.placed, state.combo);
    ui.anvilScore.textContent = `worth ${total} points — ENTER to forge`;
  } else {
    ui.anvilScore.textContent = state.placed.length === 0 ? '' : 'keep going — 3 letters minimum';
  }
}

function renderHud() {
  ui.score.textContent = state.score;
  ui.clock.textContent = Math.ceil(state.timeLeft);
  ui.clock.classList.toggle('low', state.timeLeft <= 10);
  ui.timefill.style.width = `${Math.max(0, (state.timeLeft / ROUND_SECONDS) * 100)}%`;
  ui.combo.textContent = '×' + (1 + 0.25 * state.combo).toFixed(2).replace(/0$/, '');
}

function renderLog() {
  const last = state.forged.slice(-4);
  ui.log.innerHTML = last.map((f) => `<b>${f.word}</b> +${f.points}`).join(' &nbsp;·&nbsp; ');
}

function feedback(text, kind) {
  ui.feedback.textContent = text;
  ui.feedback.className = kind || '';
}

// ---------- placing letters ----------

function placeLetter(ch) {
  ch = ch.toUpperCase();
  // A normal unused tile with this letter first.
  let idx = state.tiles.findIndex((t) => !t.used && !t.molten && t.ch === ch);
  let molten = false;
  if (idx < 0) {
    idx = state.tiles.findIndex((t) => !t.used && t.molten);
    molten = idx >= 0;
  }
  if (idx < 0) { sfx.playReject(); return; }
  state.tiles[idx].used = true;
  state.placed.push({ tileIndex: idx, ch, molten });
  sfx.playTile();
  renderRack(); renderAnvil();
}

function onTileClick(i) {
  const t = state.tiles[i];
  if (t.used || state.over) return;
  if (t.molten) {
    // Clicking the molten tile lays it as the best letter it could be is a
    // guess; instead it asks for its letter through the keyboard: arm it.
    feedback('Molten tile armed — type the letter it should become', '');
    state.armedMolten = i;
    return;
  }
  placeLetter(t.ch);
}

function removePlaced(tileIndex) {
  const k = state.placed.findIndex((p) => p.tileIndex === tileIndex);
  if (k < 0) return;
  state.placed.splice(k, 1);
  state.tiles[tileIndex].used = false;
  sfx.playRemove();
  renderRack(); renderAnvil();
}

function clearAnvil() {
  for (const p of state.placed) state.tiles[p.tileIndex].used = false;
  state.placed = [];
  renderRack(); renderAnvil();
}

// ---------- forging ----------

function forge() {
  if (state.placed.length < 3) { feedback('Too short — 3 letters minimum', 'bad'); return; }
  const word = state.placed.map((p) => p.ch).join('');
  if (!WORDS.has(word.toLowerCase())) {
    feedback(`✗ ${word} is not in the dictionary — combo broken`, 'bad');
    sfx.playReject();
    ui.anvil.parentElement.classList.remove('shake');
    void ui.anvil.parentElement.offsetWidth;
    ui.anvil.parentElement.classList.add('shake');
    state.combo = 0;
    clearAnvil(); renderHud();
    return;
  }
  const now = performance.now();
  state.combo = state.lastForgeAt && now - state.lastForgeAt <= COMBO_WINDOW_MS ? state.combo + 1 : 0;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const { total } = scoreWord(state.placed, state.combo);
  state.score += total;
  state.lastForgeAt = now;
  state.forged.push({ word, points: total });
  const stoked = word.length >= 5;
  if (stoked) { state.timeLeft = Math.min(99, state.timeLeft + 2); sfx.playStoke(); }
  feedback(`🔥 ${word} forged — +${total} points${stoked ? ' · +2s stoked!' : ''}`, 'good');
  sfx.playForge();
  const r = ui.anvil.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 30);
  refillRack();
  state.placed = [];
  renderRack(); renderAnvil(); renderHud(); renderLog();
}

function refillRack() {
  const usedMolten = state.placed.some((p) => p.molten);
  state.tiles = state.tiles.filter((t) => !t.used);
  while (state.tiles.length < RACK_SIZE) {
    // Draw single tiles from the bag, never a 4th copy of a letter.
    let ch = drawLetter();
    for (let tries = 0; tries < 12 && state.tiles.filter((t) => t.ch === ch).length >= 3; tries++) ch = drawLetter();
    state.tiles.push({ ch, molten: false, used: false });
  }
  if (usedMolten) {
    const idx = Math.floor(Math.random() * state.tiles.length);
    state.tiles[idx].molten = true;
  }
  // Keep the rack forgeable: if no word exists, swap a tile for a vowel.
  const letters = state.tiles.map((t) => t.ch);
  const mi = state.tiles.findIndex((t) => t.molten);
  if (findWord(letters, mi, WORDS) === null) {
    const swap = state.tiles.findIndex((t) => !t.molten);
    state.tiles[swap].ch = 'AEIOU'[Math.floor(Math.random() * 5)];
  }
}

function shuffle() {
  clearAnvil();
  for (let i = state.tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.tiles[i], state.tiles[j]] = [state.tiles[j], state.tiles[i]];
  }
  feedback('Rack shuffled', '');
  renderRack();
}

function hint() {
  const letters = state.tiles.map((t) => t.ch);
  const mi = state.tiles.findIndex((t) => t.molten);
  const w = findWord(letters, mi, WORDS);
  if (!w) { feedback('No word in this rack — shuffle!', 'bad'); return; }
  feedback(`The forge spirit whispers: ${w.toUpperCase()} (${w.length} letters)`, 'good');
  const first = w.toUpperCase()[0];
  const idx = state.tiles.findIndex((t) => !t.used && !t.molten && t.ch === first);
  const tile = ui.rack.children[idx >= 0 ? idx : mi];
  if (tile) { tile.classList.add('hinted'); setTimeout(() => tile.classList.remove('hinted'), 1600); }
}

// ---------- round flow ----------

function startRound() {
  state = newState();
  ui.start.classList.add('hidden');
  ui.end.classList.add('hidden');
  ui.game.classList.remove('hidden');
  ui.hud.classList.remove('hidden');
  feedback('The forge is lit — forge your first word!', '');
  ui.log.innerHTML = '';
  renderRack(); renderAnvil(); renderHud();
  state.timer = setInterval(() => {
    state.timeLeft -= 0.1;
    renderHud();
    if (state.timeLeft <= 0) endRound();
  }, 100);
}

function endRound() {
  if (state.over) return;
  state.over = true;
  clearInterval(state.timer);
  sfx.playEnd();
  ui.game.classList.add('hidden');
  ui.hud.classList.add('hidden');
  ui.end.classList.remove('hidden');
  ui.endGrade.textContent = gradeFor(state.score);
  ui.endScore.textContent = state.score;
  const best = state.forged.reduce((a, f) => (f.points > (a?.points || 0) ? f : a), null);
  const longest = state.forged.reduce((a, f) => (f.word.length > (a?.word.length || 0) ? f : a), null);
  ui.endStats.textContent = `${state.forged.length} words forged · best combo ×${(1 + 0.25 * state.bestCombo).toFixed(2).replace(/0$/, '')}`;
  ui.endBest.innerHTML = best
    ? `Best word: <b>${best.word}</b> (+${best.points}) · Longest: <b>${longest.word}</b> (${longest.word.length} letters)`
    : 'No words forged — the iron stayed cold. Try again!';
}

// ---------- input ----------

document.addEventListener('keydown', (e) => {
  if (ui.game.classList.contains('hidden')) {
    if (e.key === 'Enter' && !ui.start.classList.contains('hidden')) startRound();
    else if (e.key === 'Enter' && !ui.end.classList.contains('hidden')) startRound();
    return;
  }
  if (e.key === 'Enter') { e.preventDefault(); forge(); }
  else if (e.key === 'Backspace') {
    e.preventDefault();
    const last = state.placed[state.placed.length - 1];
    if (last) removePlaced(last.tileIndex);
  } else if (e.key === ' ') { e.preventDefault(); shuffle(); }
  else if (e.key === '?' || e.key === '/') { e.preventDefault(); hint(); }
  else if (/^[a-zA-Z]$/.test(e.key)) {
    if (state.armedMolten !== undefined && state.armedMolten !== null) {
      const i = state.armedMolten;
      state.armedMolten = null;
      if (!state.tiles[i].used) {
        state.tiles[i].used = true;
        state.placed.push({ tileIndex: i, ch: e.key.toUpperCase(), molten: true });
        sfx.playTile();
        renderRack(); renderAnvil();
        return;
      }
    }
    placeLetter(e.key);
  }
});

el('btn-start').addEventListener('click', startRound);
el('btn-again').addEventListener('click', startRound);
el('btn-forge').addEventListener('click', forge);
el('btn-shuffle').addEventListener('click', shuffle);
el('btn-hint').addEventListener('click', hint);
el('btn-sound').addEventListener('click', (e) => {
  e.target.textContent = 'Sound: ' + (sfx.toggleSound() ? 'on' : 'off');
});
