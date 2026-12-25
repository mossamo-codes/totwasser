// Wetter im Bild: Regen, Sonne auf dem Wasser und Nebel. R ist der Renderer, dk die Dunkelheit der Nacht
import { TAU, mix, clamp } from './paint.js';

export function rain(R, k, dk, T, cx, cy, vw, vh) {
  if (k < 0.02) return; const { g, w, h } = R, n = Math.round(110 * k);
  g.strokeStyle = `rgba(190,212,208,${0.2 + 0.08 * dk})`; g.lineWidth = 1.1; g.beginPath();
  for (let i = 0; i < n; i++) { const v = 640 + (i % 5) * 70, x = (i * 97.3 + T * 110) % (w + 60) - 30, y = (i * 61.7 + T * v) % (h + 60) - 30, l = 15 + i % 4 * 4; g.moveTo(x, y); g.lineTo(x + l * 0.17, y + l); }
  g.stroke();
}
// Tropfen schlagen auf dem Wasser auf
export function drops(R, k, T, cx, cy, vw, vh) {
  if (k < 0.02) return; const g = R.g; g.strokeStyle = '#cfe0d4'; g.lineWidth = 1;
  for (let i = 0; i < 46 * k; i++) { const f = (T * 1.6 + i * 0.37) % 1, s = Math.floor(T * 1.6 + i * 0.37), x = cx - vw + ((i * 173.7 + s * 91.3) % 1000) / 1000 * vw * 2, y = cy - vh + ((i * 311.3 + s * 57.9) % 1000) / 1000 * vh * 2; g.globalAlpha = (1 - f) * 0.4 * k; g.beginPath(); g.ellipse(x, y, 2 + f * 8, 1.4 + f * 5.5, 0, 0, TAU); g.stroke(); }
  g.globalAlpha = 1;
}
// Sonne glitzert auf den Wellen
export function glitter(R, k, T, cx, cy, vw, vh) {
  if (k < 0.05) return; const g = R.g, n = 210; g.fillStyle = '#fff1c4';
  for (let X = Math.floor((cx - vw) / n) * n; X < cx + vw; X += n) for (let Y = Math.floor((cy - vh) / n) * n; Y < cy + vh; Y += n) for (let i = 0; i < 4; i++) {
    const s = Math.abs(Math.sin(X * 12.9 + Y * 78.2 + i * 37.7) * 4375.5) % 1, t = Math.abs(Math.sin(X * 39.3 + Y * 11.1 + i * 17.3) * 2375.7) % 1, a = Math.sin(T * (1.1 + s) + t * 40); if (a < 0.72) continue;
    const l = 5 + s * 9; g.globalAlpha = (a - 0.72) * 2.4 * k; g.fillRect(X + s * n - l / 2, Y + t * n, l, 1.4); g.fillRect(X + s * n - l / 4, Y + t * n + 3, l / 2, 1);
  }
  g.globalAlpha = 1;
}
export function sunlight(R, k, t) { // warmes Licht, das mit der Tageszeit wandert
  if (k < 0.02) return; const { g, w, h } = R, x = w * (0.05 + clamp(t, 0, 1) * 0.9), q = g.createRadialGradient(x, -h * 0.12, 0, x, -h * 0.12, Math.hypot(w, h) * 1.05);
  q.addColorStop(0, `rgba(255,222,140,${0.34 * k})`); q.addColorStop(0.5, `rgba(250,206,120,${0.13 * k})`); q.addColorStop(1, 'rgba(250,206,120,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
// Nebel nimmt die Sicht: rund ums Boot bleibt es klar, dahinter wird alles grau. Nachts ist er dünner
export function fogBank(R, S, k, dk, z, cx, cy, T) {
  if (k < 0.01) return; const { g, w, h } = R, f = k * (1 - dk * 0.35), c = mix([164, 178, 172], [44, 60, 66], dk).slice(4, -1), x = (S.boat.x - cx) * z + w / 2, y = (S.boat.y - cy) * z + h / 2, r = (215 + Math.sin(T * 0.4) * 14) * z;
  const q = g.createRadialGradient(x, y, r * 0.32, x, y, r * 2.1); q.addColorStop(0, `rgba(${c},${0.05 * f})`); q.addColorStop(0.42, `rgba(${c},${0.5 * f})`); q.addColorStop(0.75, `rgba(${c},${0.86 * f})`); q.addColorStop(1, `rgba(${c},${0.95 * f})`); g.fillStyle = q; g.fillRect(0, 0, w, h);
}
// Schwaden ziehen übers Wasser und hängen an den Häusern
export function swathes(R, k, vis, T, cx, cy, vw, vh) {
  const g = R.g; if (k <= 0) return;
  for (let i = 0; i < 6; i++) { const n = 760, x = ((i * 331 + T * (9 + i % 3 * 5)) % (vw * 2 + n * 2)) - vw - n, y = ((i * 263) % (vh * 2 + 240)) - vh - 140; g.globalAlpha = Math.min(1, k * 1.2); g.drawImage(R.mist, cx + x, cy + y, n, n * 0.5); }
  for (const b of vis) { const r = b.seed % 9; for (let i = 0; i < 4; i++) { const a = T * 0.11 * (i % 2 ? 1 : -1) + i * 1.6 + r, s = 150 + i * 34, x = b.x + b.w / 2 + Math.cos(a) * (b.w / 2 + 6), y = b.y + b.h / 2 + Math.sin(a) * (b.h / 2 + 6); g.globalAlpha = Math.min(1, k * 1.5) * (0.75 + Math.sin(T * 0.6 + i + r) * 0.25); g.drawImage(R.mist, x - s / 2, y - s / 4, s, s / 2); }
    if (b.door) for (let i = 0; i < 3; i++) { const f = (T * 0.09 + i / 3 + r * 0.1) % 1, s = 60 + f * 90; g.globalAlpha = k * Math.sin(f * Math.PI) * 1.3; g.drawImage(R.mist, b.door.x + Math.cos(i * 2 + r) * f * 46 - s / 2, b.door.y + Math.sin(i * 2 + r) * f * 34 - s / 4, s, s / 2); } }
  g.globalAlpha = 1;
}
