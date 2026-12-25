// Karte: klein oben links und groß auf Antippen. Fundstellen erscheinen erst, wenn man in ihre Nähe gekommen ist.
import { tr } from './lang.js';
import { MALL, ISLE, world, W, H, HARBOR, buildings, parks, pier, X0, Y0, CW, CH } from './world.js';
import { raftRect } from './harbour.js';
import { bags, findOf, zoneR, cleaned, overgrown, dormant, goal, known } from './game.js';
import { worth } from './house.js';
import { GRID, size } from './known.js';
import { special, placeName } from './dungeon.js';
import { signals, QUARTERS } from './marks.js';

const D = Math.min(devicePixelRatio || 1, 3), DEEP = '#132a30';
const sheet = id => { const cv = document.getElementById(id); return { cv, g: cv.getContext('2d'), base: document.createElement('canvas'), map: null, w: 0 }; };
const mini = sheet('map'), full = sheet('bigmap');

// Nebel über allem, was noch keiner gesehen hat. Klein gerechnet und weich vergrößert, damit der Rand verläuft
const veil = document.createElement('canvas'), haze = document.createElement('canvas'); let veiled = '';
function shroud(S) {
  const [w, h] = size(), key = world.key + '/' + S.mapped + '/' + w; if (key === veiled) return; veiled = key;
  const N = 6, cell = document.createElement('canvas'), c = cell.getContext('2d'), v = veil.getContext('2d'); cell.width = w; cell.height = h;
  c.fillStyle = '#fff'; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (S.known?.[j]?.[i] !== '1') c.fillRect(i, j, 1, 1);
  if (!haze.width || haze.key !== w + '/' + h) { // graue Schwaden, damit es nach Nebel aussieht und nicht nach einer Fläche
    haze.width = w * N; haze.height = h * N; haze.key = w + '/' + h; const g = haze.getContext('2d'); g.fillStyle = '#5f7473'; g.fillRect(0, 0, w * N, h * N);
    for (let k = 0; k < w * h * 0.7; k++) { const x = k * 97.31 % (w * N), y = k * 57.77 % (h * N), r = 9 + k * 13 % 21, q = g.createRadialGradient(x, y, 0, x, y, r), t = k % 3 ? '140,160,155' : '58,78,80'; q.addColorStop(0, `rgba(${t},.2)`); q.addColorStop(1, `rgba(${t},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  }
  veil.width = w * N; veil.height = h * N; v.imageSmoothingQuality = 'high'; v.drawImage(cell, 0, 0, w * N, h * N); v.globalCompositeOperation = 'source-in'; v.drawImage(haze, 0, 0);
}
// Was sich nie ändert: Straßen unter Wasser, Parks und Häuser
function paint(m, w) {
  const h = Math.round(w * H / W), K = m.K = w / W, big = m === full, px = 1 / K; // px: ein Bildpunkt in Weltmaß
  m.map = world.key; m.w = w; m.h = h;
  m.cv.width = m.base.width = w * D; m.cv.height = m.base.height = h * D; m.cv.style.width = w + 'px'; m.cv.style.height = h + 'px';
  const b = m.base.getContext('2d'), box = (c, x, y, q, r) => { b.fillStyle = c; b.fillRect(x, y, q, r); }; b.setTransform(D * K, 0, 0, D * K, 0, 0);
  box(DEEP, 0, 0, W, H);
  const C = world.city; if (world.wide) { box('#0f2229', C, 0, W - C, H); for (let k = 0; k < 40; k++) box('#14303a', C + (k * 977) % (W - C), (k * 613) % H, 160, 12); }
  for (let i = 0; i <= world.cols; i++) box('#1c3b41', X0 + i * CW - 38, 0, 76, H);
  for (let j = 0; j <= world.rows; j++) box('#1c3b41', 0, Y0 + j * CH - 38, C, 76);
  if (big) {
    b.strokeStyle = '#2c5257'; b.lineWidth = px; b.setLineDash([22, 26]); b.beginPath();
    for (let i = 0; i <= world.cols; i++) { b.moveTo(X0 + i * CW, 0); b.lineTo(X0 + i * CW, H); }
    for (let j = 0; j <= world.rows; j++) { b.moveTo(0, Y0 + j * CH); b.lineTo(C, Y0 + j * CH); }
    b.stroke(); b.setLineDash([]);
  }
  for (const p of parks) {
    box('#33533d', p.x, p.y, p.w, p.h); b.fillStyle = '#5b8257';
    for (let k = 0; k < 9; k++) { b.beginPath(); b.arc(p.x + p.w * (0.14 + 0.36 * (k % 3)) + (p.seed >> k) % 24, p.y + p.h * (0.16 + 0.33 * Math.floor(k / 3)) + (p.seed >> (k + 5)) % 20, big ? 21 : 15, 0, 7); b.fill(); }
  }
  for (const q of buildings) house(b, q, px, big);
  if (buildings[MALL]) { const q = buildings[MALL]; house(b, q, px, big, '#e3bd55', false); b.fillStyle = '#8a4a2c'; b.fillRect(q.x + q.w / 2 - 26, q.y + q.h / 2 - 26, 52, 52); }
  if (world.wide) {
    for (const q of world.rocks) { b.fillStyle = '#5d6a66'; b.beginPath(); b.ellipse(q.x + q.w / 2, q.y + q.h / 2, q.w / 2 + px, q.h / 2 + px, 0, 0, 7); b.fill(); } for (const q of world.wrecks) box('#7a4a34', q.x, q.y, q.w, q.h);
    const q = buildings[ISLE], e = (c, k, dx = 0, dy = 0) => { b.fillStyle = c; b.beginPath(); b.ellipse(q.x + q.w / 2 + dx, q.y + q.h / 2 + dy, q.w * k, q.h * k, 0, 0, 7); b.fill(); }; e('#24505a', 0.64); e('#c2ad74', 0.54); e('#5f7a48', 0.46); e('#8a8468', 0.2, 50, -70); box('#a55a44', q.x + q.w / 2 + 5, q.y + q.h / 2 - 105, 110, 70);
  }
  box('#c9a24a', pier.x, pier.y, pier.w, pier.h);
  if (big) for (let x = pier.x + 32; x < pier.x + pier.w; x += 32) box('#8f7132', x, pier.y, px * 0.7, pier.h);
}
const roof = q => q.kind === 'church' ? '#9db3aa' : q.kind === 'hospital' ? '#d2cbb8' : q.kind === 'polizei' ? '#5f86b0' : q.kind === 'schule' ? '#c08a5a' : q.kind === 'aquarium' ? '#4fb3b8' : q.size === 'gross' ? '#bfa878' : q.size === 'klein' ? '#86715c' : '#7f7a6b';
// Stern für die Polizei, Uhr für die Schule, Fisch für das Aquarium
function emblem(b, q) {
  const x = q.x + q.w / 2, y = q.y + q.h / 2, l = Math.min(q.w, q.h) * 0.34; b.beginPath();
  if (q.kind === 'polizei') { b.fillStyle = '#f1e6c2'; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, d = k % 2 ? l * 0.45 : l; b.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } b.fill(); }
  else if (q.kind === 'schule') { b.fillStyle = '#f1e6c2'; b.arc(x, y, l, 0, 7); b.fill(); b.strokeStyle = '#3a2a1c'; b.lineWidth = l * 0.22; b.beginPath(); b.moveTo(x, y - l * 0.7); b.lineTo(x, y); b.lineTo(x + l * 0.5, y + l * 0.3); b.stroke(); }
  else { b.fillStyle = '#0f3a48'; b.ellipse(x + l * 0.15, y, l * 0.85, l * 0.45, 0, 0, 7); b.fill(); b.beginPath(); b.moveTo(x - l * 0.5, y); b.lineTo(x - l * 1.15, y - l * 0.5); b.lineTo(x - l * 1.15, y + l * 0.5); b.fill(); }
}
function house(b, q, px, big, color = roof(q), marks = true) {
  b.fillStyle = 'rgba(6,14,17,.6)'; b.fillRect(q.x + px, q.y + px, q.w + px * 0.6, q.h + px * 0.6);
  b.fillStyle = color; b.fillRect(q.x, q.y, q.w, q.h);
  if (big) { b.strokeStyle = 'rgba(12,24,28,.42)'; b.lineWidth = px * 0.8; const i = Math.min(q.w, q.h) * 0.16; b.strokeRect(q.x + i, q.y + i, q.w - 2 * i, q.h - 2 * i); }
  if (marks && (q.kind === 'polizei' || q.kind === 'schule' || q.kind === 'aquarium')) return emblem(b, q);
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
  const lit = (x, y) => known(S, x, y);
  buildings.forEach((q, i) => {
    if (q.gone) { g.fillStyle = DEEP; g.fillRect(q.x - px, q.y - px, q.w + 3 * px, q.h + 3 * px); return; } // versunken
    const ruin = S.clean[i], done = !ruin && cleaned(S, i), left = worth(S, i);
    if (!ruin && !done && overgrown(S, i)) { house(g, q, px, big, '#a8632c', true); if (!dormant(S, i)) dot(q.door.x, q.door.y, big ? 2.3 : 1, '#ef8a3c'); return; } // von Pilzen überwuchert
    if (ruin || done) house(g, q, px, big, ruin ? '#29474a' : '#5f9c86', !ruin);
    else if (q.door) dot(q.door.x, q.door.y, big ? 2.3 : 1, '#ef8a3c'); // hier hausen noch Zombies
    if (big && !ruin && left < 100) { g.fillStyle = '#0c1a1e'; g.fillRect(q.x + 4, q.y + q.h - 6 * px, q.w - 8, 5 * px); for (let n = 0; n < 4; n++) { g.fillStyle = n < left / 25 ? '#e3bd55' : '#4a3a24'; g.fillRect(q.x + 4 + px + n * (q.w - 8) / 4, q.y + q.h - 5 * px, (q.w - 8) / 4 - 2 * px, 3 * px); } } // Zustand in vier Stufen
    if (ruin && big) { g.strokeStyle = '#132a30'; g.lineWidth = 1.5 * px; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + q.w, q.y + q.h); g.moveTo(q.x + q.w, q.y); g.lineTo(q.x, q.y + q.h); g.stroke(); }
  });
  if (big) for (const q of signals()) { dot(q.x, q.y, 3.6, '#102025'); dot(q.x, q.y, 2.5, QUARTERS[q.q][1]); }
  for (const s of S.spots) if (!s.seen && Math.hypot(s.x - b.x, s.y - b.y) < (findOf(s).big > 1 ? 480 : 330)) s.seen = 1;
  shroud(S); g.save(); g.imageSmoothingQuality = 'high'; const [vw, vh] = size(); g.globalAlpha = big ? 0.97 : 0.94; g.drawImage(veil, 0, 0, vw * GRID, vh * GRID); g.restore(); // darüber nur, was man auch so weiß
  for (const e of S.guests ?? []) { const q = buildings[e.i].door; if (!e.seen && Math.hypot(q.x - b.x, q.y - b.y) < 430) e.seen = 1; if (e.seen) { dot(q.x, q.y, 3.2 * r, '#102025'); dot(q.x, q.y, 2.3 * r, time % 1.4 < 0.7 ? '#ff6a4a' : '#e9e2cc'); } } // hier hat jemand gewinkt
  for (const s of S.spots) {
    if (!s.seen || !s.loot.length || s.type === 'beutel') continue;
    if (findOf(s).big) { const l = (findOf(s).big > 1 ? 4.6 : 3.2) * r * px; for (const [k, c] of [[1.45, '#102025'], [1, findOf(s).big > 1 ? '#ff9b4a' : '#6cc0ff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(s.x, s.y - l * k); g.lineTo(s.x + l * k, s.y); g.lineTo(s.x, s.y + l * k); g.lineTo(s.x - l * k, s.y); g.fill(); } continue; }
    if (big) dot(s.x, s.y, 4.4, '#102025'); dot(s.x, s.y, 1.7 * r, SPOT[s.type] || '#f1e6c2');
  }
  g.fillStyle = 'rgba(143,224,189,.24)'; g.beginPath(); g.arc(HARBOR.lampX, HARBOR.lampY, zoneR(S), 0, 7); g.fill(); // Schutzzone
  if (big) { g.strokeStyle = '#8fe0bd'; g.lineWidth = 1.5 * px; g.setLineDash([5 * px, 4 * px]); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.5 * r * px; g.beginPath(); g.arc(HARBOR.x, HARBOR.y, 4 * r * px, 0, 7); g.stroke();
  for (const q of S.bandits) dot(q.x, q.y, (3 + Math.sin(time * 9) * 0.8) * r, '#ff5a3a');
  for (const q of bags(S)) { dot(q.x, q.y, 4 * r, '#102025'); dot(q.x, q.y, 2.9 * r, '#6fd6cf'); } // hier liegt der eigene Beutel
  if (aim && time % 1 < 0.65) { dot(aim.x, aim.y, 4.2 * r, '#102025'); dot(aim.x, aim.y, 2.8 * r, '#f4ffe9'); } // Ziel des Auftrags
  if (big) { const p = time * 0.7 % 1; g.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.7})`; g.lineWidth = 2 * px; g.beginPath(); g.arc(b.x, b.y, (9 + p * 17) * px, 0, 7); g.stroke(); }
  g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(r * px, r * px);
  g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -4.5); g.lineTo(-2.5, 0); g.lineTo(-5, 4.5); g.closePath();
  g.lineWidth = 3; g.strokeStyle = '#0c1a1e'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
  if (buildings[MALL] && lit(buildings[MALL].door.x, buildings[MALL].door.y)) dot(buildings[MALL].door.x, buildings[MALL].door.y, big ? 3 : 1.4, '#8fe0bd'); if (buildings[ISLE] && lit(buildings[ISLE].door.x, buildings[ISLE].door.y)) dot(buildings[ISLE].door.x, buildings[ISLE].door.y, big ? 3 : 1.4, '#8fe0bd');
  if (big) { // Beschriftung zum Schluss, damit nichts darüberliegt
    g.setTransform(D, 0, 0, D, 0, 0); g.font = '800 15px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#0c1a1e'; g.fillStyle = '#ffe9a8';
    const y = (pier.y + pier.h) * K + 15; g.strokeText(tr('Hafen'), HARBOR.lampX * K, y); g.fillText(tr('Hafen'), HARBOR.lampX * K, y);
    const m = buildings[MALL]; if (m && lit(m.door.x, m.door.y)) { const x = (m.x + m.w / 2) * K, y = m.y * K - 5; g.strokeText(tr('Kaufhaus'), x, y); g.fillText(tr('Kaufhaus'), x, y); }
    for (const q of buildings) if (!q.gone && special(q) && lit(q.door.x, q.door.y)) { const n = placeName(q.kind), x = (q.x + q.w / 2) * K, y = q.y * K - 4; g.font = '800 12px "Alegreya Sans",sans-serif'; g.strokeText(n, x, y); g.fillText(n, x, y); g.font = '800 15px "Alegreya Sans",sans-serif'; }
    const q = buildings[ISLE]; if (q && lit(q.door.x, q.door.y)) { const x = (q.x + q.w / 2) * K, y = q.y * K - 9; g.strokeText('Kehrwieder', x, y); g.fillText('Kehrwieder', x, y); }
  } else { // kleine Ecke: lässt sich aufziehen
    g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#102025'; g.fillRect(m.w - 21, 0, 21, 21); g.strokeStyle = '#f1e6c2'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(m.w - 11, 5); g.lineTo(m.w - 5, 5); g.lineTo(m.w - 5, 11); g.moveTo(m.w - 5, 5); g.lineTo(m.w - 15, 15); g.moveTo(m.w - 15, 9); g.lineTo(m.w - 15, 15); g.lineTo(m.w - 9, 15); g.stroke();
  }
}
export function drawMap(S, time) {
  const w = Math.round(world.wide ? Math.min(136, innerWidth * 0.35) : world.cols > 5 ? 100 : 90); if (mini.map !== world.key || mini.w !== w) paint(mini, w);
  draw(mini, S, time);
}
export function drawBig(S, time) { // so groß, wie der Bildschirm hergibt
  const f = full.cv.parentElement, fit = Math.min(f.clientWidth, f.clientHeight * W / H), w = Math.floor(world.wide ? Math.min(f.clientHeight * W / H, Math.max(fit, f.clientWidth * 2)) : fit); // die weite Karte schiebt man zur Seite
  if (w < 40) return;
  if (full.map !== world.key || full.w !== w) paint(full, w);
  if (f.dataset.for !== world.key + w || !f.dataset.on) { f.dataset.for = world.key + w; f.dataset.on = 1; f.classList.toggle('weit', w > f.clientWidth); f.scrollLeft = S.boat.x * w / W - f.clientWidth / 2; }
  draw(full, S, time);
}
export const onMap = (x, y) => { const q = mini.cv.getBoundingClientRect(); return q.width > 0 && x >= q.left - 4 && x <= q.right + 4 && y >= q.top - 4 && y <= q.bottom + 4; };
