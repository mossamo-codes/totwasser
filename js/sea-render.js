// Tote Seeschlangen: verwest, aufgerissen, mit blanken Rippen und Schädel. R ist der Renderer, q die Schlange.
import { serpent } from './sea.js';
import { drawShark, sharkGlow } from './deep-render.js';
import { blob, poly } from './paint.js';

// Haut im Schatten, Haut im Licht, rohes Fleisch, Flosse, Schimmer nachts
export const SKIN = {
  beisser: { lo: '#2a3a36', hi: '#5f7564', pale: '#8f9c7c', raw: '#6e2a26', fin: '#4a2a28', shine: '#7fc4b4', eye: '#c9f7de' },
  spucker: { lo: '#3a3d22', hi: '#737a3c', pale: '#a5a55c', raw: '#6b3a1e', fin: '#5a4a20', shine: '#b9cf5a', eye: '#eaff9a' },
  brut: { lo: '#3a2c36', hi: '#75606a', pale: '#a58c8c', raw: '#7d2c30', fin: '#53303a', shine: '#c99ab0', eye: '#ffd0d8' },
};
export const skin = q => SKIN[q.kind] ?? SKIN.beisser;
const no = () => 0;

export function drawSerpent(R, q, T) {
  if (q.kind === 'hai') { drawShark(R, q, T); return; }
  const g = R.g, K = serpent(q), C = skin(q), s = K.size, pts = [[q.x, q.y], ...q.trail], n = pts.length, ph = q.turn * 2;
  const sac = q.kind === 'spucker' ? (q.mode === 'aim' ? 1.5 + Math.sin(T * 22) * 0.12 : 1.05 + Math.sin(T * 2.2) * 0.07) : 0;
  const w = i => s * (i < 2 ? 11 : 14.5 * (1 - i / n) + 2.4) * (1 + Math.sin(T * 4 - i * 0.9) * 0.07) * (i % 5 === 3 && i > 3 ? 0.78 : 1); // an kahlen Stellen dünner
  const at = (i, o, ox = 0, oy = 0) => { const p = pts[Math.max(0, i - 1)], r = pts[Math.min(n - 1, i + 1)], l = Math.hypot(p[0] - r[0], p[1] - r[1]) || 1, wig = Math.sin(T * 5 - i * 0.8) * i * 0.35 * s, d = o * w(i) + wig; return [pts[i][0] + ox + (r[1] - p[1]) / l * d, pts[i][1] + oy - (r[0] - p[0]) / l * d]; };
  const body = (a, b, ox = 0, oy = 0, from = 0, to = n - 1) => { const p = []; for (let i = from; i <= to; i++) p.push(at(i, a, ox, oy)); for (let i = to; i >= from; i--) p.push(at(i, b, ox, oy)); poly(g, p); g.fill(); };
  g.fillStyle = 'rgba(4,16,20,.5)'; body(1.05, -1.05, 9 * s, 12 * s);
  g.globalAlpha = 0.25; g.fillStyle = q.kind === 'spucker' ? '#8ea03a' : '#5a2a26'; body(1.75, -1.75, 0, 2); g.globalAlpha = 1; // Faulschleim und altes Blut im Wasser
  for (let i = 3; i < n - 1; i += 2) { // Hautfetzen treiben neben dem Körper
    const e = i % 4 === 3 ? 1 : -1, a = at(i, e * 0.8), b = at(Math.min(n - 1, i + 1), e * 0.8), c = at(Math.min(n - 1, i + 2), e * (1.7 + Math.sin(T * 3 + i) * 0.25)); g.fillStyle = i % 3 ? C.lo : C.fin; poly(g, [a, b, c]); g.fill();
  }
  g.fillStyle = C.lo; body(1, -1); g.fillStyle = C.hi; body(1, -0.1); g.fillStyle = C.pale; g.globalAlpha = 0.55; body(0.85, 0.45); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(12,20,18,.45)'; g.lineWidth = 0.9 * s; for (let i = 1; i < n - 1; i++) { const a = at(i, 0.95), b = at(i, -0.95), m = at(Math.min(n - 1, i + 1), 0); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); } // Hautfalten
  for (let i = 3; i < n - 3; i += 5) { // aufgerissene Flanke mit Rippen
    g.fillStyle = '#1c0f0e'; body(0.92, -0.75, 0, 0, i, i + 2); g.fillStyle = C.raw; body(0.72, -0.55, 0, 0, i, i + 2);
    g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const u = k / 2, j = i + Math.floor(u), f = u - Math.floor(u), mixp = o => { const a = at(j, o), b = at(Math.min(n - 1, j + 1), o); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }; g.strokeStyle = '#1a1210'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(...mixp(0.85)); g.lineTo(...mixp(-0.7)); g.stroke(); g.strokeStyle = '#cfc5a2'; g.lineWidth = 1.7 * s; g.stroke(); }
    const a = at(i, 0.06), b = at(i + 1, 0.06), c = at(i + 2, 0.06); g.strokeStyle = '#e6dcb8'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.stroke();
  }
  for (let i = 2; i < n - 1; i++) { // zerfetzte Rückenflosse
    if (i % 5 > 2) continue; const a = at(i, 0), c = at(i + 1, 0), f = at(i, i % 2 ? 0.95 : -0.95); g.fillStyle = i % 2 ? C.raw : C.fin; poly(g, [a, c, f]); g.fill();
  }
  for (let i = 1; i < n - 2; i += 2) { const [x, y] = at(i, i % 4 === 1 ? 0.55 : -0.5), z = s * (1.6 + (i * 7 % 5) * 0.5); g.fillStyle = '#5a2620'; blob(g, x, y, z * 1.4, z * 1.4, 8, no, 0); g.fill(); g.fillStyle = q.kind === 'spucker' ? '#d3e06a' : '#c9b277'; blob(g, x - 0.4, y - 0.5, z * 0.8, z * 0.8, 7, no, 0); g.fill(); } // Eiterbeulen

  const open = q.mode === 'charge' ? 8 : q.mode === 'aim' ? 5 : 2 + Math.sin(T * 2 + ph) * 0.8;
  g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(s, s);
  if (sac) { // Kehlsack voller Schleim
    g.fillStyle = '#4c5220'; blob(g, -10, 0, 17 * sac, 19 * sac, 14, no, 0); g.fill(); g.fillStyle = '#8f9f35'; blob(g, -11, -2, 14 * sac, 16 * sac, 13, no, 0); g.fill(); g.fillStyle = '#cfe05a'; g.globalAlpha = 0.75; blob(g, -13, -5, 8 * sac, 8 * sac, 11, no, 0); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#5a3a1e'; g.lineWidth = 1; for (const o of [-9, -2, 6]) { g.beginPath(); g.moveTo(-24 * sac, o); g.quadraticCurveTo(-12, o * 1.7, 0, o * 0.8); g.stroke(); }
  }
  g.fillStyle = '#3f0f0e'; poly(g, [[2, -9], [23, -open], [23, open], [2, 9]]); g.fill(); g.fillStyle = '#7a1f1a'; poly(g, [[4, -5], [17, -open * 0.4], [21, 0], [17, open * 0.4], [4, 5]]); g.fill();
  for (const e of [1, -1]) {
    const skull = e === (q.turn > 0 ? 1 : -1); // eine Kopfhälfte ist bis auf den Knochen verwest
    g.fillStyle = skull ? '#a89f7f' : e > 0 ? C.lo : C.hi; poly(g, [[-12, 0], [-8, 12 * e], [2, 14.5 * e], [10, (11 + open) * e], [21, (6 + open) * e], [31, (1 + open) * e], [14, open * 0.8 * e], [5, open * 0.5 * e]]); g.fill();
    if (skull) { g.fillStyle = '#d9cfa9'; poly(g, [[-9, 1 * e], [-5, 9 * e], [4, 11 * e], [14, (7 + open) * e], [25, (3 + open) * e], [10, (2 + open * 0.6) * e]]); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, 5 * e); g.lineTo(1, 7 * e); g.lineTo(4, 4 * e); g.moveTo(12, (8 + open) * e); g.lineTo(16, (4 + open) * e); g.stroke(); g.fillStyle = '#150b0a'; blob(g, 6, 6.2 * e, 4.4, 3.4, 8, no, 0); g.fill(); g.fillStyle = C.raw; poly(g, [[-12, 3 * e], [-8, 12 * e], [-3, 8 * e], [-6, 2 * e]]); g.fill(); }
    else { g.fillStyle = C.pale; g.globalAlpha = 0.5; poly(g, [[-6, 4 * e], [2, 12 * e], [16, (6 + open) * e], [8, (3 + open * 0.5) * e]]); g.fill(); g.globalAlpha = 1; g.fillStyle = '#5a2620'; blob(g, -3, 9 * e, 3, 2, 7, no, 0); g.fill(); }
    for (let k = 0; k < 6; k++) { const x = 9 + k * 3.5, l = k % 3 === 1 ? 7 : k % 3 ? 4.5 : 3; g.fillStyle = k % 2 ? '#d8cf9f' : '#a89a66'; poly(g, [[x, (open * 0.75 + 2.4) * e], [x + 2.6, (open * 0.8 + 2) * e], [x + 1, (open * 0.75 + 2 - l) * e]]); g.fill(); }
    g.fillStyle = C.fin; poly(g, [[-6, 10 * e], [-22, (22 + Math.sin(T * 4) * 2) * e], [-15, 14 * e], [-14, 24 * e], [2, 13 * e]]); g.fill(); // zerrissene Kiemenflosse
  }
  g.strokeStyle = q.kind === 'spucker' ? 'rgba(200,224,90,.8)' : 'rgba(150,60,50,.7)'; g.lineWidth = 1.2; for (const o of [-0.5, 0.4]) { g.beginPath(); g.moveTo(20, open * o * 1.6); g.quadraticCurveTo(24, open * o + 3, 22 + Math.sin(T * 6 + o * 9) * 2, open * o + 9); g.stroke(); } // Sabber
  g.restore();
  if (q.lit > 0.1 && Math.random() < 0.25) R.burst(q.x, q.y, 1, ['#f0c46a', '#b0b59a'], 30, 5, 0.7);
  if (Math.random() < 0.3 * s) R.ring(q.x, q.y, 34 * s, '#9fb4a4', 0.9);
  if (Math.random() < 0.06) { const [x, y] = pts[4 + Math.floor(Math.random() * 7)]; R.burst(x, y, 1, [C.raw, C.pale], 14, 4, 1.4); }
}
// Augen, Kehlsack und Rücken glimmen auch außerhalb des Lichts
export function serpentGlow(R, q, T) {
  if (q.kind === 'hai') { sharkGlow(R, q); return; }
  const g = R.g, K = serpent(q), C = skin(q), c = Math.cos(q.a), k = Math.sin(q.a), hot = q.mode === 'aim' || q.mode === 'charge', s = K.size;
  g.fillStyle = C.shine; q.trail.forEach(([x, y], i) => { if (i % 2) return; g.globalAlpha = 0.28 * (1 - i / 16); blob(g, x, y, (6 - i * 0.28) * s, (4 - i * 0.18) * s, 6, no, 0, q.a); g.fill(); }); g.globalAlpha = 1;
  if (q.kind === 'spucker') { const p = hot ? 0.38 : 0.16; R.glow(q.x - c * 11, q.y - k * 11, hot ? 66 : 38, '190,230,70', p); }
  R.glow(q.x, q.y, (hot ? 46 : 26) * s, hot && q.kind !== 'spucker' ? '255,90,60' : '140,240,200', hot ? (q.kind === 'spucker' ? 0.15 : 0.5) : 0.3);
  g.fillStyle = hot ? (q.kind === 'spucker' ? '#f4ffb0' : '#ffb489') : C.eye;
  for (const o of [-6, 6]) { const dead = Math.sign(o) === (q.turn > 0 ? 1 : -1), r = dead ? 1.5 : 2.7; blob(g, q.x + (c * 6 - k * o) * s, q.y + (k * 6 + c * o) * s, r * s, r * s, 7, no, 0); g.fill(); }
}
export function globs(R, S, T) {
  const g = R.g;
  for (const q of S.globs ?? []) {
    const l = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / l, uy = q.vy / l; R.glow(q.x, q.y, 30, '190,230,70', 0.55);
    for (let k = 4; k >= 0; k--) { const z = 7.5 - k * 1.3; g.globalAlpha = 1 - k * 0.17; g.fillStyle = k ? '#7d9430' : '#b9d24a'; blob(g, q.x - ux * k * 6 + Math.sin(T * 20 + k) * 1.2, q.y - uy * k * 6 + Math.cos(T * 18 + k) * 1.2, z, z * 0.9, 9, no, 0); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#eaf7a0'; blob(g, q.x - 2, q.y - 2.4, 2.4, 2, 7, no, 0); g.fill();
  }
}
