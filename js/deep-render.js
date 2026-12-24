// Die Ungeheuer des offenen Meeres: Zombie-Hai und toter Riesenkrake. R ist der Renderer
import { rng } from './world.js';
import { ROTTEN } from './sea.js';
import { TAU, blob, poly } from './paint.js';

const no = () => 0;
export function drawShark(R, q, T) {
  const g = R.g, up = q.mode === 'aim' || q.mode === 'charge', n = q.trail.length, [tx, ty] = q.trail[Math.min(n - 1, 11)], body = Math.atan2(q.y - ty, q.x - tx);
  q.show = (q.show ?? 0) + ((up ? 1 : 0.42) - (q.show ?? 0)) * 0.12; // lauert er, sieht man nur Schatten und Flosse
  const bend = Math.atan2(Math.sin(q.a - body), Math.cos(q.a - body)), wag = Math.sin(T * (q.mode === 'charge' ? 17 : 7) + q.turn) * (q.mode === 'charge' ? 0.3 : 0.2);
  g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1.25, 1.25);
  const spine = u => { const x = 16 - u * 92, k = Math.max(0, u - 0.15); return [x, -bend * k * k * 58 + wag * k * k * 46]; }, W = u => u < 0.12 ? 6 + u * 75 : 15.5 * (1 - (u - 0.12) / 0.98) ** 0.85 + 1.4;
  const side = (a, from = 0, to = 1, dx = 0, dy = 0) => { const p = []; for (let k = 0; k <= 14; k++) { const u = from + (to - from) * k / 14, [x, y] = spine(u); p.push([x + dx, y + a * W(u) + dy]); } return p; };
  const fill = (c, a, b, from, to, dx, dy) => { g.fillStyle = c; poly(g, [...side(a, from, to, dx, dy), ...side(b, from, to, dx, dy).reverse()]); g.fill(); };
  g.globalAlpha = 0.55; fill('#04141a', 1.05, -1.05, 0, 1, 7, 10); g.globalAlpha = q.show;
  const [ex, ey] = spine(1), [fx, fy] = spine(0.93); g.fillStyle = '#2c3a40'; poly(g, [[fx, fy], [ex - 17, ey - 19 + wag * 24], [ex - 7, ey + wag * 14], [ex - 13, ey + 15 + wag * 24]]); g.fill(); // Schwanzflosse
  for (const s of [-1, 1]) { const [x, y] = spine(0.33); g.fillStyle = s < 0 ? '#4d6066' : '#26343a'; poly(g, [[x + 9, y + s * 13], [x - 15, y + s * 35], [x - 12, y + s * 25], [x - 18, y + s * 23], [x - 9, y + s * 12]]); g.fill(); } // zerfetzte Brustflossen
  fill('#2d3b41', 1, -1); fill('#5b7076', 0.1, -1); fill('#8a9b98', -0.45, -0.86, 0.06, 0.8);
  fill('#1c0f0e', 0.95, 0.12, 0.42, 0.66); fill('#6e2a26', 0.8, 0.2, 0.44, 0.64); // offene Flanke mit Rippen
  g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const u = 0.45 + k * 0.045, [x, y] = spine(u); g.strokeStyle = '#1a1210'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + W(u) * 0.14); g.lineTo(x - 3, y + W(u) * 0.86); g.stroke(); g.strokeStyle = '#d6cba6'; g.lineWidth = 1.6; g.stroke(); }
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const [x, y] = spine(0.24 + k * 0.035); g.strokeStyle = '#141d20'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + s * 8); g.lineTo(x - 2, y + s * 14); g.stroke(); } // Kiemen
  for (const [u, o, z] of [[0.3, -0.4, 3], [0.55, -0.55, 2.6], [0.72, 0.2, 2.2], [0.19, 0.5, 2.4]]) { const [x, y] = spine(u); g.fillStyle = '#4a1f1b'; blob(g, x, y + o * W(u), z * 1.5, z, 8, no, 0); g.fill(); g.fillStyle = '#a8b070'; blob(g, x, y + o * W(u), z * 0.7, z * 0.5, 7, no, 0); g.fill(); }
  const open = q.mode === 'charge' ? 7 : q.mode === 'aim' ? 4 : 1.2; // Maul: Zähne ragen vorn heraus
  g.fillStyle = '#4a0f0e'; poly(g, [[14, -8 - open * 0.4], [25 + open, -3], [25 + open, 3], [14, 8 + open * 0.4]]); g.fill(); g.fillStyle = '#e6dcb8'; for (let k = 0; k < 7; k++) { const y = -7.5 + k * 2.5; poly(g, [[15, y - 1.3], [21 + open * (1 - Math.abs(k - 3) / 5), y], [15, y + 1.3]]); g.fill(); }
  g.fillStyle = '#5b7076'; poly(g, [[-2, -13], [10, -11.5], [20, -4.5], [22, 0], [12, 0.5], [-2, 1]]); g.fill(); g.fillStyle = '#b5ab88'; poly(g, [[-2, 1], [12, 0.5], [22, 0], [20, 4.5], [10, 11.5], [2, 12.5]]); g.fill(); g.fillStyle = '#150b0a'; blob(g, 8, 6.6, 3.6, 2.8, 8, no, 0); g.fill(); // eine Kopfhälfte ist blanker Schädel
  g.globalAlpha = 1; { const [x, y] = spine(0.42); g.fillStyle = 'rgba(4,16,20,.5)'; poly(g, [[x + 13, y + 3], [x - 12, y + 12], [x - 7, y + 3]]); g.fill(); g.fillStyle = '#1f2b30'; poly(g, [[x + 14, y + 1], [x - 13, y - 8], [x - 8, y - 2], [x - 13, y + 1], [x - 7, y + 3]]); g.fill(); g.fillStyle = '#6f858a'; poly(g, [[x + 14, y + 1], [x - 13, y - 8], [x - 5, y - 1]]); g.fill(); } // Rückenflosse, immer über Wasser
  g.restore();
  if (Math.random() < (q.mode === 'charge' ? 0.9 : 0.35)) R.ring(q.x - Math.cos(q.a) * 26, q.y - Math.sin(q.a) * 26, q.mode === 'charge' ? 40 : 24, '#b4c9bd', 0.8);
  if (q.mode === 'charge' && Math.random() < 0.7) R.burst(q.x, q.y, 2, ['#d5e2cf', '#8fb5a6'], 70, 5, 0.5);
}
export function sharkGlow(R, q) {
  const hot = q.mode === 'aim' || q.mode === 'charge', c = Math.cos(q.a), s = Math.sin(q.a), at = (u, v) => [q.x + c * u - s * v, q.y + s * u + c * v];
  R.glow(q.x, q.y, hot ? 62 : 26, hot ? '255,80,50' : '150,220,210', hot ? 0.45 : 0.2); const g = R.g; g.fillStyle = hot ? '#ff9b6a' : '#cfeee0'; for (const [u, v, r] of [[10, -9.5, 2.6], [10, 8.2, 1.7]]) { const [x, y] = at(u, v); blob(g, x, y, r, r, 7, no, 0); g.fill(); }
}

// Riesenkrake: erst nur zwei Augen und ein Schatten, dann bricht der Kopf durch und acht verfaulte Arme schlagen zu
export function drawRotten(R, q, T) {
  const g = R.g, up = q.t - ROTTEN.warn, F = ROTTEN.r;
  if (up < 0) {
    const f = q.t / ROTTEN.warn; g.globalAlpha = 0.8 * f; g.fillStyle = '#030d0e'; blob(g, q.x, q.y, F * (0.45 + f * 0.55), F * (0.4 + f * 0.5), 13, rng(5), 0.2, T * 0.15); g.fill(); g.globalAlpha = f; for (const o of [-1, 1]) R.glow(q.x + o * 17, q.y - 6, 26 * f, '200,240,90', 0.5 * f); g.globalAlpha = 1;
    if (Math.random() < 0.6) R.ring(q.x + (Math.random() - 0.5) * F * 1.4, q.y + (Math.random() - 0.5) * F * 1.4, 20, '#c9d8a0', 0.7); return;
  }
  const f = Math.max(0, Math.min(1, up * 4, (ROTTEN.hold - up) * 2.5)), breath = Math.sin(T * 3) * 0.04;
  g.globalAlpha = 0.75 * f; g.fillStyle = '#04100f'; blob(g, q.x, q.y, F * 0.95, F * 0.86, 13, rng(5), 0.2, T * 0.15); g.fill(); g.globalAlpha = 0.35 * f; g.fillStyle = '#6f7d2c'; blob(g, q.x, q.y, F * 0.7, F * 0.6, 12, rng(8), 0.3, -T * 0.2); g.fill();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.2, curl = Math.sin(T * 2.1 + i * 1.7) * 0.6 + (i % 2 ? 0.5 : -0.5), L = [], M = [], B = [], O = [], n = 12, len = F * (i === 2 ? 0.62 : 1.02) * f; // einer ist abgerissen
    for (let k = 0; k <= n; k++) { const u = k / n, t = a + u * u * curl, r = 20 + u * len, w = (15 * (1 - u) ** 0.8 + 2) * (k % 4 === 2 && k > 2 ? 0.72 : 1), x = q.x + Math.cos(t) * r, y = q.y + Math.sin(t) * r - Math.sin(u * Math.PI) * 16 * f, px = Math.cos(t + 1.57) * w, py = Math.sin(t + 1.57) * w; L.push([x + px, y + py]); M.push([x, y]); B.push([x - px, y - py]); O.push([x, y, w, t]); }
    g.globalAlpha = 0.4 * f; g.fillStyle = '#04141a'; poly(g, [...L, ...[...B].reverse()].map(([x, y]) => [x + 8, y + 14])); g.fill(); g.globalAlpha = f;
    g.fillStyle = '#2f3a26'; poly(g, [...L, ...[...B].reverse()]); g.fill(); g.fillStyle = '#66744a'; poly(g, [...L, ...[...M].reverse()]); g.fill();
    for (let k = 3; k < n - 1; k += 4) { const [x, y, w, t] = O[k]; g.fillStyle = '#5e1f1b'; blob(g, x, y, w * 0.95, w * 0.7, 9, no, 0, t); g.fill(); g.strokeStyle = '#d6cba6'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - Math.cos(t) * w * 0.9, y - Math.sin(t) * w * 0.9); g.lineTo(x + Math.cos(t) * w * 0.9, y + Math.sin(t) * w * 0.9); g.stroke(); } // blanker Knochen
    g.fillStyle = '#b9b98a'; for (let k = 1; k < n; k++) { const [x, y, w, t] = O[k]; if (k % 4 === 3) continue; const sx = x - Math.cos(t + 1.57) * w * 0.5, sy = y - Math.sin(t + 1.57) * w * 0.5; blob(g, sx, sy, w * 0.28, w * 0.28, 7, no, 0); g.fill(); }
    if (i === 2) { const [x, y] = O[n]; g.fillStyle = '#7a2a22'; blob(g, x, y, 7, 7, 8, no, 0); g.fill(); g.fillStyle = '#e6dcb8'; blob(g, x, y, 3, 3, 7, no, 0); g.fill(); }
  }
  g.save(); g.translate(q.x, q.y - 12 * f); g.scale(f * (1 + breath), f * (1 - breath)); // Kopf
  g.fillStyle = 'rgba(4,16,20,.55)'; blob(g, 9, 16, 45, 50, 14, no, 0); g.fill(); g.fillStyle = '#2f3a26'; blob(g, 0, -4, 43, 49, 14, rng(3), 0.1); g.fill(); g.fillStyle = '#5c6a42'; blob(g, -7, -11, 32, 37, 13, rng(4), 0.12); g.fill(); g.fillStyle = '#8b9862'; blob(g, -14, -23, 16, 17, 10, rng(6), 0.2); g.fill();
  g.fillStyle = '#5e1f1b'; blob(g, 19, -20, 15, 17, 9, rng(9), 0.3); g.fill(); g.fillStyle = '#d6cba6'; blob(g, 19, -21, 11, 12, 9, rng(10), 0.2); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(12, -28); g.lineTo(19, -20); g.lineTo(17, -13); g.moveTo(19, -20); g.lineTo(27, -18); g.stroke(); // aufgeplatzter Schädel
  for (const [x, y, z] of [[-28, 6, 4], [-20, 22, 5], [6, -40, 3.6], [28, 10, 3.4], [-34, -12, 3]]) { g.fillStyle = '#4a2a1c'; blob(g, x, y, z * 1.4, z * 1.3, 8, no, 0); g.fill(); g.fillStyle = '#cfe05a'; blob(g, x - 0.6, y - 0.8, z * 0.8, z * 0.75, 8, no, 0); g.fill(); }
  for (const o of [-1, 1]) { g.fillStyle = '#14100c'; blob(g, o * 16, 12, 9.5, 7.5, 10, no, 0); g.fill(); g.fillStyle = o < 0 ? '#e6f59a' : '#8a9440'; blob(g, o * 16, 12, 6, 5, 9, no, 0); g.fill(); g.fillStyle = '#14100c'; g.fillRect(o * 16 - 4, 11.2, 8, 1.8); }
  g.fillStyle = '#1a0c0a'; poly(g, [[-9, 30], [0, 24], [9, 30], [0, 42]]); g.fill(); g.fillStyle = '#c9a24a'; poly(g, [[-6, 30], [0, 26], [1, 38]]); g.fill(); poly(g, [[7, 31], [2, 27], [2, 37]]); g.fill(); // Schnabel
  g.restore(); g.globalAlpha = 1; for (const o of [-1, 1]) R.glow(q.x + o * 16, q.y, 30, '200,240,90', 0.3 * f); if (Math.random() < 0.5) R.ring(q.x + (Math.random() - 0.5) * F * 2, q.y + (Math.random() - 0.5) * F * 2, 26, '#c9d8a0', 0.8);
}
