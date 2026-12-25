// Das Boot von oben, in vier Bauarten: vom hölzernen Kahn bis zum gepanzerten Kanonenboot. Der Bug zeigt nach rechts
import { rng } from './world.js';
import { SHAPE, SLOTS, PAINTS } from './ship.js';
import { TAU, canvas, blob, poly } from './paint.js';

const HX = 56, HY = 32, RES = 5; // Zeichenfläche: halbe Breite, halbe Höhe, Punkte je Einheit
const fill = (g, c, pts) => { g.fillStyle = c; poly(g, pts); g.fill(); }, box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const both = (g, c, pts) => { fill(g, c, pts); fill(g, c, pts.map(([x, y]) => [x, -y])); };
// Rumpfform: k rückt den Rand nach innen
const outline = ({ e, n, w }, st, k = 0) => {
  const W = w - k, E = e + k, N = n - k * 1.7, a = [[8, 13, 20, 24][st], W], b = [[20, 23, 28, 33][st] - k * 0.7, [8, 8.6, 8, 7.4][st] - k * 0.45], h = st === 3 ? 7 : 5;
  return [[E, -W + 3], [E + h, -W], [a[0], -W], [b[0], -b[1]], [N, 0], [b[0], b[1]], [a[0], W], [E + h, W], [E, W - 3]];
};
const HULL = [['#7d2f22', '#a8432c', '#d8a070'], ['#1f4650', '#2f6a74', '#b9d6cf'], ['#39463f', '#5b6b5e', '#a9b79f'], ['#171f29', '#2c3947', '#8fa6b5']];

function hull(g, q, st, up, r) {
  const [lo, hi, edge] = PAINTS[up.farbe]?.c ?? HULL[st], o = outline(q, st); fill(g, lo, o); fill(g, hi, [...o.slice(0, 5), [q.e, 0]]);
  if (st) both(g, ['', '#e9dfc0', '#d9a93c', '#e2632f'][st], [[q.e + 6, q.w - 0.2], [16, q.w - 0.2], [15, q.w - 1.9], [q.e + 6, q.w - 1.9]]); // Farbstreifen am Rand
  for (let i = 0; i < up.rumpf * 2; i++) { // Panzerplatten
    const x = -20 + i * 5; for (const s of [-1, 1]) { box(g, st === 3 ? '#55636e' : '#7f8783', x, s * (q.w - 0.4) - 2, 4.4, 4); box(g, '#1c2426', x + 0.7, s * (q.w - 0.4) - 0.5, 0.9, 0.9); box(g, '#1c2426', x + 2.9, s * (q.w - 0.4) - 0.5, 0.9, 0.9); }
    box(g, '#4c5553', x, q.w + 1, 4.4, 1.4);
  }
  if (st < 2) { // Holzdeck
    fill(g, st ? '#c39a68' : '#b58a5a', outline(q, st, 3)); g.save(); poly(g, outline(q, st, 3)); g.clip();
    for (let y = -10; y < 11; y += st ? 2.6 : 3.4) box(g, st ? '#a17a4c' : '#94693f', q.e, y, q.n - q.e, st ? 0.5 : 0.8);
    for (let k = 0; k < 70; k++) box(g, r() < 0.6 ? 'rgba(52,30,14,.4)' : 'rgba(255,226,170,.3)', q.e + 4 + r() * 40, -9 + r() * 18, 1.5 + r() * 5, 0.28); // Maserung
    g.restore();
  } else { // Stahldeck mit Platten und Nieten
    fill(g, st === 2 ? '#7f8c7c' : '#414e5a', outline(q, st, 3)); g.save(); poly(g, outline(q, st, 3)); g.clip();
    for (let k = 0; k < 16; k++) { g.globalAlpha = 0.25; g.fillStyle = r() < 0.5 ? '#a4b09c' : '#1f2a30'; blob(g, q.e + r() * (q.n - q.e), -12 + r() * 24, 3 + r() * 6, 1.5 + r() * 3, 6, r, 0.4); g.fill(); } g.globalAlpha = 1;
    for (let x = q.e + 9; x < q.n; x += 9) { box(g, 'rgba(14,22,26,.42)', x, -q.w, 0.5, q.w * 2); for (let y = -10; y <= 10; y += 4) box(g, 'rgba(220,230,215,.4)', x - 1, y, 0.5, 0.5); }
    box(g, 'rgba(14,22,26,.42)', q.e, -0.25, q.n - q.e, 0.5); g.restore();
    if (st === 2) for (let k = 0; k < 4; k++) both(g, k % 2 ? '#23292b' : '#d9a93c', [[14 + k * 1.7, 10.6], [15.7 + k * 1.7, 10.4], [14.9 + k * 1.7, 8.7], [13.2 + k * 1.7, 8.9]]); // Warnstreifen
    if (st === 3) { both(g, '#2a3540', [[-24, 12.4], [12, 12.4], [16, 9.6], [-20, 9.6]]); both(g, '#ffb35c', [[-8, 11.4], [-4, 11.4], [-4, 10.7], [-8, 10.7]]); both(g, '#ffb35c', [[3, 11.4], [7, 11.4], [7, 10.7], [3, 10.7]]); }
  }
  for (let k = 0; k < 26 - st * 6; k++) { const s = r() < 0.5 ? -1 : 1; box(g, r() < 0.5 ? 'rgba(20,10,8,.4)' : 'rgba(240,225,200,.3)', q.e + 3 + r() * 34, s * (q.w - 2.4 + r() * 1.9), 1 + r() * 3, 0.4); } // Kratzer im Lack
  g.strokeStyle = edge; g.lineWidth = 0.9; g.beginPath(); for (const p of outline(q, st, 0.6).slice(0, 5)) g.lineTo(...p); g.stroke(); // Lichtkante
  if (st < 2) for (const x of [-14, -3]) for (const s of [-1, 1]) { g.fillStyle = '#20282a'; blob(g, x, s * (q.w + 0.5), 2.6, 2, 8, r, 0); g.fill(); g.fillStyle = '#59625f'; blob(g, x - 0.4, s * (q.w + 0.5) - 0.4, 1.2, 0.9, 6, r, 0); g.fill(); } // Fender aus Reifen
}
function cabin(g, st, [dark, light] = ['#1f4650', '#2f6a74']) { // der Anstrich zieht sich über das Steuerhaus
  const own = dark !== '#1f4650', [d, h] = own ? [dark, light] : ['#7d2f22', '#a8432c'];
  if (st === 0) {
    box(g, 'rgba(40,24,18,.45)', -2, -5, 15, 13); box(g, '#d8cda9', -4, -7, 15, 13); fill(g, '#efe6c4', [[-4, -7], [11, -7], [-4, 4]]);
    box(g, '#28434a', 9, -5.5, 3, 10); box(g, '#6b9a9a', 9, -5.5, 3, 3); box(g, h, -1, -3, 6, 6); box(g, d, 2, 0, 3, 3);
    g.strokeStyle = '#4a3b2c'; g.lineWidth = 0.7; g.strokeRect(-4, -7, 15, 13); box(g, '#c9b98c', -4, 4, 15, 2);
  } else if (st === 1) { // weißes Steuerhaus mit Fenstern rundum
    fill(g, 'rgba(20,28,30,.4)', [[-3, -6], [12, -6], [15, 2], [12, 10], [-3, 10]]); fill(g, '#e9e4d2', [[-5, -8], [9, -8], [13, -4.5], [13, 4.5], [9, 8], [-5, 8]]); fill(g, '#fbf7e8', [[-5, -8], [9, -8], [13, -4.5], [-5, 3]]);
    fill(g, '#1f4650', [[9.4, -7.2], [12.6, -4.2], [12.6, 4.2], [9.4, 7.2]]); fill(g, '#8cc3c4', [[9.4, -7.2], [12.6, -4.2], [12.6, -1], [9.4, -2]]); for (const y of [-7.9, 6.4]) box(g, light, -2, y, 9, 1.5);
    box(g, light, -3.5, -4.5, 6, 9); box(g, dark, -3.5, 1, 6, 3.5);
  } else if (st === 2) { // kantige Brücke aus Stahl
    fill(g, 'rgba(10,18,20,.45)', [[-5, -6], [12, -7], [17, 1], [12, 11], [-5, 11]]); fill(g, '#56655a', [[-8, -8.6], [8, -8.6], [14, -4], [14, 4], [8, 8.6], [-8, 8.6]]); fill(g, '#83937f', [[-8, -8.6], [8, -8.6], [14, -4], [14, 0], [-8, 0]]);
    fill(g, '#16262c', [[8.4, -7.4], [13, -3.8], [13, 3.8], [8.4, 7.4]]); fill(g, '#7fb6bd', [[8.4, -7.4], [13, -3.8], [13, -0.6], [8.4, -1.6]]); box(g, own ? light : '#3d4a42', -6.5, -6.4, 7, 12.8); box(g, '#d9a93c', -6.5, -6.4, 7, 0.9);
  } else { // flache, gepanzerte Brücke mit durchgehendem Glas
    fill(g, 'rgba(4,8,12,.5)', [[-9, -7], [12, -8], [19, 2], [11, 12], [-9, 12]]); fill(g, '#26323d', [[-13, -7], [-8, -10], [7, -10], [17, 0], [7, 10], [-8, 10], [-13, 7]]); fill(g, '#4d5e6d', [[-13, -7], [-8, -10], [7, -10], [17, 0], [-13, 0]]);
    fill(g, '#0e1a22', [[6.4, -8.6], [15, 0], [6.4, 8.6], [4, 7], [10, 0], [4, -7]]); fill(g, '#69d0dc', [[6.4, -8.6], [15, 0], [13.4, 0], [5.4, -7.8]]);
    box(g, own ? dark : '#18222b', -11, -5.6, 8, 11.2); for (let y = -4.6; y < 5; y += 2.2) box(g, '#53646f', -10.2, y, 6.4, 0.8); both(g, '#e2632f', [[-7, 9.2], [5, 9.2], [5, 8.2], [-7, 8.2]]);
  }
}
// Leerer Geschützplatz: ein Drehkranz, der sichtlich auf etwas wartet
function ring(g, x, y, r) {
  g.fillStyle = '#1b2427'; blob(g, x, y, 5.4, 5.4, 12, r, 0); g.fill(); g.fillStyle = '#39474a'; blob(g, x, y, 4.3, 4.3, 12, r, 0); g.fill(); g.fillStyle = '#121a1c'; blob(g, x, y, 2.3, 2.3, 10, r, 0); g.fill();
  g.strokeStyle = '#e3bd55'; g.lineWidth = 0.9; g.setLineDash([2.1, 1.5]); g.beginPath(); g.arc(x, y, 4.9, 0, TAU); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; box(g, '#a9b4ac', x + Math.cos(a) * 3.3 - 0.4, y + Math.sin(a) * 3.3 - 0.4, 0.8, 0.8); }
}
function boatArt(up) {
  const cv = canvas(HX * 2 * RES, HY * 2 * RES), g = cv.getContext('2d'), r = rng(5), st = up.laderaum | 0, q = SHAPE[st];
  g.scale(RES, RES); g.translate(HX, HY); hull(g, q, st, up, r);
  if (st === 0) { g.strokeStyle = '#e8dcb4'; g.lineWidth = 0.8; g.beginPath(); g.arc(14.2, 4.4, 1.7, 0, TAU); g.stroke(); } // Tau
  cabin(g, st, PAINTS[up.farbe]?.c);
  for (let i = 0; i <= up.motor; i++) { // Außenborder
    const y = up.motor ? -8 + (16 / up.motor) * i : 0, x = q.e - 6; box(g, '#2f3636', x, y - 2.4, 8, 4.8); box(g, ['#5a6462', '#d6d9cc', '#8a9882', '#5b6d7c'][st], x, y - 2.4, 5, 2); if (st > 1) box(g, PAINTS[up.farbe]?.c?.[2] ?? HULL[st][2], x, y + 1, 3, 0.8);
  }
  if (up.ramme) { const l = 4 + up.ramme * 2.4, d = q.n - 29, w = up.ramme; fill(g, '#2f3a3c', [[14 + d, -8 - w], [24 + d, -5], [29 + d + l, 0], [24 + d, 5], [14 + d, 8 + w], [21 + d, 0]]); fill(g, '#98a39c', [[14 + d, -8 - w], [24 + d, -5], [29 + d + l, 0], [21 + d, -1]]); box(g, '#7a2a1c', 26 + d, -0.8, l, 1.4); } // Rammsporn
  for (let i = 0; i < (up.tank | 0); i++) { const x = st ? -7 - st : -23, y = st ? [-11.5, 7.5, -11.5][i] : -8.5 + i * 6, X = st && i > 1 ? x - 5.4 : x; box(g, '#7a2a1c', X, y, 5, st ? 4 : 5); box(g, '#c9502f', X, y, 5, 1.8); }
  for (const [, x, y] of SLOTS[st]) ring(g, x, y, r);
  if (up.harpune) { g.fillStyle = '#3a4240'; blob(g, 6 - (st === 3 ? 4 : st), 0, 5, 5, 8, r, 0); g.fill(); }
  const L = (2.2 + up.licht * 0.9) * (st ? 0.8 : 1), x = [17, 28, 31, 35.5][st];
  g.fillStyle = '#4a4130'; blob(g, x, 0, L + 1.6, L + 1.6, 7, r, 0); g.fill(); g.fillStyle = st > 1 ? '#f4fbff' : '#ffeeb0'; blob(g, x + 0.6, 0, L, L, 7, r, 0); g.fill();
  return cv;
}
const memo = new Map();
const picture = up => { const k = ['laderaum', 'motor', 'rumpf', 'licht', 'harpune', 'tank', 'ramme'].map(q => up[q] | 0).join() + (up.farbe ?? ''); if (!memo.has(k)) { if (memo.size > 6) memo.clear(); memo.set(k, boatArt(up)); } return memo.get(k); };

// Harpune, auf dem Bootsdach und auf dem Wachturm
export function harpoonArt(g, s) {
  g.scale(s, s); box(g, '#23292b', -4, -3, 10, 6); box(g, '#6f7b79', -4, -3, 10, 2.4);
  g.strokeStyle = '#c9b98c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, -8); g.lineTo(8, 0); g.lineTo(3, 8); g.stroke();
  fill(g, '#e8dcb4', [[4, -0.8], [13, -0.8], [13, -2.4], [18, 0], [13, 2.4], [13, 0.8], [4, 0.8]]);
}
// Geschützturm: ein Rohr, zwei Rohre, dann zwei schwere mit Panzerung. kick: Rückstoß von 1 auf 0
export function turretArt(g, lv, kick = 0) {
  const b = -kick * 2.2, L = 9 + lv * 1.6, gun = (y, t) => { box(g, '#12191b', 1 + b, y - t / 2, L, t); box(g, '#7d8b8c', 1 + b, y - t / 2, L, t * 0.35); box(g, '#2b3436', L - 1 + b, y - t * 0.75, 2.4, t * 1.5); };
  if (lv === 1) gun(0, 2); else for (const y of [-2, 2]) gun(y, lv === 2 ? 1.7 : 2.3);
  fill(g, ['', '#4a5a52', '#4f5f69', '#2b3743'][lv], [[-5, -3.6], [-2, -5 - lv * 0.4], [3, -4.4 - lv * 0.3], [5, 0], [3, 4.4 + lv * 0.3], [-2, 5 + lv * 0.4], [-5, 3.6]]);
  fill(g, ['', '#7b8d7d', '#8597a1', '#5d7283'][lv], [[-5, -3.6], [-2, -5 - lv * 0.4], [3, -4.4 - lv * 0.3], [5, 0], [-5, 0]]);
  box(g, '#161d1f', -2.6, -1.5, 3, 3); if (lv > 1) box(g, lv === 3 ? '#e2632f' : '#d9a93c', -4.4, -2.6, 1.1, 5.2);
}
// Boot im Ursprung, Bug nach rechts. o: aim (Harpune), guns (Stufen), aims, kicks, time, cargo (Farben), light
export function drawBoat(g, up, o = {}) {
  const st = up.laderaum | 0, q = SHAPE[st], T = o.time ?? 0;
  fill(g, 'rgba(8,22,26,.42)', [[q.e - 1, -q.w + 5], [q.n - 7, -4], [q.n + 1, 5], [q.n - 13, q.w + 5], [q.e + 3, q.w + 5]]); g.drawImage(picture(up), -HX, -HY, HX * 2, HY * 2);
  (o.cargo ?? []).slice(0, 20).forEach(([lo, hi], i) => { const x = -21.5 + Math.floor(i / 5) * 4.1 - (st === 3 ? 4 : st * 0.6), y = -9 + (i % 5) * 3.7; if (st === 3 && x > -17) return; box(g, lo, x, y, 3.6, 3.4); box(g, hi, x, y, 3.6, 1.7); });
  if (st > 1) { g.save(); g.translate(st === 2 ? -3 : -7, 0); g.rotate(T * 1.7); box(g, '#1a2226', -1, -5, 2, 10); box(g, st === 2 ? '#e9dfc0' : '#69d0dc', -1, -5, 0.8, 10); g.restore(); } // Radar
  g.save(); g.translate(6 - (st === 3 ? 4 : st), 0); g.rotate(o.aim ?? 0); harpoonArt(g, 0.62 + (up.harpune | 0) * 0.06); g.restore();
  SLOTS[st].forEach(([, x, y], i) => { const lv = o.guns?.[i] | 0; if (!lv) return; g.save(); g.translate(x, y); g.rotate(o.aims?.[i] ?? (x < 0 ? Math.PI : 0)); turretArt(g, lv, Math.max(0, o.kicks?.[i] ?? 0)); g.restore(); });
}
