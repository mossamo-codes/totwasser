// Kleine Karte unten links. Fundstellen erscheinen erst, wenn man in ihre Nähe gekommen ist.
import { world, W, H, HARBOR, buildings, parks, pier } from './world.js';
import { raftRect } from './harbour.js';
import { zoneR, cleaned } from './game.js';

const cv = document.getElementById('map'), g = cv.getContext('2d');
const D = Math.min(devicePixelRatio || 1, 3); let SW, SH, K;

const base = document.createElement('canvas');
let map;
function paint() {
  SW = world.cols > 5 ? 126 : 108; SH = Math.round(SW * H / W); K = SW / W;
  cv.width = base.width = SW * D; cv.height = base.height = SH * D; cv.style.width = SW + 'px'; cv.style.height = SH + 'px';
  const b = base.getContext('2d'); map = world.seed; b.setTransform(D * K, 0, 0, D * K, 0, 0);
  b.fillStyle = '#152c31'; b.fillRect(0, 0, W, H);
  b.fillStyle = '#3d5c43'; for (const p of parks) b.fillRect(p.x, p.y, p.w, p.h);
  for (const q of buildings) { b.fillStyle = q.kind === 'church' ? '#8fa39b' : q.size === 'gross' ? '#b5a37d' : '#7d7463'; b.fillRect(q.x, q.y, q.w, q.h); }
  b.fillStyle = '#c9a24a'; b.fillRect(pier.x, pier.y, pier.w, pier.h);
}
const SPOT = { leucht: '#8fe0bd', beute: '#ff9b7d' };

export function drawMap(S, time) {
  if (map !== world.seed) paint();
  const b = S.boat, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x * K, y * K, r, 0, 7); g.fill(); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = '#c9a24a'; for (const k of S.decks) { const q = raftRect(k); g.fillRect(q.x * K, q.y * K, q.w * K, q.h * K); }
  buildings.forEach((q, i) => { if (q.gone) { g.fillStyle = '#152c31'; g.fillRect(q.x * K - 0.6, q.y * K - 0.6, q.w * K + 1.2, q.h * K + 1.2); } else if (S.clean[i] || cleaned(S, i)) { g.fillStyle = S.clean[i] ? '#1f4442' : '#5f9c86'; g.fillRect(q.x * K, q.y * K, q.w * K, q.h * K); } }); // eingestürzt oder gesäubert
  for (const s of S.spots) {
    if (!s.seen && Math.hypot(s.x - b.x, s.y - b.y) < 330) s.seen = 1;
    if (s.seen && s.loot.length) dot(s.x, s.y, 1.7, SPOT[s.type] || '#f1e6c2');
  }
  g.fillStyle = 'rgba(143,224,189,.28)'; g.beginPath(); g.arc(HARBOR.lampX * K, HARBOR.lampY * K, zoneR(S) * K, 0, 7); g.fill(); // Schutzzone
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.5; g.beginPath(); g.arc(HARBOR.x * K, HARBOR.y * K, 4, 0, 7); g.stroke();
  for (const q of S.bandits) dot(q.x, q.y, 3 + Math.sin(time * 9) * 0.8, '#ff5a3a');
  g.save(); g.translate(b.x * K, b.y * K); g.rotate(b.a);
  g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -4.5); g.lineTo(-2.5, 0); g.lineTo(-5, 4.5); g.closePath();
  g.lineWidth = 3; g.strokeStyle = '#0c1a1e'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
}
