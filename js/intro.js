// Das Intro: sechs gemalte Bilder mit je einem Satz. Gemalt wird in einem Bild von 780 Punkten Höhe, x = 0 ist die Mitte.
import { tr } from './lang.js';
import { rng } from './world.js';
import { TAU, clamp, lerp, blob, poly, canvas } from './paint.js';
import { play } from './audio.js';

const FLOOR = 780, ease = t => t * t * (3 - 2 * t);
const glow = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; };
const sky = (g, w, a, b, c) => { const q = g.createLinearGradient(0, 0, 0, FLOOR); q.addColorStop(0, a); q.addColorStop(0.55, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(-w, 0, w * 2, FLOOR); };
function rain(g, w, T, n, a = 0.2) {
  g.strokeStyle = `rgba(200,222,214,${a})`; g.lineWidth = 1.3; g.beginPath(); const r = rng(5);
  for (let i = 0; i < n; i++) { const v = 620 + r() * 420, y = (r() * 900 + T * v) % 900 - 60, x = (r() - 0.5) * w * 1.2 - y * 0.12; g.moveTo(x, y); g.lineTo(x - 3.5, y + 26); } g.stroke();
}
function water(g, w, y, T, a = '#1d4247', b = '#0b1c21') {
  const q = g.createLinearGradient(0, y, 0, FLOOR); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q;
  g.beginPath(); g.moveTo(-w, FLOOR); for (let x = -w; x <= w; x += 14) g.lineTo(x, y + Math.sin(x * 0.03 + T * 1.4) * 2.6 + Math.sin(x * 0.011 - T) * 3); g.lineTo(w, FLOOR); g.fill();
  const r = rng(9); g.fillStyle = 'rgba(170,205,190,.13)';
  for (let i = 0; i < 46; i++) { const d = r(), x = (r() - 0.5) * w * 1.1 + Math.sin(T * 0.6 + i) * 9, l = 12 + d * 46, k = y + 9 + d * d * (FLOOR - y); poly(g, [[x, k], [x + l, k - 1.4], [x + l * 0.8, k + 2.4]]); g.fill(); }
}
// Häuserzeile, Fenster unter Wasser gehen aus
function skyline(g, w, seed, base, hi, body, face, lit, level, T) {
  const r = rng(seed);
  for (let x = -Math.ceil(w / 120) * 60 - 60; x < w / 2 + 60;) {
    const b = 46 + r() * 52, h = hi * (0.45 + r() * 0.75), y = base - h, cut = r() * 18;
    g.fillStyle = body; poly(g, [[x, base + 200], [x, y + cut], [x + b, y], [x + b, base + 200]]); g.fill(); g.fillStyle = face; poly(g, [[x + b * 0.72, y + cut * 0.28], [x + b, y], [x + b, base + 200], [x + b * 0.72, base + 200]]); g.fill();
    if (r() < 0.4) { g.strokeStyle = body; g.lineWidth = 2; g.beginPath(); g.moveTo(x + b * 0.3, y + cut); g.lineTo(x + b * 0.3, y - 22); g.stroke(); }
    if (lit) for (let k = y + 24; k < base + 60; k += 21) for (let i = x + 9; i < x + b * 0.7 - 8; i += 15) { const on = r() < 0.36, f = r(); if (!on) { g.fillStyle = 'rgba(8,18,22,.5)'; g.fillRect(i, k, 8, 11); continue; } const left = clamp((level - k - 14) / 30 + f * 0.6, 0, 1) * (Math.sin(T * 9 + f * 40) > -0.93 ? 1 : 0.2); g.fillStyle = `rgba(255,205,120,${0.12 + 0.75 * left})`; g.fillRect(i, k, 8, 11); }
    x += b + r() * 12;
  }
}
// Figur von der Seite. h: Größe, c: Jacke, helm: gelber Helm wie im Spiel, arm: Winkel der Arme
function person(g, x, y, h, c, { helm = '', arm = 0.3, dir = 1, hood = '', lean = 0 } = {}) {
  g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100); g.rotate(lean);
  g.fillStyle = '#171f22'; poly(g, [[-12, 0], [-10, -42], [-1, -42], [-2, 0]]); g.fill(); poly(g, [[3, 0], [0, -42], [11, -42], [13, 0]]); g.fill();
  g.fillStyle = c; poly(g, [[-15, -36], [-13, -76], [-4, -82], [10, -80], [15, -72], [14, -36]]); g.fill(); g.fillStyle = 'rgba(8,16,18,.32)'; poly(g, [[-15, -36], [-13, -76], [-4, -80], [-3, -36]]); g.fill();
  g.save(); g.translate(5, -72); g.rotate(-arm); g.fillStyle = c; poly(g, [[-5, 0], [5, -2], [5, 32], [-3, 33]]); g.fill(); g.fillStyle = '#c99a72'; g.fillRect(-3, 31, 7, 7); g.restore();
  g.fillStyle = '#c99a72'; blob(g, 1, -91, 9.5, 10.5, 8, rng(3), 0.05); g.fill();
  if (hood) { g.fillStyle = hood; poly(g, [[-12, -80], [-11, -100], [0, -108], [9, -101], [4, -93], [2, -80]]); g.fill(); }
  if (helm) { g.fillStyle = helm; poly(g, [[-12, -95], [-9, -106], [2, -110], [12, -104], [14, -95]]); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [[-4, -104], [3, -108], [6, -99], [-2, -98]]); g.fill(); }
  else if (!hood) { g.fillStyle = '#2c201a'; poly(g, [[-10, -88], [-10, -101], [1, -105], [10, -99], [10, -95], [-2, -96]]); g.fill(); }
  g.restore();
}
// Untoter als Umriss mit glimmenden Augen. up: 0 liegt, 1 steht
function dead(g, x, y, h, up, T, seed) {
  const r = rng(seed); g.save(); g.translate(x, y); g.rotate((1 - up) * 1.45 + Math.sin(T * 1.3 + seed) * 0.035); g.scale(h / 100, h / 100);
  g.fillStyle = '#0c1417'; poly(g, [[-11, 0], [-10, -44], [-16, -78], [-5, -84], [9, -82], [15, -74], [9, -42], [12, 0], [4, 0], [0, -38], [-4, 0]]); g.fill();
  poly(g, [[12, -76], [27, -60 + r() * 14], [30, -34], [25, -34], [20, -55], [8, -66]]); g.fill(); poly(g, [[-14, -76], [-25, -52], [-22, -28], [-17, -28], [-17, -50], [-8, -66]]); g.fill();
  blob(g, 3, -93, 10, 11, 8, r, 0.15); g.fill(); g.fillStyle = '#7d4a22'; for (let k = 0; k < 5; k++) { blob(g, -7 + r() * 10, -100 + r() * 26, 3 + r() * 4, 2 + r() * 3, 7, r, 0.3); g.fill(); }
  const e = clamp(up * 3 - 1.6, 0, 1) * (Math.sin(T * 2 + seed) > -0.96 ? 1 : 0); g.fillStyle = `rgba(255,190,90,${e})`; g.fillRect(3, -96, 3, 2.6); g.fillRect(9, -96, 3, 2.6); g.restore();
}
// Das Funkgerät. on: Skala leuchtet
function radio(g, x, y, k, on, T, needle = 0.5) {
  g.save(); g.translate(x, y); g.scale(k, k);
  g.strokeStyle = '#98a39c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(56, -78); g.lineTo(84, -196); g.stroke(); g.fillStyle = '#d9653f'; g.fillRect(81, -201, 7, 7);
  g.fillStyle = 'rgba(4,10,12,.55)'; poly(g, [[-86, 6], [92, 6], [104, 16], [-74, 16]]); g.fill();
  g.fillStyle = '#39473f'; poly(g, [[-82, -76], [80, -80], [84, 6], [-80, 6]]); g.fill(); g.fillStyle = '#566a5b'; poly(g, [[-82, -76], [80, -80], [70, -64], [-74, -61]]); g.fill(); g.fillStyle = '#2a3530'; poly(g, [[80, -80], [84, 6], [70, -4], [70, -64]]); g.fill();
  g.fillStyle = '#18201d'; g.fillRect(-72, -54, 56, 50); g.fillStyle = '#4a5a50'; for (let i = 0; i < 6; i++) g.fillRect(-68, -49 + i * 8, 48, 2.6); // Lautsprecher
  g.fillStyle = on ? '#e9b65a' : '#23231d'; g.fillRect(-8, -54, 70, 24); g.fillStyle = on ? '#4a2f10' : '#4a4a40'; for (let i = 0; i < 12; i++) g.fillRect(-4 + i * 5.6, -48, 1.4, i % 3 ? 6 : 11);
  g.fillStyle = on ? '#a8321c' : '#5a2a1e'; g.fillRect(-5 + needle * 62, -54, 2.4, 24);
  g.fillStyle = on ? '#ffd98c' : '#3c4038'; g.font = '800 17px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('16', 53, -9);
  for (const [a, b] of [[2, -14], [28, -14]]) { g.fillStyle = '#10171a'; blob(g, a + 2, b + 2, 11, 11, 9, rng(1), 0); g.fill(); g.fillStyle = '#8f9a8c'; blob(g, a, b, 10, 10, 9, rng(1), 0); g.fill(); g.strokeStyle = '#26302c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(a, b); g.lineTo(a + Math.cos(needle * 5 + a) * 8, b + Math.sin(needle * 5 + a) * 8); g.stroke(); }
  g.fillStyle = 'rgba(140,72,34,.55)'; for (const [a, b, c] of [[-78, -2, 9], [60, -70, 7], [-30, -72, 6], [72, -20, 6]]) { blob(g, a, b, c, c * 0.6, 7, rng(a + 99), 0.4); g.fill(); }
  g.restore(); if (on) glow(g, x + 25 * k, y - 42 * k, 150 * k, '255,180,80', 0.34 + Math.sin(T * 11) * 0.03);
}
function crate(g, w, y) { // Kiste und Bretterboden, auf denen das Funkgerät steht
  g.fillStyle = '#1b1712'; g.fillRect(-w, y + 96, w * 2, 400); const r = rng(6); for (let k = 0; k < 9; k++) { g.fillStyle = ['#33281c', '#3b2e20', '#2d2319'][k % 3]; g.fillRect(-w, y + 98 + k * 30 + k * k, w * 2, 26 + k * 2); }
  g.fillStyle = '#5f452c'; g.fillRect(-128, y, 256, 104); for (let k = 0; k < 4; k++) { g.fillStyle = ['#7a5a38', '#6b4e30', '#74553a', '#64482c'][k]; g.fillRect(-126, y + 2 + k * 25.5, 252, 23); }
  g.fillStyle = '#4a3522'; g.fillRect(-126, y, 18, 104); g.fillRect(108, y, 18, 104); g.fillStyle = '#c2b48a'; for (const a of [-117, 117]) for (const b of [10, 92]) g.fillRect(a - 1.5, y + b, 3, 3); g.fillStyle = 'rgba(255,225,170,.18)'; g.fillRect(-128, y, 256, 3);
}

/* ---------- Bilder ---------- */
const ART = [
  function flut(g, w, t, T) {
    sky(g, w, '#16262d', '#38545a', '#5c6b62'); const level = lerp(640, 415, ease(t));
    skyline(g, w, 21, 470, 300, '#2b444a', '#263c42', 0, 0, T); skyline(g, w, 34, 560, 330, '#1a2d33', '#14242a', 1, level, T);
    g.save(); g.translate(-60 + T * 5, level + 3); g.rotate(Math.sin(T * 1.2) * 0.1); g.fillStyle = '#8f3a2a'; poly(g, [[-34, 4], [-30, -8], [-16, -10], [-8, -22], [14, -22], [22, -9], [34, -6], [35, 5]]); g.fill(); g.fillStyle = '#9fbab2'; poly(g, [[-6, -11], [-3, -19], [11, -19], [16, -10]]); g.fill(); glow(g, 36, -2, 40, '255,220,150', 0.5); g.restore();
    water(g, w, level + 4, T, '#285157'); rain(g, w, T, 130, 0.26);
    const f = (T % 4.6) - 3.9; if (f > 0 && f < 0.24) { g.fillStyle = `rgba(205,226,232,${0.35 * (1 - f / 0.24)})`; g.fillRect(-w, 0, w * 2, FLOOR); }
  },
  function boot(g, w, t, T) {
    sky(g, w, '#0f1c23', '#24393f', '#33484a'); skyline(g, w, 52, 455, 190, '#1b2d33', '#17272d', 0, 0, T); water(g, w, 452, T, '#24494f');
    const bx = lerp(34, w / 2 + 40, ease(clamp(t * 1.05, 0, 1)) * 0.62), by = 512 + Math.sin(T * 1.5) * 4;
    glow(g, bx - 6, by - 60, 150, '255,190,100', 0.42);
    // Leine, die ins Wasser fällt
    g.strokeStyle = '#c9b88a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-86, 440); g.quadraticCurveTo(-60, 505 + t * 30, lerp(bx - 62, -30, clamp(t * 2.4, 0, 1)), lerp(by, 530, clamp(t * 2.4, 0, 1))); g.stroke();
    g.save(); g.translate(bx, by); g.rotate(Math.sin(T * 1.5 + 0.5) * 0.035); person(g, -16, -6, 74, '#3f6a72', { dir: -1, arm: 0.5 }); person(g, 16, -6, 48, '#e0b540', { dir: -1, arm: lerp(0.4, 2.5, clamp(t * 3 - 0.6, 0, 1)) + Math.sin(T * 6) * 0.22 * clamp(t * 3 - 1, 0, 1), hood: '#e0b540' });
    g.fillStyle = '#7d2f22'; poly(g, [[-70, -14], [66, -14], [86, -24], [66, 16], [-58, 16]]); g.fill(); g.fillStyle = '#b3462f'; poly(g, [[-70, -14], [66, -14], [86, -24], [80, -8], [-66, -2]]); g.fill(); g.fillStyle = '#e8dcb4'; poly(g, [[-66, -2], [79, -7], [78, -3], [-65, 2]]); g.fill();
    g.fillStyle = '#2a2a24'; g.fillRect(-48, -46, 3, 34); g.fillStyle = '#ffe2a0'; g.fillRect(-52, -58, 11, 13); g.restore(); glow(g, bx - 46, by - 52, 54, '255,215,130', 0.7);
    g.fillStyle = '#10191c'; poly(g, [[-w, 452], [-52, 446], [-44, 470], [-58, 800], [-w, 800]]); g.fill(); g.fillStyle = '#2f3b3a'; poly(g, [[-w, 446], [-50, 440], [-44, 452], [-w, 460]]); g.fill(); g.fillStyle = '#1d2829'; for (let k = 0; k < 5; k++) g.fillRect(-w / 2 + 14 + k * 34, 500, 18, 28);
    g.fillStyle = 'rgba(150,190,180,.12)'; poly(g, [[-w, 540], [-55, 536], [-58, 542], [-w, 548]]); g.fill();
    person(g, -96, 443, 92, '#5b6a3f', { helm: '#e3bd55', arm: lerp(1.35, 0.35, clamp(t * 2 - 0.8, 0, 1)) }); rain(g, w, T, 110, 0.22);
  },
  function sporen(g, w, t, T) {
    sky(g, w, '#171d1c', '#33362c', '#4a4030'); skyline(g, w, 70, 430, 260, '#20292a', '#1b2324', 0, 0, T);
    g.fillStyle = '#1a2122'; poly(g, [[-150, 170], [150, 158], [150, 640], [-150, 640]]); g.fill(); g.fillStyle = '#131a1b'; poly(g, [[150, 158], [196, 182], [196, 640], [150, 640]]); g.fill();
    const r = rng(81); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -124 + i * 68, y = 196 + j * 82, d = (i === 1 && j === 1) || (i === 2 && j === 2) || (i === 0 && j === 3); g.fillStyle = d ? '#3a2c1a' : '#0d1416'; g.fillRect(x, y, 42, 54); if (d) { g.save(); g.beginPath(); g.rect(x, y, 42, 54); g.clip(); glow(g, x + 21, y + 40, 46, '230,140,50', 0.28); dead(g, x + 20, y + 66, 62, clamp(t * 1.8 - j * 0.12, 0.4, 1), T, 3 + i + j); g.restore(); } g.fillStyle = '#263031'; g.fillRect(x - 3, y + 54, 48, 5); }
    for (let k = 0; k < 64; k++) { const a = r(), b = r(), x = -150 + a * 300, y = 604 - b * b * 418, q = (3 + r() * 11) * (1.1 - b * 0.6) * clamp(t * 2.4 - b * 0.9 + 0.35, 0, 1); if (q < 0.6) continue; g.fillStyle = ['#5a3216', '#8a4d22', '#a8622c'][k % 3]; blob(g, x, y, q, q * 0.7, 8, rng(k + 2), 0.25); g.fill(); g.fillStyle = 'rgba(240,190,120,.3)'; blob(g, x - q * 0.25, y - q * 0.25, q * 0.4, q * 0.25, 6, rng(k), 0.2); g.fill(); }
    dead(g, -118, 616, 132, clamp(t * 1.7 - 0.25, 0, 1), T, 11); dead(g, 96, 628, 150, clamp(t * 1.7 - 0.5, 0, 1), T, 12); water(g, w, 586, T, '#2a3a35', '#0d1716'); dead(g, 10, 668, 176, clamp(t * 1.6 - 0.55, 0, 1), T, 14);
    const s = rng(90); for (let k = 0; k < 90; k++) { const v = 10 + s() * 26, y = 760 - (s() * 760 + T * v) % 760, x = (s() - 0.5) * w * 1.1 + Math.sin(T * 0.7 + k) * 16, a = 0.25 + s() * 0.5; g.fillStyle = `rgba(255,${170 + k % 40},90,${a * clamp(t * 4, 0, 1)})`; const q = 1 + s() * 2.2; g.fillRect(x, y, q, q); }
    glow(g, 0, 470, 330, '210,110,30', 0.16);
  },
  function still(g, w, t, T) {
    const days = t * 6.5, light = 0.5 + 0.5 * Math.sin(days * TAU - 1.2), n = Math.min(43, Math.floor(clamp((t - 0.05) / 0.78, 0, 1) * 43.99));
    sky(g, w, '#191713', '#28231b', '#1b1712'); const r = rng(40); for (let k = -Math.ceil(w / 92); k < w / 92 + 1; k++) { g.fillStyle = ['#2e261c', '#352b20', '#292219'][Math.abs(k) % 3]; g.fillRect(k * 46, 0, 43, 640); g.fillStyle = 'rgba(0,0,0,.2)'; blob(g, k * 46 + 20, 60 + r() * 480, 5, 9, 8, r, 0.2); g.fill(); }
    const lx = lerp(-240, 240, days % 1); g.fillStyle = `rgba(255,214,140,${0.16 * light})`; poly(g, [[lx - 40, 0], [lx + 60, 0], [lx + 190, 640], [lx + 20, 640]]); g.fill();
    g.strokeStyle = '#d9cda6'; g.lineWidth = 3.4; g.lineCap = 'round'; const q = rng(8); // Strichliste, je fünf Tage
    for (let k = 0; k < n; k++) { const f = Math.floor(k / 5), x = -132 + (f % 4) * 70, y = 172 + Math.floor(f / 4) * 78 + (f > 7 ? 0 : 0), i = k % 5, j = (q() - 0.5) * 5; g.beginPath(); if (i < 4) { g.moveTo(x + i * 12 + j * 0.5, y); g.lineTo(x + i * 12 + j, y + 44); } else { g.moveTo(x - 8, y + 34 + j); g.lineTo(x + 46, y + 9 - j); } g.stroke(); }
    crate(g, w, 556); radio(g, 0, 550, 0.86, false, T, 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(days * 2.2)));
    g.fillStyle = `rgba(8,14,26,${0.62 * (1 - light)})`; g.fillRect(-w, 0, w * 2, FLOOR);
  },
  function stimme(g, w, t, T) {
    sky(g, w, '#0a1118', '#101b22', '#0d1210'); const r = rng(44); g.fillStyle = 'rgba(200,215,225,.5)'; for (let k = 0; k < 40; k++) g.fillRect((r() - 0.5) * w, r() * 260, 1.4, 1.4);
    skyline(g, w, 63, 440, 130, '#0c161b', '#0a1318', 0, 0, T); water(g, w, 440, T, '#132a31', '#0a1418'); crate(g, w, 520);
    const on = clamp(t * 5, 0, 1); radio(g, 6, 514, 1.18, on > 0.4 || (T * 12 | 0) % 2 > 0, T, 0.62 + Math.sin(T * 7) * 0.012 * on);
    g.lineWidth = 2; for (let k = 0; k < 4; k++) { const q = ((T * 0.42 + k / 4) % 1), a = (1 - q) * 0.4 * on; g.strokeStyle = `rgba(255,205,130,${a})`; g.beginPath(); for (let i = -20; i <= 20; i++) { const f = -Math.PI / 2 + i / 20 * 0.85, d = 40 + q * 250 + Math.sin(i * 0.9 + T * 9) * 3.5 * on; g.lineTo(104 + Math.cos(f) * d, 284 + Math.sin(f) * d * 0.8); } g.stroke(); }
    person(g, -w / 2 > -230 ? -140 : -190, 640, 176, '#4d5b37', { helm: '#e3bd55', arm: 0.95, lean: 0.1 }); g.fillStyle = 'rgba(8,14,20,.28)'; g.fillRect(-w, 0, w * 2, FLOOR); glow(g, 34, 464, 210, '255,180,80', 0.2 * on);
  },
  function aus(g, w, t, T) {
    const f = clamp(1 - t * 3.4, 0, 1), show = clamp((t - 0.36) * 3, 0, 1); sky(g, w, '#070c10', '#0b1317', '#070b0c'); g.save(); g.globalAlpha = 1 - show; crate(g, w, 520); radio(g, 6, 514, 1.18, f > 0.5 && Math.random() > 0.4, T, 0.62);
    if (f > 0) { const r = Math.random; for (let k = 0; k < 16; k++) { const a = r() * TAU, d = r() * 80; g.fillStyle = ['#fff3cf', '#ffc55a', '#ff7d3a'][k % 3]; g.fillRect(30 + Math.cos(a) * d, 462 + Math.sin(a) * d, 2.6, 2.6); } glow(g, 30, 462, 190 * f, '255,210,140', 0.7 * r()); }
    for (let k = 0; k < 12; k++) { const q = (T * 0.22 + k / 12) % 1; g.fillStyle = `rgba(120,130,128,${0.2 * (1 - q) * clamp(t * 6, 0, 1)})`; blob(g, 20 + Math.sin(k * 3 + T) * 18 * q, 452 - q * 210, 10 + q * 34, 9 + q * 28, 9, rng(k), 0.25); g.fill(); } g.restore();
    if (show) { g.save(); g.globalAlpha = show; water(g, w, 430, T, '#17363c', '#081215'); g.textAlign = 'center'; g.font = `800 ${Math.min(76, w * 0.165)}px Alegreya,Georgia,serif`; g.fillStyle = '#f1e6c2'; g.fillText('Totwasser', 0, 424);
      g.beginPath(); g.rect(-w, 432, w * 2, 90); g.clip(); g.scale(1, -0.7); g.globalAlpha = show * 0.2; for (let k = 0; k < 3; k++) g.fillText('Totwasser', Math.sin(T * 1.6 + k) * 2, -640 + k * 3); g.restore(); }
  },
];
export const SCENES = [
  { text: 'Sie sagten, das Wasser geht zurück. Es stieg elf Tage lang.', sec: 6, sound: ['flut'] },
  { text: 'Im letzten Boot waren noch zwei Plätze. Du hast Kim und Mila hineingesetzt und die Leine gelöst.', sec: 8, sound: ['welle'] },
  { text: 'Dann kamen die Sporen. Und mit ihnen die, die nicht mehr aufwachten.', sec: 7, sound: ['moan'] },
  { text: 'Dreiundvierzig Tage lang war der Funk still.', sec: 6, sound: ['rauschen'] },
  { text: 'Gestern Abend um acht sagte eine Kinderstimme auf Kanal 16: „Hörst du mich? Hier ist das Licht noch an.“', sec: 9, sound: ['funk'] },
  { text: 'Dann brannte das Funkgerät durch. Aber Mila lebt. Bring sie nach Hause.', sec: 7.5, sound: ['kurz'] },
];

let i = -1, t = 0, T = 0, fade = 0, end = null, old = null;
const $ = id => document.getElementById(id), cv = $('film'), g = cv.getContext('2d');
export const playing = () => i >= 0;
export function start(done) { end = done; i = -1; T = 0; old = null; set(0); }
function set(n) {
  if (i >= 0) { old = canvas(cv.width, cv.height); old.getContext('2d').drawImage(cv, 0, 0); } // weiches Überblenden
  i = n; t = 0; fade = 0; const s = SCENES[n], p = $('filmtext'); p.textContent = tr(s.text); p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); for (const k of s.sound) play(k, { v: 0.9 });
}
export function next() { if (i < 0 || t < 0.35) return; if (i + 1 < SCENES.length) set(i + 1); else stop(); }
export function stop() { if (i < 0) return; i = -1; old = null; const f = end; end = null; f?.(); }
export function draw(dt) {
  if (i < 0) return; const s = SCENES[i]; t += dt; T += dt; fade = Math.min(1, fade + dt / 0.7);
  const d = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const w = Math.max(390, W / H * FLOOR), k = W * d / w, h = H * d / k, z = 1 + 0.05 * Math.min(1, t / s.sec); // sehr schmale Bildschirme zeigen oben und unten mehr
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#060a0c'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(k * z, 0, 0, k * z, cv.width / 2, (h - FLOOR) / 2 * k - 390 * k * (z - 1)); g.lineCap = 'butt'; ART[i](g, w * 1.05, Math.min(1, t / s.sec), T);
  g.setTransform(1, 0, 0, 1, 0, 0); const q = g.createLinearGradient(0, 0, 0, cv.height); q.addColorStop(0, 'rgba(6,10,12,.6)'); q.addColorStop(0.2, 'rgba(6,10,12,0)'); q.addColorStop(0.66, 'rgba(6,10,12,0)'); q.addColorStop(0.86, 'rgba(6,10,12,.86)'); g.fillStyle = q; g.fillRect(0, 0, cv.width, cv.height);
  if (old && fade < 1) { g.globalAlpha = 1 - ease(fade); g.drawImage(old, 0, 0, cv.width, cv.height); g.globalAlpha = 1; }
  if (t >= s.sec) next();
}
