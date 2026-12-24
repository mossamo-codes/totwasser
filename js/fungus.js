// Der Pilz in den Häusern: Geflecht, Konsolen, Schleim, Überwachsene, Sporen. Ist ein Haus gesäubert, verdorrt alles.
import { TAU, lerp, blob, poly } from './paint.js';
import { rng } from './world.js';

const T = 36; // Kachel, wie in house.js
const LIVE = { web: '#cbb287', dark: '#5a3216', mid: '#b8622a', rim: '#f0c987', slime: '#6d8a2c', shine: '#c9dd7a', flesh: '#7c5a48' };
const DEAD = { web: '#8d8a7e', dark: '#3c3a34', mid: '#77705f', rim: '#a9a290', slime: '#43493a', shine: '#6d7362', flesh: '#5a5048' };

// Dünne, verzweigte Fäden, die über Boden und Wände kriechen
function web(g, x, y, a, len, w, r, c) {
  g.strokeStyle = c; g.lineCap = 'round';
  for (let d = 0; d < len; d += 9) {
    const X = x + Math.cos(a) * 9, Y = y + Math.sin(a) * 9;
    g.lineWidth = Math.max(0.6, w * (1 - d / len)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
    if (r() < 0.24 && len > 24) web(g, X, Y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), len * 0.5, w * 0.7, r, c);
    x = X; y = Y; a += (r() - 0.5) * 0.9;
  }
}
// Gestapelte Pilzkonsolen, wie sie an totem Holz wachsen
function shelves(g, x, y, s, r, c) {
  for (let k = 0; k < 6; k++) {
    const X = x + (r() - 0.5) * s * 1.7, Y = y + (r() - 0.5) * s * 1.1, q = s * (0.32 + r() * 0.42), t = r() * 6;
    g.fillStyle = c.dark; blob(g, X + 1.5, Y + 2.5, q * 1.12, q * 0.86, 8, r, 0.22, t); g.fill();
    g.fillStyle = c.rim; blob(g, X, Y, q, q * 0.74, 8, r, 0.2, t); g.fill();
    g.fillStyle = c.mid; blob(g, X + q * 0.1, Y + q * 0.1, q * 0.72, q * 0.5, 7, r, 0.2, t); g.fill();
    g.fillStyle = c.dark; blob(g, X + q * 0.14, Y + q * 0.16, q * 0.32, q * 0.2, 6, r, 0.2, t); g.fill();
  }
}
function slime(g, x, y, s, r, c) {
  g.globalAlpha = 0.72; g.fillStyle = c.slime; blob(g, x, y, s, s * 0.66, 10, r, 0.42); g.fill();
  for (let k = 0; k < 4; k++) { const a = r() * TAU, d = s * (0.9 + r() * 0.5); blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 2 + r() * 4, 2 + r() * 3, 6, r, 0.3); g.fill(); }
  g.globalAlpha = 0.6; g.fillStyle = c.shine; blob(g, x - s * 0.28, y - s * 0.2, s * 0.32, s * 0.1, 6, r, 0.4, -0.3); g.fill();
  for (let k = 0; k < 3; k++) { blob(g, x + (r() - 0.5) * s, y + (r() - 0.3) * s * 0.6, 1.8, 1.6, 5, r, 0.1); g.fill(); }
  g.globalAlpha = 1;
}
// Ein Toter, aus dem der Pilz wächst
function body(g, x, y, a, r, c) {
  g.fillStyle = 'rgba(70,18,12,.6)'; blob(g, x, y, 27, 18, 9, r, 0.4); g.fill();
  g.save(); g.translate(x, y); g.rotate(a);
  g.strokeStyle = '#3a3f3a'; g.lineCap = 'round'; g.lineWidth = 6;
  for (const l of [[[-6, -4], [-17, -8], [-25, -4]], [[-6, 4], [-18, 5], [-27, 9]]]) { g.beginPath(); for (const q of l) g.lineTo(...q); g.stroke(); }
  g.strokeStyle = c.flesh; g.lineWidth = 4; g.beginPath(); g.moveTo(7, -7); g.lineTo(13, -16); g.lineTo(21, -17); g.stroke(); g.beginPath(); g.moveTo(6, 8); g.lineTo(2, 17); g.stroke();
  g.fillStyle = '#5f4a3c'; poly(g, [[-9, -7], [8, -10], [12, 0], [8, 9], [-9, 7]]); g.fill();
  g.fillStyle = c.flesh; blob(g, 16, 0, 6.5, 6, 8, r, 0.1); g.fill();
  g.restore();
  web(g, x, y, r() * 6, 60, 2.4, r, c.web); web(g, x, y, r() * 6, 50, 2.2, r, c.web);
  shelves(g, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 13, r, c); shelves(g, x - 3, y + 2, 10, r, c);
}

// Fester Bewuchs, wird einmal in das Bild des Hauses gemalt. Zum Endraum hin wird er dichter.
export function growth(g, P, clean) {
  const c = clean ? DEAD : LIVE, r = rng(P.seed + 77), at = (x, y) => (x < 0 || y < 0 || x >= P.C || y >= P.R ? 1 : P.g[y * P.C + x]), max = Math.max(...P.far), e = P.end;
  const inEnd = (x, y) => e && x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h;
  let dead = 0;
  for (let y = 1; y < P.R - 1; y++) for (let x = 1; x < P.C - 1; x++) {
    if (at(x, y) !== 0) continue;
    const f = Math.max(0, P.far[y * P.C + x]) / max, thick = inEnd(x, y) ? 1 : 0.34 + f * 0.4, X = x * T, Y = y * T;
    const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => at(x + a, y + b) === 1);
    if (r() < thick * 0.42) slime(g, X + r() * T, Y + r() * T, 8 + r() * 13 * (0.5 + f), r, c);
    for (const [a, b] of walls) if (r() < thick) {
      const px = X + T / 2 + a * 17 + (b ? (r() - 0.5) * T : 0), py = Y + T / 2 + b * 17 + (a ? (r() - 0.5) * T : 0), n = 1 + Math.floor(r() * 3 * thick);
      for (let k = 0; k < n; k++) web(g, px, py, Math.atan2(-b, -a) + (r() - 0.5) * 2, 26 + r() * 60 * thick, 2.6, r, c.web);
      if (r() < 0.62) shelves(g, px, py, 8 + r() * 9 * (0.6 + f), r, c);
    }
    if (dead < 3 && f > 0.25 && walls.length === 1 && r() < 0.09) { dead++; body(g, X + T / 2, Y + T / 2, r() * 6.28, r, c); }
  }
  const big = P.items.find(q => q.big); // im Endraum wächst alles aus der Truhe
  if (big) { const X = (big.x + 0.5) * T, Y = (big.y + 0.5) * T; for (let k = 0; k < 13; k++) web(g, X, Y, k / 13 * TAU + r() * 0.3, 70 + r() * 60, 4.5, r, c.web); }
}
// Bewuchs an den Wänden: Schleim läuft herunter, Konsolen sitzen auf der Kante
export function wallGrowth(g, P, clean) {
  const c = clean ? DEAD : LIVE, r = rng(P.seed + 78);
  for (let y = 0; y < P.R - 1; y++) for (let x = 0; x < P.C; x++) if (P.g[y * P.C + x] === 1 && P.g[(y + 1) * P.C + x] !== 1) {
    const f = Math.max(0, P.far[(y + 1) * P.C + x]) / 24; if (r() > 0.25 + f * 0.6) continue;
    const X = x * T, Y = y * T + 18;
    g.globalAlpha = 0.85; g.fillStyle = c.slime;
    for (let k = 0; k < 3; k++) { const q = X + 4 + r() * 28, l = 9 + r() * 15; poly(g, [[q - 3, Y], [q + 4, Y], [q + 2.4, Y + l], [q, Y + l + 3], [q - 1.6, Y + l]]); g.fill(); }
    g.globalAlpha = 1; shelves(g, X + 8 + r() * 20, Y + 4, 9 + r() * 5, r, c);
  }
}

// Zugewachsener Durchgang zum Endraum. Atmet, solange noch Zombies im Haus sind; danach bleiben Fetzen am Rahmen
export function curtain(g, P, open, time) {
  if (!P.end) return;
  const r = rng(P.seed + 5);
  for (const [x, y] of P.end.gate) {
    const X = (x + 0.5) * T, Y = (y + 0.5) * T, c = open ? DEAD : LIVE;
    if (open) { for (let k = 0; k < 4; k++) { const a = r() * TAU; web(g, X + Math.cos(a) * 16, Y + Math.sin(a) * 16, a + Math.PI, 14, 2.4, r, c.web); } continue; }
    const b = 1 + Math.sin(time * 1.7 + x + y) * 0.05;
    g.fillStyle = '#3b2010'; blob(g, X, Y, 24 * b, 24 * b, 11, r, 0.14); g.fill();
    g.fillStyle = '#7b431d'; blob(g, X - 2, Y - 2, 19 * b, 18 * b, 10, r, 0.25); g.fill();
    for (let k = 0; k < 5; k++) web(g, X, Y, r() * TAU, 34, 3.4, r, c.web);
    shelves(g, X, Y, 17 * b, r, c); shelves(g, X + 5, Y - 5, 12 * b, r, c);
  }
}

// Zugewachsenes Haus von außen: Geflecht über dem Dach, Schleim und Pilze, am dichtesten an den Rändern. PAD ist der Überstand
export const PAD = 26;
export function overgrowth(g, w, h, seed) {
  const r = rng(seed + 61), c = LIVE; g.translate(PAD, PAD);
  g.fillStyle = 'rgba(52,34,16,.42)'; for (let k = 0; k < w * h / 1500; k++) { blob(g, r() * w, r() * h, 12 + r() * 26, 9 + r() * 18, 9, r, 0.45); g.fill(); }
  for (let k = 0; k < 5 + w * h / 2600; k++) slime(g, r() * w, r() * h, 9 + r() * 15, r, c);
  for (let k = 0; k < 7 + (w + h) / 22; k++) { const s = r() < 0.5, x = s ? r() * w : r() < 0.5 ? 0 : w, y = s ? (r() < 0.5 ? 0 : h) : r() * h; web(g, x, y, Math.atan2(h / 2 - y, w / 2 - x) + (r() - 0.5), 50 + r() * Math.min(w, h) * 0.7, 4.2, r, c.web); }
  for (let k = 0; k < (w + h) / 13; k++) { const s = r() * (w + h) < w, x = s ? r() * w : r() < 0.5 ? 2 : w - 2, y = s ? (r() < 0.5 ? 2 : h - 2) : r() * h; shelves(g, x, y, 7 + r() * 11, r, c); }
  for (let k = 0; k < 2 + w * h / 5200; k++) { // große Hüte mitten auf dem Dach
    const x = w * (0.12 + r() * 0.76), y = h * (0.12 + r() * 0.76), q = 9 + r() * 12; g.fillStyle = 'rgba(16,10,6,.5)'; blob(g, x + q * 0.35, y + q * 0.5, q * 1.1, q, 10, r, 0.08); g.fill();
    for (const [col, o, z] of [['#5a3216', 0, 1], ['#a8501f', -0.06, 0.9], ['#d9853c', -0.2, 0.6]]) { g.fillStyle = col; blob(g, x + o * q, y + o * q, q * z, q * z * 0.93, 11, r, 0.07); g.fill(); }
    g.fillStyle = '#f6e0ae'; for (let m = 0; m < 6; m++) { const a = r() * TAU, l = q * (0.25 + r() * 0.5); blob(g, x + Math.cos(a) * l, y + Math.sin(a) * l, q * 0.13, q * 0.1, 6, r, 0.2); g.fill(); }
  }
}
// Pfropfen vor dem Einstieg, solange das Haus zu ist. +x zeigt ins Haus
export function plug(g, seed) { const r = rng(seed + 62); g.fillStyle = '#3b2010'; blob(g, 14, 0, 20, 21, 11, r, 0.16); g.fill(); g.fillStyle = '#7b431d'; blob(g, 12, -2, 15, 16, 10, r, 0.25); g.fill(); for (let k = 0; k < 6; k++) web(g, 12, 0, r() * TAU, 34, 3.4, r, LIVE.web); shelves(g, 6, -9, 13, r, LIVE); shelves(g, 15, 8, 14, r, LIVE); shelves(g, 2, 5, 10, r, LIVE); }

// Schwebende Sporen: im Lichtkegel hell, sonst nur ein Schimmer
export function spores(g, P, m, time, clean, dim) {
  const n = Math.floor(P.C * P.R * (clean ? 0.08 : 0.8)), r = rng(P.seed + 9), W = P.C * T, H = P.R * T;
  for (let i = 0; i < n; i++) {
    const v = 5 + r() * 9, ph = r() * 40, x = (r() * W + time * v * (r() - 0.5) * 1.6 + Math.sin(time * 0.6 + ph) * 12 + W * 9) % W, y = (r() * H + Math.cos(time * 0.45 + ph) * 14 - time * v * 0.35 + H * 999) % H, s = 1.1 + r() * 2, warm = r() < 0.7;
    const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d > 300) continue;
    if (P.g[Math.floor(y / T) * P.C + Math.floor(x / T)] === 1) continue;
    const beam = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - m.a), Math.cos(Math.atan2(dy, dx) - m.a))) < 0.5;
    g.globalAlpha = (beam ? 0.95 : d < 95 ? 0.75 : 0.35) * (0.55 + Math.sin(time * 2 + ph) * 0.45) * lerp(1, 0.25, d / 300) * dim;
    g.fillStyle = clean ? '#cfcab8' : warm ? '#ffd891' : '#d3e58a'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
