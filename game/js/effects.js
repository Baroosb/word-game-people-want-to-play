// effects.js — ember particles drifting up the screen, and the burst of
// sparks when a word is forged. Pure canvas, no assets.

const canvas = document.getElementById('embers');
const ctx = canvas.getContext('2d');
let sparks = [];
let motes = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function newMote() {
  return {
    x: Math.random() * canvas.width,
    y: canvas.height + 10,
    r: 1 + Math.random() * 2.2,
    vy: 0.25 + Math.random() * 0.7,
    vx: (Math.random() - 0.5) * 0.3,
    life: 1,
  };
}
for (let i = 0; i < 42; i++) {
  const m = newMote();
  m.y = Math.random() * canvas.height;
  motes.push(m);
}

export function burst(x, y, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 3.4;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.4, r: 1 + Math.random() * 2.4, life: 1 });
  }
}

function frame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const m of motes) {
    m.y -= m.vy; m.x += m.vx + Math.sin(m.y * 0.01) * 0.2;
    if (m.y < -12) Object.assign(m, newMote());
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(m.y * 0.05);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
  }
  sparks = sparks.filter((s) => s.life > 0);
  for (const s of sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += 0.03; s.life -= 0.02;
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.fillStyle = s.life > 0.5 ? '#ffd98a' : '#ff7a1f';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
