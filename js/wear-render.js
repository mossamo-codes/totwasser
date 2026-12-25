// Abgenutzte Häuser: Mit jeder Stufe (1 bis 3) kommen Risse, Löcher und Schutt dazu, bis bei 0 % nur noch Trümmer liegen
import { rng } from './world.js';
import { TAU, canvas, blob, slab, poly } from './paint.js';

export function wornArt(b, n) {
  const { w, h } = b, c = canvas(w * 1.5, h * 1.5), g = c.getContext('2d'), r = rng(b.seed + 91), q = Math.min(w, h); g.scale(1.5, 1.5);
  g.fillStyle = `rgba(14,20,20,${0.1 + n * 0.07})`; g.fillRect(0, 0, w, h);
  const crack = (x, y, a, l, d) => { for (let k = 0; k < l; k += 9) { const X = x + Math.cos(a) * 10, Y = y + Math.sin(a) * 10; g.strokeStyle = 'rgba(8,13,14,.88)'; g.lineWidth = Math.max(0.8, d * (1 - k / l)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.strokeStyle = 'rgba(255,240,205,.16)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 1.6, y + 1.6); g.lineTo(X + 1.6, Y + 1.6); g.stroke(); if (r() < 0.22 && l > 40) crack(X, Y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), l * 0.45, d * 0.65); x = X; y = Y; a += (r() - 0.5) * 0.85; } };
  const hole = (x, y, s) => { // ausgebrochenes Dach, darunter Balken und Dunkelheit
    const seed = r() * 1e6, R = () => rng(seed);
    g.fillStyle = '#a9a184'; blob(g, x, y, s * 1.16, s * 1.02, 11, R(), 0.42); g.fill(); g.fillStyle = '#5a5444'; blob(g, x, y, s * 1.07, s * 0.94, 11, R(), 0.42); g.fill();
    g.save(); g.fillStyle = '#0a1012'; blob(g, x, y, s, s * 0.88, 11, R(), 0.42); g.fill(); g.clip(); g.strokeStyle = '#4c3826'; g.lineWidth = 4; for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(x - s * 1.3, y + k * s * 0.42 + (r() - 0.5) * 6); g.lineTo(x + s * (r() < 0.5 ? 0.1 : 1.3), y + k * s * 0.42 + (r() - 0.5) * 16); g.stroke(); } g.fillStyle = 'rgba(52,92,92,.4)'; g.fillRect(x - s, y + s * 0.45, s * 2, s); g.restore();
    for (let k = 0; k < 9; k++) { const a = r() * TAU, d = s * (1.05 + r() * 0.5); g.fillStyle = ['#8d8a78', '#6d6a5c', '#a7a08a'][k % 3]; slab(g, x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 3, 4 + r() * 6, 3 + r() * 5, r, 2); g.fill(); }
  };
  for (let k = 0; k < 2 + n * 3; k++) { const e = r() * 4 | 0, u = r(); crack(e < 2 ? u * w : e === 2 ? 0 : w, e < 2 ? e * h : u * h, [Math.PI / 2, -Math.PI / 2, 0, Math.PI][e] + (r() - 0.5), q * (0.3 + r() * 0.45), 1.6 + n * 0.7); }
  const spots = [[0.27, 0.3], [0.7, 0.66], [0.68, 0.25], [0.28, 0.72], [0.5, 0.48]]; for (let k = 0; k < [0, 1, 2, 4][n]; k++) { const [x, y] = spots[(k + b.seed) % 5]; hole(x * w, y * h, q * (0.1 + 0.035 * n + r() * 0.05)); }
  const corners = [[0, 0, 1, 1], [w, h, -1, -1], [w, 0, -1, 1], [0, h, 1, -1]]; // abgebrochene Ecken, jede Stufe eine mehr
  for (let k = 0; k < n; k++) { const [x, y, a, d] = corners[(k + (b.seed >> 3)) % 4], s = q * (0.13 + 0.05 * n); g.fillStyle = '#16292d'; poly(g, [[x, y], [x + a * s * 1.5, y], [x + a * s, y + d * s * 0.42], [x + a * s * 0.8, y + d * s * 0.75], [x + a * s * 0.32, y + d * s], [x, y + d * s * 1.35]]); g.fill(); for (let m = 0; m < 12; m++) { g.fillStyle = ['#8d8a78', '#6d6a5c', '#54584f'][m % 3]; slab(g, x + a * r() * s * 1.3 - 4, y + d * r() * s * 1.1 - 4, 5 + r() * 8, 4 + r() * 7, r, 3); g.fill(); } }
  return c;
}
// Brocken, die rund ums Haus aus dem Wasser ragen
export function rubble(g, b, n, T) {
  const r = rng(b.seed + 17);
  for (let k = 0; k < n * 9; k++) { const e = r() * 4 | 0, u = r(), o = 5 + r() * 15, s = 5 + r() * 9, x = e < 2 ? b.x + u * b.w : e === 2 ? b.x - o : b.x + b.w + o, y = e < 2 ? (e ? b.y + b.h + o : b.y - o) : b.y + u * b.h; if (b.door && Math.hypot(x - b.door.x, y - b.door.y) < 40) continue;
    g.fillStyle = 'rgba(8,24,28,.45)'; slab(g, x - s / 2 + 3, y - s / 2 + 4, s, s * 0.8, () => 0.5, 0); g.fill(); g.fillStyle = ['#8d8a78', '#6d6a5c', '#a7a08a', '#54584f'][k % 4]; slab(g, x - s / 2, y - s / 2, s, s * 0.8, r, 3); g.fill(); }
}
export function boards(g) { // Tür verschüttet: Bretter und Brocken davor. +x zeigt ins Haus
  for (const [x, y, s, c] of [[14, -14, 17, '#6d6a5c'], [18, 3, 19, '#8d8a78'], [6, 9, 14, '#54584f'], [8, -5, 13, '#a7a08a']]) { g.fillStyle = 'rgba(8,16,18,.5)'; g.fillRect(x - s / 2 + 3, y - s / 2 + 4, s, s * 0.85); g.fillStyle = c; poly(g, [[x - s / 2, y - s / 3], [x - s / 5, y - s / 2], [x + s / 2, y - s / 3], [x + s / 2.4, y + s / 2.6], [x - s / 3, y + s / 2.4]]); g.fill(); }
  for (const [a, y] of [[0.3, -4], [-0.35, 3]]) { g.save(); g.translate(6, y); g.rotate(Math.PI / 2 + a); g.fillStyle = '#4c3826'; g.fillRect(-22, -4, 44, 8); g.fillStyle = '#8f6b45'; g.fillRect(-22, -4, 44, 5); g.restore(); }
}
export const stageOf = v => v >= 100 ? 0 : v > 50 ? 1 : v > 25 ? 2 : 3;
