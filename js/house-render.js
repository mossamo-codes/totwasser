// Zeichnet das Innere der Häuser: Räume, Möbel, Männchen, Taschenlampe
import { sack, sackLight } from './berg-render.js';
import { TAU, clamp, lerp, canvas, blob, slab, poly } from './paint.js';
import { rng } from './world.js';
import { ARMS } from './arms.js';
import { isBoss, near, residents, planOf, sight, overgrown, TILE as T } from './house.js';
import { fitting, decor, lights, gate } from './mall-render.js';
import { isleFitting, village, cliff } from './isle-render.js';
import { locked } from './quests.js';
import { dungeonFitting, tanks, tankLight, vaultDoor, signs } from './dungeon-render.js';
import { screamRing, ghostLight } from './geister-bild.js';
import { person, man, zombie, eyes, corpse, glob } from './figures.js';
const TINT = ['255,200,90', '110,215,90', '80,165,255', '185,110,255', '255,150,50', '170,240,255']; // Schein der Farbstufen
import { growth, wallGrowth, curtain, spores } from './fungus.js';
import { dark, isNight, floorOf, chestFree, tierOf, isGear } from './game.js';

const FLOORS = [['#6b5138', '#7f6345', '#533d2a'], ['#5f6f69', '#768781', '#495752'], ['#6d3f38', '#80504a', '#55302b'], ['#665f4d', '#7a725d', '#504a3b'], ['#4f5d38', '#64723f', '#3f4c2e'], ['#5b615c', '#70776f', '#454b47']];
const PAPER = ['#8f8463', '#74857f', '#9a6a55', '#837a62', '#5c6a42', '#747b72'];
import { ISLE } from './world.js';
const Z = 3; // Bildpunkte je Einheit
let art = null, artKey = '';

function paintHouse(P, clean, wild) {
  const c = canvas(P.C * T * Z, P.R * T * Z), g = c.getContext('2d'), r = rng(P.seed), at = (x, y) => (x < 0 || y < 0 || x >= P.C || y >= P.R ? 1 : P.g[y * P.C + x]);
  g.scale(Z, Z); g.fillStyle = '#141a1c'; g.fillRect(0, 0, P.C * T, P.R * T);
  const look = (x, y) => P.rooms.find(q => x >= q.x - 1 && x <= q.x + q.w && y >= q.y - 1 && y <= q.y + q.h)?.look ?? 0;
  for (let y = 0; y < P.R; y++) for (let x = 0; x < P.C; x++) if (at(x, y) !== 1) {
    const l = look(x, y), [base, hi, lo] = FLOORS[l], X = x * T, Y = y * T;
    g.fillStyle = base; g.fillRect(X, Y, T + 0.5, T + 0.5);
    if (l === 0) for (let k = 0; k < 3; k++) { g.fillStyle = r() < 0.5 ? hi : lo; g.globalAlpha = 0.35; g.fillRect(X, Y + k * 12, T, 11); g.globalAlpha = 1; g.fillStyle = '#3d2c1e'; g.fillRect(X, Y + k * 12 + 11, T, 1); if (r() < 0.4) { const q = X + r() * T; g.fillRect(q, Y + k * 12, 1, 11); g.fillStyle = '#1f1710'; for (const o of [-2, 2]) g.fillRect(q + o, Y + k * 12 + 2, 0.9, 0.9), g.fillRect(q + o, Y + k * 12 + 8, 0.9, 0.9); } g.fillStyle = 'rgba(255,225,170,.13)'; g.fillRect(X, Y + k * 12, T, 0.8); g.fillStyle = 'rgba(30,16,8,.28)'; for (let n = 0; n < 4; n++) g.fillRect(X + r() * T * 0.6, Y + k * 12 + 1.5 + r() * 8, 6 + r() * 16, 0.5); }
    else if (l === 5) for (let k = 0; k < 4; k++) { g.globalAlpha = 0.6; g.fillStyle = r() < 0.5 ? hi : lo; const o = y % 2 ? 9 : 0; slab(g, X + (k % 2) * 18 + 1 + (k > 1 ? o * 0.4 : 0), Y + (k >> 1) * 18 + 1, 16.4, 16.2, r, 2.5); g.fill(); g.globalAlpha = 0.18; g.fillStyle = '#e6f0e2'; g.fillRect(X + (k % 2) * 18 + 2, Y + (k >> 1) * 18 + 1.6, 13, 1); g.globalAlpha = 1; }
    else if (l === 1) for (let k = 0; k < 4; k++) { g.globalAlpha = 0.45; g.fillStyle = (k === 0 || k === 3) ? hi : lo; const tx = X + (k % 2) * 18 + 0.5, ty = Y + (k >> 1) * 18 + 0.5; g.fillRect(tx, ty, 17, 17); g.globalAlpha = 0.3; g.fillStyle = '#e6f0e2'; g.fillRect(tx, ty, 17, 0.9); g.fillRect(tx, ty, 0.9, 17); g.fillStyle = '#0c1416'; g.fillRect(tx, ty + 16.2, 17, 0.9); if (r() < 0.12) { g.globalAlpha = 0.8; g.fillStyle = '#39423f'; slab(g, tx + 1, ty + 1, 15, 15, r, 5); g.fill(); g.fillStyle = '#56605b'; slab(g, tx + 3, ty + 4, 7, 6, r, 4); g.fill(); } else if (r() < 0.2) { g.globalAlpha = 0.55; g.strokeStyle = '#1a2324'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(tx + r() * 17, ty); g.lineTo(tx + 4 + r() * 9, ty + 8); g.lineTo(tx + r() * 17, ty + 17); g.stroke(); } g.globalAlpha = 1; }
    else for (let k = 0; k < 4; k++) { g.globalAlpha = 0.25; g.fillStyle = r() < 0.5 ? hi : lo; blob(g, X + r() * T, Y + r() * T, 10, 6, 5, r, 0.5, r() * 3); g.fill(); g.globalAlpha = 1; }
  }
  const isle = P.kind === ISLE; if (isle && P.open) village(g, P); else if (P.safe) decor(g, P); else for (let k = 0; k < P.C * P.R / 14; k++) { // Pfützen, Flecken, Schutt
    const x = r() * P.C * T, y = r() * P.R * T; if (at(Math.floor(x / T), Math.floor(y / T)) === 1) continue;
    const q = r();
    if (q < 0.45) { g.fillStyle = 'rgba(28,60,64,.55)'; blob(g, x, y, 12 + r() * 20, 8 + r() * 12, 8, r, 0.4); g.fill(); g.fillStyle = 'rgba(150,196,180,.18)'; blob(g, x - 3, y - 3, 7, 3, 5, r, 0.4); g.fill(); }
    else if (q < 0.62) { g.fillStyle = 'rgba(96,24,18,.6)'; blob(g, x, y, 13, 9, 7, r, 0.5); g.fill(); for (let n = 0; n < 4; n++) { blob(g, x + (r() - 0.5) * 44, y + (r() - 0.5) * 36, 3, 2.5, 5, r, 0.4); g.fill(); } }
    else for (let n = 0; n < 5; n++) { g.fillStyle = ['#8d8a78', '#c9c1a0', '#5a564a'][n % 3]; slab(g, x + (r() - 0.5) * 30, y + (r() - 0.5) * 24, 3 + r() * 6, 2 + r() * 5, r, 2); g.fill(); }
  }
  if (!P.safe) { clutter(g, P, r, at); growth(g, P, clean); if (wild) growth(g, { ...P, seed: P.seed + 500 }, clean); }
  // Wandschatten, dann Wände mit sichtbarer Vorderseite
  g.fillStyle = 'rgba(6,12,14,.42)';
  for (let y = 0; y < P.R; y++) for (let x = 0; x < P.C; x++) if (at(x, y) === 1) { if (at(x, y + 1) !== 1) g.fillRect(x * T, y * T + T, T + 8, 15); if (at(x + 1, y) !== 1) g.fillRect(x * T + T, y * T, 9, T); }
  for (let y = 0; y < P.R; y++) for (let x = 0; x < P.C; x++) if (at(x, y) === 1) {
    const X = x * T, Y = y * T; g.fillStyle = '#2b3537'; g.fillRect(X, Y, T + 0.5, T + 0.5); g.fillStyle = '#39474a'; g.globalAlpha = 0.6; blob(g, X + r() * T, Y + r() * T, 16, 8, 5, r, 0.5); g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip(); g.fill(); g.restore(); g.globalAlpha = 1;
    if (at(x, y + 1) !== 1) {
      g.fillStyle = PAPER[look(x, y + 1)]; g.fillRect(X, Y + T - 17, T + 0.5, 17); g.fillStyle = 'rgba(20,26,26,.35)'; g.fillRect(X, Y + T - 5, T + 0.5, 5); g.fillStyle = 'rgba(255,240,200,.2)'; g.fillRect(X, Y + T - 17, T + 0.5, 2);
      if (r() < 0.3) { g.fillStyle = 'rgba(40,46,40,.5)'; blob(g, X + 18, Y + T - 8, 12, 7, 6, r, 0.5); g.fill(); }
      if (y === 0) { g.fillStyle = '#1a2a2e'; g.fillRect(X + 8, Y + T - 16, 20, 11); g.fillStyle = '#7fa39b'; g.fillRect(X + 9, Y + T - 15, 8, 9); g.fillRect(X + 19, Y + T - 15, 8, 9); }
      else if (r() < 0.18) { g.fillStyle = '#4a3324'; g.fillRect(X + 10, Y + T - 16, 15, 11); g.fillStyle = ['#8fa9a0', '#b98c2b', '#7f5a4a'][Math.floor(r() * 3)]; g.fillRect(X + 12, Y + T - 14, 11, 7); }
    }
  }
  if (isle && P.open) cliff(g, P);
  if (!P.safe) wallGrowth(g, P, clean);
  for (const it of P.items) if (typeof it.look === 'string') { if (!dungeonFitting(g, it, r, P) && !isleFitting(g, it, r)) fitting(g, it, r); } else furniture(g, it, r, !!P.boss);
  finish(g, P, r, at);
  signs(g, P); const down = P.kind === 'aquarium'; // im Aquarium geht es abwärts
  if (P.up) steps(g, P.up.at, P.up.inward, !down);
  if (P.f) { if (down) { steps(g, P.exit, P.inward, true); return c; } steps(g, P.exit, P.inward, false); return c; }
  const [ex, ey] = P.exit; g.fillStyle = '#a57e53'; for (let k = -2; k < 2; k++) if (P.inward[0]) g.fillRect(ex - 17, ey + k * 17, 34, 15); else g.fillRect(ex + k * 17, ey - 17, 15, 34);
  g.fillStyle = 'rgba(40,22,10,.4)'; for (let k = 0; k < 26; k++) { const x = ex + (r() - 0.5) * 60, y = ey + (r() - 0.5) * 60; if (Math.abs(x - ex) < (P.inward[0] ? 16 : 32) && Math.abs(y - ey) < (P.inward[0] ? 32 : 16)) g.fillRect(x, y, P.inward[0] ? 5 + r() * 8 : 0.7, P.inward[0] ? 0.7 : 5 + r() * 8); }
  return c;
}
// Treppe in einer Nische der Außenwand: nach oben hell, nach unten im Dunkeln verschwindend
function steps(g, [x, y], [ix, iy], up) {
  g.save(); g.translate(x, y); g.rotate(Math.atan2(-iy, -ix)); // +x führt aus dem Raum hinaus
  g.fillStyle = '#0c1214'; g.fillRect(-20, -36, 38, 72);
  for (let k = 0; k < 6; k++) { const f = up ? k / 5 : 1 - k / 5, X = -20 + k * 6.3, v = q => Math.round(q * (0.35 + f * 0.75)); g.fillStyle = `rgb(${v(150)},${v(112)},${v(72)})`; g.fillRect(X, -33 + k * 0.8, 6, 66 - k * 1.6); g.fillStyle = `rgba(255,232,190,${0.12 + f * 0.3})`; g.fillRect(X, -33 + k * 0.8, 1.2, 66 - k * 1.6); g.fillStyle = 'rgba(8,8,8,.45)'; g.fillRect(X + 4.8, -33 + k * 0.8, 1.4, 66 - k * 1.6); }
  for (const s of [-34, 31]) { g.fillStyle = '#4a3324'; g.fillRect(-22, s, 40, 3.5); g.fillStyle = '#a0764a'; g.fillRect(-22, s, 40, 1); } // Geländer
  g.restore();
}
// Feinschliff über allem: Dreck, Schatten in den Ecken, Kleinkram und Körnung
let noise = null;
function finish(g, P, r, at) {
  const W = P.C * T, H = P.R * T, open = (x, y) => at(Math.floor(x / T), Math.floor(y / T)) === 0;
  for (let y = 0; y < P.R; y++) for (let x = 0; x < P.C; x++) if (at(x, y) !== 1) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + i, y + j) === 1) { // weicher Schatten entlang der Wände
    const X = x * T, Y = y * T, q = g.createLinearGradient(i > 0 ? X + T : X, j > 0 ? Y + T : Y, i ? X + T / 2 : X, j ? Y + T / 2 : Y); q.addColorStop(0, 'rgba(4,9,11,.5)'); q.addColorStop(1, 'rgba(4,9,11,0)'); g.fillStyle = q; g.fillRect(X, Y, T, T);
  }
  if (!noise) { noise = canvas(256, 256); const n = noise.getContext('2d'), d = n.createImageData(256, 256), q = rng(99); for (let i = 0; i < d.data.length; i += 4) { const v = q() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = q() * 30; } n.putImageData(d, 0, 0); }
  g.save(); g.scale(0.5, 0.5); g.globalAlpha = 0.75; g.fillStyle = g.createPattern(noise, 'repeat'); g.fillRect(0, 0, W * 2, H * 2); g.restore();
}
// Was in verlassenen Räumen herumliegt
function clutter(g, P, r, at) {
  const W = P.C * T, H = P.R * T, line = (c, w, p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (const q of p) g.lineTo(...q); g.stroke(); };
  for (const q of P.rooms) if (q.w >= 4 && q.h >= 4 && r() < 0.65) { // Teppich mit Muster und Fransen
    const w = (q.w - 1.7) * T, h = (q.h - 1.9) * T, x = (q.x + 0.85) * T, y = (q.y + 0.95) * T, [a, b, d] = [['#6f2f2a', '#c08a4a', '#3c1a1a'], ['#2f4f52', '#a9a27a', '#1a2f33'], ['#5b5230', '#b98c4a', '#332d18']][Math.floor(r() * 3)];
    g.save(); g.beginPath(); for (let cy = q.y; cy < q.y + q.h; cy++) for (let cx = q.x; cx < q.x + q.w; cx++) if (at(cx, cy) !== 1) g.rect(cx * T, cy * T, T, T); g.clip(); g.translate(x + w / 2, y + h / 2); g.rotate((r() - 0.5) * 0.1);
    g.fillStyle = 'rgba(4,8,10,.4)'; g.fillRect(-w / 2 + 2, -h / 2 + 3, w, h); g.fillStyle = a; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = b; g.lineWidth = 2; g.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); g.lineWidth = 0.7; g.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20);
    for (let k = -w / 2 + 20; k < w / 2 - 12; k += 17) for (const s of [-1, 1]) { g.fillStyle = b; poly(g, [[k, s * (h / 2 - 17)], [k + 4, s * (h / 2 - 13)], [k + 8, s * (h / 2 - 17)], [k + 4, s * (h / 2 - 21)]]); g.fill(); }
    g.fillStyle = d; poly(g, [[0, -h * 0.24], [w * 0.2, 0], [0, h * 0.24], [-w * 0.2, 0]]); g.fill(); g.strokeStyle = b; g.lineWidth = 1.2; g.stroke();
    for (let k = -h / 2; k < h / 2; k += 3) for (const s of [-1, 1]) line('#cbbd95', 0.8, [[s * w / 2, k], [s * (w / 2 + 3 + r() * 2), k + (r() - 0.5) * 2]]);
    for (let k = 0; k < w * h / 260; k++) { g.fillStyle = r() < 0.6 ? 'rgba(10,12,12,.16)' : 'rgba(230,215,170,.1)'; blob(g, (r() - 0.5) * w, (r() - 0.5) * h, 2 + r() * 7, 1 + r() * 4, 7, r, 0.4); g.fill(); } g.restore();
  }
  for (let k = 0; k < P.C * P.R / 4.2; k++) {
    const x = r() * W, y = r() * H, a = r() * TAU, n = Math.floor(r() * 9); if (at(Math.floor(x / T), Math.floor(y / T)) === 1) continue;
    g.save(); g.translate(x, y); g.rotate(a);
    if (n === 0) for (let i = 0; i < 3; i++) { g.save(); g.translate(i * 4, (r() - 0.5) * 9); g.rotate(r() * 2); g.fillStyle = 'rgba(6,10,10,.35)'; g.fillRect(-4, -5, 9, 12); g.fillStyle = ['#d8cfb0', '#c9bd96', '#e6dfc6'][i]; g.fillRect(-5, -6, 9, 12); for (let l = 0; l < 5; l++) { g.fillStyle = 'rgba(50,46,38,.5)'; g.fillRect(-3.6, -4.4 + l * 2, 4 + r() * 2.4, 0.6); } g.restore(); } // Papiere
    else if (n === 1) { g.fillStyle = 'rgba(6,10,10,.4)'; g.fillRect(-5, -6, 12, 14); g.fillStyle = ['#7a3d34', '#2f5a5e', '#8a7a3a'][Math.floor(r() * 3)]; g.fillRect(-6, -7, 12, 14); g.fillStyle = '#e6dfc6'; g.fillRect(4.6, -6.4, 1.4, 12.8); g.fillStyle = 'rgba(240,220,160,.6)'; g.fillRect(-3.4, -3.6, 5, 1); g.fillRect(-3.4, -1.8, 3.4, 0.8); } // Buch
    else if (n === 2) { for (let i = 0; i < 13; i++) { const d = r() * 13, q = r() * TAU, z = 1 + r() * 3; g.fillStyle = r() < 0.5 ? 'rgba(190,225,215,.55)' : 'rgba(120,165,160,.4)'; poly(g, [[Math.cos(q) * d, Math.sin(q) * d], [Math.cos(q) * d + z, Math.sin(q) * d + z * 0.3], [Math.cos(q) * d + z * 0.4, Math.sin(q) * d + z]]); g.fill(); } } // Scherben
    else if (n === 3) { g.fillStyle = 'rgba(6,10,10,.4)'; g.fillRect(-7, -1, 15, 5); g.fillStyle = r() < 0.5 ? '#4f7a4f' : '#7a5a2c'; g.fillRect(-7, -2.4, 10, 4.8); g.fillRect(3, -1.1, 5, 2.2); g.fillStyle = 'rgba(240,250,220,.5)'; g.fillRect(-6, -1.6, 8, 0.9); g.fillStyle = '#d8cda9'; g.fillRect(-4, -2.4, 4, 4.8); } // Flasche
    else if (n === 4) { line('rgba(12,12,12,.7)', 1.5, Array.from({ length: 9 }, (_, i) => [i * 6 - 24, Math.sin(i * 1.3 + a) * 5])); } // Kabel
    else if (n === 5) { for (let i = 0; i < 26; i++) { const t = i / 26; g.globalAlpha = 0.5 * (1 - t); g.fillStyle = '#5e1610'; blob(g, t * 66 - 20, Math.sin(t * 4) * 5 + (r() - 0.5) * 5, 4 + r() * 5, 1 + r() * 2.4, 8, r, 0.4); g.fill(); } } // Schleifspur
    else if (n === 6) { for (let i = 0; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.1; g.fillStyle = '#4e130f'; g.beginPath(); g.ellipse(i * 12, i % 2 ? 4 : -4, 3.6, 1.8, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(i * 12 - 5, i % 2 ? 4 : -4, 1.4, 1.3, 0, 0, TAU); g.fill(); } } // blutige Fußspuren
    else if (n === 7) { line('rgba(8,10,10,.45)', 0.8, [[-14, 0], [-6, 3], [0, -1], [7, 4], [15, 1]]); line('rgba(8,10,10,.4)', 0.6, [[0, -1], [3, -9], [8, -12]]); } // Riss im Boden
    else for (let i = 0; i < 9; i++) { g.fillStyle = ['#8d8a78', '#c9c1a0', '#5a564a', '#3d3a33'][i % 4]; slab(g, (r() - 0.5) * 22, (r() - 0.5) * 18, 1 + r() * 4, 1 + r() * 3, r, 1.4); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
}

function furniture(g, it, r, blue) {
  const x = it.x * T + 2, y = it.y * T + 2, w = it.w * T - 4, h = T - 4, box = (a, c, d, X = x, Y = y, ww = w, hh = h) => { g.fillStyle = a; g.fillRect(X, Y, ww, hh); g.fillStyle = c; poly(g, [[X, Y], [X + ww, Y], [X, Y + hh * 0.8]]); g.fill(); g.strokeStyle = d; g.lineWidth = 1.5; g.strokeRect(X + 0.75, Y + 0.75, ww - 1.5, hh - 1.5); };
  for (let k = 3; k > 0; k--) { g.fillStyle = 'rgba(4,8,9,.2)'; g.fillRect(x + k * 1.6, y + k * 2, w + k * 0.6, h + k * 0.6); }
  detail(g, it, r, x, y, w, h, box, blue);
  if (it.look < 7 || it.look === 11) { // Kratzer, Staub und eine helle Kante
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let k = 0; k < w / 3; k++) { g.fillStyle = r() < 0.6 ? 'rgba(10,8,6,.2)' : 'rgba(255,240,205,.16)'; const v = r() < 0.5; g.fillRect(x + r() * w, y + r() * h, v ? 0.6 : 3 + r() * 9, v ? 3 + r() * 8 : 0.6); } if (r() < 0.45) { g.fillStyle = 'rgba(90,20,14,.6)'; blob(g, x + r() * w, y + r() * h, 5, 3.4, 11, r, 0.4); g.fill(); } g.restore();
    g.fillStyle = 'rgba(255,240,205,.3)'; g.fillRect(x + 1, y + 1, w - 2, 0.9);
  }
}
function detail(g, it, r, x, y, w, h, box, blue) {
  switch (it.look) {
    case 0: box('#6b4528', '#8f6238', '#3d2716'); g.fillStyle = '#3d2716'; g.fillRect(x + w / 2 - 0.7, y + 2, 1.5, h - 4); g.fillStyle = '#e3bd55'; g.fillRect(x + w / 2 - 5, y + 15, 2.5, 5); g.fillRect(x + w / 2 + 3, y + 15, 2.5, 5); break;
    case 1: box('#8f9a93', '#c3cbbd', '#56605b'); g.fillStyle = '#56605b'; g.fillRect(x + 2, y + 12, w - 4, 1.6); g.fillRect(x + w - 7, y + 4, 2, 6); g.fillRect(x + w - 7, y + 17, 2, 10); break;
    case 2: box('#7f5a34', '#b1824c', '#4a331d', x + 3, y + 3, w - 6, h - 6); g.strokeStyle = '#4a331d'; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + w - 4, y + h - 4); g.moveTo(x + w - 4, y + 4); g.lineTo(x + 4, y + h - 4); g.stroke(); break;
    case 3: box('#7a2f22', '#b0503a', '#451a13', x + 1, y + 4, w - 2, h - 8); g.fillStyle = '#2f3533'; g.fillRect(x + 1, y + 13, w - 2, 2.5); g.fillStyle = '#d8cda9'; g.fillRect(x + w / 2 - 4, y + 12, 8, 6); break;
    case 4: box('#d0c7a4', '#e6dfc0', '#6b4a2f'); g.fillStyle = '#6b4a2f'; g.fillRect(x, y, 5, h); g.fillStyle = '#efe9d2'; g.fillRect(x + 8, y + 5, 13, h - 10); g.fillStyle = '#5f7f83'; g.fillRect(x + 27, y + 2, w - 29, h - 4); g.fillStyle = '#7f9fa0'; poly(g, [[x + 27, y + 2], [x + w - 4, y + 2], [x + 30, y + h - 2]]); g.fill(); g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(20,40,44,.5)' : 'rgba(225,240,230,.35)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 28 + r() * 30, y + 3 + r() * 5); g.quadraticCurveTo(x + 36 + r() * 20, y + 14, x + 30 + r() * 32, y + h - 4); g.stroke(); } g.fillStyle = 'rgba(120,112,86,.4)'; blob(g, x + 14, y + h / 2, 4, 8, 12, r, 0.2); g.fill(); break;
    case 5: box('#4f6a53', '#6f8b68', '#2f4234'); g.fillStyle = '#3f5644'; g.fillRect(x, y, w, 9); g.fillRect(x, y, 6, h); g.fillRect(x + w - 6, y, 6, h); g.fillStyle = '#2f4234'; g.fillRect(x + w / 2, y + 9, 1.5, h - 10); for (const q of [x + 7, x + w / 2 + 2]) { g.fillStyle = 'rgba(200,225,180,.18)'; g.fillRect(q + 1, y + 11, w / 2 - 12, 6); g.fillStyle = 'rgba(12,24,16,.4)'; g.fillRect(q, y + h - 6, w / 2 - 9, 2); for (const [a, b] of [[8, 15], [17, 15]]) g.fillRect(q + a, y + b, 1.6, 1.6); } g.fillStyle = '#d8cda9'; for (let k = 0; k < 4; k++) { blob(g, x + 11 + k * 1.6, y + 22 + r() * 3, 2.6, 2, 7, r, 0.4); g.fill(); } break;
    case 6: box('#7a5232', '#a0764a', '#46301d', x, y + 3, w, h - 6); g.fillStyle = '#d8cda9'; blob(g, x + 18, y + 16, 7, 7, 9, r, 0); g.fill(); g.fillStyle = '#c9603f'; g.fillRect(x + 40, y + 10, 6, 9); g.fillStyle = '#e8e2c4'; slab(g, x + 50, y + 14, 11, 8, r, 3); g.fill(); break;
    case 7: g.fillStyle = '#7a4a2f'; g.fillRect(x + 9, y + 12, 14, 14); g.fillStyle = '#4f6f43'; for (let k = 0; k < 6; k++) { poly(g, [[x + 16, y + 16], [x + 16 + Math.cos(k * 1.05) * 17, y + 14 + Math.sin(k * 1.05) * 15], [x + 16 + Math.cos(k * 1.05 + 0.5) * 9, y + 14 + Math.sin(k * 1.05 + 0.5) * 9]]); g.fill(); } break;
    case 8: g.fillStyle = '#8f6b45'; g.fillRect(x + 6, y + 8, 18, 18); g.fillStyle = '#b08a5a'; poly(g, [[x + 6, y + 8], [x + 24, y + 8], [x + 6, y + 22]]); g.fill(); g.fillStyle = '#5a3f28'; g.fillRect(x + 6, y + 6, 18, 5); break;
    case 9: box('#2c3336', '#485256', '#15191b', x + 2, y + 4, w - 4, h - 10); g.fillStyle = '#7fa39b'; poly(g, [[x + 6, y + 8], [x + 18, y + 8], [x + 9, y + 20]]); g.fill(); break;
    case 11: { // Truhe im Endraum
      g.fillStyle = 'rgba(6,10,10,.5)'; g.fillRect(x - 3, y + 1, w + 8, h + 4); const [a, b, c] = blue ? ['#1d4a7a', '#4f9ae0', '#0d2440'] : ['#2f6b5c', '#4f9a83', '#16342d']; box(a, b, c, x - 4, y - 1, w + 8, h + 2);
      g.fillStyle = '#e3bd55'; for (const q of [x - 4, x + w / 2 - 3, x + w - 1]) g.fillRect(q, y - 1, 5, h + 2); g.fillRect(x - 4, y + h * 0.42, w + 8, 3);
      g.fillStyle = '#ffeeb0'; g.fillRect(x + w / 2 - 4, y + h * 0.36, 8, 9); g.fillStyle = '#16342d'; g.fillRect(x + w / 2 - 1, y + h * 0.42, 2, 4); break; }
    default: for (let k = 0; k < 7; k++) { g.fillStyle = ['#7d7463', '#9a907a', '#565044'][k % 3]; slab(g, x + r() * 20, y + r() * 20, 8 + r() * 7, 6 + r() * 6, r, 4); g.fill(); }
  }
}

// Symbole aus der Seite, damit Beute am Boden aussieht wie im Laderaum
const icons = {};
export function item(g, k) {
  const a = (icons[k] ??= [...document.querySelectorAll(`#i-${k} path`)].map(p => ({ p: new Path2D(p.getAttribute('d')), f: p.getAttribute('fill'), s: p.getAttribute('stroke'), w: p.getAttribute('stroke-width') })));
  for (const q of a) { if (q.f !== 'none') { g.fillStyle = q.f; g.fill(q.p); } if (q.s) { g.strokeStyle = q.s; g.lineWidth = +q.w; g.stroke(q.p); } }
}
const star = (g, x, y, a) => { const b = a * 0.24; poly(g, [[x, y - a], [x + b, y - b], [x + a, y], [x + b, y + b], [x, y + a], [x - b, y + b], [x - a, y], [x - b, y - b]]); g.fill(); };

function rock(g, x, y, n) {
  const r = rng(n * 77 + 5); g.fillStyle = 'rgba(6,10,10,.72)'; blob(g, x + T / 2, y + T / 2 + 2, T * 0.62, T * 0.54, 10, r, 0.3); g.fill();
  for (let k = 0; k < 15; k++) { const s = 15 - k * 0.6, X = x + r() * (T - s), Y = y + r() * (T - s); g.fillStyle = 'rgba(6,10,10,.5)'; g.fillRect(X + 2, Y + 3, s, s * 0.8); g.fillStyle = ['#8d8a78', '#6d6a5c', '#a7a08a', '#54584f'][k % 4]; slab(g, X, Y, s, s * 0.8, r, 5); g.fill(); }
  g.strokeStyle = '#4c3826'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 2, y + T - 6); g.lineTo(x + T - 4, y + 7); g.stroke(); g.strokeStyle = '#8f6b45'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 2, y + T - 7.5); g.lineTo(x + T - 4, y + 5.5); g.stroke();
}
export function drawHouse(R, S, dt) {
  const { g, dg, w, h, d } = R, m = S.in, P = planOf(S), done = floorOf(S), free = chestFree(S), time = (R.time += dt), z = R.z * 1.22;
  const key = P.seed + '/' + P.f + '/' + (done.day ?? S.day) + '/' + !!done.gate, wild = !P.safe && overgrown(S, m.i);
  if (key !== artKey) { // der Durchgang zählt gerade vielleicht als Wand, gemalt wird er immer offen
    const cells = [...(P.end?.gate ?? []), ...(P.vault?.gate ?? [])].map(([x, y]) => y * P.C + x), was = cells.map(c => P.g[c]);
    if (artKey.split('/')[0] !== '' + P.seed) R.inCam = null;
    cells.forEach(c => { P.g[c] = 0; }); art = paintHouse(P, done.gate, wild); cells.forEach((c, i) => { P.g[c] = was[i]; }); artKey = key;
  }
  if (done.clear) { // alles geholt: das Haus beginnt zu bröckeln
    if (Math.sin(time * 2.3) > 0.93) R.shake = Math.max(R.shake, 0.45);
    if (Math.random() < 0.35) R.burst(m.x + (Math.random() - 0.5) * 420, m.y + (Math.random() - 0.5) * 420, 3, ['#8d8a78', '#c9c1a0', '#5a564a'], 34, 4, 0.9);
  }
  const cam = (R.inCam ??= { x: m.x, y: m.y }), k = 1 - Math.exp(-6 * dt); cam.x += (m.x - cam.x) * k; cam.y += (m.y - cam.y) * k;
  R.shake = Math.max(0, R.shake - dt * 2.5);
  const cx = cam.x + Math.sin(time * 71) * R.shake * 5, cy = cam.y + Math.cos(time * 83) * R.shake * 5;
  const view = () => g.setTransform(d * z, 0, 0, d * z, d * (w / 2 - cx * z), d * (h / 2 - cy * z)), dn = dark(S.t);
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = P.open && P.kind === ISLE ? '#1b3b41' : '#0b1214'; g.fillRect(0, 0, w, h);
  view(); g.drawImage(art, 0, 0, P.C * T, P.R * T);
  for (const it of P.items) if (it.box) { // geöffnet oder noch lohnend
    const x = it.x * T, y = it.y * T;
    if (done.lost?.includes(it.id)) { rock(g, x, y, it.id); continue; } // im abgenutzten Haus liegt hier nur noch Schutt
    if (done.open.includes(it.id)) { g.fillStyle = 'rgba(12,16,16,.62)'; g.fillRect(x + 6, y + 6, T - 12, T - 12); }
  }
  tanks(g, P, time, done.trap); if (P.vault) vaultDoor(g, P, done.vault, S.houses[m.i].key, time);
  curtain(g, P, done.gate, time);
  if (locked(S, m.i, m.f)) gate(g, P.up.at, P.up.inward);
  for (const o of R.marks) {
    o.t += dt; if (!o.slime) { corpse(g, o); continue; }
    g.globalAlpha = clamp(3 - o.t * 0.4, 0, 0.7); if (o.t > 8) continue; const r = rng(Math.floor(o.a * 999)); g.fillStyle = '#6d8a2c'; blob(g, o.x, o.y, 17, 12, 16, r, 0.35, o.a); g.fill(); g.fillStyle = '#b9d24a'; blob(g, o.x - 2, o.y - 2, 10, 6, 12, r, 0.35, o.a); g.fill();
  } g.globalAlpha = 1;
  for (const q of m.z) {
    const boss = isBoss(q.kind), size = boss ? 50 : q.kind === 'jaeger' ? 40 : (q.kind === 'brocken' ? 34 : 23) * (q.mut ? 1.2 : 1);
    if (q.wind > 0 && q.move === 'scream') screamRing(g, P, q, time);
    else if (q.wind > 0 && q.move === 'dash') { // Bahn, auf der sich das Knäuel gleich wälzt
      const v = boss ? 1 : q.kind === 'brocken' ? 0.72 : 0.5, L = q.kind === 'laeufer' ? 165 : 220, l = Math.min(L, sight(P, q.x, q.y, q.a, L)); g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = 0.28 + Math.sin(time * 22) * 0.12; g.fillStyle = '#e0452c'; g.fillRect(0, -34 * v, l, 68 * v); for (let k = 30; k < l; k += 34 * v) poly(g, [[k, -26 * v], [k + 22 * v, 0], [k, 26 * v], [k + 8 * v, 0]]), g.fill(); g.restore(); g.globalAlpha = 1;
    } else if (q.wind > 0 && q.move === 'hex') { g.globalAlpha = 0.5; g.fillStyle = '#6fd0d8'; blob(g, q.x, q.y, 46, 46, 14, () => 0, 0); g.fill(); g.globalAlpha = 1; }
    else if (q.wind > 0 && q.move !== 'spit') { g.globalAlpha = 0.5; g.fillStyle = q.move === 'fan' ? '#9db83a' : '#c9402a'; blob(g, q.x, q.y, size, size, 14, () => 0, 0); g.fill(); g.globalAlpha = 1; }
    zombie(g, q, q.awake ? time * (q.stun > 0 ? 0.2 : 1.1) : time * 0.3);
    if (q.flash > 0) R.glow(q.x, q.y, size * 1.3, '255,190,150', q.flash * 4);
    if (q.burn > 0) { R.glow(q.x, q.y, size * 1.7, '255,140,50', 0.45 + Math.sin(time * 19 + q.x) * 0.12); if (Math.random() < 0.6) R.burst(q.x + (Math.random() - 0.5) * size, q.y + (Math.random() - 0.5) * size, 1, ['#ffb347', '#ff6a2a', '#ffe9a8'], 34, 5, 0.6); }
    if (q.pin > 0) { g.save(); g.translate(q.x, q.y); g.rotate(q.a + 2.6); g.lineCap = 'round'; for (const [c, l] of [['#15191b', 4], ['#d5ddd2', 2]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(-4, 0); g.lineTo(24, 0); g.stroke(); } g.restore(); }
    if (q.turning > 0) { R.glow(q.x, q.y, 40 + (1.3 - q.turning) * 50, '255,130,50', 0.35 + Math.sin(time * 30) * 0.15); if (Math.random() < 0.5) R.burst(q.x, q.y, 1, ['#ff9440', '#7a2a22', '#e2b172'], 90, 4, 0.6); }
    if (q.key) { const y = q.y - size - 20 + Math.sin(time * 3) * 2; R.glow(q.x, y, 30, '255,214,110', 0.7); g.save(); g.translate(q.x, y); g.rotate(-0.6); g.strokeStyle = '#3a2a0c'; g.lineWidth = 5.4; for (const l of [5.4, 2.8]) { g.lineWidth = l; g.strokeStyle = l > 4 ? '#3a2a0c' : '#ffd25e'; g.beginPath(); g.arc(-6, 0, 4, 0, TAU); g.moveTo(-2, 0); g.lineTo(10, 0); g.lineTo(10, 4); g.moveTo(6, 0); g.lineTo(6, 3.4); g.stroke(); } g.restore(); }
    if (q.hp < (q.max ?? 60) && !q.hidden && !(q.fade > 0)) { const w = boss ? 62 : 28, y = q.y - size - 8; g.fillStyle = 'rgba(8,14,16,.9)'; g.fillRect(q.x - w / 2 - 1, y - 1, w + 2, boss ? 8 : 6); g.fillStyle = '#c95a3c'; g.fillRect(q.x - w / 2, y, w * Math.max(0, q.hp) / (q.max ?? 60), boss ? 6 : 4); }
  }
  const talk = P.safe || m.folk?.length ? near(S) : null;
  for (const q of [...(P.safe ? residents(S, P) : []), ...(m.folk ?? [])]) { const d = Math.hypot(m.x - q.x, m.y - q.y); person(g, q === talk ? { ...q, a: Math.atan2(m.y - q.y, m.x - q.x), k: q.k ?? q.pro } : q.pro ? { ...q, k: q.pro } : q, time); if (!P.safe && !q.with && d > 60) R.glow(q.x, q.y, 60, '160,235,200', 0.3 + Math.sin(time * 3) * 0.1); }
  // Der Horcher hört: Wellen laufen von dir zu ihm
  const hunter = m.z.find(q => q.kind === 'jaeger');
  if (hunter && m.hush < 0.9) for (let k = 0; k < 3; k++) { const f = (time * 0.9 + k / 3) % 1; g.globalAlpha = (1 - f) * 0.4; g.strokeStyle = hunter.hears ? '#ff9b7d' : '#dfe6d8'; g.lineWidth = 2.5; g.beginPath(); g.arc(m.x, m.y, 18 + f * 230, 0, TAU); g.stroke(); } g.globalAlpha = 1;
  if (S.mode !== 'dead') man(g, m, S, tierOf(S));
  for (const q of m.spit ?? []) glob(g, q, time);
  R.boltsFx(dt); R.particles(dt);

  // Dunkelheit mit Taschenlampe
  const cone = [[m.x, m.y]], range = 285, half = 0.52;
  for (let i = 0; i <= 40; i++) { const a = m.a + (i / 20 - 1) * half, l = Math.min(range, sight(P, m.x, m.y, a, range) + 22); cone.push([m.x + Math.cos(a) * l, m.y + Math.sin(a) * l]); }
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, R.dark.width, R.dark.height);
  dg.fillStyle = `rgba(6,13,17,${P.safe ? (P.open ? lerp(0.12, 0.72, dn) : lerp(0.42, 0.62, dn)) : P.kind === 'aquarium' && P.f ? 0.8 : Math.min(0.96, lerp(0.6, 0.87, dn) + (m.black > 0 ? 0.34 * clamp(m.black / 4, 0, 1) : 0))})`; dg.fillRect(0, 0, R.dark.width, R.dark.height);
  dg.setTransform(z / 2, 0, 0, z / 2, w / 4 - cx * z / 2, h / 4 - cy * z / 2); dg.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a, shape) => { const q = dg.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.6, `rgba(0,0,0,${a * 0.75})`); q.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = q; if (shape) { poly(dg, shape); dg.fill(); } else dg.fillRect(x - r, y - r, r * 2, r * 2); };
  hole(m.x, m.y, 92, 0.85); hole(m.x, m.y, range * 1.08, 1, cone); hole(P.exit[0], P.exit[1], 95, 0.85); for (const [x, y, r] of P.lamps ?? []) hole(x, y, r * (1.05 + Math.sin(time * 5 + x) * 0.015), 0.9);
  for (const [x, y, w2, h2] of tankLight(P)) { dg.fillStyle = 'rgba(0,0,0,.62)'; dg.fillRect(x, y, w2, h2); hole(x + w2 / 2, y + h2, w2 * 0.7, 0.4); }
  if (R.flare && (R.flare.t += dt) > 1.6) R.flare = null; if (R.flare) hole(R.flare.x, R.flare.y, 420, 1 - R.flare.t / 1.6); // Leuchtkugel
  const sure = R.sure; if (sure && (sure.t += dt) > (sure.small ? 2.4 : 3.4)) R.sure = null;
  if (R.sure) { const f = Math.min(1, sure.t / 1.1) * (sure.small ? 0.6 : 1), a = Math.min(1, ((sure.small ? 2.4 : 3.4) - sure.t) / 1.6) * (sure.small ? 0.7 : 1); hole(sure.x, sure.y, 60 + 560 * f, 0.8 * a); } // Haus gesichert: Licht läuft durch alle Räume
  g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(R.dark, 0, 0, w, h); R.sepia(dn * 0.1); view();
  if (R.sure) {
    const f = Math.min(1, sure.t / 1.1) * (sure.small ? 0.6 : 1), a = Math.min(1, ((sure.small ? 2.4 : 3.4) - sure.t) / 1.6) * (sure.small ? 0.7 : 1); R.glow(sure.x, sure.y, 90 + 380 * f, '255,214,130', 0.34 * a); g.lineCap = 'round';
    if (f < 1) for (const [o, c, l] of [[0, '#fff1c4', 7], [0.1, '#8fe0bd', 4]]) { const q = Math.max(0, f - o); g.globalAlpha = (1 - f) * 0.9; g.strokeStyle = c; g.lineWidth = l * (1 - f * 0.5); g.beginPath(); g.arc(sure.x, sure.y, 30 + 430 * q, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    if (Math.random() < 0.8) { const b = Math.random() * TAU, l = 40 + Math.random() * 170; R.burst(sure.x + Math.cos(b) * l, sure.y + Math.sin(b) * l, 1, ['#ffe9a8', '#fff6d8', '#8fe0bd'], 26, 3, 1.2); }
  }
  if (R.flare) R.glow(R.flare.x, R.flare.y, 330, '255,110,70', 0.75 * (1 - R.flare.t / 1.6));
  for (const [x, y, r] of P.lamps ?? []) R.glow(x, y, r, '255,190,105', P.open ? 0.1 + dn * 0.2 : 0.26);
  for (const [x, y, w2, h2] of tankLight(P)) R.glow(x + w2 / 2, y + h2 * 0.8, w2 * 0.62, '90,200,220', 0.26 + Math.sin(time * 1.1 + x) * 0.05);
  if (P.safe && P.kind !== ISLE) lights(g, P, time);
  if (dn < 1 && !P.open && !(P.kind === 'aquarium' && P.f)) { // Tageslicht fällt durch die Fenster der oberen Wand
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(190,205,160,${0.1 * (1 - dn)})`;
    for (let x = 1; x < P.C - 1; x++) if (P.g[P.C + x] !== 1 && P.g[x] === 1 && x % 2) poly(g, [[x * T + 8, T], [x * T + 28, T], [x * T + 62, T * 3.6], [x * T + 26, T * 3.6]]), g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  const q = g.createRadialGradient(m.x, m.y, 4, m.x, m.y, range); q.addColorStop(0, 'rgba(255,232,170,.26)'); q.addColorStop(1, 'rgba(255,220,150,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = q; poly(g, cone); g.fill(); g.globalCompositeOperation = 'source-over';
  R.glow(P.exit[0], P.exit[1], 80, dn < 0.5 ? '190,220,190' : '110,150,170', 0.35);
  for (const e of m.z) { const c = e.kind === 'banshee' ? '190,255,255' : isNight(S) ? '255,120,70' : '205,228,100'; for (const [x, y, q] of eyes(e, time * (e.awake ? 1.1 : 0.3))) { g.globalAlpha = e.awake ? 0.95 : 0.35; g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); if (e.awake) R.glow(x, y, q * 4, c, isBoss(e.kind) ? 0.2 : 0.35); } g.globalAlpha = 1; }
  for (const q of m.z) if (q.mut) R.glow(q.x, q.y, 46, q.kind === 'spucker' ? '190,220,80' : '255,130,60', 0.2 + Math.sin(time * 4 + q.x) * 0.06); if (hunter) R.glow(hunter.x, hunter.y, 80, hunter.hears ? '255,120,70' : '220,190,140', hunter.hears ? 0.5 : 0.28);
  for (const q of m.spit ?? []) R.glow(q.x, q.y, q.ghost ? 46 : 34, q.ghost ? '130,225,235' : '190,220,80', 0.55); for (const q of m.z) if (q.kind === 'banshee' || q.kind === 'irrlicht' && q.awake) ghostLight(R, q, time);
  if (m.slow > 0) R.glow(m.x, m.y, 44, '140,215,225', 0.22 + Math.sin(time * 8) * 0.08);
  if (P.up) { const pulse = 0.4 + Math.sin(time * 3) * 0.12; R.glow(P.up.at[0], P.up.at[1], done.gate ? 105 : 70, done.gate ? '255,214,130' : '150,190,190', done.gate ? pulse + 0.15 : pulse); }

  if (!P.safe) spores(g, P, m, time, done.gate, lerp(0.75, 1, dn));
  for (const [x, y] of done.gate ? [] : P.end?.gate ?? []) { const X = (x + 0.5) * T, Y = (y + 0.5) * T; if (Math.hypot(X - m.x, Y - m.y) < 300) R.glow(X, Y, 40, '255,140,60', 0.22 + Math.sin(time * 1.7 + x + y) * 0.1); }

  // Was sich durchsuchen lässt, leuchtet mit goldenem Rahmen und Funkeln, auch im Halbdunkel
  g.lineJoin = 'round';
  for (const it of P.items) if (it.box && !done.open.includes(it.id) && (!it.big || free)) {
    const X = (it.x + 0.5) * T, Y = (it.y + 0.5) * T, d = Math.hypot(X - m.x, Y - m.y); if (d > (it.big ? 900 : 330)) continue;
    const seen = d < 60 || sight(P, m.x, m.y, Math.atan2(Y - m.y, X - m.x), d) > d - 30, pulse = 0.5 + Math.sin(time * 4 + it.id) * 0.5;
    const gold = it.big && P.boss ? '110,185,255' : '255,205,110'; if (it.big && d > 70) R.glow(X, Y, 105, gold, 0.3 + pulse * 0.2); // weist den Weg in den Endraum
    if (seen) { R.glow(X, Y, 46, gold, 0.3 + pulse * 0.25); g.globalAlpha = 0.6 + pulse * 0.4; g.strokeStyle = it.big && P.boss ? '#8fd0ff' : '#ffd98a'; g.lineWidth = 2.5; g.strokeRect(X - T / 2 + 1, Y - T / 2 + 1, T - 2, T - 2); }
    g.fillStyle = '#fffbe8';
    for (let k = 0; k < (seen ? 3 : 1); k++) { const f = (time * 0.9 + it.id * 0.37 + k * 0.33) % 1; g.globalAlpha = Math.sin(f * Math.PI) * (seen ? 1 : 0.5); star(g, X + Math.sin(it.id * 5 + k * 2.4 + Math.floor(time * 0.9 + it.id * 0.37 + k * 0.33)) * 15, Y - 6 + Math.cos(it.id * 3 + k * 1.9) * 11, 3 + Math.sin(f * Math.PI) * 6); }
    g.globalAlpha = 1;
  }
  for (const q of S.beutel ?? []) if (q.i === m.i && q.f === m.f) { sackLight(R, q.x, q.y, time); sack(R, q.x, q.y, time); }
  for (const q of done.drops ?? []) {
    const big = q.k === 'tasche' || isGear(q.k), z2 = big ? 1.35 : 1, y = q.y - 3 + Math.sin(time * 4 + q.x) * 2.5;
    const t = q.tier ?? (q.blue ? 2 : 0), hue = TINT[t]; if (t) { g.save(); g.translate(q.x, q.y); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { g.rotate(TAU / 7 + time * 0.02); g.fillStyle = `rgba(${hue},.17)`; poly(g, [[0, 0], [64, -9], [64, 9]]); g.fill(); } g.restore(); }
    R.glow(q.x, q.y, big ? 52 : 32, t ? hue : big ? '255,200,90' : '220,235,200', big ? 0.75 : 0.45);
    g.save(); g.translate(q.x - 12 * z2, y - 12 * z2); g.scale(z2, z2); item(g, q.k); g.restore();
    if (big) { g.fillStyle = '#fffbe8'; const f = (time * 1.3) % 1; g.globalAlpha = Math.sin(f * Math.PI); star(g, q.x + 12, y - 12, 4 + f * 5); g.globalAlpha = 1; }
  }

  if (m.search) { const it = P.items[m.search.id], x = (it.x + 0.5) * T, y = (it.y + 0.5) * T; g.lineWidth = 7; g.strokeStyle = 'rgba(12,24,28,.85)'; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#8fe0bd'; g.beginPath(); g.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(m.search.p, 0, 1)); g.stroke(); }
  for (const q of P.safe ? residents(S, P) : (m.folk ?? []).filter(q => !q.with)) if (q.k !== 'gast' && q !== talk) { // wer etwas zu sagen hat
    const y = q.y - 30 + Math.sin(time * 3 + q.x) * 2; g.fillStyle = 'rgba(12,24,28,.85)'; blob(g, q.x, y, 12, 9, 12, () => 0, 0); g.fill(); poly(g, [[q.x - 4, y + 6], [q.x + 5, y + 6], [q.x - 2, y + 15]]); g.fill(); g.fillStyle = q.k ? '#ffe9a8' : '#8fe0bd'; for (const o of [-5, 0, 5]) { g.beginPath(); g.arc(q.x + o, y, 1.7, 0, TAU); g.fill(); }
  }
  R.labels(dt);
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = R.vig; g.fillRect(0, 0, w, h);
  if (S.hit > 0) { S.hit = Math.max(0, S.hit - dt); g.fillStyle = `rgba(150,32,20,${S.hit * 1.1})`; g.fillRect(0, 0, w, h); }
  R.toScreen = (x, y) => [(x - cx) * z + w / 2, (y - cy) * z + h / 2];
}
