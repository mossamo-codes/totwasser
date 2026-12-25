// Einrichtung der besonderen Häuser. Die Becken im Aquarium sieht man von der Seite, als stünde man vor der Scheibe
import { TAU, blob, poly, slab } from './paint.js';
import { rng } from './world.js';
import { TILE as T } from './house.js';

export function dungeonFitting(g, it, r, P) {
  const x = it.x * T, y = it.y * T, w = it.w * T, h = it.h * T, R = (c, a, b, p, q) => { g.fillStyle = c; g.fillRect(x + a, y + b, p, q); }, S = (c, ...p) => { g.fillStyle = c; poly(g, p.map(([a, b]) => [x + a, y + b])); g.fill(); };
  const box = (c, l, d, a = 2, b = 2, p = w - 4, q = h - 4) => { R('rgba(4,8,9,.4)', a + 4, b + 5, p, q); R(c, a, b, p, q); S(l, [a, b], [a + p, b], [a, b + q * 0.8]); g.strokeStyle = d; g.lineWidth = 1.5; g.strokeRect(x + a + 0.75, y + b + 0.75, p - 1.5, q - 1.5); };
  const each = fn => { for (let k = 0; k < it.w; k++) fn(k * T, k); }, paper = (a, b, n) => { for (let k = 0; k < n; k++) { g.save(); g.translate(x + a + r() * 12, y + b + r() * 8); g.rotate((r() - 0.5) * 1.2); g.fillStyle = ['#e6dfc6', '#d8cfb0', '#c9bd96'][k % 3]; g.fillRect(-5, -6, 9, 12); g.fillStyle = 'rgba(50,46,38,.5)'; for (let l = 0; l < 4; l++) g.fillRect(-3.4, -4 + l * 2.3, 6, 0.7); g.restore(); } };
  switch (it.look) {
    case 'schreibtisch': each((a, k) => { box('#5c4a3a', '#86705a', '#2c221a', a + 1, 6, T - 2, 25); if (k % 2) paper(a + 12, 15, 3); else { R('#1a2023', a + 7, 9, 22, 13); R(r() < 0.4 ? '#4f8f9a' : '#27343a', a + 9, 11, 18, 9); R('#30393d', a + 9, 24, 18, 4); } }); break;
    case 'pritsche': box('#4b565a', '#7f8c90', '#20282b', 3, 2, w - 6, h - 5); R('#8f9a86', 6, 5, w - 12, h - 11); R('#c3c9b4', 7, 6, w - 14, 9); R('rgba(90,20,14,.5)', 10, 18, 14, 8); break;
    case 'gitter': R('rgba(4,8,9,.4)', 0, 21, w + 3, 8); for (let k = 0; k < it.w * 6; k++) { R('#0c1113', k * 6 + 1, 2, 4, 30); R('#7d8b91', k * 6 + 1.6, 2, 2.2, 29); R('#c9d4d6', k * 6 + 1.6, 2, 0.8, 29); } R('#39464b', 0, 4, w, 3.4); R('#39464b', 0, 24, w, 3.4); break;
    case 'theke': { const med = P.kind === 'hospital', sea = P.kind === 'aquarium'; box(med ? '#9fb0ac' : sea ? '#2f6478' : '#4a5568', med ? '#d9e4dd' : sea ? '#5fa3b5' : '#7d8aa0', '#1e2830', 0, 5, w, h - 9); R(med ? '#e9f0ea' : '#c9b88a', 0, 5, w, 6); for (let k = 0; k < it.w; k += 2) { R('#1a2023', k * T + 9, 13, 20, 12); R('#5f9aa3', k * T + 11, 15, 16, 8); paper(k * T + 40, 18, 2); } if (med) { R('#c9402a', w / 2 - 2.5, 13, 5, 15); R('#c9402a', w / 2 - 7.5, 18, 15, 5); } break; }
    case 'topf': R('rgba(4,8,9,.35)', 9, 13, 24, 20); R('#59636b', 8, 11, 20, 19); R('#8b98a0', 8, 11, 20, 4); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r(), d = 13 + r() * 6; g.fillStyle = ['#3c5a40', '#6d6a3a', '#7f9a4d'][k % 3]; g.beginPath(); g.moveTo(x + 18, y + 17); g.quadraticCurveTo(x + 18 + Math.cos(a - 0.4) * d * 0.7, y + 17 + Math.sin(a - 0.4) * d * 0.7, x + 18 + Math.cos(a) * d, y + 17 + Math.sin(a) * d); g.quadraticCurveTo(x + 18 + Math.cos(a + 0.4) * d * 0.7, y + 17 + Math.sin(a + 0.4) * d * 0.7, x + 18, y + 17); g.fill(); } break;
    case 'tischplatte': box('#6f7d80', '#a9b6b4', '#333d40', 1, 6, w - 2, h - 13); paper(10, 16, 2); R('#c9b88a', w - 20, 12, 8, 9); break;
    case 'spind': each(a => { box('#4a6472', '#7f9ba6', '#1d2a31', a + 1, 2, T - 2, h - 5); R('#22333b', a + T / 2 - 0.8, 3, 1.6, h - 8); for (const o of [6, 22]) { for (let k = 0; k < 3; k++) R('#22333b', a + o, 7 + k * 3, 8, 1.3); R('#e3bd55', a + o + (o < 9 ? 8 : -2), 19, 2, 4); } if (r() < 0.4) { g.fillStyle = 'rgba(120,28,18,.6)'; blob(g, x + a + 18, y + 22, 8, 5, 8, r, 0.4); g.fill(); } }); break;
    case 'bett': box('#c3cdc8', '#eef3ec', '#5a6a68', 1, 4, w - 3, h - 9); R('#8b9a98', 1, 4, 4, h - 9); R('#f7f4e6', 8, 8, 14, h - 17); R(it.y % 3 ? '#6f9c9a' : '#8fa9b5', 27, 5, w - 31, h - 11); S('rgba(255,255,255,.3)', [27, 5], [w - 4, 5], [32, h - 8]); if (r() < 0.6) { g.fillStyle = 'rgba(120,24,18,.65)'; blob(g, x + 38 + r() * 14, y + 18, 9, 6, 11, r, 0.4); g.fill(); } g.strokeStyle = '#a9b6b4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 6, y + 2); g.lineTo(x + 6, y - 9); g.stroke(); R('rgba(200,235,240,.85)', 3, -14, 6, 8); break;
    case 'monitor': each(a => { box('#8d9a9b', '#cbd6d2', '#3c484a', a + 5, 3, T - 10, h - 8); R('#10211c', a + 8, 6, T - 16, 12); g.strokeStyle = '#7dffa8'; g.lineWidth = 1.2; g.beginPath(); for (let k = 0; k < 10; k++) g.lineTo(x + a + 9 + k * 2, y + 12 + (k === 4 ? -4 : k === 5 ? 4 : 0)); g.stroke(); for (let k = 0; k < 4; k++) R(['#c9402a', '#e3bd55', '#8fe0bd'][k % 3], a + 10 + k * 5, 22, 2.6, 2.6); }); break;
    case 'optisch': box('#7f9c96', '#c8dcd3', '#2e403d', 2, 3, w - 4, h - 8); R('#dfe9e2', 8, 7, w - 18, h - 16); g.fillStyle = 'rgba(130,24,18,.75)'; blob(g, x + w / 2, y + h / 2 - 2, 15, 7, 13, r, 0.4); g.fill(); for (const a of [w * 0.3, w * 0.7]) { g.fillStyle = 'rgba(255,250,220,.9)'; blob(g, x + a, y - 5, 9, 8, 12, r, 0); g.fill(); g.strokeStyle = '#5c6b6a'; g.lineWidth = 2; g.stroke(); } break;
    case 'grossherd': each((a, k) => { box('#707c7d', '#b9c6c3', '#2a3334', a, 3, T, h - 7); if (k % 2) { R('#2a3334', a + 5, 8, T - 10, 17); R('#e07a3a', a + 7, 10, T - 14, 3); } else { g.fillStyle = '#1c2324'; blob(g, x + a + 18, y + 17, 11, 10, 14, r, 0.02); g.fill(); g.fillStyle = k % 4 ? '#a87a3c' : '#7f8a8a'; blob(g, x + a + 18, y + 16, 9, 8, 14, r, 0.03); g.fill(); g.fillStyle = k % 4 ? '#6f8a3a' : '#c9d2cc'; blob(g, x + a + 17, y + 15, 6, 5, 10, r, 0.1); g.fill(); } }); break;
    case 'turnkasten': box('#a9763f', '#dba765', '#4f3217', 1, 3, w - 2, h - 8); R('#e8d6b0', 1, 3, w - 2, 8); for (const b of [16, 23]) R('#5f3f20', 1, b, w - 2, 1.4); break;
    case 'tafel': R('rgba(4,8,9,.4)', 3, 8, w, h - 8); R('#6b4a2c', 0, 0, w, h - 8); R('#24453a', 4, 3, w - 8, h - 17); S('rgba(255,255,255,.09)', [4, 3], [w * 0.7, 3], [4, h - 15]); g.strokeStyle = 'rgba(236,240,226,.8)'; g.lineWidth = 1.3; for (let k = 0; k < it.w * 2; k++) { g.beginPath(); const a = 10 + k * 17, b = 8 + r() * 6; g.moveTo(x + a, y + b); for (let n = 1; n < 5; n++) g.lineTo(x + a + n * 3, y + b + (r() - 0.5) * 5); g.stroke(); } R('#c9b88a', 6, h - 12, w - 12, 3); break;
    case 'pult': box('#9a7446', '#cfa269', '#4a331a', 2, 5, w - 4, 19); R('#3e4a4e', 8, 26, w - 16, 7); if (r() < 0.7) paper(12, 13, 1); if (r() < 0.4) R('#a8432c', w - 16, 10, 8, 5); break;
    case 'buecher': box('#4a3422', '#6f5034', '#22160d', 0, 1, w, h - 4); for (let k = 0, a = 3; a < w - 6; k++) { const b = 2.6 + r() * 3.4; if (r() < 0.86) for (const o of [4, 18]) R(['#7a3d34', '#2f5a5e', '#8a7a3a', '#5a4a66', '#c9b88a', '#3f5a3c'][Math.floor(r() * 6)], a, o + r() * 2, b, 11 - r() * 2); a += b + 0.6; } break;
    case 'saeule': tank(g, x + 2, y - 8, w - 4, h + 6, r, 1); break;
    case 'becken': tank(g, x, y, w, h, r); break;
    default: return false;
  }
  return true;
}
// Ein Becken in der Ansicht von vorn: Deckel, Wasser, Kies, Tang und ein Rahmen aus Stahl
function tank(g, x, y, w, h, r, round) {
  g.fillStyle = 'rgba(4,8,9,.45)'; g.fillRect(x + 4, y + 8, w + 2, h); g.fillStyle = '#26343b'; g.fillRect(x, y, w, h - 2); g.fillStyle = '#5d747d'; g.fillRect(x, y, w, 7); g.fillStyle = '#93abb2'; g.fillRect(x, y, w, 1.6);
  const q = g.createLinearGradient(0, y + 8, 0, y + h); q.addColorStop(0, '#4fb3c4'); q.addColorStop(0.35, '#237789'); q.addColorStop(1, '#0d3444'); g.fillStyle = q; g.fillRect(x + 3, y + 8, w - 6, h - 14);
  g.save(); g.beginPath(); g.rect(x + 3, y + 8, w - 6, h - 14); g.clip();
  for (let k = 0; k < w / 22; k++) { g.fillStyle = ['#0f4152', '#145064', '#0c3746'][k % 3]; blob(g, x + r() * w, y + h - 12, 18 + r() * 22, 10 + r() * 18, 9, r, 0.3); g.fill(); }
  g.fillStyle = '#8f8258'; g.fillRect(x, y + h - 14, w, 10); for (let k = 0; k < w / 4; k++) { g.fillStyle = ['#b5a672', '#6d6242', '#d0c290', '#5a6a5a'][k % 4]; g.beginPath(); g.arc(x + r() * w, y + h - 13 + r() * 6, 1 + r() * 2, 0, TAU); g.fill(); }
  for (let k = 0; k < w / 26; k++) { const a = x + 8 + r() * (w - 16), l = 14 + r() * (h * 0.45); for (let n = 0; n < 3; n++) { g.strokeStyle = ['#2f6b46', '#4f9a55', '#7fb85a'][n]; g.lineWidth = 3.4 - n; g.beginPath(); g.moveTo(a + n * 3, y + h - 12); g.bezierCurveTo(a - 7 + n * 3, y + h - 12 - l * 0.4, a + 9 + n * 2, y + h - 12 - l * 0.7, a + n * 3, y + h - 12 - l * (1 - n * 0.2)); g.stroke(); } }
  if (r() < 0.6) { const a = x + 20 + r() * (w - 50); g.fillStyle = '#8a6f52'; g.fillRect(a, y + h - 30, 20, 18); for (let k = 0; k < 3; k++) g.fillRect(a + k * 7.6, y + h - 35, 5, 6); g.fillStyle = '#0b2a34'; g.fillRect(a + 7, y + h - 22, 6, 10); } // versunkene Burg
  g.restore(); g.fillStyle = '#5d747d'; for (let a = 0; a <= w - 3; a += (w - 3) / Math.max(1, Math.round(w / 108))) { g.fillRect(x + a, y + 6, 3, h - 10); g.fillStyle = '#5d747d'; } g.fillStyle = '#39505a'; g.fillRect(x, y + h - 7, w, 6); g.fillStyle = '#8aa3aa'; g.fillRect(x, y + h - 7, w, 1.2);
  for (let k = 0; k < w / 70; k++) { const a = x + 10 + r() * (w - 30); g.fillStyle = 'rgba(225,250,255,.17)'; poly(g, [[a, y + 8], [a + 12, y + 8], [a - 8, y + h - 8], [a - 18, y + h - 8]]); g.fill(); }
}
const list = P => P.items.filter(q => q.look === 'becken' || q.look === 'saeule');
export const tankLight = P => P.kind === 'aquarium' && P.special ? list(P).map(q => [q.x * T, q.y * T, q.w * T, q.h * T]) : [];
// Was darin schwimmt: Fische mit zu vielen Augen, Quallen und ab und zu etwas Großes, das an der Scheibe entlangzieht
export function tanks(g, P, time, burst) {
  if (P.kind !== 'aquarium' || !P.special) return;
  for (const it of list(P)) {
    const r = rng(it.id * 131 + P.seed % 977), x = it.x * T + 4, y = it.y * T + 9, w = it.w * T - 8, h = it.h * T - 16, big = w > 200; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let k = 0; k < 3; k++) { const a = (time * 9 + k * 90 + r() * 60) % (w + 80) - 40; g.fillStyle = 'rgba(190,245,250,.13)'; poly(g, [[x + a, y], [x + a + 16, y], [x + a - 16, y + h], [x + a - 42, y + h]]); g.fill(); }
    if (big) { const v = 13 + r() * 7, L = w + 190, f = (time * v + r() * L * 2) % (L * 2), back = f > L, X = x - 95 + (back ? 2 * L - f : f), Y = y + h * 0.48 + Math.sin(time * 0.8 + it.id) * 5; if (it.id % 2) shark(g, X, Y, back, time); else octopus(g, X, Y, back, time); }
    for (let k = 0; k < 2 + w / 44; k++) { const v = 10 + r() * 22, L = w + 40, f = (time * v + r() * L * 2) % (L * 2), back = f > L, X = x - 20 + (back ? 2 * L - f : f), Y = y + 8 + r() * (h - 24) + Math.sin(time * (1 + r()) + k) * 3; fish(g, X, Y, back, time, 4.5 + r() * 4.5, k + it.id); }
    for (let k = 0; k < w / 26; k++) { const f = (time * (0.12 + r() * 0.16) + r()) % 1, X = x + r() * w + Math.sin(time * 2 + k) * 2; g.strokeStyle = `rgba(225,250,255,${0.6 * (1 - f)})`; g.lineWidth = 0.9; g.beginPath(); g.arc(X, y + h - f * h, 1 + f * 2, 0, TAU); g.stroke(); }
    g.restore();
  }
  if (burst && P.trap) { const r = rng(7), { x, y, w, h } = P.trap; g.fillStyle = 'rgba(120,200,215,.28)'; blob(g, x + w / 2, y + h / 2, 78, 36, 18, r, 0.25); g.fill(); for (let k = 0; k < 40; k++) { const a = x + w / 2 + (r() - 0.5) * 150, b = y + h / 2 + (r() - 0.5) * 66, s = 2 + r() * 6; g.fillStyle = r() < 0.5 ? 'rgba(210,245,250,.75)' : 'rgba(130,190,205,.6)'; poly(g, [[a, b], [a + s, b + s * 0.3], [a + s * 0.4, b + s]]); g.fill(); } }
}
function fish(g, x, y, back, T, s, n) {
  const [c, l] = [['#d9742f', '#ffc27a'], ['#c9b34a', '#fff0a0'], ['#7fb0a0', '#cfeedd'], ['#a85a7a', '#f0a8c4'], ['#8f9a5a', '#d3e08a']][n % 5], t = Math.sin(T * 9 + n) * 0.5; g.save(); g.translate(x, y); if (back) g.scale(-1, 1);
  g.fillStyle = c; poly(g, [[-s * 0.8, 0], [-s * 1.9, -s * 0.7 + t * 2], [-s * 1.5, t], [-s * 1.9, s * 0.7 + t * 2]]); g.fill(); g.beginPath(); g.ellipse(0, 0, s * 1.15, s * 0.68, 0, 0, TAU); g.fill(); g.fillStyle = l; g.beginPath(); g.ellipse(0.4, -s * 0.2, s * 0.8, s * 0.26, 0, 0, TAU); g.fill();
  for (let k = 0; k < (n % 3 ? 1 : 3); k++) { g.fillStyle = '#f4ffd0'; g.beginPath(); g.arc(s * (0.66 - k * 0.42), -s * (0.16 + (k % 2) * 0.24), s * 0.21, 0, TAU); g.fill(); g.fillStyle = '#10181a'; g.beginPath(); g.arc(s * (0.7 - k * 0.42), -s * (0.16 + (k % 2) * 0.24), s * 0.1, 0, TAU); g.fill(); } g.restore();
}
function shark(g, x, y, back, T) { const t = Math.sin(T * 3) * 4; g.save(); g.translate(x, y); if (back) g.scale(-1, 1); g.fillStyle = '#16343f'; g.beginPath(); g.moveTo(52, 2); g.bezierCurveTo(34, -13, 0, -14, -40, -2); g.lineTo(-62, -17 + t); g.lineTo(-54, 0 + t * 0.5); g.lineTo(-62, 13 + t); g.lineTo(-40, 3); g.bezierCurveTo(0, 13, 32, 12, 52, 2); g.fill(); poly(g, [[6, -10], [-6, -24], [-12, -10]]); g.fill(); poly(g, [[12, 8], [-2, 21], [0, 8]]); g.fill();
  g.fillStyle = 'rgba(150,195,200,.4)'; g.beginPath(); g.moveTo(50, 4); g.bezierCurveTo(30, 13, 0, 13, -38, 3); g.bezierCurveTo(0, 7, 30, 7, 50, 4); g.fill(); for (let k = 0; k < 5; k++) { g.fillStyle = '#c9b88a'; g.fillRect(-14 + k * 6, -5, 1.6, 9 - k % 2 * 2); } g.fillStyle = '#d8ff7a'; g.beginPath(); g.arc(38, -2, 2, 0, TAU); g.fill(); g.strokeStyle = '#e9f4ec'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(46 - k * 3, 4 + (k % 2) * 2.4); g.stroke(); g.restore(); }
function octopus(g, x, y, back, T) { g.save(); g.translate(x, y); if (back) g.scale(-1, 1); g.lineCap = 'round'; for (let k = 0; k < 7; k++) { const w = Math.sin(T * 2 + k * 0.9) * 7; g.strokeStyle = k % 2 ? '#7a3450' : '#96476a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, -6 + k * 2.4); g.bezierCurveTo(-22, -10 + k * 4 + w, -34, -14 + k * 5 - w, -52 - (k % 3) * 6, -12 + k * 4.4 + w); g.stroke(); } g.fillStyle = '#96476a'; g.beginPath(); g.ellipse(8, -3, 19, 15, -0.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,190,215,.35)'; g.beginPath(); g.ellipse(6, -9, 12, 5, -0.2, 0, TAU); g.fill();
  for (const [a, b, s] of [[10, 0, 3.4], [2, 3, 2.4], [16, -6, 2]]) { g.fillStyle = '#e9ff9a'; g.beginPath(); g.arc(a, b, s, 0, TAU); g.fill(); g.fillStyle = '#10181a'; g.fillRect(a - s * 0.7, b - 0.7, s * 1.4, 1.4); } g.restore(); }

// Panzertür vor der Waffenkammer, dem Medikamentenlager und dem Chemieraum
export function vaultDoor(g, P, open, key, time) {
  const [a, b] = P.vault.gate, x = Math.min(a[0], b[0]) * T, y = a[1] * T, w = 2 * T; g.fillStyle = 'rgba(4,8,9,.5)'; g.fillRect(x, y + 6, w + 5, T);
  if (open) { for (const s of [0, w - 9]) { g.fillStyle = '#4d5b63'; g.fillRect(x + s, y - 6, 9, T + 8); g.fillStyle = '#9fb0b6'; g.fillRect(x + s, y - 6, 2, T + 8); } return; }
  g.fillStyle = '#4d5b63'; g.fillRect(x, y, w, T); g.fillStyle = '#75878f'; poly(g, [[x, y], [x + w, y], [x, y + T]]); g.fill(); g.strokeStyle = '#1b2428'; g.lineWidth = 2.4; g.strokeRect(x + 2, y + 2, w - 4, T - 4); g.beginPath(); g.moveTo(x + w / 2, y + 2); g.lineTo(x + w / 2, y + T - 2); g.stroke();
  for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? '#1b1c18' : '#d9b23c'; poly(g, [[x + 3 + k * 5.6, y + T - 4], [x + 8.6 + k * 5.6, y + T - 4], [x + 11 + k * 5.6, y + T - 10], [x + 5.4 + k * 5.6, y + T - 10]]); g.fill(); }
  g.strokeStyle = '#1b2428'; g.lineWidth = 4; g.beginPath(); g.arc(x + w / 2, y + 15, 8, 0, TAU); g.stroke(); g.strokeStyle = '#c9d4d6'; g.lineWidth = 2; g.stroke(); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + 0.4; g.beginPath(); g.moveTo(x + w / 2, y + 15); g.lineTo(x + w / 2 + Math.cos(q) * 8, y + 15 + Math.sin(q) * 8); g.stroke(); }
  g.fillStyle = key ? '#8fe0bd' : Math.sin(time * 5) > 0 ? '#ff5a3a' : '#7a2418'; g.beginPath(); g.arc(x + w - 11, y + 11, 3.4, 0, TAU); g.fill();
}
// Markierungen auf dem Boden: Linien der Turnhalle, Fluchtweg im Krankenhaus, Siegel der Wache
export function signs(g, P) {
  if (!P.special) return; g.save(); g.globalAlpha = 0.4; g.lineWidth = 3;
  if (P.kind === 'schule' && P.f === 0) { const q = P.items.filter(i => i.look === 'turnkasten').map(i => i.x), x = (Math.min(...q) - 1) * T, w = (Math.max(...q) - Math.min(...q) + 3) * T; g.strokeStyle = '#e8dcb8'; g.strokeRect(x, 1.6 * T, w, 6.8 * T); g.beginPath(); g.moveTo(x + w / 2, 1.6 * T); g.lineTo(x + w / 2, 8.4 * T); g.stroke(); g.beginPath(); g.arc(x + w / 2, 5 * T, 44, 0, TAU); g.stroke(); }
  if (P.kind === 'polizei' && P.f === 3) { g.translate(13 * T, 11 * T); g.fillStyle = '#c9b88a'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, d = k % 2 ? 26 : 58; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); g.fillStyle = '#2f4255'; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fill(); }
  g.restore();
}
