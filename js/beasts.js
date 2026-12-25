// Was nur in den besonderen Häusern lebt: mutierte Tiere aus dem Aquarium und die Endgegner von Wache und Schule
import { TAU, blob, poly } from './paint.js';
import { part, put, solid, line, curve, arm, claw, shadow, boot, cap, head } from './figures.js';

const ROT = [['#a8482f', '#e08a5a'], ['#8a5a3a', '#c99a66'], ['#9a3f4a', '#d8808a']];
const shell = (v, big) => part(['schale', v, big].join(), 60, 60, (g, r) => { // Panzer mit Seepocken, Stacheln und einem Riss, in dem Pilze wachsen
  const [c, h] = ROT[v]; solid(g, r, () => { g.beginPath(); g.moveTo(11, 0); g.bezierCurveTo(11, -12, 2, -19, -7, -17); g.bezierCurveTo(-15, -13, -16, -6, -15, 0); g.bezierCurveTo(-16, 6, -15, 13, -7, 17); g.bezierCurveTo(2, 19, 11, 12, 11, 0); }, c, { R: 19, grain: 60, hi: 'rgba(255,226,190,.55)', spots: [[h, 14, 2.2], ['#5a2418', 9, 2]] });
  for (let k = 0; k < 9; k++) { const a = Math.PI * 0.55 + k / 8 * Math.PI * 0.9, x = -3 + Math.cos(a) * 13, y = Math.sin(a) * 17; poly(g, [[x - 1.6, y - 1.6], [x + 1.6, y + 1.6], [x + Math.cos(a) * 6, y + Math.sin(a) * 6]]); g.fillStyle = h; g.fill(); }
  for (let k = 0; k < 4; k++) curve(g, 'rgba(60,20,14,.6)', 0.9, [-12 + k * 5, -11 + k], [-7 + k * 5, 0], [-12 + k * 5, 11 - k]);
  for (let k = 0; k < 8; k++) { const x = -10 + r() * 14, y = (r() - 0.5) * 22; g.fillStyle = '#d9d3bd'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); g.fillStyle = '#4a3a30'; g.beginPath(); g.arc(x, y, 0.7, 0, TAU); g.fill(); }
  line(g, '#2a0d0a', 1.6, [[-9, -9], [-5, -6], [-6, -2], [-1, 1]]); line(g, '#9fe04a', 0.6, [[-9, -9], [-5, -6], [-6, -2], [-1, 1]]); for (let k = 0; k < (big ? 11 : 5); k++) cap(g, r, -9 + r() * 9, (r() - 0.7) * 13, 1.6 + r() * 2.4);
});
const pincer = (v, s) => part(['schere', v, s].join(), 40, 34, (g, r) => { const [c, h] = ROT[v];
  solid(g, r, () => { g.beginPath(); g.moveTo(-9, -5); g.bezierCurveTo(-3, -10, 6, -11, 16, -5); g.quadraticCurveTo(8, -5, 4, -1); g.lineTo(3, 2); g.quadraticCurveTo(9, 2, 15, 6); g.bezierCurveTo(6, 11, -4, 9, -9, 5); g.closePath(); }, c, { R: 13, grain: 24, hi: 'rgba(255,226,190,.6)', spots: [[h, 6, 1.8]] }); for (let k = 0; k < 4; k++) { g.fillStyle = '#f0e2c4'; poly(g, [[5 + k * 2.4, -4.4], [7 + k * 2.4, -4.4], [6 + k * 2.4, -2.4]]); g.fill(); }
});
function crab(g, q, T) {
  const big = q.kind === 'panzer', v = big ? 0 : (q.id | 0) % 3, f = q.awake ? 9 : 1.4, up = q.wind > 0, run = q.dash > 0; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(big ? 2.3 : 1.12, big ? 2.3 : 1.12); shadow(g, 20, 21, 3, 4);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const w = Math.sin(T * f * (run ? 2 : 1) + k * 1.7 + (s > 0 ? 1.5 : 0)) * 2.6, x = -8 + k * 5; for (const [c, l] of [['rgba(6,10,12,.85)', 4.6], [ROT[v][0], 3], [ROT[v][1], 1]]) line(g, c, l, [[x, s * 12], [x - 1 + w * 0.4, s * 20], [x - 5 + w + k * 1.6, s * 27]]); }
  for (const s of [-1, 1]) { const open = up ? 0.5 : Math.sin(T * 2 + s) * 0.08, hx = up ? 15 : 20, hy = s * (up ? 21 : 15); for (const [c, l] of [['rgba(6,10,12,.85)', 7], [ROT[v][0], 5], [ROT[v][1], 1.6]]) line(g, c, l, [[5, s * 12], [11, s * 20], [hx, hy]]); g.save(); g.translate(hx + 5, hy - s * 1.5); g.scale(1, s); g.rotate(-0.3 - open); put(g, pincer(v, s), 0, 0, 0, big ? 1 : 0.86); g.restore(); }
  put(g, shell(v, big), 0, 0, 0, 1 + Math.sin(T * 2.2) * 0.012); for (const s of [-1, 1]) { line(g, '#3a1a12', 2.4, [[8, s * 4], [14, s * 5.4]]); g.fillStyle = '#e9ff9a'; g.beginPath(); g.arc(14.6, s * 5.6, 1.9, 0, TAU); g.fill(); g.fillStyle = '#141a10'; g.beginPath(); g.arc(15, s * 5.6, 0.8, 0, TAU); g.fill(); }
  g.restore();
}
const bell = () => part('qualle', 60, 60, (g, r) => { const q = g.createRadialGradient(-3, -4, 2, 0, 0, 19); q.addColorStop(0, 'rgba(236,252,255,.95)'); q.addColorStop(0.4, 'rgba(134,214,232,.75)'); q.addColorStop(0.85, 'rgba(92,96,190,.7)'); q.addColorStop(1, 'rgba(60,40,120,.85)');
  blob(g, 0, 0, 18, 18, 20, r, 0.05); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; curve(g, 'rgba(226,240,255,.34)', 0.7, [Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a + 0.2) * 11, Math.sin(a + 0.2) * 11], [Math.cos(a) * 18, Math.sin(a) * 18]); } g.restore();
  for (const [x, y] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { g.strokeStyle = '#ff9ad0'; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-6, -9, 5, 2, -0.6, 0, TAU); g.fill();
});
function jelly(g, q, T) {
  const f = Math.sin(T * (q.awake ? 3.4 : 1.4) + (q.ph ?? 0)), up = q.wind > 0, s = 1.05 + f * 0.09 + (up ? 0.16 : 0); g.save(); g.translate(q.x, q.y); g.fillStyle = 'rgba(4,9,11,.34)'; g.beginPath(); g.ellipse(6, 13, 20, 15, 0, 0, TAU); g.fill(); g.translate(0, -3 + f * 2); g.lineCap = 'round';
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.2, l = 25 + Math.sin(T * 2.2 + k * 1.9) * 5 + (up ? 10 : 0), w = Math.sin(T * 3 + k) * 7; curve(g, k % 3 ? 'rgba(150,200,240,.6)' : 'rgba(255,150,210,.7)', k % 3 ? 1.6 : 2.8, [Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 21 - Math.sin(a) * w, Math.sin(a) * 21 + Math.cos(a) * w], [Math.cos(a) * l + Math.sin(a) * w * 0.6, Math.sin(a) * l - Math.cos(a) * w * 0.6]); }
  put(g, bell(), 0, 0, T * 0.1, s); if (up) for (let k = 0; k < 6; k++) { const a = Math.random() * TAU; let x = Math.cos(a) * 12, y = Math.sin(a) * 12; g.strokeStyle = '#e4fbff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 4; n++) { x += Math.cos(a) * 10 + (Math.random() - 0.5) * 12; y += Math.sin(a) * 10 + (Math.random() - 0.5) * 12; g.lineTo(x, y); } g.stroke(); }
  g.restore();
}
const newt = () => part('molch', 44, 34, (g, r) => { // Schädel mit Kiemenästen und viel zu vielen Zähnen
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = Math.PI + s * (0.9 + k * 0.42), x = -6 + Math.cos(a) * 12, y = s * 6 + Math.sin(a) * 9; curve(g, '#7a1f3a', 3, [-5, s * 6], [-8, s * (9 + k * 2)], [x, y]); curve(g, '#ff7a9c', 1.4, [-5, s * 6], [-8, s * (9 + k * 2)], [x, y]); for (let n = 0; n < 4; n++) line(g, '#ff9ab4', 0.7, [[-7 + (x + 7) * n / 4, s * 8 + (y - s * 8) * n / 4], [-9 + (x + 7) * n / 4, s * 11 + (y - s * 8) * n / 4]]); }
  solid(g, r, () => { g.beginPath(); g.moveTo(16, 0); g.bezierCurveTo(15, -7, 5, -11, -5, -8); g.bezierCurveTo(-11, -5, -11, 5, -5, 8); g.bezierCurveTo(5, 11, 15, 7, 16, 0); }, '#c9b9b0', { R: 14, grain: 30, hi: 'rgba(255,240,240,.6)', spots: [['#8a5a6a', 8, 2], ['#6f8a4a', 5, 1.8]] });
  line(g, '#4a0f18', 2, [[14, -5], [16.6, 0], [14, 5]]); for (let k = -4; k < 5; k++) { g.fillStyle = '#fff4dc'; poly(g, [[14.4 - Math.abs(k) * 0.5, k * 1.4 - 0.6], [14.4 - Math.abs(k) * 0.5, k * 1.4 + 0.6], [18 - Math.abs(k) * 0.6, k * 1.4]]); g.fill(); }
});
function salamander(g, q, T) {
  const f = q.awake ? (q.dash > 0 ? 18 : 9) : 1.6, at = k => Math.sin(T * f - k * 0.75) * (1.4 + k * 0.95); g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1.12, 1.12); shadow(g, 19, 10, -5, 6);
  for (const [x, k] of [[3, 1], [-13, 4]]) for (const s of [-1, 1]) { const w = Math.sin(T * f + k + (s > 0 ? Math.PI : 0)) * 5, h = [x + 4 + w, at(k) + s * 15]; arm(g, [x, at(k) + s * 5], [x - 2 + w * 0.5, at(k) + s * 11], h, 3.8, ['#a8968e', '#e0d2ca'], ['#a8968e', '#e0d2ca']); claw(g, h, s * 0.3, 0.8, ['#a8968e', '#e0d2ca'], 0.5); }
  const spine = Array.from({ length: 12 }, (_, k) => [6 - k * 4, at(k)]); for (const [c, e] of [['rgba(6,10,12,.85)', 1.6], ['#a8968e', 0], ['#d8c8c0', -5]]) spine.forEach((p, k) => { const w = Math.max(0.6, 8.6 - k * 0.72 + e); g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1] - (e < 0 ? 1 : 0), w, 0, TAU); g.fill(); });
  g.fillStyle = 'rgba(200,70,110,.75)'; g.beginPath(); spine.slice(2).forEach(([x, y], k) => g.lineTo(x, y - 2.4 - Math.sin(k * 1.3) * 1.4)); spine.slice(2).reverse().forEach(([x, y]) => g.lineTo(x, y + 0.6)); g.closePath(); g.fill(); // Rückenkamm
  for (const k of [3, 5, 7]) { g.fillStyle = '#c4f06a'; g.beginPath(); g.arc(spine[k][0], spine[k][1] + (k % 2 ? 3 : -3), 1.4, 0, TAU); g.fill(); } put(g, newt(), 12 + (q.wind > 0 ? -3 : 0), at(0), Math.sin(T * f) * 0.06); g.restore();
}

/* ---------- Endgegner ---------- */
const vest = police => part('uniform' + police, 50, 60, (g, r) => { const c = police ? '#1f2c3d' : '#5b4632', C = police ? '#141c28' : '#3a2c20';
  solid(g, r, () => { g.beginPath(); g.moveTo(-11, -12); g.bezierCurveTo(-6, -20, 4, -19, 8, -13); g.bezierCurveTo(12, -5, 12, 5, 8, 13); g.bezierCurveTo(4, 19, -6, 20, -11, 12); g.bezierCurveTo(-14, 4, -14, -4, -11, -12); }, c, { R: 20, grain: 50, spots: [['#5a1914', 6, 3], [C, 9, 2.6]] });
  if (police) { for (const s of [-1, 1]) solid(g, r, () => { g.beginPath(); g.ellipse(-1, s * 15.5, 7.6, 5, 0, 0, TAU); }, '#0f151d', { R: 8, y: s * 14, hi: 'rgba(200,220,240,.5)', grain: 8 }); g.save(); g.translate(-6.4, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#e4ebef'; g.font = '800 5.6px sans-serif'; g.textAlign = 'center'; g.fillText('POLIZEI', 0, 2); g.restore(); }
  else { for (const s of [-1, 1]) { line(g, '#a88a5e', 0.8, [[-10, s * 8], [6, s * 9]]); line(g, '#a88a5e', 0.8, [[-11, s * 3], [2, s * 3.4]]); } poly(g, [[8, -3.4], [1, 0], [8, 3.4]]); g.fillStyle = '#e8e2cf'; g.fill(); line(g, '#8a1f24', 2.2, [[3, 0], [10, 0]]); }
  for (let k = 0; k < 7; k++) cap(g, r, -10 + r() * 9, (r() - 0.5) * 26, 1.8 + r() * 2.4);
});
const riot = () => part('einsatzhelm', 34, 34, (g, r) => { solid(g, r, () => { g.beginPath(); g.ellipse(-0.5, 0, 10.6, 9.8, 0, 0, TAU); }, '#18212d', { R: 11, x: -3, y: -3, hi: 'rgba(210,228,245,.7)', grain: 12 }); line(g, '#e4ebef', 1.4, [[-9, 0], [3, 0]]);
  g.fillStyle = 'rgba(150,200,215,.55)'; g.beginPath(); g.moveTo(4, -8.4); g.quadraticCurveTo(13, 0, 4, 8.4); g.quadraticCurveTo(7.4, 0, 4, -8.4); g.fill(); line(g, 'rgba(255,255,255,.7)', 0.8, [[6.4, -6], [9, -1.6]]); line(g, '#0a0f14', 0.7, [[8.4, 1], [6.4, 4], [8, 6]]); });
const shield = () => part('schild', 26, 62, (g, r) => { solid(g, r, () => { g.beginPath(); g.moveTo(-3, -26); g.quadraticCurveTo(8, 0, -3, 26); g.lineTo(-7, 25); g.quadraticCurveTo(3, 0, -7, -25); g.closePath(); }, '#5d7a8c', { R: 24, grain: 20, hi: 'rgba(235,248,255,.75)', spots: [['#5a1914', 4, 2.4]] }); line(g, '#dff0f6', 0.9, [[-2, -24], [2.4, 0], [-2, 24]]); line(g, '#141c28', 1, [[1, -8], [-1, -4], [1.6, -1], [0, 4]]); });
function officer(g, q, T) { const f = q.awake ? 4.6 : 1, s = Math.sin(T * f), up = q.wind > 0, open = up || q.stun > 0, sk = ['#7d8268', '#a9ac8a'], c = ['#1f2c3d', 'rgba(170,196,220,.6)'];
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + s * 0.04); g.scale(1.72, 1.72); shadow(g, 18, 18, 4, 5); put(g, boot('#14181c'), -2 + s * 5, -6, 0, 1.25); put(g, boot('#14181c'), -2 - s * 5, 6, 0, 1.25);
  const h = up ? [4, 24] : [15, 17 + s]; arm(g, [0, 14], [6, 20], h, 7, c, sk); g.save(); g.translate(...h); g.rotate(up ? 1.2 : -0.35); line(g, '#0a0d10', 4, [[-2, 0], [17, 0]]); line(g, '#56626c', 1.2, [[0, -0.8], [16, -0.8]]); g.restore(); arm(g, [0, -14], [7, -17], [14, open ? -21 : -7], 7, c, sk);
  put(g, vest(true)); put(g, riot(), 4, 0, s * 0.05); if (open) put(g, shield(), 12, -24, -1.1); else put(g, shield(), 19, -1, 0); g.restore();
}
function headmaster(g, q, T) { const f = q.awake ? 5 : 1, s = Math.sin(T * f), up = q.wind > 0, ring = q.stun > 0 || up ? Math.sin(T * 26) * 0.5 : s * 0.15, sk = ['#8b9a70', '#b9c494'], c = ['#5b4632', 'rgba(240,215,170,.4)'], L = { v: 3, skin: sk, cloth: ['#5b4632', '#8a6c4a'] };
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + s * 0.05); g.scale(1.7, 1.7); shadow(g, 17, 17, 4, 5); put(g, boot('#2a1c12'), -2 + s * 5, -5.4, 0, 1.15); put(g, boot('#2a1c12'), -2 - s * 5, 5.4, 0, 1.15);
  arm(g, [0, -13], [8, -17], [up ? 10 : 18, -13 + s * 2], 6.4, c, sk); claw(g, [up ? 10 : 18, -13 + s * 2], 0.2, 1.4, sk, 0.5); const h = [up ? 8 : 15, 17]; arm(g, [0, 13], [8, 18], h, 6.4, c, sk);
  put(g, vest(false)); put(g, head('laeufer', L), 7, 0, s * 0.08, 1.15); g.strokeStyle = '#2a2622'; g.lineWidth = 0.9; for (const o of [-1, 1]) { g.beginPath(); g.arc(12.6, o * 3.2, 2.3, 0, TAU); g.stroke(); }
  g.save(); g.translate(...h); g.rotate(ring); line(g, '#5a3a1e', 3.4, [[0, 0], [7, 0]]); g.fillStyle = 'rgba(6,10,12,.8)'; poly(g, [[6, -3], [17, -9], [17, 9], [6, 3]]); g.fill(); g.fillStyle = '#c9982f'; poly(g, [[7, -2.4], [16, -7.6], [16, 7.6], [7, 2.4]]); g.fill(); g.fillStyle = '#ffe08a'; poly(g, [[7, -2.4], [16, -7.6], [16, -3], [7, -0.6]]); g.fill(); g.fillStyle = '#4a3a14'; g.beginPath(); g.arc(17, -ring * 5, 2.2, 0, TAU); g.fill(); g.restore(); g.restore();
}
export const BEASTS = { krabbe: crab, panzer: crab, qualle: jelly, molch: salamander, waechter: officer, rektor: headmaster };
const EYES = { krabbe: [16.4, 6.3, 1.7], panzer: [33.6, 12.9, 3.2], molch: [22, 5, 1.6], waechter: [16, 5, 1.8], rektor: [21.5, 5.4, 2] };
export const beastEyes = (q, T) => { const e = EYES[q.kind]; return e ? [-1, 1].map(s => [q.x + Math.cos(q.a) * e[0] - Math.sin(q.a) * e[1] * s, q.y + Math.sin(q.a) * e[0] + Math.cos(q.a) * e[1] * s, e[2]]) : []; };
const remains = (kind, v) => part(['rest', kind, v].join(), 80, 80, (g, r) => { g.fillStyle = kind === 'qualle' ? 'rgba(120,190,215,.5)' : 'rgba(52,70,60,.7)'; blob(g, 2, 1, 25, 18, 24, r, 0.26); g.fill();
  if (kind === 'qualle') { g.globalAlpha = 0.75; g.save(); g.scale(1.2, 0.8); put(g, bell()); g.restore(); } else if (kind === 'krabbe') { for (let k = 0; k < 8; k++) { const a = k * 0.8 + r(); line(g, ROT[v % 3][0], 3, [[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 17, Math.sin(a) * 15], [Math.cos(a + 0.5) * 21, Math.sin(a + 0.5) * 20]]); } put(g, shell(v % 3, false), 0, 0, 0.6); put(g, pincer(v % 3, 1), 20, 14, 1.2); }
  else { for (let k = 0; k < 11; k++) { g.fillStyle = '#a8968e'; g.beginPath(); g.arc(6 - k * 3.6, Math.sin(k * 0.5) * 8, 8 - k * 0.66, 0, TAU); g.fill(); } put(g, newt(), 13, 0, 0.3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,20,20,.34)'; g.fillRect(-60, -60, 120, 120); });
export function beastCorpse(g, o) { if (!['krabbe', 'qualle', 'molch'].includes(o.kind)) return false; g.globalAlpha = Math.min(1, o.t * 5); put(g, remains(o.kind, o.v), o.x, o.y, o.a, 1.1); g.globalAlpha = 1; return true; }
