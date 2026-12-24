// Der Hafen im Bild: Kai, Pontons, Stockwerke und alle Gebäude darauf. R ist der Renderer.
import { tr } from './lang.js';
import { harpoonArt } from './boat-art.js';
import { HARBOR, pier, world, rng } from './world.js';
import { BUILD, raftRect, sites, siteOf } from './harbour.js';
import { dark, genOn, radioOn } from './game.js';
import { TAU, clamp, blob, slab, poly } from './paint.js';

export const CARGO_COLORS = { holz: ['#7f5a34', '#b1824c'], schrott: ['#5a6462', '#98a39c'], technik: ['#2f6b5c', '#7fcfae'], kanister: ['#9c3524', '#d9653f'] };
const none = () => 0;
const box = (g, x, y, w, h, a, c, s = 5) => { g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(x + s, y + s, w, h); g.fillStyle = a; g.fillRect(x, y, w, h); g.fillStyle = c; poly(g, [[x, y], [x + w, y], [x, y + h * 0.9]]); g.fill(); };
const barrel = (g, x, y, c, q = 8) => { g.fillStyle = 'rgba(8,16,18,.45)'; blob(g, x + 3, y + 4, q, q, 9, none, 0); g.fill(); g.fillStyle = c; blob(g, x, y, q, q, 9, none, 0); g.fill(); g.fillStyle = 'rgba(255,240,200,.22)'; blob(g, x - q * 0.2, y - q * 0.2, q * 0.6, q * 0.6, 7, none, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, q * 0.75, 0, TAU); g.stroke(); };
function planks(g, x, y, w, h, r, step = 9) {
  g.fillStyle = '#33271c'; g.fillRect(x, y, w, h);
  for (let q = 0; q < h; q += step) { g.fillStyle = ['#6f5438', '#7d5f3f', '#644b33', '#85684a'][Math.floor(r() * 4)]; g.fillRect(x + r() * 3, y + q, w - r() * 5, step - 1.6); g.fillStyle = 'rgba(20,14,10,.35)'; g.fillRect(x + w * r(), y + q, 1, step - 1.6); if (r() < 0.3) { g.fillStyle = 'rgba(62,84,56,.5)'; g.fillRect(x + r() * w * 0.8, y + q + 1, 10 + r() * 24, step - 4); } }
}
// Dach aus Wellblech mit First, Rost und Oberlicht
function shed(g, x, y, w, h, hi, mid, lo, r) {
  g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(x + 8, y + 9, w, h);
  g.fillStyle = mid; g.fillRect(x, y, w, h / 2); g.fillStyle = lo; g.fillRect(x, y + h / 2, w, h / 2);
  g.fillStyle = 'rgba(8,12,12,.28)'; for (let q = 5; q < w; q += 7) g.fillRect(x + q, y, 1.6, h);
  g.fillStyle = hi; g.fillRect(x, y + h / 2 - 1.5, w, 3); g.fillRect(x, y, w, 2);
  for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(122,62,30,${0.25 + r() * 0.3})`; blob(g, x + r() * w, y + r() * h, 3 + r() * 7, 2 + r() * 5, 7, r, 0.4); g.fill(); }
}

/* ---------- Gebäude, gezeichnet um den Mittelpunkt ihres Bauplatzes ---------- */
const ART = {
  kran(g, l, T) {
    planks(g, -24, -24, 48, 48, rng(3), 8);
    box(g, -15, -15, 30, 30, '#39403e', '#5c6663'); barrel(g, 27, 24, '#7a3a24', 7); box(g, -36, 20, 14, 12, '#54534a', '#7d7b6c', 3);
    const n = 6 + l, L = n * 10 + 6; g.save(); g.rotate(-1.9 + Math.sin(T * 0.18) * 0.4);
    g.fillStyle = 'rgba(8,18,20,.35)'; g.fillRect(4, 9, L, 8); g.fillStyle = '#9a7424'; g.fillRect(-20, -5.5, L + 20, 11); g.fillStyle = '#c9a03f'; g.fillRect(-20, -5.5, L + 20, 4); g.fillStyle = '#5c4415'; for (let k = 0; k < n; k++) { poly(g, [[4 + k * 10, 4], [9 + k * 10, -1], [14 + k * 10, 4]]); g.fill(); }
    g.fillStyle = '#2f3533'; g.fillRect(-28, -8, 14, 16); if (l > 1) { g.fillStyle = '#6f7b79'; g.fillRect(-28, -8, 14, 5); }
    g.strokeStyle = '#1c2324'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(L - 6, 0); g.lineTo(L - 6 + Math.sin(T) * 2, 13); g.stroke(); g.fillStyle = '#d8cda9'; blob(g, L - 6, 0, 3.5, 3.5, 7, none, 0); g.fill(); g.strokeStyle = '#b9b48e'; g.lineWidth = 2; g.beginPath(); g.arc(L - 6 + Math.sin(T) * 2, 16, 3.5, -1, 3); g.stroke(); g.restore();
  },
  werkstatt(g, l, T, night) {
    const r = rng(8); shed(g, -36, -33, 72, 50, '#8b958f', '#66706c', '#48514e', r);
    g.fillStyle = '#182022'; g.fillRect(-32, 17, 64, 13); g.fillStyle = `rgba(255,176,84,${0.35 + 0.3 * night})`; g.fillRect(-32, 17, 64, 13); // offene Front mit Werkbank
    g.fillStyle = '#6b4a2f'; g.fillRect(-28, 22, 40, 6); g.fillStyle = '#c9d2c6'; g.fillRect(-22, 20, 9, 2); g.fillRect(-6, 19, 3, 7); g.fillStyle = '#a8432c'; g.fillRect(2, 20, 6, 4);
    g.save(); g.translate(17, -20); g.rotate(T * 0.25); g.fillStyle = '#b98c2b'; for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.fillRect(-2, -10, 4, 6); } blob(g, 0, 0, 7.5, 7.5, 10, none, 0); g.fill(); g.fillStyle = '#48514e'; blob(g, 0, 0, 3, 3, 8, none, 0); g.fill(); g.restore();
    if (l > 1) { g.fillStyle = '#27393e'; g.fillRect(-28, -27, 24, 14); g.fillStyle = '#7fa3a0'; poly(g, [[-27, -26], [-15, -26], [-22, -14], [-27, -14]]); g.fill(); } if (l > 2) { box(g, 20, 20, 16, 14, '#2f6b5c', '#7fcfae', 3); g.fillStyle = '#3a3027'; g.fillRect(-34, -40, 10, 12); }
    if (Math.sin(T * 1.7) > 0.93) { g.fillStyle = '#fff3cf'; for (let k = 0; k < 5; k++) g.fillRect(-8 + Math.random() * 14, 17 + Math.random() * 10, 1.6, 1.6); }
  },
  trupp(g, l) {
    planks(g, -36, -30, 72, 62, rng(12), 9);
    for (let k = 0; k < l; k++) { const x = -34 + (k % 2) * 37, y = -28 + Math.floor(k / 2) * 32; g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(x + 5, y + 5, 32, 26); g.fillStyle = ['#8f4a2c', '#4f7276', '#72753f'][k]; g.fillRect(x, y, 32, 26); g.fillStyle = ['#b56b40', '#739a98', '#959658'][k]; poly(g, [[x, y], [x + 32, y], [x + 16, y + 13]]); g.fill(); g.fillStyle = '#141a1a'; poly(g, [[x + 11, y + 26], [x + 16, y + 13], [x + 21, y + 26]]); g.fill(); }
    if (l < 3) { box(g, 8, 10, 13, 12, '#7f5a34', '#b1824c', 3); barrel(g, 28, 18, '#4f6a63', 6); }
  },
  destille(g, l, T, night) {
    planks(g, -34, -32, 68, 64, rng(15), 9);
    const f = 0.6 + Math.sin(T * 9) * 0.15; g.fillStyle = `rgba(255,120,40,${f})`; blob(g, -10, 0, 25, 25, 12, none, 0); g.fill();
    g.fillStyle = 'rgba(8,16,18,.4)'; blob(g, -5, 6, 23, 23, 12, none, 0); g.fill(); g.fillStyle = '#7a4a2e'; blob(g, -10, 0, 22, 22, 14, none, 0); g.fill(); g.fillStyle = '#b97646'; blob(g, -14, -4, 15, 15, 12, none, 0); g.fill(); g.fillStyle = '#e0a670'; blob(g, -17, -8, 6, 5, 9, none, 0); g.fill();
    g.strokeStyle = '#8d5638'; g.lineWidth = 5; g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(6, -36, 24, -18); g.lineTo(25, -2); g.stroke(); g.strokeStyle = '#d58a55'; g.lineWidth = 1.6; g.stroke();
    for (let k = 0; k < l; k++) barrel(g, 25 - (k % 2) * 17, 10 + Math.floor(k / 2) * 16 + (k % 2) * 13, '#9c3524', 8);
  },
  garten(g, l, T) {
    const r = rng(19); planks(g, -36, -32, 72, 64, r, 9);
    for (let j = 0; j < 3; j++) {
      const y = -29 + j * 21; g.fillStyle = 'rgba(8,16,18,.4)'; g.fillRect(-29, y + 4, 64, 15); g.fillStyle = '#5f422a'; g.fillRect(-33, y, 64, 15); g.fillStyle = '#2a1f17'; g.fillRect(-31, y + 2, 60, 11); if (j >= l) continue;
      for (let k = 0; k < 9; k++) { const x = -28 + k * 6.8 + Math.sin(T + k + j) * 0.5, q = 4 + r() * 3; for (const [c, o, m] of [['#33502f', 1, 1], ['#577a3c', 0, 0.75], ['#8aa552', -1, 0.4]]) { g.fillStyle = c; blob(g, x + o, y + 7 + o, q * m, q * m, 7, r, 0.35); g.fill(); } if (r() < 0.45) { g.fillStyle = ['#c9402a', '#e3a045', '#b9503a'][j]; blob(g, x + 2, y + 6, 1.8, 1.8, 6, none, 0); g.fill(); } }
    }
  },
  presse(g, l) {
    const r = rng(23); shed(g, -35, -30, 48, 58, '#7f8a7a', '#59634f', '#3e4739', r);
    box(g, 17, -28, 19, 26, '#2f3a3c', '#5f6b69', 4); g.fillStyle = '#a8432c'; g.fillRect(20, -20, 13, 4); g.fillStyle = '#c9d2c6'; g.fillRect(24, -14, 5, 9);
    for (let k = 0; k < l; k++) { box(g, 17, 3 + k * 10, 20, 8, '#4f5f3c', '#74875a', 2); g.fillStyle = '#e3bd55'; for (let n = 0; n < 5; n++) g.fillRect(19 + n * 3.4, 5 + k * 10, 1.8, 4); }
  },
  palisade(g, l) {
    planks(g, -32, -30, 64, 60, rng(27), 9);
    for (let k = 0; k < 5 + l * 2; k++) { g.save(); g.translate(-26, -24 + k * 4.4); g.fillStyle = k % 2 ? '#93693f' : '#6b4a2f'; poly(g, [[0, 0], [40, 0], [47, 2], [40, 4], [0, 4]]); g.fill(); g.restore(); }
    box(g, 8, 6, 22, 20, '#4a524e', '#7f8a86', 4); g.fillStyle = '#8f2d20'; g.fillRect(12, 12, 14, 5);
  },
};
export function building(R, S, k, x, y, T, scale = 1) {
  const g = R.g, l = S.hafen[k]; g.save(); g.translate(x, y); g.scale(scale, scale); ART[k]?.(g, l, T, dark(S.t)); g.restore();
  if ((k === 'destille' || (k === 'werkstatt' && l > 2)) && Math.random() < 0.05) R.burst(x - 8, y - 10, 1, ['rgba(120,130,126,.5)', 'rgba(70,80,80,.5)'], 12, 10, 2.4);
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
  shed(g, 1098, 2606, 104, 76, '#a8513b', '#873c2b', '#4f2119', r); // Lagerhalle
  g.fillStyle = '#2a1712'; g.fillRect(1114, 2652, 72, 20); g.fillStyle = '#e8dcb4'; g.font = '800 15px "Alegreya Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tr('LAGER'), 1150, 2663); g.textBaseline = 'alphabetic';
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
  if (S.hafen.trupp) { g.fillStyle = 'rgba(8,24,28,.4)'; g.fillRect(1366, 2510, 18, 44); g.fillStyle = '#3f5650'; poly(g, [[1362, 2550], [1362, 2514], [1371, 2498], [1380, 2514], [1380, 2550]]); g.fill(); g.fillStyle = '#745638'; poly(g, [[1365, 2547], [1365, 2516], [1371, 2505], [1377, 2516], [1377, 2547]]); g.fill(); g.fillStyle = '#b9ae8a'; g.fillRect(1364, 2522, 14, 4); g.fillRect(1364, 2536, 14, 4); } // Beiboot
  g.restore();

  // Bauplätze: leer nur ein abgesteckter Grundriss, sonst das Gebäude
  const L = sites(S), at = Object.fromEntries(Object.keys(BUILD).filter(k => S.hafen[k]).map(k => [siteOf(S, k).id, k]));
  for (const q of L) { if (q.h) continue; const k = at[q.id]; if (k === 'turm') continue; if (k) building(R, S, k, q.x, q.y, T); else empty(g, q.x, q.y); }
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
  g.fillStyle = 'rgba(10,18,20,.45)'; g.fillRect(lampX - 8, lampY + 2, 26, 26); g.fillStyle = '#2f3533'; g.fillRect(lampX - 12, lampY - 4, 24, 24); g.fillStyle = '#4c5654'; g.fillRect(lampX - 12, lampY - 4, 24, 6);
  for (const [ox, oy] of [[0, 8], [-17, 8], [17, 8], [0, 26]].slice(0, hl + 1)) { g.fillStyle = '#23292b'; blob(g, lampX + ox, lampY + oy, 10, 10, 8, r, 0); g.fill(); g.fillStyle = on ? '#fff2bd' : '#8a866c'; blob(g, lampX + ox, lampY + oy, 7, 7, 8, r, 0); g.fill(); }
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
  for (const [a, b, c, d, nx, ny] of line) { const L = Math.hypot(c - a, d - b), n = Math.floor(L / step); for (let k = 0; k <= n; k++) { const X = a + (c - a) * k / n, Y = b + (d - b) * k / n, u = 9 + (k % 3) * 2; g.fillStyle = k % 2 ? '#6b4a2f' : '#83603c'; poly(g, [[X - ny * 3 - nx * 3, Y - nx * 3 - ny * 3], [X + nx * u, Y + ny * u], [X + ny * 3 - nx * 3, Y + nx * 3 - ny * 3]]); g.fill(); } }
}

/* ---------- Alles, was in die Höhe ragt: kippt wie die Häuser von der Bildmitte weg ---------- */
const FLOORS = [[14, 38, 118, 92, 70], [116, 56, 114, 96, 150]];
export function heights(R, S, cx, cy, T) {
  const g = R.g, L = sites(S), at = Object.fromEntries(Object.keys(BUILD).filter(k => S.hafen[k]).map(k => [siteOf(S, k).id, k]));
  FLOORS.slice(0, S.hafen.stock).forEach(([ox, oy, w, h, up], n) => {
    const k = 1 + up * 0.00095, X = x => cx + (x - cx) * k, Y = y => cy + (y - cy) * k, x = pier.x + ox, y = pier.y + oy, r = rng(n + 70);
    g.fillStyle = 'rgba(6,14,16,.42)'; g.fillRect(x + 6, y + 8, w, h);
    g.strokeStyle = '#33271c'; g.lineWidth = 6; for (const [a, b] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4], [w / 2, h - 4]]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(X(x + a), Y(y + b)); g.stroke(); }
    g.save(); g.translate(X(x), Y(y)); g.scale(k, k); planks(g, 0, 0, w, h, r, 9);
    g.fillStyle = '#241a12'; g.fillRect(0, h - 1, w, 6); g.fillRect(w - 1, 0, 5, h + 5); g.fillStyle = 'rgba(255,230,180,.16)'; g.fillRect(0, 0, w, 2.5);
    g.strokeStyle = '#8f7f58'; g.lineWidth = 1.4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#5f442c'; for (let q = 0; q <= 4; q++) for (const e of [3, h - 3]) g.fillRect(3 + q * (w - 6) / 4 - 2, e - 2, 4.5, 4.5);
    g.fillStyle = '#2a1f17'; g.fillRect(n ? 0 : w - 22, h - 26, 20, 22); g.fillStyle = '#a57e53'; for (let q = 0; q < 4; q++) g.fillRect(n ? 1 : w - 21, h - 24 + q * 5.4, 18, 3); // Treppe
    g.restore();
    const q = L.find(e => e.id === String(n + 1)), what = at[q.id]; if (what === 'turm') return; if (what) building(R, S, what, X(q.x), Y(q.y), T, k * 0.96); else empty(g, X(q.x), Y(q.y), k);
  });
  if (S.hafen.turm) tower(R, S, cx, cy, siteOf(S, 'turm'));
}
function tower(R, S, cx, cy, at) { // Wachturm, wächst mit der Stufe
  const g = R.g, l = S.hafen.turm, k0 = 1 + at.h * 0.00095, x = cx + (at.x - cx) * k0, y = cy + (at.y - cy) * k0, k = k0 + 0.06 + l * 0.03, X = cx + (at.x - cx) * k, Y = cy + (at.y - cy) * k - 10, q = 15 + l * 2.5;
  g.fillStyle = 'rgba(10,18,20,.45)'; g.fillRect(x - q + 8, y - q + 10, q * 2, q * 2);
  g.strokeStyle = '#3f2f20'; g.lineWidth = 4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + a * q, y + b * q); g.lineTo(X + a * q * 0.9, Y + b * q * 0.9); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.moveTo(x - q, y + q); g.lineTo(X + q * 0.9, Y + q * 0.9); g.moveTo(x + q, y + q); g.lineTo(X - q * 0.9, Y + q * 0.9); g.stroke();
  g.fillStyle = l > 2 ? '#4a5452' : '#5a3f29'; g.fillRect(X - q, Y - q, q * 2, q * 2); g.fillStyle = l > 2 ? '#74807b' : '#866847'; for (let i = 0; i < 5; i++) g.fillRect(X - q, Y - q + i * q * 0.4, q * 2, q * 0.32);
  g.save(); g.translate(X, Y); g.rotate(S.towerAim ?? -Math.PI / 2); harpoonArt(g, 1.25 + l * 0.12); g.restore();
}
