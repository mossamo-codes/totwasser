// Bergen auf dem Bildschirm: die vier Spiele um das Boot herum, dazu die besonderen Wracks im Wasser
import { findOf, warmth } from './berg.js';
import { TAU, blob, slab, poly } from './paint.js';
import { rng } from './world.js';
const DARK = 'rgba(12,24,28,.86)', GOLD = '#e3bd55', MINT = '#8fe0bd', RED = '#7d2f22', ORANGE = '#d9653f', CREAM = '#fffbe8';

export function dial(R, S) {
  const v = S.salv, g = R.g, [x, y] = R.toScreen(S.boat.x, S.boat.y), kind = v.g ?? 'ring', T = R.time;
  g.setTransform(R.d, 0, 0, R.d, 0, 0); g.lineCap = 'butt';
  const arc = (r, a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const done = r => arc(r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, v.p) * TAU, MINT, 5);
  let edge = 80;
  if (kind === 'ring') {
    const r = 62; arc(r, 0, 7, DARK, 20); arc(r, v.zone - v.half, v.zone + v.half, v.lock > 0 ? RED : v.good > 0 ? '#fff3cf' : GOLD, 14); done(r + 15);
    const c = Math.cos(v.ang), s = Math.sin(v.ang); g.strokeStyle = v.lock > 0 ? ORANGE : CREAM; g.lineWidth = 5; g.beginPath(); g.moveTo(x + c * (r - 15), y + s * (r - 15)); g.lineTo(x + c * (r + 13), y + s * (r + 13)); g.stroke();
  }
  if (kind === 'winde') { // Bogen von links unten nach rechts unten, der Zeiger ist die Spannung des Seils
    const r = 68, A = Math.PI * 0.8, L = Math.PI * 1.4, at = z => A + z * L, shake = v.z > 0.85 && !v.lock ? Math.sin(T * 60) * 1.6 : 0, s = S.spots[v.i];
    if (s) { const [sx, sy] = R.toScreen(s.x, s.y); g.strokeStyle = v.lock ? ORANGE : '#d8c69a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); const sag = (1 - v.z) * 16; g.quadraticCurveTo((x + sx) / 2, (y + sy) / 2 + sag, sx, sy); g.stroke(); }
    g.save(); g.translate(shake, 0); arc(r, A - 0.05, A + L + 0.05, DARK, 24); arc(r, at(0.95), at(1), ORANGE, 14);
    arc(r, at(Math.max(0, v.mid - v.wide / 2)), at(Math.min(0.94, v.mid + v.wide / 2)), v.lock ? RED : v.in ? '#fff3cf' : GOLD, 14);
    const a = at(v.z), c = Math.cos(a), q = Math.sin(a); g.strokeStyle = v.lock ? ORANGE : CREAM; g.lineWidth = 6; g.beginPath(); g.moveTo(x + c * (r - 17), y + q * (r - 17)); g.lineTo(x + c * (r + 15), y + q * (r + 15)); g.stroke(); g.restore();
    done(r + 18); edge = 92;
  }
  if (kind === 'haken') { // zwei Bahnen, der Haken fährt oben, die Kanten kommen ihm entgegen
    const r = [56, 82], a0 = -Math.PI / 2, show = 4.9; for (const q of r) arc(q, 0, 7, DARK, 21); g.lineWidth = 1.5; for (const q of r) arc(q, 0, 7, 'rgba(232,220,180,.28)', 1.5);
    for (const q of v.snags) { const d = q.x - v.x; if (d < -0.7 || d > show || q.hit && !v.lock) continue; g.globalAlpha = d > show - 0.6 ? (show - d) / 0.6 : d < 0 ? Math.max(0, 1 + d / 0.7) : 1; arc(r[q.r], a0 + d - 0.12, a0 + d + 0.12, q.hit ? ORANGE : '#b5563a', 17); arc(r[q.r], a0 + d - 0.12, a0 + d - 0.05, '#e38a5f', 17); g.globalAlpha = 1; }
    const show_ = v.show = (v.show ?? v.r) + (v.r - (v.show ?? v.r)) * 0.4, hy = y - (r[0] + (r[1] - r[0]) * show_); g.fillStyle = v.lock ? ORANGE : CREAM; g.beginPath(); g.arc(x, hy, 9, 0, 7); g.fill(); g.strokeStyle = '#22190a'; g.lineWidth = 3; g.beginPath(); g.arc(x, hy + 0.5, 4, -0.4, Math.PI * 1.1); g.stroke();
    done(99); edge = 110;
  }
  if (kind === 'schloss') { // Drehscheibe: je näher an der richtigen Stelle, desto heller, und dann rastet sie sichtbar ein
    const r = 66, w = v.lock ? 0 : warmth(v), hit = w === 1, j = w > 0.45 ? Math.sin(T * 70) * w * 1.6 : 0; arc(r, 0, 7, DARK, 46);
    g.save(); g.translate(x + j, y); g.rotate(v.d); g.strokeStyle = v.lock ? RED : `rgb(${120 + 110 * w},${128 + 70 * w},${118 - 30 * w})`;
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, l = i % 5 ? 7 : 13; g.lineWidth = i % 5 ? 2 : 3.5; g.beginPath(); g.moveTo(Math.cos(a) * (r + 17), Math.sin(a) * (r + 17)); g.lineTo(Math.cos(a) * (r + 17 - l), Math.sin(a) * (r + 17 - l)); g.stroke(); }
    g.strokeStyle = '#5d6f6d'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r - 13, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.fillStyle = '#92a29b'; g.beginPath(); g.arc(0, -(r - 13), 5, 0, 7); g.fill(); } g.restore();
    if (w > 0) { const l = g.createRadialGradient(x, y, r - 30, x, y, r + 40); l.addColorStop(0, 'rgba(255,205,110,0)'); l.addColorStop(0.55, `rgba(255,205,110,${w * w * 0.6})`); l.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r + 40, 0, 7); g.fill(); }
    g.fillStyle = v.lock ? ORANGE : hit ? '#fff3cf' : GOLD; g.beginPath(); g.moveTo(x, y - r + 2 - (hit ? 4 : 0)); g.lineTo(x - 9, y - r - 27); g.lineTo(x + 9, y - r - 27); g.fill();
    for (let i = 0; i < v.need; i++) { const px = x + (i - (v.need - 1) / 2) * 20, py = y + r + 38; g.fillStyle = DARK; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill(); g.fillStyle = i < v.done ? MINT : '#40565a'; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill(); }
    edge = 0;
  }
  if (v.of > 1) for (let i = 0; i < v.of; i++) { // Abschnitte bei großen Wracks
    const w = 30, px = x - (kind === 'schloss' && R.w < 360 ? 45 : 0) + (i - (v.of - 1) / 2) * (w + 6) - w / 2, py = y + (edge || 112) + 12; g.fillStyle = DARK; g.fillRect(px - 3, py - 3, w + 6, 13); g.fillStyle = i < v.n ? MINT : i === v.n ? GOLD : '#40565a'; g.fillRect(px, py, w, 7);
  }
}

/* ---------- Wracks, von oben, halb unter Wasser ---------- */
const under = (g, pts) => { g.fillStyle = 'rgba(38,78,80,.72)'; poly(g, pts); g.fill(); g.strokeStyle = 'rgba(190,220,205,.35)'; g.lineWidth = 1.6; g.stroke(); };
const glass = (g, x, y, w, h, r) => { g.fillStyle = '#15242a'; slab(g, x, y, w, h, r, 2); g.fill(); g.fillStyle = 'rgba(150,185,180,.35)'; poly(g, [[x + 1, y + 1], [x + w * 0.7, y + 1], [x + 1, y + h * 0.6]]); g.fill(); };
const wheels = (g, xs, h) => { g.fillStyle = '#10181a'; for (const x of xs) { g.fillRect(x, -h - 3, 13, 5); g.fillRect(x, h - 2, 13, 5); } };
const ART = {
  wagen(g, r) { // schwarze Limousine mit Stander und Wappen
    wheels(g, [-27, 14], 15); g.fillStyle = '#20292e'; slab(g, -37, -16, 74, 32, r, 3); g.fill(); g.fillStyle = '#4a585d'; poly(g, [[-37, -16], [33, -16], [20, -9], [-35, -8]]); g.fill();
    glass(g, 9, -13, 11, 26, r); glass(g, -26, -12, 9, 24, r); g.fillStyle = '#35424a'; slab(g, -16, -13, 24, 26, r, 2); g.fill(); g.fillStyle = '#d9b04a'; g.beginPath(); g.arc(-4, 0, 5, 0, 7); g.fill(); g.fillStyle = '#1b2226'; g.fillRect(-5, -3, 2, 6);
    g.strokeStyle = '#c9ccc0'; g.lineWidth = 1.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(29, s * 14); g.lineTo(33, s * 22); g.stroke(); g.fillStyle = s < 0 ? '#b5402c' : '#d9b04a'; poly(g, [[33, s * 22], [23, s * 25], [30, s * 17]]); g.fill(); }
    under(g, [[-41, 1], [-22, 19], [-41, 20]]);
  },
  rettung(g, r) {
    wheels(g, [-28, 18], 17); g.fillStyle = '#cfd2c2'; slab(g, -39, -18, 78, 36, r, 3); g.fill(); g.fillStyle = '#e9e8d6'; poly(g, [[-39, -18], [26, -18], [-39, 9]]); g.fill();
    g.fillStyle = '#b5402c'; g.fillRect(-38, -17, 58, 4); g.fillRect(-38, 13, 58, 4); g.fillRect(-17, -10, 7, 20); g.fillRect(-24, -3.5, 21, 7); glass(g, 22, -14, 10, 28, r); g.fillStyle = '#2b5fa8'; g.fillRect(9, -13, 6, 26); g.fillStyle = 'rgba(110,70,40,.35)'; poly(g, [[-39, 5], [-20, 18], [-39, 18]]); g.fill();
    under(g, [[-43, -4], [-18, 21], [-43, 22]]);
  },
  streife(g, r) {
    g.fillStyle = '#d3d6c8'; poly(g, [[-38, -16], [16, -17], [42, 0], [16, 17], [-38, 16]]); g.fill(); g.fillStyle = '#28507f'; poly(g, [[-38, -16], [16, -17], [42, 0], [35, 1], [14, -11], [-38, -10]]); g.fill(); poly(g, [[-38, 16], [16, 17], [38, 3], [32, 1], [14, 11], [-38, 10]]); g.fill();
    g.fillStyle = '#9aa79d'; slab(g, -30, -9, 48, 18, r, 2); g.fill(); g.fillStyle = '#e6e5d2'; slab(g, -14, -8, 24, 16, r, 2); g.fill(); glass(g, 6, -8, 7, 16, r); g.fillStyle = '#2b5fa8'; g.fillRect(-8, -7, 5, 14); g.fillStyle = '#1d2a2e'; g.fillRect(-45, -8, 9, 6); g.fillRect(-45, 2, 9, 6);
    under(g, [[22, -14], [44, 0], [30, 14], [18, 6]]);
  },
  heli(g, r, T) { // Rumpf auf der Seite, das Heck knickt weg, ein Rotorblatt ragt aus dem Wasser
    g.fillStyle = '#4b593c'; poly(g, [[-20, -7], [-84, -5], [-86, 3], [-20, 9]]); g.fill(); g.fillStyle = '#76865b'; poly(g, [[-20, -7], [-84, -5], [-84, -2], [-20, -1]]); g.fill(); g.fillStyle = '#5a6a48'; poly(g, [[-80, -4], [-94, -24], [-84, -24], [-70, -4]]); g.fill();
    g.strokeStyle = '#aeb5a2'; g.lineWidth = 3; g.beginPath(); g.moveTo(-93, -30); g.lineTo(-84, -14); g.moveTo(-98, -20); g.lineTo(-79, -25); g.stroke();
    g.strokeStyle = '#222c22'; g.lineWidth = 4; g.beginPath(); g.moveTo(-18, 30); g.lineTo(38, 30); g.moveTo(-6, 18); g.lineTo(-6, 30); g.moveTo(24, 18); g.lineTo(24, 30); g.stroke();
    g.fillStyle = '#5a6a48'; blob(g, 12, 1, 40, 22, 14, r, 0.04); g.fill(); g.fillStyle = '#7f8f62'; poly(g, [[-24, -10], [10, -20], [40, -13], [6, -8], [-22, -3]]); g.fill(); glass(g, 30, -13, 18, 25, r); g.fillStyle = '#1b231b'; slab(g, -4, -8, 22, 17, r, 2); g.fill(); g.fillStyle = '#7b3b28'; poly(g, [[-22, 4], [-12, 2], [-8, 14], [-18, 14]]); g.fill();
    g.fillStyle = '#e6e5d2'; g.fillRect(-18, -3, 9, 3); g.fillRect(-15, -6, 3, 9);
    g.fillStyle = '#1b231b'; g.beginPath(); g.arc(8, 0, 7, 0, 7); g.fill(); g.lineCap = 'round'; for (const [a, l, w] of [[-0.75, 74, 6], [2.5, 58, 6], [0.95, 34, 6]]) { g.strokeStyle = 'rgba(8,20,24,.4)'; g.lineWidth = w; g.beginPath(); g.moveTo(12, 8); g.lineTo(12 + Math.cos(a) * l, 8 + Math.sin(a) * l + 5); g.stroke(); g.strokeStyle = '#2c342d'; g.beginPath(); g.moveTo(8, 0); g.lineTo(8 + Math.cos(a) * l, Math.sin(a) * l); g.stroke(); g.strokeStyle = '#c9a24a'; g.beginPath(); g.moveTo(8 + Math.cos(a) * (l - 9), Math.sin(a) * (l - 9)); g.lineTo(8 + Math.cos(a) * l, Math.sin(a) * l); g.stroke(); } g.lineCap = 'butt';
    under(g, [[-26, 6], [8, 27], [48, 14], [40, 26], [-22, 28]]);
  },
};
export function wreck(R, s, T) {
  const g = R.g, big = s.type === 'heli', up = R.salv?.i !== undefined && R.salv.s === s ? R.salv.p : 0;
  if (Math.random() < (big ? 0.05 : 0.03)) R.ring(s.x + (Math.random() - 0.5) * (big ? 110 : 50), s.y + (Math.random() - 0.5) * 30, big ? 44 : 32);
  g.save(); g.translate(s.x, s.y + Math.sin(T * 0.9 + s.x) * 1.5); g.rotate(s.rot + Math.sin(T * 0.6 + s.y) * 0.025); const k = (big ? 1.12 : 1.05) + up * 0.05; g.scale(k, k);
  g.fillStyle = 'rgba(8,22,26,.45)'; blob(g, big ? -8 : 3, 8, big ? 88 : 46, big ? 40 : 26, 12, rng(Math.floor(s.x)), 0.12); g.fill(); ART[s.type](g, rng(Math.floor(s.x * 7 + s.y)), T); g.restore();
  if (big && !s.opened) for (let i = 0; i < 7; i++) { // dünner Rauch, von weitem zu sehen
    const q = (T * 0.16 + i / 7) % 1; g.globalAlpha = Math.sin(q * Math.PI) * 0.34; g.fillStyle = '#262c2c'; blob(g, s.x + 6 + q * 70 + Math.sin(T * 0.7 + i) * 6, s.y - 10 - q * 170, 9 + q * 26, 8 + q * 22, 9, rng(i + 3), 0.14); g.fill(); g.globalAlpha = 1;
  }
}
// Licht über der Dunkelheit: schwaches Blaulicht, rotes Blinklicht am Heck
export function wreckLight(R, s, T) {
  if (s.opened) return; const c = Math.cos(s.rot), q = Math.sin(s.rot);
  if (s.type === 'heli') { if (T % 1.6 < 0.28) R.glow(s.x - c * 92 + q * 26, s.y - q * 92 - c * 26, 46, '255,80,50', 0.75); R.glow(s.x, s.y, 90, '255,190,110', 0.16); }
  else if (s.type === 'wagen') R.glow(s.x + c * 38, s.y + q * 38, 44, '255,225,160', 0.22 + (Math.sin(T * 13 + s.x) > 0.8 ? 0.2 : 0));
  else { const p = (T * 1.1 + s.x) % 1; if (p < 0.5) R.glow(s.x + (p < 0.25 ? -7 : 7), s.y, 58, '90,150,255', 0.5); }
}
// Der eigene Beutel, im Haus und auf dem Wasser derselbe, mit türkisem Band
export function sack(R, x, y, T, afloat) {
  const g = R.g, k = afloat ? 1.25 : 1, b = Math.sin(T * 2.2 + x) * 1.6; g.save(); g.translate(x, y + b); g.scale(k, k); if (afloat) { g.rotate(Math.sin(T * 0.9) * 0.12); g.fillStyle = 'rgba(8,22,26,.45)'; blob(g, 2, 6, 19, 13, 10, () => 0.5, 0.05); g.fill(); }
  g.fillStyle = '#4f4030'; blob(g, 0, 3, 14, 12, 11, rng(4), 0.07); g.fill(); g.fillStyle = '#8a7049'; poly(g, [[-13, 2], [-8, -7], [1, -8], [-4, 4], [-6, 13], [-12, 10]]); g.fill();
  g.fillStyle = '#a98a58'; poly(g, [[-8, -17], [-2, -14], [1, -17], [4, -14], [9, -17], [6, -8], [-6, -8]]); g.fill(); g.fillStyle = '#6fd6cf'; g.fillRect(-7, -10, 14, 3.6); poly(g, [[5, -8], [13, -4], [10, 0], [4, -6]]); g.fill(); g.restore();
}
export const sackLight = (R, x, y, T) => R.glow(x, y, 58 + Math.sin(T * 3) * 6, '111,214,207', 0.42);
export const special = s => !!findOf(s).big;
