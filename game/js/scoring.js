// scoring.js — how a forged word turns into points.
// Word score = letter points (molten tile's letter counts double)
//              × length bonus × combo multiplier, rounded.

import { letterValue } from './rack.js';

export function lengthBonus(len) {
  if (len <= 3) return 1;
  if (len === 4) return 1.5;
  if (len === 5) return 2;
  if (len === 6) return 2.5;
  return 3;
}

export function comboMultiplier(combo) {
  return Math.min(3, 1 + 0.25 * combo);
}

// placed: [{ ch, molten }] — the letters laid on the anvil, in order.
export function scoreWord(placed, combo) {
  let letters = 0;
  for (const p of placed) letters += letterValue(p.ch) * (p.molten ? 2 : 1);
  const total = Math.round(letters * lengthBonus(placed.length) * comboMultiplier(combo));
  return { letters, total };
}

export function gradeFor(score) {
  if (score >= 2600) return 'GRANDMASTER OF THE FORGE';
  if (score >= 1900) return 'MASTER SMITH';
  if (score >= 1300) return 'JOURNEYMAN SMITH';
  if (score >= 800) return 'SMITH';
  if (score >= 400) return 'APPRENTICE';
  return 'BELLOW BOY';
}
