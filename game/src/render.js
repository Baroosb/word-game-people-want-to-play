// LEXFALL rendering — builds DOM for HUD, board, panels. Style lives in style.css.
export function render(state, els, current) {
  els.score.textContent = String(state.score);
  els.combo.textContent = state.combo > 1 ? `COMBO x${(1 + Math.min(state.combo, 8) * 0.25).toFixed(2)}` : "COMBO —";
  els.level.textContent = `LEVEL ${state.level}`;
  els.time.textContent = `${Math.ceil(state.timeLeft)}s`;
  els.floodFill.style.height = `${state.flood}%`;
  els.floodLabel.textContent = `FLOOD ${Math.round(state.flood)}%`;
  els.current.textContent = current || "Tap letters…";
  els.message.textContent = state.message;
  els.message.dataset.kind = state.messageKind;
  els.found.innerHTML = state.wordsFound.slice(0, 8).map(w => `<span class="chip">${w}</span>`).join("") || `<span class="chip dim">no words yet</span>`;
  els.board.innerHTML = "";
  els.board.classList.toggle("shake", state.shake > 0);
  for (const t of state.tiles) {
    const b = document.createElement("button");
    b.className = `tile ${t.kind}${state.selected.includes(t.id) ? " sel" : ""}`;
    b.textContent = t.ch;
    b.dataset.id = String(t.id);
    const sub = document.createElement("small");
    sub.textContent = t.kind === "gold" ? "2×" : t.kind === "ice" ? "❄" : "";
    b.appendChild(sub);
    els.board.appendChild(b);
  }
  els.startPanel.style.display = state.phase === "start" ? "flex" : "none";
  els.endPanel.style.display = state.phase === "end" ? "flex" : "none";
  if (state.phase === "end") {
    els.endStats.innerHTML = `<b>${state.score}</b> points · <b>${state.wordsCount}</b> words · best combo <b>x${(1 + Math.min(state.maxCombo, 8) * 0.25).toFixed(2)}</b><br>${state.endReason}<br>Words: ${state.wordsFound.slice(0, 10).join(", ") || "—"}`;
  }
}
