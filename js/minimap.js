// Karte: klein unten links und groß auf Antippen. Fundstellen erscheinen erst, wenn man in ihre Nähe gekommen ist.
import { tr } from './lang.js';
import { world, W, H, HARBOR, buildings, parks, pier, X0, Y0, CW, CH } from './world.js';
import { raftRect } from './harbour.js';
import { zoneR, cleaned, goal } from './game.js';

const D = Math.min(devicePixelRatio || 1, 3), DEEP = '#132a30';
const sheet = id => { const cv = document.getElementById(id); return { cv, g: cv.getContext('2d'), base: document.createElement('canvas'), map: null, w: 0 }; };
const mini = sheet('map'), full = sheet('bigmap');

// Was sich nie ändert: Straßen unter Wasser, Parks und Häuser
function paint(m, w) {
  const h = Math.round(w * H / W), K = m.K = w / W, big = m === full, px = 1 / K; // px: ein Bildpunkt in Weltmaß
  m.map = world.seed; m.w = w; m.h = h;
  m.cv.width = m.base.width = w * D; m.cv.height = m.base.height = h * D; m.cv.style.width = w + 'px'; m.cv.style.height = h + 'px';
  const b = m.base.getContext('2d'), box = (c, x, y, q, r) => { b.fillStyle = c; b.fillRect(x, y, q, r); }; b.setTransform(D * K, 0, 0, D * K, 0, 0);
  box(DEEP, 0, 0, W, H);
  for (let i = 0; i <= world.cols; i++) box('#1c3b41', X0 + i * CW - 38, 0, 76, H);
  for (let j = 0; j <= world.rows; j++) box('#1c3b41', 0, Y0 + j * CH - 38, W, 76);
  if (big) {
    b.strokeStyle = '#2c5257'; b.lineWidth = px; b.setLineDash([22, 26]); b.beginPath();
    for (let i = 0; i <= world.cols; i++) { b.moveTo(X0 + i * CW, 0); b.lineTo(X0 + i * CW, H); }
    for (let j = 0; j <= world.rows; j++) { b.moveTo(0, Y0 + j * CH); b.lineTo(W, Y0 + j * CH); }
    b.stroke(); b.setLineDash([]);
  }
  for (const p of parks) {
    box('#33533d', p.x, p.y, p.w, p.h); b.fillStyle = '#5b8257';
    for (let k = 0; k < 9; k++) { b.beginPath(); b.arc(p.x + p.w * (0.14 + 0.36 * (k % 3)) + (p.seed >> k) % 24, p.y + p.h * (0.16 + 0.33 * Math.floor(k / 3)) + (p.seed >> (k + 5)) % 20, big ? 21 : 15, 0, 7); b.fill(); }
  }
  for (const q of buildings) house(b, q, px, big);
  box('#c9a24a', pier.x, pier.y, pier.w, pier.h);
  if (big) for (let x = pier.x + 32; x < pier.x + pier.w; x += 32) box('#8f7132', x, pier.y, px * 0.7, pier.h);
}
const roof = q => q.kind === 'church' ? '#9db3aa' : q.kind === 'hospital' ? '#d2cbb8' : q.size === 'gross' ? '#bfa878' : q.size === 'klein' ? '#86715c' : '#7f7a6b';
function house(b, q, px, big, color = roof(q), marks = true) {
  b.fillStyle = 'rgba(6,14,17,.6)'; b.fillRect(q.x + px, q.y + px, q.w + px * 0.6, q.h + px * 0.6);
  b.fillStyle = color; b.fillRect(q.x, q.y, q.w, q.h);
  if (big) { b.strokeStyle = 'rgba(12,24,28,.42)'; b.lineWidth = px * 0.8; const i = Math.min(q.w, q.h) * 0.16; b.strokeRect(q.x + i, q.y + i, q.w - 2 * i, q.h - 2 * i); }
  if (!marks || (q.kind !== 'church' && q.kind !== 'hospital')) return;
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2, l = Math.min(q.w, q.h) * 0.3, t = l * 0.36; b.fillStyle = q.kind === 'church' ? '#33494a' : '#b5402c';
  b.fillRect(cx - t / 2, cy - l, t, l * 2); if (q.kind === 'church') b.fillRect(cx - l * 0.65, cy - l * 0.5, l * 1.3, t); else b.fillRect(cx - l, cy - t / 2, l * 2, t);
}
const SPOT = { leucht: '#8fe0bd', beute: '#ff9b7d' };

function draw(m, S, time) {
  const { g, K } = m, big = m === full, px = 1 / K, b = S.boat, aim = goal(S), r = big ? 1.75 : 1;
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * px, 0, 7); g.fill(); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m.base, 0, 0); g.setTransform(D * K, 0, 0, D * K, 0, 0);
  for (const k of S.decks) { const q = raftRect(k); g.fillStyle = '#c9a24a'; g.fillRect(q.x, q.y, q.w, q.h); }
  buildings.forEach((q, i) => {
    if (q.gone) { g.fillStyle = DEEP; g.fillRect(q.x - px, q.y - px, q.w + 3 * px, q.h + 3 * px); return; } // versunken
    const ruin = S.clean[i], done = !ruin && cleaned(S, i);
    if (ruin || done) house(g, q, px, big, ruin ? '#29474a' : '#5f9c86', !ruin);
    else if (q.door) dot(q.door.x, q.door.y, big ? 2.3 : 1, '#ef8a3c'); // hier hausen noch Zombies
    if (ruin && big) { g.strokeStyle = '#132a30'; g.lineWidth = 1.5 * px; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + q.w, q.y + q.h); g.moveTo(q.x + q.w, q.y); g.lineTo(q.x, q.y + q.h); g.stroke(); }
  });
  for (const s of S.spots) {
    if (!s.seen && Math.hypot(s.x - b.x, s.y - b.y) < 330) s.seen = 1;
    if (!s.seen || !s.loot.length) continue;
    if (big) dot(s.x, s.y, 4.4, '#102025'); dot(s.x, s.y, 1.7 * r, SPOT[s.type] || '#f1e6c2');
  }
  g.fillStyle = 'rgba(143,224,189,.24)'; g.beginPath(); g.arc(HARBOR.lampX, HARBOR.lampY, zoneR(S), 0, 7); g.fill(); // Schutzzone
  if (big) { g.strokeStyle = '#8fe0bd'; g.lineWidth = 1.5 * px; g.setLineDash([5 * px, 4 * px]); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.5 * r * px; g.beginPath(); g.arc(HARBOR.x, HARBOR.y, 4 * r * px, 0, 7); g.stroke();
  for (const q of S.bandits) dot(q.x, q.y, (3 + Math.sin(time * 9) * 0.8) * r, '#ff5a3a');
  if (aim && time % 1 < 0.65) { dot(aim.x, aim.y, 4.2 * r, '#102025'); dot(aim.x, aim.y, 2.8 * r, '#f4ffe9'); } // Ziel des Auftrags
  if (big) { const p = time * 0.7 % 1; g.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.7})`; g.lineWidth = 2 * px; g.beginPath(); g.arc(b.x, b.y, (9 + p * 17) * px, 0, 7); g.stroke(); }
  g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(r * px, r * px);
  g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -4.5); g.lineTo(-2.5, 0); g.lineTo(-5, 4.5); g.closePath();
  g.lineWidth = 3; g.strokeStyle = '#0c1a1e'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
  if (big) { // Beschriftung zum Schluss, damit nichts darüberliegt
    g.setTransform(D, 0, 0, D, 0, 0); g.font = '800 15px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#0c1a1e'; g.fillStyle = '#ffe9a8';
    const y = (pier.y + pier.h) * K + 15; g.strokeText(tr('Hafen'), HARBOR.lampX * K, y); g.fillText(tr('Hafen'), HARBOR.lampX * K, y);
  } else { // kleine Ecke: lässt sich aufziehen
    g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#102025'; g.fillRect(m.w - 21, 0, 21, 21); g.strokeStyle = '#f1e6c2'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(m.w - 11, 5); g.lineTo(m.w - 5, 5); g.lineTo(m.w - 5, 11); g.moveTo(m.w - 5, 5); g.lineTo(m.w - 15, 15); g.moveTo(m.w - 15, 9); g.lineTo(m.w - 15, 15); g.lineTo(m.w - 9, 15); g.stroke();
  }
}
export function drawMap(S, time) {
  if (mini.map !== world.seed) paint(mini, world.cols > 5 ? 126 : 108);
  draw(mini, S, time);
}
export function drawBig(S, time) { // so groß, wie der Bildschirm hergibt
  const f = full.cv.parentElement, w = Math.floor(Math.min(f.clientWidth, f.clientHeight * W / H));
  if (w < 40) return;
  if (full.map !== world.seed || full.w !== w) paint(full, w);
  draw(full, S, time);
}
export const onMap = (x, y) => { const q = mini.cv.getBoundingClientRect(); return q.width > 0 && x >= q.left - 4 && x <= q.right + 4 && y >= q.top - 4 && y <= q.bottom + 4; };
