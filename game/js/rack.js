// rack.js — deals letter tiles for the forge.
// The bag follows a Scrabble-like frequency so racks feel word-rich, every
// rack is guaranteed at least two vowels and at least one forgeable word,
// and exactly one tile per rack is MOLTEN (wild, double points).

const BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGG' +
  'BBCCMMPPFFHHVVWWYYKJXQZ';

const VOWELS = 'AEIOU';

export function letterValue(ch) {
  if ('AEIOULNSTR'.includes(ch)) return 1;
  if ('DG'.includes(ch)) return 2;
  if ('BCMP'.includes(ch)) return 3;
  if ('FHVWY'.includes(ch)) return 4;
  if (ch === 'K') return 5;
  if ('JX'.includes(ch)) return 8;
  return 10; // Q Z
}

export function drawLetter() {
  return BAG[Math.floor(Math.random() * BAG.length)];
}

// Can any dictionary word be forged from these letters (molten counts wild)?
export function findWord(letters, moltenIndex, words) {
  const counts = {};
  for (let i = 0; i < letters.length; i++) {
    if (i === moltenIndex) continue;
    counts[letters[i]] = (counts[letters[i]] || 0) + 1;
  }
  const wild = moltenIndex >= 0 ? 1 : 0;
  let best = null;
  for (const w of words) {
    if (w.length < 3 || w.length > letters.length) continue;
    const need = {};
    let missing = 0;
    for (const ch of w.toUpperCase()) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) missing++;
    }
    if (missing <= wild && (best === null || w.length > best.length)) best = w;
    if (best !== null && best.length === letters.length) break;
  }
  return best;
}

// Deal a fresh rack of `size` tiles: { letters: string[], molten: index }.
export function dealRack(size, words) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const letters = [];
    let vowels = 0;
    for (let i = 0; i < size; i++) {
      const ch = drawLetter();
      letters.push(ch);
      if (VOWELS.includes(ch)) vowels++;
    }
    if (vowels < 2) continue;
    // No letter more than 3 times: racks of five A's play and look cheap.
    const tally = {};
    let tooMany = false;
    for (const ch of letters) { tally[ch] = (tally[ch] || 0) + 1; if (tally[ch] > 3) tooMany = true; }
    if (tooMany) continue;
    const molten = Math.floor(Math.random() * size);
    if (findWord(letters, molten, words) !== null) return { letters, molten };
  }
  // Practically unreachable; hand back a vowel-heavy rack.
  return { letters: ['A', 'E', 'I', 'O', 'S', 'T', 'R', 'N', 'L'], molten: 0 };
}
