// Die Gebäude am Hafen, je drei Ausbaustufen. Jede Stufe ist ein eigener Bau, nicht nur ein Teil mehr.
// Gezeichnet um den Mittelpunkt des Bauplatzes, Platz ist etwa 72 mal 62.
import { rng } from './world.js';
import { harpoonArt } from './boat-art.js';
import { TAU, blob, poly } from './paint.js';

const none = () => 0;
export const box = (g, x, y, w, h, a, c, s = 5) => { g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(x + s, y + s, w, h); g.fillStyle = a; g.fillRect(x, y, w, h); g.fillStyle = c; poly(g, [[x, y], [x + w, y], [x, y + h * 0.9]]); g.fill(); };
export const barrel = (g, x, y, c, q = 8) => { g.fillStyle = 'rgba(8,16,18,.45)'; blob(g, x + 3, y + 4, q, q, 9, none, 0); g.fill(); g.fillStyle = c; blob(g, x, y, q, q, 9, none, 0); g.fill(); g.fillStyle = 'rgba(255,240,200,.22)'; blob(g, x - q * 0.2, y - q * 0.2, q * 0.6, q * 0.6, 7, none, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, q * 0.75, 0, TAU); g.stroke(); };
export function planks(g, x, y, w, h, r, step = 9) {
  g.fillStyle = '#33271c'; g.fillRect(x, y, w, h);
  for (let q = 0; q < h; q += step) { g.fillStyle = ['#6f5438', '#7d5f3f', '#644b33', '#85684a'][Math.floor(r() * 4)]; g.fillRect(x + r() * 3, y + q, w - r() * 5, step - 1.6); g.fillStyle = 'rgba(20,14,10,.35)'; g.fillRect(x + w * r(), y + q, 1, step - 1.6); if (r() < 0.3) { g.fillStyle = 'rgba(62,84,56,.5)'; g.fillRect(x + r() * w * 0.8, y + q + 1, 10 + r() * 24, step - 4); } }
}
// Dach aus Wellblech mit First, Rost und Oberlicht
export function shed(g, x, y, w, h, hi, mid, lo, r) {
  g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(x + 8, y + 9, w, h);
  g.fillStyle = mid; g.fillRect(x, y, w, h / 2); g.fillStyle = lo; g.fillRect(x, y + h / 2, w, h / 2);
  g.fillStyle = 'rgba(8,12,12,.28)'; for (let q = 5; q < w; q += 7) g.fillRect(x + q, y, 1.6, h);
  g.fillStyle = hi; g.fillRect(x, y + h / 2 - 1.5, w, 3); g.fillRect(x, y, w, 2);
  for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(122,62,30,${0.25 + r() * 0.3})`; blob(g, x + r() * w, y + r() * h, 3 + r() * 7, 2 + r() * 5, 7, r, 0.4); g.fill(); }
}
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
const disc = (g, x, y, q, c) => { g.fillStyle = c; blob(g, x, y, q, q, 14, none, 0); g.fill(); };
const hatch = (g, x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#e3bd55'; g.fillRect(x, y, w, h); g.fillStyle = '#23292b'; for (let k = -h; k < w; k += 8) { poly(g, [[x + k, y + h], [x + k + 4, y + h], [x + k + 4 + h, y], [x + k + h, y]]); g.fill(); } g.restore(); };
const glass = (g, x, y, w, h) => { g.fillStyle = '#27393e'; g.fillRect(x, y, w, h); g.fillStyle = '#7fa3a0'; poly(g, [[x + 1, y + 1], [x + w * 0.55, y + 1], [x + w * 0.25, y + h - 1], [x + 1, y + h - 1]]); g.fill(); };
// Bootsrumpf auf Böcken, von oben: offen mit Spanten oder fertig beplankt
function hull(g, x, y, L, B, done) {
  const shape = [[x, y - B], [x + L * 0.72, y - B], [x + L, y], [x + L * 0.72, y + B], [x, y + B]];
  g.fillStyle = 'rgba(8,16,18,.45)'; poly(g, shape.map(([a, b]) => [a + 4, b + 5])); g.fill();
  g.fillStyle = done ? '#7a3a2a' : '#3a2c20'; poly(g, shape); g.fill(); g.strokeStyle = '#b1824c'; g.lineWidth = 2; g.stroke();
  for (let k = 1; k < 7; k++) line(g, done ? '#93693f' : '#a57e53', done ? 3.6 : 1.6, [x + L * k * 0.11, y - B + 1], [x + L * k * 0.11, y + B - 1]);
}
const flame = (g, x, y, q, T) => { g.fillStyle = `rgba(255,120,40,${0.6 + Math.sin(T * 9 + x) * 0.15})`; blob(g, x, y, q, q, 12, none, 0); g.fill(); };
const kettle = (g, x, y, q, T) => { flame(g, x, y, q * 1.14, T); g.fillStyle = 'rgba(8,16,18,.4)'; blob(g, x + q * 0.2, y + q * 0.27, q * 1.04, q * 1.04, 12, none, 0); g.fill(); disc(g, x, y, q, '#7a4a2e'); disc(g, x - q * 0.18, y - q * 0.18, q * 0.7, '#b97646'); g.fillStyle = '#e0a670'; blob(g, x - q * 0.32, y - q * 0.36, q * 0.27, q * 0.22, 9, none, 0); g.fill(); };
const pipe = (g, ...p) => { line(g, '#6d3f28', 5, ...p); line(g, '#d58a55', 1.7, ...p); };
// Großer Stahltank von oben, mit Nieten, Deckel und Leiter
function tank(g, x, y, q, c, hi) {
  disc(g, x + 6, y + 8, q, 'rgba(8,16,18,.5)'); disc(g, x, y, q, '#23292b'); disc(g, x, y, q - 1.6, c); disc(g, x - q * 0.14, y - q * 0.14, q * 0.72, hi); g.strokeStyle = 'rgba(10,14,14,.45)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { const a = k * TAU / 8; g.beginPath(); g.moveTo(x - Math.cos(a) * (q - 2), y - Math.sin(a) * (q - 2)); g.lineTo(x + Math.cos(a) * (q - 2), y + Math.sin(a) * (q - 2)); g.stroke(); }
  g.fillStyle = 'rgba(122,62,30,.5)'; blob(g, x + q * 0.4, y + q * 0.35, q * 0.24, q * 0.16, 7, none, 0); g.fill(); disc(g, x, y, q * 0.24, '#3a4240'); disc(g, x - 1, y - 1, q * 0.15, '#9aa69e');
}
const leafy = (g, x, y, q, r, fruit) => { for (const [c, o, m] of [['#33502f', q * 0.18, 1], ['#577a3c', 0, 0.75], ['#8aa552', -q * 0.18, 0.4]]) { g.fillStyle = c; blob(g, x + o, y + o, q * m, q * m, 9, r, 0.35); g.fill(); } if (fruit) for (let k = 0; k < (q > 8 ? 6 : 1); k++) { g.fillStyle = fruit; blob(g, x + (r() - 0.5) * q * 1.2, y + (r() - 0.5) * q * 1.2, q > 8 ? 2.2 : 1.8, q > 8 ? 2.2 : 1.8, 6, none, 0); g.fill(); } };

const ART = {
  kran(g, l, T) {
    const swing = -1.9 + Math.sin(T * 0.18) * 0.4;
    planks(g, -26, -24, 52, 48, rng(3), 8);
    if (l === 1) { // Handkran aus Balken, mit Kurbel
      box(g, -11, -11, 22, 22, '#4c3826', '#7d5f3f', 4); box(g, -36, 16, 14, 12, '#54534a', '#7d7b6c', 3);
      g.save(); g.rotate(swing); g.fillStyle = 'rgba(8,18,20,.35)'; g.fillRect(2, 7, 44, 6); g.fillStyle = '#6b4a2f'; g.fillRect(-14, -4, 60, 8); g.fillStyle = '#a57e53'; g.fillRect(-14, -4, 60, 3);
      line(g, '#c9b98a', 1.4, [-10, 0], [16, -7], [42, 0]); disc(g, -14, 0, 6, '#3a4240'); disc(g, -14, 0, 3, '#8d9994'); line(g, '#b9b48e', 1.4, [42, 0], [42 + Math.sin(T) * 2, 12]); g.restore(); return;
    }
    const big = l > 2, n = big ? 9 : 7, L = n * 10 + 6;
    if (big) { for (const y of [-27, 22]) { g.fillStyle = '#2b3335'; g.fillRect(-36, y, 72, 5); g.fillStyle = '#8d9994'; g.fillRect(-36, y, 72, 1.6); } hatch(g, -22, -22, 44, 44); box(g, -18, -18, 36, 36, '#6b5a1c', '#c9a03f'); } else box(g, -15, -15, 30, 30, '#39403e', '#5c6663');
    barrel(g, 28, 22, '#7a3a24', 7);
    g.save(); g.rotate(swing); const w = big ? 8 : 5.5;
    g.fillStyle = 'rgba(8,18,20,.35)'; g.fillRect(4, 11, L, 9); g.fillStyle = '#9a7424'; g.fillRect(-20, -w, L + 20, w * 2); g.fillStyle = '#c9a03f'; g.fillRect(-20, -w, L + 20, w * 0.7);
    g.fillStyle = '#4f3a12'; for (let k = 0; k < n; k++) { poly(g, [[4 + k * 10, w - 1.5], [9 + k * 10, -w * 0.2], [14 + k * 10, w - 1.5]]); g.fill(); }
    if (big) { box(g, -34, -13, 17, 26, '#4a4f4c', '#7b847f', 3); box(g, -6, -16, 20, 14, '#8a3524', '#c4553a', 2); glass(g, 2, -14, 10, 9); } else { g.fillStyle = '#2f3533'; g.fillRect(-28, -8, 14, 16); g.fillStyle = '#6f7b79'; g.fillRect(-28, -8, 14, 5); }
    const h = L - 8, s = Math.sin(T) * 2; for (const o of big ? [-4, 4] : [0]) line(g, '#1c2324', 1.4, [h + o, 0], [h + s, 15]); disc(g, h, 0, 3.8, '#d8cda9');
    if (big) box(g, h - 9 + s, 14, 18, 13, '#7f5a34', '#b1824c', 3); else { g.strokeStyle = '#b9b48e'; g.lineWidth = 2; g.beginPath(); g.arc(h + s, 17, 3.5, -1, 3); g.stroke(); }
    g.restore();
  },
  werkstatt(g, l, T, night) {
    const r = rng(8), warm = `rgba(255,176,84,${0.35 + 0.3 * night})`, spark = (x, y, w) => { if (Math.sin(T * 1.7) > 0.8) { g.fillStyle = '#fff3cf'; for (let k = 0; k < 6; k++) g.fillRect(x + Math.random() * w, y + Math.random() * 10, 1.7, 1.7); } };
    const gear = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(T * 0.25); g.fillStyle = '#b98c2b'; for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.fillRect(-2, -10, 4, 6); } blob(g, 0, 0, 7.5, 7.5, 10, none, 0); g.fill(); disc(g, 0, 0, 3, '#48514e'); g.restore(); };
    if (l === 1) { // offener Schuppen mit Werkbank
      planks(g, -36, -30, 72, 60, r, 9); shed(g, -30, -28, 46, 30, '#8b958f', '#66706c', '#48514e', r); g.fillStyle = '#6d5a34'; g.fillRect(-22, -24, 14, 11); // Flicken
      g.fillStyle = '#182022'; g.fillRect(-28, 2, 42, 8); g.fillStyle = warm; g.fillRect(-28, 2, 42, 8); box(g, -26, 13, 40, 8, '#6b4a2f', '#93693f', 3); g.fillStyle = '#c9d2c6'; g.fillRect(-20, 15, 9, 2); g.fillRect(-6, 14, 3, 6); g.fillStyle = '#a8432c'; g.fillRect(2, 15, 6, 4); barrel(g, 27, -16, '#4f6a63', 7); box(g, 19, 4, 14, 13, '#54534a', '#7d7b6c', 3); spark(-6, 13, 14); return;
    }
    if (l === 2) { // Halle, davor liegt ein Rumpf auf Böcken
      planks(g, -37, -34, 74, 68, r, 9); shed(g, -36, -34, 72, 36, '#a9b3ac', '#6f7a74', '#4a534f', r); glass(g, -28, -29, 24, 11); gear(20, -20, 1);
      g.fillStyle = '#182022'; g.fillRect(-32, 2, 64, 6); g.fillStyle = warm; g.fillRect(-32, 2, 64, 6); for (const x of [-22, 4]) { g.fillStyle = '#4c3826'; g.fillRect(x, 9, 5, 25); } hull(g, -31, 21, 58, 10, false); spark(-14, 14, 26); return;
    }
    // Werft: Stahlhalle mit Glasdach, Laufkran und fertigem Rumpf
    g.fillStyle = '#3a4240'; g.fillRect(-38, -36, 76, 72); g.fillStyle = 'rgba(255,240,200,.06)'; for (let k = 0; k < 5; k++) g.fillRect(-38, -36 + k * 15, 76, 1.5);
    shed(g, -38, -40, 76, 38, '#b8d0c8', '#4d6b69', '#344b4b', r); for (let k = 0; k < 4; k++) glass(g, -33 + k * 12.5, -35, 10, 13); gear(26, -28, 0.9);
    g.fillStyle = '#23292b'; g.fillRect(21, -14, 11, 11); g.fillStyle = '#8a3524'; g.fillRect(22.5, -12.5, 8, 8); // Schornstein
    g.fillStyle = '#10181a'; g.fillRect(-34, -2, 68, 7); g.fillStyle = warm; g.fillRect(-34, -2, 68, 7); hull(g, -34, 19, 66, 12, true); g.fillStyle = '#39403e'; g.fillRect(-20, 13, 15, 12); g.fillStyle = '#8d9994'; g.fillRect(-20, 13, 15, 4);
    const x = Math.sin(T * 0.4) * 22; for (const y of [6, 33]) { g.fillStyle = '#1c2324'; g.fillRect(-37, y, 74, 2.5); } g.fillStyle = 'rgba(8,16,18,.35)'; g.fillRect(x + 1, 9, 8, 28); g.fillStyle = '#c9a03f'; g.fillRect(x - 3, 5, 7, 31); g.fillStyle = '#7a5a1c'; g.fillRect(x + 2, 5, 2, 31); box(g, x - 5, 15, 11, 9, '#8a3524', '#c4553a', 1); spark(x - 6, 14, 14);
  },
  trupp(g, l) {
    planks(g, -36, -30, 72, 62, rng(12), 9);
    const tent = (x, y, c, h) => { g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(x + 5, y + 5, 32, 25); g.fillStyle = c; g.fillRect(x, y, 32, 25); g.fillStyle = h; poly(g, [[x, y], [x + 32, y], [x + 16, y + 12]]); g.fill(); g.fillStyle = '#141a1a'; poly(g, [[x + 11, y + 25], [x + 16, y + 12], [x + 21, y + 25]]); g.fill(); };
    const rope = (x, y) => { g.strokeStyle = '#c4b283'; g.lineWidth = 1.8; for (const q of [6.5, 4, 1.8]) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); } };
    if (l === 1) { tent(-34, -28, '#8f4a2c', '#b56b40'); box(g, 8, 8, 13, 12, '#7f5a34', '#b1824c', 3); rope(18, -16); barrel(g, -22, 16, '#4f6a63', 6); return; }
    if (l === 2) { tent(-35, -29, '#8f4a2c', '#b56b40'); tent(3, -29, '#4f7276', '#739a98'); box(g, -32, 6, 20, 14, '#7f5a34', '#b1824c', 3); box(g, -8, 10, 13, 12, '#54534a', '#8d9994', 3); rope(22, 15); return; }
    shed(g, -36, -31, 72, 31, '#d3a24c', '#7c6a35', '#554723', rng(13)); g.fillStyle = '#e8dcb4'; g.fillRect(-20, -22, 40, 8); g.fillStyle = '#7a2a1c'; g.fillRect(-17, -20, 34, 4); // Lagerhalle des Trupps
    for (const [x, y, a, b] of [[-34, 6, '#7f5a34', '#b1824c'], [-18, 6, '#5a6462', '#98a39c'], [-34, 19, '#2f6b5c', '#7fcfae'], [-18, 19, '#9c3524', '#d9653f']]) box(g, x, y, 14, 11, a, b, 2); g.fillStyle = '#3a4240'; g.fillRect(4, 6, 28, 22); rope(12, 16); rope(25, 18); line(g, '#c4b283', 1.4, [12, 9], [25, 11]);
  },
  destille(g, l, T) {
    planks(g, -36, -32, 72, 64, rng(15), 9);
    if (l === 1) { pipe(g, [-10, -4], [4, -26], [22, -20], [24, 0]); kettle(g, -11, 2, 17, T); barrel(g, 24, 9, '#9c3524', 8); box(g, 6, 18, 13, 9, '#6b4a2f', '#93693f', 2); return; }
    if (l === 2) { pipe(g, [-18, -14], [2, -30], [23, -24], [25, -8]); pipe(g, [-16, 14], [4, 6], [22, -6]); kettle(g, -18, -13, 15, T); kettle(g, -16, 17, 13, T); box(g, 14, -12, 20, 15, '#39473f', '#6d8272', 3); for (const [x, y] of [[14, 14], [28, 14], [21, 25]]) barrel(g, x, y, '#9c3524', 7.5); return; }
    g.fillStyle = '#3a4240'; g.fillRect(-37, -36, 74, 72); g.strokeStyle = '#6f7b79'; g.lineWidth = 2; g.strokeRect(-36, -35, 72, 70); // Tanklager in einer Wanne
    pipe(g, [-20, 20], [-6, 6], [16, 6], [16, -16]); pipe(g, [-6, 6], [-18, -16]); tank(g, -18, -17, 18, '#8f8a78', '#c9c2a4'); tank(g, 18, -17, 18, '#8a3524', '#c4553a'); tank(g, 19, 19, 14, '#8f8a78', '#c9c2a4'); kettle(g, -21, 20, 12, T); hatch(g, -5, 29, 13, 5); disc(g, -3, 6, 4, '#c4553a'); disc(g, -3, 6, 1.8, '#23292b');
  },
  garten(g, l, T) {
    const r = rng(19); planks(g, -36, -32, 72, 64, r, 9);
    const bed = (x, y, w, c, q = 4) => { g.fillStyle = 'rgba(8,16,18,.4)'; g.fillRect(x + 4, y + 4, w, 15); g.fillStyle = '#5f422a'; g.fillRect(x, y, w, 15); g.fillStyle = '#2a1f17'; g.fillRect(x + 2, y + 2, w - 4, 11); for (let k = 0; k < Math.floor(w / 7); k++) leafy(g, x + 5 + k * 6.8 + Math.sin(T + k + y) * 0.5, y + 7, q + r() * 3, r, r() < 0.45 && c); };
    if (l === 1) { bed(-33, -27, 64, '#c9402a'); bed(-33, -3, 40, '#e3a045'); barrel(g, 22, 8, '#46696c', 9); g.fillStyle = '#7fa3a0'; blob(g, 22, 8, 6, 6, 9, none, 0); g.fill(); return; }
    if (l === 2) { // Gewächshaus
      bed(-32, -28, 64, '#c9402a', 5); bed(-32, -9, 64, '#e3a045', 5); g.fillStyle = 'rgba(160,215,200,.22)'; g.fillRect(-36, -32, 72, 44); g.fillStyle = 'rgba(230,255,245,.28)'; for (const x of [-30, 0]) { poly(g, [[x, -32], [x + 13, -32], [x + 3, 12], [x - 6, 12]]); g.fill(); }
      g.strokeStyle = '#b8d0c8'; g.lineWidth = 1.8; g.strokeRect(-36, -32, 72, 44); for (let k = 1; k < 5; k++) line(g, '#b8d0c8', 1.2, [-36 + k * 14.4, -32], [-36 + k * 14.4, 12]); line(g, '#dcefe6', 2.4, [-36, -10], [36, -10]); bed(-32, 16, 44, '#b9503a'); barrel(g, 25, 22, '#46696c', 7); return;
    }
    g.fillStyle = '#33412a'; g.fillRect(-35, -31, 70, 62); for (let k = 0; k < 40; k++) { g.fillStyle = ['#4a5f36', '#5d7440', '#2b3a25'][k % 3]; g.fillRect(-34 + r() * 66, -30 + r() * 58, 2, 4); } // Obstgarten
    g.fillStyle = '#8a7a58'; g.fillRect(-5, -31, 9, 62); for (const [x, y, c] of [[-21, -17, '#d9402a'], [20, -17, '#e8a53a'], [-21, 14, '#e8a53a'], [20, 14, '#d9402a']]) { disc(g, x + 5, y + 7, 14, 'rgba(8,16,18,.45)'); leafy(g, x + Math.sin(T * 0.8 + x) * 0.7, y, 15, r, c); }
    box(g, -7, 20, 13, 9, '#7f5a34', '#b1824c', 2); for (let k = 0; k < 5; k++) disc(g, -4.5 + (k % 3) * 4, 22.5 + (k > 2) * 3.5, 1.9, '#d9402a');
  },
  presse(g, l, T, night) {
    const r = rng(23), crate = (x, y) => { box(g, x, y, 18, 9, '#4f5f3c', '#74875a', 2); g.fillStyle = '#e3bd55'; for (let n = 0; n < 4; n++) g.fillRect(x + 2.5 + n * 3.6, y + 2, 1.9, 5); };
    if (l === 1) { // Werkbank unter einer Plane
      planks(g, -36, -30, 72, 60, r, 9); g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(-28, -22, 52, 26); g.fillStyle = '#59634f'; poly(g, [[-34, -28], [20, -28], [16, -2], [-30, -4]]); g.fill(); g.fillStyle = '#7f8a7a'; poly(g, [[-34, -28], [20, -28], [-8, -15]]); g.fill();
      box(g, -30, 5, 42, 12, '#6b4a2f', '#93693f', 3); g.fillStyle = '#5f6b69'; g.fillRect(-24, 3, 8, 11); g.fillStyle = '#a8432c'; g.fillRect(-22, 1, 4, 5); g.fillStyle = '#e3bd55'; for (let n = 0; n < 6; n++) g.fillRect(-11 + n * 3.6, 7, 1.9, 5); crate(17, 14); return;
    }
    const press = (x, y) => { const d = Math.max(0, Math.sin(T * 2.2)) * 5; box(g, x, y, 19, 26, '#2f3a3c', '#5f6b69', 4); g.fillStyle = '#a8432c'; g.fillRect(x + 3, y + 6 + d, 13, 5); g.fillStyle = '#c9d2c6'; g.fillRect(x + 7, y + 11 + d, 5, 7); };
    if (l === 2) { planks(g, -37, -32, 74, 64, r, 9); shed(g, -36, -30, 48, 56, '#7f8a7a', '#59634f', '#3e4739', r); glass(g, -30, -24, 14, 10); press(16, -29); crate(16, 4); crate(16, 16); return; }
    g.fillStyle = '#3a4240'; g.fillRect(-38, -36, 76, 72); // Fabrik mit Schornsteinen und Förderband
    for (let k = 0; k < 3; k++) { shed(g, -37 + k * 18, -36, 17, 40, '#a9b3ac', '#5d6b58', '#3e4a3b', r); glass(g, -35 + k * 18, -33, 13, 8); } for (const y of [-31, -14]) { box(g, 21, y, 12, 12, '#5a2a1e', '#8a4632', 5); disc(g, 27, y + 6, 3.6, '#140f0d'); }
    g.fillStyle = `rgba(255,176,84,${0.4 + 0.3 * night})`; g.fillRect(-35, 4, 50, 4); g.fillStyle = '#1c2324'; g.fillRect(-37, 10, 74, 11); g.fillStyle = '#4a5452'; g.fillRect(-37, 10, 74, 1.6); g.fillRect(-37, 19.4, 74, 1.6); const s = (T * 9) % 12; g.fillStyle = '#e3bd55'; for (let k = 0; k < 6; k++) { const x = -36 + k * 12 + s; g.fillRect(x, 12.5, 2.6, 6); g.fillRect(x + 4, 12.5, 2.6, 6); } crate(-34, 24); crate(-12, 24); crate(10, 24);
  },
  ruest(g, l, T, night) { // Nähstube, Rüstkammer, Waffenschmiede
    const r = rng(31), warm = `rgba(255,176,84,${0.4 + 0.3 * night})`, bust = (x, y, c, h) => { disc(g, x + 2, y + 3, 7, 'rgba(8,16,18,.45)'); g.fillStyle = c; blob(g, x, y, 8.5, 5, 9, none, 0); g.fill(); g.fillStyle = h; blob(g, x - 2, y - 1.4, 4.6, 2.4, 7, none, 0); g.fill(); disc(g, x, y, 3, '#d8cda9'); };
    const shield = (x, y, a, b) => { g.fillStyle = a; poly(g, [[x - 5, y - 6], [x + 5, y - 6], [x + 5, y + 1], [x, y + 7], [x - 5, y + 1]]); g.fill(); g.fillStyle = b; poly(g, [[x - 5, y - 6], [x, y - 6], [x, y + 7], [x - 5, y + 1]]); g.fill(); };
    if (l === 1) { // Tisch mit Stoffbahnen unter einem Sonnensegel
      planks(g, -34, -30, 68, 60, r, 9); g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(-26, -22, 56, 28); g.fillStyle = '#6f3f58'; poly(g, [[-32, -28], [28, -28], [24, 0], [-28, -2]]); g.fill(); g.fillStyle = '#a06a86'; poly(g, [[-32, -28], [28, -28], [-2, -14]]); g.fill(); line(g, '#e8dcb4', 1.4, [-32, -28], [-2, -14], [24, 0]);
      box(g, -30, 6, 40, 15, '#6b4a2f', '#93693f', 3); g.fillStyle = '#4c6a72'; g.fillRect(-27, 8, 13, 10); g.fillStyle = '#d2a036'; g.fillRect(-12, 9, 10, 8); disc(g, 4, 13, 3, '#a8432c'); bust(21, 12, '#48635b', '#6c8b7e'); return;
    }
    if (l === 2) { // Haus mit Schild, davor die Westen auf Ständern
      planks(g, -37, -34, 74, 68, r, 9); shed(g, -36, -33, 72, 38, '#c08a5a', '#8a5a3c', '#5f3a26', r); shield(0, -14, '#8d9994', '#c9d2c6'); glass(g, -30, -28, 14, 10); glass(g, 16, -28, 14, 10); g.fillStyle = '#182022'; g.fillRect(-32, 5, 64, 5); g.fillStyle = warm; g.fillRect(-32, 5, 64, 5); bust(-24, 21, '#48635b', '#6c8b7e'); bust(-4, 21, '#4f5a57', '#8d9994'); box(g, 13, 14, 20, 14, '#54534a', '#7d7b6c', 3); shield(23, 21, '#a8432c', '#d9653f'); return;
    }
    g.fillStyle = '#3a4240'; g.fillRect(-38, -36, 76, 72); shed(g, -38, -38, 50, 44, '#8fa0a6', '#4a5a61', '#2f3d43', r); shield(-14, -17, '#d9a02c', '#ffe0a0'); glass(g, -33, -33, 12, 9); glass(g, -7, -33, 12, 9); // Schmiede mit offener Esse
    box(g, 17, -34, 18, 18, '#5a2a1e', '#8a4632', 5); disc(g, 26, -25, 5.4, '#140f0d'); box(g, 15, -8, 21, 17, '#2f3a3c', '#5f6b69', 3); flame(g, 25.5, 0, 6.5 + Math.sin(T * 7) * 0.6, T); disc(g, 25.5, 0, 3.6, '#fff0b8');
    g.fillStyle = warm; g.fillRect(-34, 6, 44, 4); g.fillStyle = '#23292b'; poly(g, [[14, 18], [30, 18], [34, 21], [27, 24], [27, 29], [17, 29], [17, 24], [12, 21]]); g.fill(); g.fillStyle = '#8d9994'; g.fillRect(14, 18, 16, 2); if (Math.sin(T * 2.4) > 0.75) { g.fillStyle = '#fff3cf'; for (let k = 0; k < 5; k++) g.fillRect(16 + Math.random() * 14, 13 + Math.random() * 8, 1.6, 1.6); }
    bust(-28, 23, '#263135', '#4a5a61'); bust(-11, 23, '#263135', '#8d9994'); for (const [x, c] of [[-1, '#c9d2c6'], [3, '#a9b4ac'], [7, '#e8dcb4']]) line(g, c, 1.6, [x, 14], [x + 1, 31]);
  },
  palisade(g, l) { // Lager für den Nachschub, je nachdem, woraus der Zaun ist
    planks(g, -32, -30, 64, 60, rng(27), 9);
    if (l < 3) for (let k = 0; k < 7; k++) { g.save(); g.translate(-26, -24 + k * 4.4); g.fillStyle = k % 2 ? '#93693f' : '#6b4a2f'; poly(g, [[0, 0], [40, 0], [47, 2], [40, 4], [0, 4]]); g.fill(); g.restore(); }
    if (l === 2) for (const [x, y] of [[-16, 17], [6, 17]]) { g.strokeStyle = '#9aa69e'; g.lineWidth = 1.4; for (const q of [10, 7.5, 5]) { g.beginPath(); for (let k = 0; k <= 24; k++) g.lineTo(x + Math.cos(k * TAU / 24) * (q + (k % 2) * 1.8), y + Math.sin(k * TAU / 24) * (q + (k % 2) * 1.8)); g.stroke(); } }
    if (l === 3) { for (let k = 0; k < 4; k++) { box(g, -28 + k * 3, -26 + k * 5, 42, 13, '#4a5452', '#8d9994', 3); g.fillStyle = '#23292b'; for (let n = 0; n < 6; n++) g.fillRect(-25 + k * 3 + n * 7, -24 + k * 5, 1.8, 1.8); } barrel(g, 23, -14, '#46696c', 6); barrel(g, 23, 0, '#8a3524', 6); line(g, '#23292b', 2, [23, -14], [10, 20]); }
    box(g, 10, 8, 20, 18, '#4a524e', '#7f8a86', 4); g.fillStyle = '#8f2d20'; g.fillRect(14, 13, 12, 4);
  },
  turm(g, l) { g.save(); g.scale(1.7, 1.7); turret(g, l, -0.6, 1, 2); g.restore(); },
  lager(g, l) { g.save(); g.scale(0.72, 0.72); lagerArt(g, l); g.restore(); },
  licht(g, l) { g.save(); g.scale(1.5, 1.5); g.translate(0, -8); lamps(g, l, true); g.restore(); },
};
// Lager: erst eine schiefe Holzhütte, dann ein Lagerhaus mit Vordach, zuletzt die große Halle
export function lagerArt(g, l, sign = '') {
  const r = rng(31), label = (x, y, w, s) => { if (!sign) return; g.fillStyle = '#2a1712'; g.fillRect(x - w / 2, y - 8, w, 16); g.fillStyle = '#e8dcb4'; g.font = `800 ${s}px "Alegreya Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, x, y + 1); g.textBaseline = 'alphabetic'; };
  if (l < 2) {
    g.save(); g.rotate(-0.04); g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(-24, -20, 60, 52); planks(g, -30, -27, 60, 26, rng(5), 6.5); planks(g, -30, 0, 60, 24, rng(6), 6.5); g.fillStyle = 'rgba(10,14,14,.34)'; g.fillRect(-30, 0, 60, 24); // Bretterdach, eine Hälfte im Schatten
    g.fillStyle = '#a57e53'; g.fillRect(-31, -2.5, 62, 4.5); g.fillStyle = 'rgba(255,235,190,.18)'; g.fillRect(-30, -27, 60, 2);
    g.fillStyle = '#4f6a63'; slab_(g, -22, -21, 17, 15, 0.12); g.fillStyle = '#8a5a34'; slab_(g, 6, 6, 19, 12, -0.16); g.fillStyle = '#1a1512'; g.fillRect(12, -19, 9, 8); // Flicken und ein Loch
    g.fillStyle = '#4f7046'; for (const [x, y] of [[-26, 20], [-16, 22], [25, -23], [20, 21]]) { blob(g, x, y, 6, 4, 7, r, 0.4); g.fill(); }
    g.restore(); g.fillStyle = '#2a1f17'; g.fillRect(-9, 23, 18, 8); g.fillStyle = '#6b4a2f'; g.fillRect(-9, 23, 18, 2.4); box(g, 34, 6, 13, 13, '#7f5a34', '#b1824c', 3); barrel(g, 42, -8, '#7a3a24', 7); label(0, 13, 50, 12); return;
  }
  if (l === 2) {
    g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(-36, -26, 86, 64); planks(g, -44, -33, 84, 30, rng(8), 6); planks(g, -44, -3, 84, 30, rng(9), 6); g.fillStyle = 'rgba(60,96,92,.34)'; g.fillRect(-44, -33, 84, 60); g.fillStyle = 'rgba(8,12,14,.36)'; g.fillRect(-44, -3, 84, 30);
    g.fillStyle = '#c9a878'; g.fillRect(-45, -5, 86, 4); for (const x of [-26, 14]) { g.fillStyle = '#23292b'; g.fillRect(x - 1, -25, 14, 12); glass(g, x, -24, 12, 10); }
    g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(-20, 30, 46, 14); g.fillStyle = '#4f2f22'; g.fillRect(-24, 25, 46, 15); g.fillStyle = '#7a4a34'; for (let k = 0; k < 6; k++) g.fillRect(-23 + k * 7.6, 25, 6, 15); // Vordach
    box(g, 41, -26, 13, 13, '#7f5a34', '#b1824c', 3); box(g, 43, -10, 12, 12, '#5a6462', '#98a39c', 3); barrel(g, 48, 12, '#8a3524', 7); label(-2, 14, 62, 14); return;
  }
  shed(g, -52, -38, 104, 76, '#a8513b', '#873c2b', '#4f2119', r); for (const x of [-38, -8, 22]) glass(g, x, -29, 17, 9); for (const x of [-30, 26]) { disc(g, x, 6, 6, '#23292b'); disc(g, x, 6, 4.4, '#8d9994'); }
  g.fillStyle = '#23292b'; g.fillRect(-22, 31, 44, 9); g.fillStyle = '#c9a03f'; for (let k = 0; k < 5; k++) g.fillRect(-20 + k * 9, 33, 5, 5); label(0, 19, 72, 15);
}
const slab_ = (g, x, y, w, h, a) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(a); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
export const paintBuilding = (g, k, l, T = 0, night = 0) => ART[k]?.(g, l, T, night);

// Plattform des Turms mit Waffe: Bogen, schwere Harpune, Geschütz mit Besatzung
export function turret(g, l, aim = -Math.PI / 2, big = false, men = 0, kick = 0) {
  const q = 15 + l * 2.5;
  if (l === 1) { g.fillStyle = '#5a3f29'; g.fillRect(-q, -q, q * 2, q * 2); g.fillStyle = '#866847'; for (let i = 0; i < 5; i++) g.fillRect(-q, -q + i * q * 0.4, q * 2, q * 0.32); g.strokeStyle = '#4c3826'; g.lineWidth = 2; g.strokeRect(-q, -q, q * 2, q * 2); }
  if (l === 2) { g.fillStyle = '#4c3826'; g.fillRect(-q, -q, q * 2, q * 2); g.fillStyle = '#74583a'; for (let i = 0; i < 6; i++) g.fillRect(-q + 2, -q + 2 + i * q * 0.33, q * 2 - 4, q * 0.27); g.fillStyle = '#6f7b79'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.fillRect(a * q - 4, b * q - 4, 8, 8); g.strokeStyle = '#8d9994'; g.lineWidth = 2.5; g.strokeRect(-q, -q, q * 2, q * 2); }
  if (l > 2) { // achteckige Stahlplattform mit Sandsäcken
    const o = (m, c) => { g.fillStyle = c; poly(g, [...Array(8)].map((_, k) => [Math.cos((k + 0.5) * TAU / 8) * m, Math.sin((k + 0.5) * TAU / 8) * m])); g.fill(); };
    o(q * 1.22, '#23292b'); o(q * 1.12, '#4a5452'); o(q * 0.95, '#74807b'); o(q * 0.8, '#59645f'); for (let k = 0; k < 11; k++) { const a = Math.PI * 0.15 + k * 0.42; g.save(); g.rotate(a); g.fillStyle = '#4e4630'; g.fillRect(q * 0.94, -4.6, 7, 9.2); g.fillStyle = k % 2 ? '#a3946a' : '#8f815b'; g.fillRect(q * 0.94, -4.2, 5.6, 8); g.restore(); }
  }
  g.save(); g.rotate(aim);
  if (l === 2) { g.scale(1.5, 1.5); harpoonArt(g, 1.1); }
  else if (l === 3 && big) {
    for (let k = 0; k < men; k++) { const y = k ? 12 : -12; g.fillStyle = 'rgba(10,18,20,.45)'; blob(g, -8, y + 3, 6, 6, 8, none, 0); g.fill(); g.fillStyle = k ? '#46696c' : '#94472f'; blob(g, -10, y, 5, 6.6, 9, none, 0); g.fill(); disc(g, -10, y, 3.4, '#d6a07a'); disc(g, -11.4, y, 2.8, k ? '#2b2018' : '#5a3a22'); }
    const s = -kick * 4; g.fillStyle = 'rgba(8,16,18,.45)'; g.fillRect(4, 3, 30, 11); for (const y of [-6.5, 1.5]) { g.fillStyle = '#23292b'; g.fillRect(6 + s, y, 29, 5); g.fillStyle = '#9aa69e'; g.fillRect(6 + s, y, 29, 1.7); g.fillStyle = '#141a1a'; g.fillRect(31 + s, y - 1, 6, 7); } // Zwillingsrohr
    disc(g, 0, 0, 11, '#23292b'); disc(g, 0, 0, 9.5, '#4a5452'); g.fillStyle = '#8d9994'; poly(g, [[6, -13], [11, -11], [11, 11], [6, 13]]); g.fill(); g.fillStyle = '#5c4415'; g.fillRect(-7, -4, 9, 8); g.fillStyle = '#e3bd55'; for (let k = 0; k < 3; k++) g.fillRect(-6 + k * 3, -3, 1.7, 6);
  } else { // Bogenschütze
    g.fillStyle = 'rgba(10,18,20,.45)'; blob(g, 2, 4, 7, 7, 9, none, 0); g.fill(); g.fillStyle = '#4f6a48'; blob(g, 0, 0, 5.4, 7.4, 10, none, 0); g.fill(); disc(g, 0.6, 0, 3.8, '#c98f66'); disc(g, -1, 0, 3.4, '#2b2018');
    g.strokeStyle = '#c4945a'; g.lineWidth = 2.4; g.beginPath(); g.arc(2, 0, 13, -1.15, 1.15); g.stroke(); line(g, '#e8dcb4', 0.9, [7.3, -11.8], [4, 0], [7.3, 11.8]); line(g, '#e8dcb4', 1.5, [3, 0], [21, 0]); g.fillStyle = '#c9d2c6'; poly(g, [[20, -2.4], [25, 0], [20, 2.4]]); g.fill();
  }
  g.restore();
}
// Hafenlicht: Laterne, Strahler, zum Schluss ein Flutlichtmast
export function lamps(g, l, on) {
  const bulb = (x, y, q) => { disc(g, x, y, q + 3, '#23292b'); disc(g, x, y, q, on ? '#fff2bd' : '#8a866c'); if (on) disc(g, x - q * 0.2, y - q * 0.2, q * 0.5, '#fffbe6'); };
  g.fillStyle = 'rgba(10,18,20,.45)'; g.fillRect(-8, 2, 26, 26);
  if (l < 2) { g.fillStyle = '#4c3826'; g.fillRect(-11, -3, 22, 22); g.fillStyle = '#93693f'; g.fillRect(-11, -3, 22, 5); bulb(0, 8, l ? 8 : 6); if (l) { g.strokeStyle = '#c9a03f'; g.lineWidth = 2; g.beginPath(); g.arc(0, 8, 11, 0, TAU); g.stroke(); } return; }
  g.fillStyle = '#2f3533'; g.fillRect(-13, -4, 26, 24); g.fillStyle = '#6f7b79'; g.fillRect(-13, -4, 26, 5);
  if (l === 2) { for (const x of [-14, 14]) { g.fillStyle = '#39403e'; g.fillRect(x - 3, 2, 6, 12); bulb(x, 8, 8); } bulb(0, 8, 5); return; }
  g.fillStyle = '#23292b'; g.fillRect(-31, -5, 62, 28); g.fillStyle = '#c9a03f'; g.fillRect(-31, -5, 62, 2.5); g.fillRect(-31, 20.5, 62, 2.5); for (const x of [-22, 0, 22]) for (const y of [3, 15]) bulb(x, y, 5.5);
}

// Bild der Ausbaustufe fürs Hafenmenü
export function shotOf(cv, k, l) {
  const q = 2 * 58; cv.width = cv.height = q; const g = cv.getContext('2d'); g.translate(q / 2, q / 2); g.scale(q / 88, q / 88); if (k === 'kran') g.translate(-6, 14); paintBuilding(g, k, l, 1.2, 0.4);
}
