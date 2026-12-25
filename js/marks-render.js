// Zeichnet Signalbojen und Rauchsäulen. R ist der Renderer.
import { signals, smokes, QUARTERS } from './marks.js';
import { TAU, clamp, canvas, blob, poly } from './paint.js';

const none = () => 0;
export function signalBuoys(R, see, T) {
  const g = R.g;
  for (const q of signals()) {
    if (!see(q.x, q.y, 60)) continue; const c = QUARTERS[q.q][1], s = Math.sin(T * 1.4 + q.x) * 2, tilt = Math.sin(T * 1.1 + q.y) * 0.08;
    g.fillStyle = 'rgba(8,24,28,.42)'; blob(g, q.x + 7, q.y + 9, 19, 14, 11, none, 0); g.fill();
    g.strokeStyle = 'rgba(213,226,207,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, 18 + Math.sin(T * 1.5 + q.x) * 2, 0, TAU); g.stroke();
    g.save(); g.translate(q.x + Math.cos(q.a) * 14, q.y + Math.sin(q.a) * 14 + s);
    g.rotate(q.a); g.scale(1.15, 1.15); g.fillStyle = 'rgba(8,16,18,.45)'; poly(g, [[10, -4], [30, -4], [30, -9], [43, 3], [30, 14], [30, 9], [10, 9]]); g.fill(); // Pfeil heim
    g.fillStyle = '#efe6c4'; poly(g, [[9, -5], [28, -5], [28, -11], [41, 0], [28, 11], [28, 5], [9, 5]]); g.fill(); g.fillStyle = c; poly(g, [[12, -2.4], [30, -2.4], [30, -5.6], [36.5, 0], [30, 5.6], [30, 2.4], [12, 2.4]]); g.fill();
    g.restore();
    g.save(); g.translate(q.x, q.y + s); g.rotate(tilt); g.scale(1.15, 1.15);
    g.fillStyle = '#23292b'; blob(g, 0, 0, 15, 14, 10, none, 0); g.fill(); g.fillStyle = c; blob(g, 0, 0, 13, 12, 10, none, 0); g.fill(); g.fillStyle = '#efe6c4'; g.fillRect(-13, -3, 26, 6);
    g.fillStyle = 'rgba(255,255,255,.28)'; poly(g, [[-11, -4], [-5, -11], [5, -11], [1, -4]]); g.fill();
    g.strokeStyle = '#23292b'; g.lineWidth = 3; for (const x of [-7, 7]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(0, -34); g.stroke(); } // Gestell mit Licht
    g.restore();
    g.save(); g.translate(q.x + tilt * 80, q.y - 40 + s); g.fillStyle = '#23292b'; blob(g, 0, 0, 6, 6, 8, none, 0); g.fill(); g.fillStyle = '#fff3cf'; blob(g, 0, 0, 3.6, 3.6, 8, none, 0); g.fill();
    g.restore();
  }
}
const RGB = ['255,214,120', '150,240,160', '255,120,84', '150,214,255'];
export function signalLights(R, see, T, k) { // blinken nacheinander, auch durch den Nebel
  for (const q of signals()) if (see(q.x, q.y, 130)) { const f = (T * 0.55 + (q.x + q.y) * 0.0013) % 1, on = f < 0.16 ? 1 : f < 0.3 ? 1 - (f - 0.16) / 0.14 : 0; if (on > 0) R.glow(q.x, q.y - 40, 64 + 46 * k, RGB[q.q], (0.3 + 0.5 * k) * on); }
}

const TONE = { weiss: ['236,240,230', 0.5], orange: ['240,150,74', 0.55], blau: ['132,184,232', 0.6], rot: ['222,70,48', 0.6], schwarz: ['22,24,26', 0.72] };
const puffs = {};
function puff(c) {
  if (puffs[c]) return puffs[c]; const q = canvas(96, 96), g = q.getContext('2d'), [rgb, a] = TONE[c];
  for (const [x, y, r] of [[48, 48, 44], [36, 40, 26], [60, 56, 28]]) { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${rgb},${a * 0.6})`); f.addColorStop(0.6, `rgba(${rgb},${a * 0.32})`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, 96, 96); }
  return puffs[c] = q;
}
function column(g, c, x, y, h, w, T, alpha) { // steigt auf, wird breiter und treibt mit dem Wind ab
  const n = 11, img = puff(c);
  for (let i = 0; i < n; i++) { const f = (T * 0.075 + i / n) % 1, s = w * (0.45 + f * 1.5), X = x + f * f * h * 0.55 + Math.sin(T * 0.7 + f * 7 + i) * 5 * f, Y = y - f * h; g.globalAlpha = alpha * Math.min(1, f * 7) * (1 - f) ** 0.8; g.drawImage(img, X - s / 2, Y - s / 2, s, s); }
  g.globalAlpha = 1;
}
export function smoke(R, S, see, T) { for (const q of smokes(S)) if (see(q.x + 60, q.y - 120, 240)) column(R.g, q.c, q.x, q.y, 290, 56, T, 1); }
// Was außerhalb des Bildes raucht, sieht man als Fahne am Rand, je weiter weg desto blasser
export function farSmoke(R, S, T) {
  const { g, w, h } = R, m = 34, top = w < 600 ? 250 : 120, bot = h > 520 ? 215 : 90;
  for (const q of smokes(S)) {
    const [x, y] = R.toScreen(q.x, q.y), d = Math.hypot(q.x - S.boat.x, q.y - S.boat.y); if (d > 1700 || x > -20 && x < w + 20 && y > -20 && y < h + 120) continue;
    const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy, k = Math.min((w / 2 - m) / Math.abs(dx || 1e-3), Math.max(40, dy > 0 ? h / 2 - bot : h / 2 - top) / Math.abs(dy || 1e-3));
    g.setTransform(R.d, 0, 0, R.d, 0, 0); column(g, q.c, cx + dx * k, cy + dy * k + 26, 92, 26, T, clamp(1.25 - d / 1700, 0.25, 0.95));
  }
}
