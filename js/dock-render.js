// Der Hafen im Bild: Kai, Pontons, Stockwerke und alle Gebäude darauf. R ist der Renderer.
import { tr } from './lang.js';
import { box, barrel, planks, lagerArt, paintBuilding, turret, lamps } from './buildings.js';
import { HARBOR, pier, world, rng } from './world.js';
import { BUILD, raftRect, sites, siteOf } from './harbour.js';
import { armed, dark, genOn, radioOn } from './game.js';
import { person } from './figures.js';
import { PROS } from './crew.js';
import { TAU, clamp, blob, slab, poly } from './paint.js';

export const CARGO_COLORS = { holz: ['#7f5a34', '#b1824c'], schrott: ['#5a6462', '#98a39c'], technik: ['#2f6b5c', '#7fcfae'], kanister: ['#9c3524', '#d9653f'] };
export function building(R, S, k, x, y, T, scale = 1) {
  const g = R.g, l = S.hafen[k]; g.save(); g.translate(x, y); g.scale(scale, scale); paintBuilding(g, k, l, T, dark(S.t)); g.restore();
  if ((k === 'destille' || (k === 'werkstatt' || k === 'presse' || k === 'ruest') && l > 2) && Math.random() < 0.05) R.burst(x + (k === 'destille' ? -14 : 26) * scale, y + (k === 'destille' ? 10 : -16) * scale, 1, ['rgba(120,130,126,.5)', 'rgba(70,80,80,.5)'], 12, 10, 2.4);
}

export function raftArt(g, S, key, T) {
  const q = raftRect(key), r = rng(key.length * 31 + key.charCodeAt(0)), { x, y, w, h } = q;
  g.fillStyle = 'rgba(8,24,28,.5)'; g.fillRect(x - 4, y + 2, w + 14, h + 12);
  for (let k = 14; k < w; k += 26) { barrel(g, x + k, y + h + 1, k % 52 === 14 ? '#4f6a63' : '#7a3a24', 8); if (key[0] !== 's') barrel(g, x + k, y - 1, '#5a6462', 8); } // Fässer halten ihn über Wasser
  planks(g, x, y, w, h, r, 10);
  g.fillStyle = 'rgba(255,230,180,.14)'; g.fillRect(x, y, w, 3); g.fillStyle = '#3f2f20'; g.fillRect(x, y + h - 4, w, 4);
  const out = key === 'west' ? x + 4 : key === 'ost' ? x + w - 4 : null; g.strokeStyle = '#b9a77a'; g.lineWidth = 1.3; // Geländer aus Tau
  const post = (a, b) => { g.fillStyle = 'rgba(8,16,18,.4)'; g.fillRect(a, b, 7, 7); g.fillStyle = '#4c3826'; g.fillRect(a - 3, b - 3, 6, 6); g.fillStyle = '#93693f'; g.fillRect(a - 3, b - 3, 6, 2.4); };
  if (out !== null) { g.beginPath(); for (let k = 0; k <= 4; k++) g.lineTo(out + Math.sin(k * 2) * 1.5, y + 8 + k * (h - 16) / 4); g.stroke(); for (let k = 0; k <= 4; k++) post(out, y + 8 + k * (h - 16) / 4); }
  else { g.beginPath(); for (let k = 0; k <= 4; k++) g.lineTo(x + 8 + k * (w - 16) / 4, y + h - 6 + Math.sin(k * 2) * 1.5); g.stroke(); for (let k = 0; k <= 4; k++) post(x + 8 + k * (w - 16) / 4, y + h - 6); }
  if (Math.sin(T * 0.9 + x) > 0.98) return;
  for (const [a, b, c] of [[0.12, 0.82, '#7f5a34'], [0.86, 0.2, '#54534a']]) box(g, x + w * a - 8, y + h * b - 8, 16, 15, c, '#a5895e', 3);
}

export function harbour(R, S, T) {
  const g = R.g, p = { x: 1080, y: 2560, w: 320, h: 200 }, r = rng(12), lampX = 1240, lampY = 2585, more = world.edge ? 90 : 0; // gemalt am alten Platz, dann verschoben
  for (const k of S.decks) raftArt(g, S, k, T);
  g.save(); g.translate(pier.x - p.x, pier.y - p.y);
  g.fillStyle = 'rgba(8,24,28,.45)'; g.fillRect(p.x - 6, p.y - 4, p.w + 20, p.h + (more ? 60 : 18));
  g.fillStyle = '#54514a'; g.fillRect(p.x, p.y, p.w, p.h + more);
  g.globalAlpha = 0.35;
  for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? '#6d695c' : '#3f3d38'; slab(g, p.x + r() * (p.w - 50), p.y + 6 + r() * (p.h - (more ? -40 : 30)), 22 + r() * 26, 9 + r() * 14, r, 4); g.fill(); }
  g.globalAlpha = 0.55; g.strokeStyle = '#23292a'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { let x = p.x + r() * p.w, y = p.y + 10 + r() * 180; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x = clamp(x + (r() - 0.5) * 26, p.x, p.x + p.w); y = clamp(y + (r() - 0.3) * 16, p.y, p.y + p.h); g.lineTo(x, y); } g.stroke(); } // Risse
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#3c5140', '#4f6446', '#2f4234'][i % 3]; const e = r() < 0.5; blob(g, e ? p.x + r() * p.w : r() < 0.5 ? p.x + 4 : p.x + p.w - 4, e ? (r() < 0.6 ? p.y + p.h - 5 : p.y + 9) : p.y + r() * p.h, 5 + r() * 9, 3 + r() * 5, 7, r, 0.4); g.fill(); } // Algen und Moos
  g.globalAlpha = 1; g.fillStyle = '#7d7868'; g.fillRect(p.x, p.y, p.w, 7);
  for (const x of [1130, 1326]) { // Stege
    g.fillStyle = '#33271c'; g.fillRect(x, p.y - 62, 24, 66);
    for (let y = 0; y < 62; y += 9) { g.fillStyle = y % 18 ? '#745638' : '#866847'; g.fillRect(x - 1, p.y - 62 + y, 26, 7.4); }
  }
  g.save(); g.translate(1150, 2644); lagerArt(g, S.hafen.lager ?? 1, tr('LAGER')); g.restore(); // wächst mit dem Ausbau
  Object.keys(CARGO_COLORS).forEach((k, row) => { // Vorrat stapelt sich sichtbar neben der Halle, eine Reihe je Material
    for (let n = 0; n < Math.min(8, S.store[k]); n++) { const x = 1098 + n * 13, y = 2694 + row * 14; g.fillStyle = 'rgba(10,18,20,.4)'; g.fillRect(x + 2, y + 2, 11, 11); g.fillStyle = CARGO_COLORS[k][0]; g.fillRect(x, y, 11, 11); g.fillStyle = CARGO_COLORS[k][1]; poly(g, [[x, y], [x + 11, y], [x, y + 9]]); g.fill(); }
  });
  for (const [x, y, c] of [[1092, 2582, '#8f6c22'], [1106, 2574, '#7a2a1c'], [1112, 2590, '#4f6a63']]) barrel(g, x, y, c, 9);
  if (!(S.extra | 0)) { g.strokeStyle = 'rgba(180,185,150,.45)'; g.lineWidth = 1; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(1222 + k * 6, 2640); g.lineTo(1216 + k * 6, 2690); g.stroke(); g.beginPath(); g.moveTo(1218, 2642 + k * 6.6); g.lineTo(1268, 2642 + k * 6.6); g.stroke(); } } // Netze
  { // Funkgerät mit Antenne. Repariert blinkt oben ein Licht
    const on = radioOn(S), x = 1286, y = 2588; box(g, x - 14, y - 8, 30, 18, '#5f452c', '#7f6040', 4); box(g, x - 9, y - 6, 20, 12, '#39473f', '#566a5b', 2); g.fillStyle = on ? '#ffd98c' : '#1a2220'; g.fillRect(x + 1, y - 3, 7, 4); g.fillStyle = '#18201d'; g.fillRect(x - 7, y - 3, 6, 6);
    g.strokeStyle = 'rgba(8,16,18,.4)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 9, y - 2); g.lineTo(x + 28, y + 14); g.stroke(); g.strokeStyle = '#a9b4ac'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + 9, y - 4); g.lineTo(x + 22, y - 30); g.stroke(); const b = on && T % 1.6 < 0.5; g.fillStyle = b ? '#ff6a4a' : '#6a3428'; g.fillRect(x + 20, y - 33, 5, 5);
    if (!on && Math.random() < 0.02) R.burst(x + pier.x - p.x, y - 6 + pier.y - p.y, 2, ['#ffd58a', '#fff3cf'], 40, 2, 0.35);
  }
  for (let k = 0; k < Math.min(2, S.hafen.trupp) && S.hafen.trupp < 3; k++) { const x = k * 21, y = k * 5; g.fillStyle = 'rgba(8,24,28,.4)'; g.fillRect(1366 + x, 2510 + y, 18, 44); g.fillStyle = k ? '#8a4a3c' : '#3f5650'; poly(g, [[1362, 2550], [1362, 2514], [1371, 2498], [1380, 2514], [1380, 2550]].map(q => [q[0] + x, q[1] + y])); g.fill(); g.fillStyle = '#745638'; poly(g, [[1365, 2547], [1365, 2516], [1371, 2505], [1377, 2516], [1377, 2547]].map(q => [q[0] + x, q[1] + y])); g.fill(); g.fillStyle = '#b9ae8a'; g.fillRect(1364 + x, 2522 + y, 14, 4); g.fillRect(1364 + x, 2536 + y, 14, 4); } // Beiboote
  if (S.hafen.trupp > 2) { // Bergungskahn mit Ladung und Ladebaum
    g.save(); g.translate(1384, 2504); g.fillStyle = 'rgba(8,24,28,.4)'; g.fillRect(-14, -34, 40, 84); g.fillStyle = '#5a2a1e'; poly(g, [[-18, 44], [-18, -30], [-8, -44], [8, -44], [18, -30], [18, 44]]); g.fill(); planks(g, -14, -28, 28, 68, rng(41), 8); box(g, -10, 20, 20, 16, '#4d6b69', '#8fb5a6', 3);
    for (const [x, y, k] of [[-11, -22, 'holz'], [1, -22, 'schrott'], [-11, -9, 'technik'], [1, -9, 'kanister']]) box(g, x, y, 10, 10, ...CARGO_COLORS[k], 2); g.strokeStyle = '#c9a03f'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 14); g.lineTo(-24, -14 + Math.sin(T * 0.6) * 4); g.stroke(); g.restore();
  }
  g.restore();

  // Bauplätze: leer nur ein abgesteckter Grundriss, sonst das Gebäude
  const L = sites(S), at = Object.fromEntries(Object.keys(BUILD).filter(k => S.hafen[k]).map(k => [siteOf(S, k).id, k]));
  for (const q of L) { if (q.h) continue; const k = at[q.id]; if (k === 'turm') continue; if (k) building(R, S, k, q.x, q.y, T); else empty(g, q.x, q.y); }
  // Fachleute stehen bei ihrem Gebäude, die anderen warten am Kai
  Object.keys(PROS).forEach((k, n) => { if (!S.pros?.[k]) return; const q = S.hafen[k] ? siteOf(S, k) : null; if (q?.h) return; const x = q ? q.x + 27 : pier.x + 212 + (n % 5) * 17, y = q ? q.y + 27 : pier.y + 184 - Math.floor(n / 5) * 14; g.save(); g.translate(x, y); g.scale(0.52, 0.52); person(g, { x: 0, y: 0, k, a: 1.6 + Math.sin(T * 0.4 + n * 2) * 0.7 }, T); g.restore(); });
  if (S.hafen.palisade) stakes(g, S);

  g.save(); g.translate(pier.x - p.x, pier.y - p.y);
  const crew = 2 + S.hafen.trupp + (S.hafen.werkstatt > 0) + (S.hafen.garten > 0);
  for (let k = 0; k < crew; k++) { // Leute am Kai
    const w = T * 0.25 + k * 2.1, x = 1190 + k * 30 + Math.sin(w) * 22, y = 2604 + (k % 3) * 11 + Math.cos(w * 0.7) * 6;
    g.fillStyle = 'rgba(10,18,20,.45)'; blob(g, x + 3, y + 3, 6, 6, 7, r, 0); g.fill(); g.fillStyle = ['#94472f', '#a88a3f', '#46696c', '#69766a', '#9d957a'][k % 5]; blob(g, x, y, 6.5, 5, 8, r, 0.1, w); g.fill(); g.fillStyle = 'rgba(10,16,18,.4)'; blob(g, x - Math.cos(w) * 1.5, y - Math.sin(w) * 1.5, 3.8, 3.6, 8, r, 0); g.fill(); g.fillStyle = k % 2 ? '#7a5139' : '#c29270'; blob(g, x, y, 3, 3, 8, r, 0); g.fill(); g.fillStyle = ['#2b2018', '#5a3a22', '#1d1d1c'][k % 3]; blob(g, x - Math.cos(w), y - Math.sin(w), 2.4, 2.4, 7, r, 0); g.fill();
  }
  // Hafenlicht: jede Stufe ein weiterer Strahler, dazu eine Lichterkette
  const on = genOn(S) && dark(S.t) > 0.1, hl = S.hafen.licht;
  g.strokeStyle = '#1d1f1d'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1142, 2566); g.quadraticCurveTo(1240, 2578, 1338, 2566); g.stroke();
  for (let k = 0; k <= 10; k++) { const u = k / 10, x = 1142 + 196 * u, y = 2566 + 24 * u * (1 - u); g.fillStyle = on ? ['#ffd58a', '#ff9b6a', '#c9f0c0'][k % 3] : '#6f6d5b'; blob(g, x, y + 2, 2.6, 2.6, 6, r, 0); g.fill(); }
  g.save(); g.translate(lampX, lampY); lamps(g, hl, on); g.restore();
  if (Math.hypot(S.boat.x - HARBOR.x, S.boat.y - HARBOR.y) > 60) { // Anlegestelle
    g.strokeStyle = '#e6d9a8'; g.globalAlpha = 0.35 + Math.sin(T * 2.5) * 0.15; g.lineWidth = 2.5; g.setLineDash([9, 8]); g.beginPath(); g.arc(1240, 2500, 38, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  g.restore();
}
function empty(g, x, y, s = 1) { g.globalAlpha = 0.5; g.strokeStyle = '#d9cb9a'; g.lineWidth = 1.6; g.setLineDash([7, 6]); g.strokeRect(x - 33 * s, y - 30 * s, 66 * s, 60 * s); g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = '#93693f'; for (const [a, b] of [[-33, -30], [33, -30], [-33, 30], [33, 30]]) g.fillRect(x + a * s - 2, y + b * s - 2, 4, 4); }
// Angespitzte Pfähle rund um Kai und Pontons, mit jeder Stufe dichter
function stakes(g, S) {
  const l = S.hafen.palisade, step = 17 - l * 3, { x, y, w, h } = pier, free = k => !S.decks.includes(k), line = [];
  if (free('west')) line.push([x, y + 12, x, y + h, -1, 0]); if (free('ost')) line.push([x + w, y + 12, x + w, y + h, 1, 0]);
  if (free('sw')) line.push([x, y + h, x + w / 2, y + h, 0, 1]); if (free('so')) line.push([x + w / 2, y + h, x + w, y + h, 0, 1]);
  for (const k of S.decks) { const q = raftRect(k); line.push(k === 'west' ? [q.x, q.y, q.x, q.y + q.h, -1, 0] : k === 'ost' ? [q.x + q.w, q.y, q.x + q.w, q.y + q.h, 1, 0] : [q.x, q.y + q.h, q.x + q.w, q.y + q.h, 0, 1]); }
  if (world.edge) line.splice(0, line.length, ...line.filter(q => q[4]));
  for (const [a, b, c, d, nx, ny] of line) {
    const L = Math.hypot(c - a, d - b), n = Math.floor(L / step), at = k => [a + (c - a) * k / n, b + (d - b) * k / n];
    if (l > 2) { // genietete Stahlplatten mit Pfosten
      const m = Math.max(1, Math.round(L / 26)); for (let k = 0; k < m; k++) { const x0 = a + (c - a) * k / m, y0 = b + (d - b) * k / m, x1 = a + (c - a) * (k + 1) / m, y1 = b + (d - b) * (k + 1) / m, q = (u, f) => [[x0 + nx * u, y0 + ny * u], [x1 + nx * u, y1 + ny * u], [x1 + nx * f, y1 + ny * f], [x0 + nx * f, y0 + ny * f]]; g.fillStyle = 'rgba(8,16,18,.4)'; poly(g, q(12, 18)); g.fill(); g.fillStyle = k % 2 ? '#55605c' : '#66716c'; poly(g, q(-2, 12)); g.fill(); g.fillStyle = '#a9b3ac'; poly(g, q(-2, 1)); g.fill(); g.fillStyle = 'rgba(122,62,30,.5)'; g.fillRect((x0 + x1) / 2 + nx * 5 - 3, (y0 + y1) / 2 + ny * 5 - 3, 6, 5); g.fillStyle = '#23292b'; g.fillRect(x0 + nx * 6 - 3.5, y0 + ny * 6 - 3.5, 7, 7); g.fillStyle = '#8d9994'; g.fillRect(x0 + nx * 6 - 2, y0 + ny * 6 - 2, 3, 3); }
      continue;
    }
    for (let k = 0; k <= n; k++) { const [X, Y] = at(k), u = 9 + (k % 3) * 2; g.fillStyle = k % 2 ? '#6b4a2f' : '#83603c'; poly(g, [[X - ny * 3 - nx * 3, Y - nx * 3 - ny * 3], [X + nx * u, Y + ny * u], [X + ny * 3 - nx * 3, Y + nx * 3 - ny * 3]]); g.fill(); }
    if (l > 1) { g.strokeStyle = '#b4beb5'; g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k <= n * 6; k++) { const u = k / n / 6, w = 13 + Math.sin(k * 1.05) * 4.5; g.lineTo(a + (c - a) * u + nx * w + ny * Math.cos(k * 1.05) * 4, b + (d - b) * u + ny * w + nx * Math.cos(k * 1.05) * 4); } g.stroke(); } // Stacheldraht
  }
}

/* ---------- Alles, was in die Höhe ragt: kippt wie die Häuser von der Bildmitte weg ---------- */
const FLOORS = [[14, 38, 118, 92, 70], [116, 56, 114, 96, 150]];
export function heights(R, S, cx, cy, T) {
  const g = R.g, L = sites(S), at = Object.fromEntries(Object.keys(BUILD).filter(k => S.hafen[k]).map(k => [siteOf(S, k).id, k]));
  [...(L.some(q => q.id === 'c') ? [[128, 170, 88, 72, 50, 'c']] : []), ...FLOORS.slice(0, S.hafen.stock)].forEach(([ox, oy, w, h, up, id]) => {
    const n = id ? 2 : +(up > 100);
    const k = 1 + up * 0.00095, X = x => cx + (x - cx) * k, Y = y => cy + (y - cy) * k, x = pier.x + ox, y = pier.y + oy, r = rng(n + 70);
    g.fillStyle = 'rgba(6,14,16,.42)'; g.fillRect(x + 6, y + 8, w, h);
    g.strokeStyle = '#33271c'; g.lineWidth = 6; for (const [a, b] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4], [w / 2, h - 4]]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(X(x + a), Y(y + b)); g.stroke(); }
    g.save(); g.translate(X(x), Y(y)); g.scale(k, k); planks(g, 0, 0, w, h, r, 9);
    g.fillStyle = '#241a12'; g.fillRect(0, h - 1, w, 6); g.fillRect(w - 1, 0, 5, h + 5); g.fillStyle = 'rgba(255,230,180,.16)'; g.fillRect(0, 0, w, 2.5);
    g.strokeStyle = '#8f7f58'; g.lineWidth = 1.4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#5f442c'; for (let q = 0; q <= 4; q++) for (const e of [3, h - 3]) g.fillRect(3 + q * (w - 6) / 4 - 2, e - 2, 4.5, 4.5);
    if (!id) { g.fillStyle = '#2a1f17'; g.fillRect(n ? 0 : w - 22, h - 26, 20, 22); g.fillStyle = '#a57e53'; for (let q = 0; q < 4; q++) g.fillRect(n ? 1 : w - 21, h - 24 + q * 5.4, 18, 3); } // Treppe
    g.restore();
    const q = L.find(e => e.id === (id ?? String(n + 1))), what = at[q.id]; if (what === 'turm') return; if (what) building(R, S, what, X(q.x), Y(q.y), T, k * 0.96); else empty(g, X(q.x), Y(q.y), k);
  });
  if (S.hafen.turm) tower(R, S, cx, cy, siteOf(S, 'turm'));
}
function tower(R, S, cx, cy, at) { // Wachturm, wächst mit der Stufe
  const g = R.g, l = S.hafen.turm, k0 = 1 + at.h * 0.00095, x = cx + (at.x - cx) * k0, y = cy + (at.y - cy) * k0, k = k0 + 0.06 + l * 0.03, X = cx + (at.x - cx) * k, Y = cy + (at.y - cy) * k - 10, q = 15 + l * 2.5;
  g.fillStyle = 'rgba(10,18,20,.45)'; g.fillRect(x - q + 8, y - q + 10, q * 2, q * 2);
  g.strokeStyle = l > 2 ? '#2b3335' : l > 1 ? '#4a3a2a' : '#3f2f20'; g.lineWidth = 3 + l; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + a * q, y + b * q); g.lineTo(X + a * q * 0.9, Y + b * q * 0.9); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.moveTo(x - q, y + q); g.lineTo(X + q * 0.9, Y + q * 0.9); g.moveTo(x + q, y + q); g.lineTo(X - q * 0.9, Y + q * 0.9); g.stroke();
  g.save(); g.translate(X, Y); turret(g, l, S.towerAim ?? -Math.PI / 2, armed(S), S.men, armed(S) ? Math.max(0, S.tower * 2) : 0); g.restore();
}
