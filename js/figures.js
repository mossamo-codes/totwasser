// Figuren von oben: Männchen, Läufer, Spucker, Brocken und das Knäuel.
// Körperteile werden einmal groß mit Schatten, Falten und Flecken gemalt und danach nur noch bewegt.
import { TAU, lerp, canvas, blob, poly } from './paint.js';
import { rng } from './world.js';
import { piece } from './armor.js';
import { BEASTS, beastEyes, beastCorpse } from './beasts.js';
import { banshee, lurker, wisp } from './geister-bild.js';

const Q = 5; // Bildpunkte je Einheit
const cache = {};
export function part(key, w, h, draw) { // Ursprung in der Mitte
  return (cache[key] ??= (() => { const c = canvas(w * Q, h * Q), g = c.getContext('2d'); g.scale(Q, Q); g.translate(w / 2, h / 2); g.lineCap = g.lineJoin = 'round'; draw(g, rng([...key].reduce((n, q) => n * 31 + q.charCodeAt(0) | 0, 7))); return { c, w, h }; })());
}
export const put = (g, p, x = 0, y = 0, a = 0, s = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (s !== 1) g.scale(s, s); g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); };

// Eine Form füllen und plastisch machen: heller Buckel, dunkler Rand, dazu Körnung im Stoff oder auf der Haut
export function solid(g, r, shape, base, { hi = 'rgba(255,245,210,.34)', lo = 'rgba(8,14,18,.62)', grain = 26, spots = [], R = 13, x = -1.5, y = -2 } = {}) {
  shape(); g.fillStyle = base; g.fill(); g.save(); g.clip();
  for (let k = 0; k < grain; k++) { g.globalAlpha = 0.05 + r() * 0.13; g.fillStyle = r() < 0.5 ? '#0a1012' : '#fff2cf'; blob(g, (r() - 0.5) * R * 2.4, (r() - 0.5) * R * 2.4, 0.5 + r() * 2.4, 0.4 + r() * 1.3, 5, r, 0.4, r() * 3); g.fill(); }
  for (const [c, n, s] of spots) for (let k = 0; k < n; k++) { g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = c; blob(g, (r() - 0.5) * R * 1.8, (r() - 0.5) * R * 1.8, s * (0.4 + r()), s * (0.3 + r() * 0.8), 7, r, 0.5, r() * 3); g.fill(); }
  g.globalAlpha = 1;
  const q = g.createRadialGradient(x, y, R * 0.1, 0, 0, R * 1.15); q.addColorStop(0, hi); q.addColorStop(0.42, 'rgba(0,0,0,0)'); q.addColorStop(1, lo); g.fillStyle = q; g.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  g.restore(); shape(); g.strokeStyle = 'rgba(6,10,12,.75)'; g.lineWidth = 0.7; g.stroke();
}
export const line = (g, c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of pts) g.lineTo(...p); g.stroke(); };
export const curve = (g, c, w, a, b, d) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...d); g.stroke(); };

// Arm aus zwei Gliedern mit Licht auf der Oberseite
export function arm(g, a, e, h, w, sleeve, skin) {
  for (const [c, k, o] of [['rgba(6,10,12,.85)', 1.35, 0], [sleeve[0], 1, 0], [sleeve[1], 0.42, -w * 0.18]]) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] + o); g.lineTo(e[0], e[1] + o); g.stroke(); }
  for (const [c, k, o] of [['rgba(6,10,12,.85)', 1.12, 0], [skin[0], 0.8, 0], [skin[1], 0.3, -w * 0.14]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(e[0], e[1] + o); g.lineTo(h[0], h[1] + o); g.stroke(); }
}
export function claw(g, h, a, s, skin, spread = 0.42) { // Hand mit krummen Fingern
  g.lineCap = 'round';
  for (const [c, k] of [['rgba(6,10,12,.85)', 1], [skin[0], 0.55]]) for (let i = -1.5; i < 2; i++) { const t = a + i * spread, u = t - i * 0.25; g.strokeStyle = c; g.lineWidth = 2 * s * k; g.beginPath(); g.moveTo(...h); g.lineTo(h[0] + Math.cos(t) * 3.6 * s, h[1] + Math.sin(t) * 3.6 * s); g.lineTo(h[0] + Math.cos(t) * 3.6 * s + Math.cos(u) * 2.6 * s, h[1] + Math.sin(t) * 3.6 * s + Math.sin(u) * 2.6 * s); g.stroke(); }
  g.fillStyle = skin[1]; g.beginPath(); g.arc(h[0], h[1], 1.7 * s, 0, TAU); g.fill();
}
export const shadow = (g, rx, ry, x = 3, y = 4) => { g.fillStyle = 'rgba(4,9,11,.36)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x * 0.7, y * 0.7, rx * 0.8, ry * 0.8, 0, 0, TAU); g.fill(); };
export const boot = c => part('boot' + c, 18, 12, (g, r) => { solid(g, r, () => { g.beginPath(); g.moveTo(-6, -2.8); g.quadraticCurveTo(4, -4, 6.4, -1.4); g.quadraticCurveTo(7.4, 0.4, 6.2, 2); g.quadraticCurveTo(3, 3.8, -6, 2.8); g.closePath(); }, c, { R: 7, grain: 10 }); line(g, 'rgba(0,0,0,.5)', 0.7, [[2.6, -2.9], [3.2, 2.9]]); });

/* ---------- Männchen ---------- */
const COAT = ['#44697c', '#83a9ba'], CAMO = ['#66704d', '#3b4531', '#928b67', '#272d22'];
const TORSO = g => { g.beginPath(); g.moveTo(-8, -10); g.bezierCurveTo(-5, -15.5, 3, -15.5, 5.5, -11); g.bezierCurveTo(8.5, -5, 8.5, 5, 5.5, 11); g.bezierCurveTo(3, 15.5, -5, 15.5, -8, 10); g.bezierCurveTo(-10.5, 4, -10.5, -4, -8, -10); };
// Jacke von oben: graue Arbeitsjacke oder Uniform mit Tarnmuster
const jacket = camo => part('jacke' + (camo ? 'tarn' : ''), 34, 40, (g, r) => {
  solid(g, r, () => TORSO(g), camo ? CAMO[0] : COAT[0], { R: 15, spots: camo ? [[CAMO[1], 16, 2.6], [CAMO[2], 10, 2], [CAMO[3], 9, 1.7]] : [['#2c3539', 5, 2], ['#8a7a60', 3, 1.2]] });
  for (const s of [-1, 1]) { curve(g, 'rgba(6,10,12,.6)', 0.8, [-7, s * 9], [-2, s * 6.5], [4, s * 10]); curve(g, 'rgba(6,10,12,.5)', 0.7, [-9, s * 4], [-4, s * 4.6], [-1, s * 8]); curve(g, 'rgba(255,250,225,.4)', 0.7, [-4, s * 13], [0, s * 13.9], [4, s * 11]); }
  if (!camo) { line(g, '#7a3b2e', 3, [[4, 0], [8, 0]]); for (const s of [-1, 1]) line(g, '#6a8fa1', 1.8, [[0, s * 6], [6.4, s * 2.4]]); }
  g.fillStyle = 'rgba(6,10,12,.45)'; g.beginPath(); g.ellipse(-1.5, 0, 8, 8.2, 0, 0, TAU); g.fill(); // Kragen
});
const pack = n => part('ranzen' + n, 34, 40, (g, r) => {
  const w = 7 + n * 1.1, h = 8.5 + n * 1.2;
  solid(g, r, () => { g.beginPath(); g.moveTo(-w, -h + 2); g.quadraticCurveTo(-w, -h, -w + 2, -h); g.lineTo(5, -h); g.lineTo(5, h); g.lineTo(-w + 2, h); g.quadraticCurveTo(-w, h, -w, h - 2); g.closePath(); }, ['#6a4f36', '#5f5a3c', '#4d5a45', '#3f4d50'][n], { R: 12, spots: [['#2b2016', 4, 1.6]] });
  for (const s of [-1, 1]) { line(g, 'rgba(20,14,8,.7)', 1.5, [[-w + 1, s * h * 0.45], [5, s * h * 0.45]]); g.fillStyle = '#d8b25a'; g.fillRect(-w + 2, s * h * 0.45 - 0.9, 1.8, 1.8); }
  curve(g, 'rgba(255,235,190,.35)', 0.7, [-w + 2, -h + 1.4], [0, -h + 0.7], [4, -h + 1.4]); line(g, 'rgba(20,14,8,.55)', 0.8, [[-1, -h + 1], [-1, h - 1]]);
  solid(g, r, () => { g.beginPath(); g.ellipse(-w - 0.5, 0, 2.7, h * 0.92, 0, 0, TAU); }, '#8a9076', { R: 9, x: -w, grain: 8 }); for (const y of [-h * 0.5, h * 0.5]) line(g, '#3a2a1a', 1, [[-w - 3, y], [-w + 2, y]]); // Schlafrolle
});
const snout = (g, r, scarf) => { solid(g, r, () => { g.beginPath(); g.ellipse(6, 0, 3.6, 3.7, 0, 0, TAU); }, '#c98f66', { R: 9, x: 6, y: -1, grain: 6 }); g.fillStyle = scarf; g.beginPath(); g.ellipse(8, 0, 1.9, 3.2, 0, 0, TAU); g.fill(); };
const hat = () => part('muetze', 30, 30, (g, r) => { // Strickmütze
  g.fillStyle = 'rgba(8,8,8,.45)'; g.beginPath(); g.ellipse(-0.4, 0.8, 8.8, 8.6, 0, 0, TAU); g.fill(); snout(g, r, '#4f7a75');
  solid(g, r, () => { g.beginPath(); g.ellipse(-0.8, 0, 8, 7.4, 0, 0, TAU); }, '#b9ae95', { R: 9, x: -3, y: -2.6, hi: 'rgba(255,240,215,.5)' }); for (const a of [-1.2, -0.7, -0.24, 0.24, 0.7, 1.2]) curve(g, 'rgba(14,8,6,.55)', 0.8, [-7.6, Math.sin(a) * 2.4], [-1, Math.sin(a) * 6.8], [6, Math.sin(a) * 5.4]);
  curve(g, 'rgba(14,8,6,.6)', 1, [4.4, -5.4], [7.2, 0], [4.4, 5.4]);
});
const STEEL = ['#8d9994', '#a9b4ac', '#c9d2c6', '#e8dcb4'];
// Farbstufen: Klinge, Schneide, Schatten, Griff
export const HUES = [null, ['#63a94e', '#d6f5c4', '#2c5a24', '#5a4a2a'], ['#5fb2f5', '#e2f4ff', '#1c4f86', '#2b3f55'], ['#a56be0', '#efdcff', '#4d2480', '#3b2c4a'], ['#f0902e', '#ffe7c0', '#8a3f0c', '#4a2c1a'], ['#a9ecff', '#ffffff', '#4f93ad', '#3a5560']];
export const weaponArt = (k, sharp, tier) => part(['w', k, sharp, tier | 0].join('-'), 72, 30, (g, r) => { // Griff bei 0, zeigt nach rechts
  if (k === 'faust') return;
  const hue = HUES[tier | 0], steel = hue?.[0] ?? STEEL[sharp], edge = hue?.[1] ?? '#f4f6ea', dark = hue?.[2] ?? '#3d4845', wood = hue?.[3] ?? '#8a6039', form = (c, pts, o) => solid(g, r, () => poly(g, pts), c, { R: 16, grain: 12, x: 10, ...o });
  if (k === 'messer') { form(wood, [[-3, -1.8], [6, -2], [6, 2], [-3, 1.8]]); form(dark, [[6, -3.2], [8, -3.2], [8, 3.2], [6, 3.2]]); form(steel, [[8, -2.3], [18, -2], [23, 1.2], [8, 2.2]]); line(g, edge, 0.8, [[8.5, 1.7], [16, 1.6], [22, 1]]); for (const x of [0, 3]) { g.fillStyle = '#d8b25a'; g.fillRect(x, -0.5, 1, 1); } }
  else if (k === 'brechstange') { form('#5b6967', [[-3, -1.4], [24, -1.4], [29, -6.5], [31.5, -4.4], [26, 1.4], [-3, 1.4]]); line(g, '#b9c6bf', 0.7, [[-2, -0.6], [24.4, -0.6], [29.4, -5.4]]); line(g, '#a8432c', 2.4, [[2, 0], [9, 0]]); }
  else if (k === 'axt') { form(wood, [[-4, -1.6], [25, -1.4], [25, 1.4], [-4, 1.6]]); for (const x of [0, 4, 8]) line(g, 'rgba(30,16,6,.6)', 0.6, [[x, -1.4], [x + 2, 1.4]]); form(steel, [[17, -1.8], [25.5, -1.8], [26, 1.8], [17, 1.8]]); form(steel, [[17.6, -1.6], [24.6, -1.6], [28.6, -9 - sharp], [22, -10.6 - sharp], [14.4, -8.4 - sharp]]); line(g, edge, 1.1, [[14.6, -8.2 - sharp], [22, -10.2 - sharp], [28.4, -8.8 - sharp]]); }
  else if (k === 'schlaeger') { form(wood, [[-5, -1.4], [6, -1.4], [18, -2.8], [30, -3.2], [32, 0], [30, 3.2], [18, 2.8], [6, 1.4], [-5, 1.4]]); line(g, 'rgba(255,235,200,.55)', 0.8, [[6, -0.7], [18, -1.7], [30, -2]]); for (const x of [-3, 0, 3]) line(g, '#2f2a26', 1.6, [[x, -1.3], [x + 1.6, 1.3]]); if (sharp || hue) for (let x = 19; x < 31; x += 4) { line(g, edge, 0.9, [[x, -5.4], [x + 0.6, -2]]); line(g, edge, 0.9, [[x + 2, 5.4], [x + 1.6, 2]]); } if (hue) line(g, hue[0], 2, [[13, -2], [13, 2]]); }
  else if (k === 'katana') { form('#2b2f38', [[-8, -1.5], [5, -1.5], [5, 1.5], [-8, 1.5]]); for (let x = -7; x < 5; x += 3) line(g, hue?.[0] ?? '#a8432c', 0.8, [[x, -1.3], [x + 2, 1.3]]); form('#d8b25a', [[5, -3.4], [6.6, -3.4], [6.6, 3.4], [5, 3.4]]); form(steel, [[6.6, -1.3], [20, -2], [33, -4.6], [30, -1.4], [19, 1], [6.6, 1.5]]); line(g, edge, 0.8, [[7, 1.1], [19, 0.7], [29.6, -1.8], [32.6, -4.3]]); line(g, dark, 0.4, [[7, -0.8], [20, -1.3], [31, -3.7]]); }
  else if (k === 'doppelaxt') { form(wood, [[-7, -1.6], [30, -1.5], [30, 1.5], [-7, 1.6]]); for (const x of [-4, 0, 4]) line(g, 'rgba(30,16,6,.6)', 0.7, [[x, -1.4], [x + 2, 1.4]]); for (const s of [-1, 1]) { form(steel, [[19, s * 1.4], [27, s * 1.4], [31, s * (10 + sharp * 0.5)], [23, s * (12 + sharp * 0.5)], [15, s * (10 + sharp * 0.5)]]); line(g, edge, 1.2, [[15.2, s * (9.8 + sharp * 0.5)], [23, s * (11.7 + sharp * 0.5)], [30.8, s * (9.8 + sharp * 0.5)]]); } form(dark, [[18, -2.2], [28, -2.2], [28, 2.2], [18, 2.2]]); }
  else if (k === 'hammer') { form(wood, [[-8, -1.6], [28, -1.5], [28, 1.5], [-8, 1.6]]); for (const x of [-5, -1, 3]) line(g, 'rgba(30,16,6,.6)', 0.7, [[x, -1.4], [x + 2, 1.4]]); form(steel, [[20, -9], [31, -9], [31, 9], [20, 9]]); form(dark, [[21, -2.4], [30, -2.4], [30, 2.4], [21, 2.4]]); for (const y of [-9, 7.4]) form(edge, [[20.4, y], [30.6, y], [30.6, y + 1.6], [20.4, y + 1.6]], { grain: 2 }); }
  else if (k === 'haken') { form(wood, [[-9, -1.5], [39, -1.3], [39, 1.3], [-9, 1.5]]); for (const x of [-6, -2, 2]) line(g, '#d8cda9', 1.2, [[x, -1.4], [x + 1.4, 1.4]]); form(dark, [[29, -2.1], [36, -2.1], [36, 2.1], [29, 2.1]]); form(steel, [[33, -1.4], [35.4, -1.4], [35, 1], [34, 6], [30.6, 8.6], [27, 7.6], [26.4, 5.6], [30, 6.2], [32, 4]]); line(g, edge, 0.8, [[35, 0.6], [33.7, 5.8], [30.4, 8], [27.2, 7]]); form(steel, [[36, -1.6], [35.6, 1.4], [32, 0]]); }
  else if (k === 'handharpune') { form(wood, [[-9, -2], [2, -2], [2, 2], [-5, 5.6], [-9, 4.4]]); form(dark, [[1, -2.3], [21, -1.9], [21, 1.9], [1, 2.3]]); line(g, hue?.[0] ?? '#d8b25a', 1.3, [[2, -1], [20, -0.8]]); for (const s of [-1, 1]) { line(g, '#15191b', 1.1, [[4, s * 1.6], [18, s * 5]]); line(g, '#c9603f', 0.6, [[5, s * 1.6], [18, s * 4.6]]); } line(g, '#c9d2c6', 1.5, [[8, 0], [32, 0]]); form(steel, [[30, -2.9], [35.6, 0], [30, 2.9], [31.6, 0]]); line(g, edge, 0.7, [[30.4, -2.4], [35.2, 0]]); }
  else if (k === 'signal') { form(wood, [[0, -2.2], [5, -2.2], [5, 2.4], [0, 2.8]]); form('#c9502f', [[4, -3.2], [18, -3.2], [18, 3.2], [4, 3.2]]); line(g, hue?.[0] ?? '#ffb27c', 1.3, [[5, -1.9], [17, -1.9]]); form(dark, [[16, -3.8], [18.6, -3.8], [18.6, 3.8], [16, 3.8]]); g.fillStyle = '#0c1012'; g.fillRect(18, -1.8, 1.4, 3.6); g.fillStyle = '#ffeeb0'; g.fillRect(9, 0.6, 3, 1.4); }
  else if (k === 'flinte') { form(wood, [[-10, -2.6], [1, -2.2], [1, 2.2], [-10, 3]]); form('#23292b', [[0, -2.8], [10, -2.8], [10, 2.8], [0, 2.8]]); for (const s of [-1.3, 1.3]) { form('#39433f', [[9, s - 1.3], [32, s - 1.2], [32, s + 1.2], [9, s + 1.3]]); line(g, hue?.[0] ?? '#9aa69e', 0.8, [[10, s - 0.5], [31, s - 0.5]]); g.fillStyle = '#0c1012'; g.fillRect(31, s - 0.7, 1.4, 1.4); } form(wood, [[13, -3.2], [22, -3], [22, 3], [13, 3.2]]); if (hue) line(g, hue[0], 1.6, [[10.4, -2.8], [10.4, 2.8]]); }
  else if (k === 'pistole') { form('#23292b', [[1, -2.3], [16, -2.3], [16, 1.9], [1, 1.9]]); line(g, hue?.[0] ?? '#7b8886', 1.1, [[2, -1.3], [15.4, -1.3]]); for (const x of [2.6, 3.8, 5]) line(g, '#0c1012', 0.5, [[x, -2], [x, 1.6]]); g.fillStyle = '#0c1012'; g.fillRect(15.2, -1, 1.6, 1.6); }
  else if (k === 'magnum') { form(wood, [[-3, -2.4], [4, -2.6], [4, 2.8], [-3, 3.4]]); form(steel, [[3, -3.1], [25, -2.3], [25, 1.9], [3, 2.7]]); form(dark, [[5, -4.3], [12.5, -4.3], [12.5, 4.1], [5, 4.1]]); for (const y of [-2.4, 0, 2.4]) line(g, edge, 0.8, [[5.6, y], [12, y]]); line(g, edge, 1, [[13, -1.7], [24.4, -1.5]]); g.fillStyle = '#0c1012'; g.fillRect(24, -1.2, 1.8, 2.2); form(edge, [[22, -3.2], [24, -3.2], [24, -2.2], [22, -2.2]], { grain: 2 }); } // langer Lauf, dicke Trommel
  else if (k === 'minigun') { form(dark, [[-10, -5], [6, -5.6], [6, 5.6], [-10, 5]]); form(steel, [[-6, -3.4], [4, -3.8], [4, 3.8], [-6, 3.4]]); for (const y of [-4, -2, 0, 2, 4]) { line(g, '#15191b', 2.2, [[6, y], [33, y * 0.9]]); line(g, y % 4 ? '#9aa69e' : steel, 1, [[6, y - 0.4], [33, y * 0.9 - 0.4]]); } for (const x of [13, 24, 31]) form(steel, [[x, -5.4], [x + 2.4, -5.4], [x + 2.4, 5.4], [x, 5.4]], { grain: 4 }); line(g, '#c9a24a', 3, [[-3, 5], [-1, 10], [-8, 12]]); line(g, edge, 0.8, [[-5, -2.6], [3.4, -2.9]]); } // fünf Läufe und ein Patronengurt
  else if (k === 'flammen') { form('#7a2f22', [[-11, 2.4], [6, 2.4], [6, 8], [-11, 8]]); line(g, '#e0a080', 0.9, [[-9.6, 3.8], [5, 3.8]]); form(dark, [[-8, -2.4], [12, -2.4], [12, 2.4], [-8, 2.4]]); form(steel, [[10, -1.8], [27, -1.5], [27, 1.5], [10, 1.8]]); line(g, edge, 0.8, [[11, -0.8], [26, -0.6]]); form('#23292b', [[26, -3], [32, -3.8], [32, 3.8], [26, 3]]); line(g, '#15191b', 1.6, [[3, 5], [12, 6], [18, 1.6]]); g.fillStyle = '#ffcf6a'; g.beginPath(); g.ellipse(33.4, 0, 2.2, 1.4, 0, 0, TAU); g.fill(); } // Tank, Rohr und Zündflamme
  else { form(wood, [[-9, -2.4], [1, -2], [1, 2], [-9, 2.8]]); form('#23292b', [[0, -2.6], [17, -2.6], [17, 2.4], [0, 2.4]]); form('#39433f', [[17, -1.9], [25, -1.7], [25, 1.7], [17, 1.9]]); line(g, '#15191b', 1.8, [[25, 0], [32, 0]]); line(g, hue?.[0] ?? '#7b8886', 1, [[1, -1.7], [24, -1.3]]); form('#15191b', [[8, 2], [12, 2], [13.4, 8], [9.6, 8.4]]); form('#15191b', [[5, -4.6], [12, -4.6], [12, -2.4], [5, -2.4]]); g.fillStyle = '#8fe0bd'; g.fillRect(11.4, -4.2, 0.9, 1.4); }
});
const SCALE = 1.24;
export const HOLD = { pistole: 1, signal: 1, magnum: 1, minigun: 2, flammen: 2, gewehr: 2, flinte: 2, handharpune: 2 }; // Schusswaffen, einhändig oder beidhändig
// Die Rüstungsteile von oben gesehen. Bei den Platten ist die zweite Farbe die Farbe des Teils, und die Fugen leuchten
const SLEEVES = { leicht: ['#4d5639', '#8b8d63'], schwer: ['#39434a', '#8a989e'] };
const tint = hue => hue?.[0] ?? '#77858b', beam = hue => hue?.[0] ?? '#ffd58a';
const chest = {
  leicht: t => part('traeger' + t, 34, 40, (g, r) => { // Plattenträger mit Schlaufen und Aufnähern auf den Schultern
    solid(g, r, () => { g.beginPath(); g.moveTo(-8, -7.6); g.lineTo(5, -7.6); g.quadraticCurveTo(7.4, 0, 5, 7.6); g.lineTo(-8, 7.6); g.quadraticCurveTo(-9.6, 0, -8, -7.6); }, '#434a33', { R: 12 }); for (const x of [-6.4, -3.8, -1.2]) { line(g, 'rgba(10,14,8,.6)', 0.9, [[x, -7], [x, 7]]); line(g, 'rgba(240,240,205,.22)', 0.5, [[x + 0.8, -7], [x + 0.8, 7]]); }
    for (const y of [-6, -2, 2, 6]) { g.fillStyle = '#2b3022'; g.fillRect(4.2, y - 1.7, 3.4, 3.4); g.fillStyle = 'rgba(240,240,205,.3)'; g.fillRect(4.2, y - 1.7, 3.4, 0.7); } g.fillStyle = '#15191a'; g.fillRect(1.5, 6.6, 3.4, 3); const c = HUES[t]; if (c) for (const s of [-1, 1]) { g.fillStyle = 'rgba(5,9,11,.8)'; g.fillRect(-3.4, s * 11.6 - 2, 5, 4); g.fillStyle = c[0]; g.fillRect(-2.8, s * 11.6 - 1.4, 3.8, 2.8); g.fillStyle = c[1]; g.fillRect(-2.8, s * 11.6 - 1.4, 3.8, 0.7); }
  }),
  mittel: t => part('treibgut' + t, 38, 46, (g, r) => { // Wellblech auf dem Rücken, Reifengummi auf den Schultern
    solid(g, r, () => { g.beginPath(); g.moveTo(-8, -9); g.lineTo(5, -9); g.quadraticCurveTo(8, 0, 5, 9); g.lineTo(-8, 9); g.closePath(); }, '#8b9088', { R: 13, spots: [['#96502a', 6, 1.8]] }); for (let y = -7; y < 9; y += 2.8) { line(g, 'rgba(6,10,12,.55)', 0.9, [[-8, y], [5.4, y]]); line(g, 'rgba(255,255,245,.35)', 0.5, [[-8, y + 0.9], [5.4, y + 0.9]]); }
    for (const s of [-1, 1]) { solid(g, r, () => { g.beginPath(); g.ellipse(-1, s * 12.4, 7, 4.6, s * 0.16, 0, TAU); }, '#2f3231', { R: 12, y: s * 11, grain: 6 }); for (const x of [-5, -2.4, 0.2, 2.8]) line(g, 'rgba(2,4,5,.8)', 1, [[x, s * 9.6], [x + 0.8, s * 15.6]]); }
    const c = tint(HUES[t]) === '#77858b' ? '#a9a28c' : HUES[t][0]; for (const s of [-1, 1]) { line(g, 'rgba(5,9,11,.8)', 3, [[-6.6, s * 10.8], [4.6, s * 13.4]]); line(g, c, 1.9, [[-6.4, s * 10.8], [4.4, s * 13.4]]); } line(g, 'rgba(5,9,11,.8)', 3.2, [[-7, -7], [5, 6]]); line(g, c, 2, [[-7, -7], [5, 6]]);
  }),
  schwer: t => part('panzer' + t, 42, 50, (g, r) => { // glatte Platten, breite Schultern, im Rücken eine leuchtende Zelle
    const c = tint(HUES[t]), l = beam(HUES[t]), O = { hi: 'rgba(255,255,255,.62)', grain: 3 };
    solid(g, r, () => { g.beginPath(); g.moveTo(-9, -9); g.lineTo(0, -11.5); g.lineTo(7.4, -8); g.quadraticCurveTo(9.8, 0, 7.4, 8); g.lineTo(0, 11.5); g.lineTo(-9, 9); g.quadraticCurveTo(-11, 0, -9, -9); }, '#59666d', { R: 13, ...O });
    for (const s of [-1, 1]) { solid(g, r, () => poly(g, [[-8, s * 2.6], [-1, s * 4], [4, s * 9], [-3, s * 10.4], [-8.4, s * 8]]), '#8a989e', { R: 12, ...O }); solid(g, r, () => poly(g, [[-8.6, s * 11], [-3, s * 8.8], [5, s * 9.6], [8, s * 13], [5.4, s * 18], [-3, s * 19.6], [-8.6, s * 16.6]]), '#8a989e', { R: 14, y: s * 12, x: -2, ...O }); solid(g, r, () => poly(g, [[-6.6, s * 11.6], [-2.4, s * 10.2], [4, s * 10.8], [6, s * 13.2], [-5.6, s * 15]]), c, { R: 14, y: s * 11, x: -2, ...O }); line(g, l, 1, [[-6, s * 17], [4.8, s * 16.2]]); }
    g.fillStyle = l + '55'; g.beginPath(); g.arc(-7, 0, 3.6, 0, TAU); g.fill(); g.fillStyle = l; g.beginPath(); g.arc(-7, 0, 1.9, 0, TAU); g.fill();
  }),
};
const helmet = (set, t) => part('helm' + set + t, 32, 32, (g, r) => {
  const hue = HUES[t]; g.fillStyle = 'rgba(8,8,8,.45)'; g.beginPath(); g.ellipse(0, 0.8, 9.6, 9.4, 0, 0, TAU); g.fill();
  if (set === 'schwer') {
    const c = tint(hue), l = beam(hue), O = { hi: 'rgba(255,255,255,.65)', grain: 3 }; solid(g, r, () => poly(g, [[9.4, -3.4], [6, -7.6], [-4, -8.8], [-9.6, -4.4], [-9.6, 4.4], [-4, 8.8], [6, 7.6], [9.4, 3.4]]), '#59666d', { R: 10, x: -3, y: -3, ...O });
    for (const s of [-1, 1]) solid(g, r, () => poly(g, [[6.4, s * 3], [4, s * 6.8], [-4, s * 7.8], [-7.6, s * 4.4], [-3, s * 3]]), c, { R: 10, x: -2, y: s * 5, ...O }); solid(g, r, () => poly(g, [[8.6, -1.6], [-9, -2.2], [-9, 2.2], [8.6, 1.6]]), '#8a989e', { R: 10, x: -3, y: -1, ...O });
    for (const s of [-1, 1]) { line(g, l + '66', 3.6, [[9.2, s * 1.4], [7, s * 5.6]]); line(g, l, 1.7, [[9.2, s * 1.4], [7, s * 5.6]]); line(g, '#ffffff', 0.6, [[9, s * 2.2], [7.6, s * 4.8]]); } return;
  }
  snout(g, r, set === 'leicht' ? '#3f4735' : '#4f7a75');
  if (set === 'mittel') { // verbeulter Bauhelm mit Schweißerbrille
    solid(g, r, () => { g.beginPath(); g.ellipse(-0.6, 0, 9.2, 8.2, 0, 0, TAU); }, '#8a431c', { R: 10 }); solid(g, r, () => { g.beginPath(); g.ellipse(-1.6, 0, 7.2, 6.8, 0, 0, TAU); }, '#c9682f', { R: 8, x: -3, y: -2.4, hi: 'rgba(255,240,215,.6)', spots: [['#6a3014', 4, 1.2]] }); line(g, '#e08447', 2, [[-7.4, 0], [3, 0]]);
    line(g, '#2a2622', 1.8, [[3.6, -7], [4.8, 0], [3.6, 7]]); for (const s of [-1, 1]) { g.fillStyle = '#6b5a3c'; g.beginPath(); g.ellipse(5.2, s * 2.7, 2.1, 2.5, 0, 0, TAU); g.fill(); g.fillStyle = '#7fc2ae'; g.beginPath(); g.ellipse(5.6, s * 2.7, 1.2, 1.6, 0, 0, TAU); g.fill(); } if (hue) for (const s of [-1, 1]) line(g, hue[0], 1.8, [[-6, s * 3.6], [0, s * 5]]);
  } else { // Gefechtshelm mit Tarnbezug, Kopfhörern und Halter für die Nachtsicht
    for (const s of [-1, 1]) solid(g, r, () => { g.beginPath(); g.ellipse(-0.4, s * 7.8, 3.6, 2.2, 0, 0, TAU); }, '#23281f', { R: 6, y: s * 7, grain: 3 });
    solid(g, r, () => { g.beginPath(); g.moveTo(6, -5); g.bezierCurveTo(2, -8.6, -8.6, -8.4, -9.6, 0); g.bezierCurveTo(-8.6, 8.4, 2, 8.6, 6, 5); g.quadraticCurveTo(7.4, 0, 6, -5); }, CAMO[0], { R: 10, x: -3, y: -3, hi: 'rgba(245,245,215,.45)', spots: [[CAMO[1], 9, 2.2], [CAMO[2], 5, 1.6], [CAMO[3], 5, 1.4]] }); for (const s of [-1, 1]) line(g, '#23281f', 1.4, [[-5, s * 6], [3, s * 6]]);
    g.fillStyle = '#1b1f1a'; g.fillRect(2.4, -2.2, 5.4, 4.4); g.fillStyle = '#59605a'; g.fillRect(5.4, -1.3, 2, 2.6); if (hue) for (const s of [-1, 1]) { g.fillStyle = 'rgba(5,9,11,.8)'; g.fillRect(-5.6, s * 3 - 1.5, 3.6, 3); g.fillStyle = hue[0]; g.fillRect(-5, s * 3 - 1, 2.4, 2); }
  }
});
const GLOVES = { leicht: ['#23282a', '#565f58'], mittel: ['#6f4a30', '#b57a4a'], schwer: ['#59666d', '#b9c6ca'] }, BOOTS = { leicht: '#2b2e28', mittel: '#6b4a30', schwer: '#77858b' };
export function man(g, m, S, tier) {
  const { gear } = S, [top, body, glove, feet] = ['helm', 'weste', 'handschuhe', 'schuhe'].map(q => piece(S, q)), k = S.weapon, step = Math.sin(m.walk * 1.6), s = step * 5, sw = m.swing > 0 ? 1 - m.swing / 0.24 : -1, gun = !!HOLD[k], long = HOLD[k] === 2, thick = body?.set === 'schwer' ? 6.6 : 5.4, sleeve = SLEEVES[body?.set] ?? COAT, kick = (m.recoil ?? 0) * 50, hold = m.search ? Math.sin(m.search.p * 30) * 2 : 0;
  g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.scale(SCALE, SCALE);
  { const q = g.createRadialGradient(0, 0, 8, 0, 0, 27); q.addColorStop(0, 'rgba(255,240,205,.34)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.fillRect(-27, -27, 54, 54); } // heller Schein, damit man sich zwischen den Zombies gleich findet
  shadow(g, 14, 14);
  const hands = GLOVES[glove?.set] ?? ['#c98f66', '#e6b58c'], shoe = BOOTS[feet?.set] ?? '#4a3d32'; put(g, boot(shoe), 1 + s, -5); put(g, boot(shoe), 1 - s, 5);
  g.rotate(step * 0.05); put(g, pack(gear.rucksack ?? 0), -9, 0);
  // Linker Arm mit Taschenlampe, rechter Arm mit Waffe
  const torch = long ? [15, -1.5] : [12 + hold, -9.5];
  arm(g, [-1, -11], [6, -13], torch, thick, sleeve, hands);
  if (!long) { g.fillStyle = '#15191b'; g.fillRect(11 + hold, -11.4, 9, 4); g.fillStyle = '#4c5a58'; g.fillRect(11 + hold, -11.4, 9, 1.2); g.fillStyle = '#2b3537'; g.fillRect(18 + hold, -12.2, 3, 5.6); g.fillStyle = '#fff3cf'; g.fillRect(20.4 + hold, -11.8, 1.2, 4.8); }
  g.save();
  if (gun) { g.translate(-kick * 0.6, 0); arm(g, [-1, 11], [5, 12], [10, 6], thick, sleeve, hands); put(g, weaponArt(k, 0, tier), long ? 9 : 10, 5.4); }
  else { const w = sw >= 0 ? lerp(1.35, -1.55, sw) : 0.3 + step * 0.06; g.translate(-1, 9); g.rotate(w); arm(g, [0, 2], [7, 4.4], [13, 0], thick, sleeve, hands); put(g, weaponArt(k, gear.axt, tier), 13, 0, -0.15 - (sw >= 0 ? 0.3 : 0)); }
  g.restore();
  if (body?.set !== 'schwer') put(g, jacket(body?.set === 'leicht')); if (body) put(g, chest[body.set](body.tier));
  put(g, top ? helmet(top.set, top.tier) : hat(), 1, 0, -step * 0.05);
  if (m.load) { g.strokeStyle = 'rgba(8,14,16,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); g.strokeStyle = '#ffd98c'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 21, -Math.PI / 2 - m.a, -Math.PI / 2 - m.a + m.load.t / m.load.of * TAU); g.stroke(); } // lädt nach
  g.restore();
  if (sw >= 0) { // Schwungspur
    g.save(); g.translate(m.x, m.y); g.rotate(m.a); const e = lerp(1.2, -1.2, sw), f = Math.min(1.2, e + 1.2);
    for (let n = 0; n < 6; n++) { g.globalAlpha = 0.16 * (1 - sw); g.strokeStyle = HUES[tier | 0]?.[1] ?? '#fffbe8'; g.lineWidth = 3 + n * 2.4; g.beginPath(); g.arc(0, 0, 44 - n * 1.6, e, lerp(e, f, 1 - n / 7)); g.stroke(); } g.restore();
  }
}

// Überlebende: gleiche Bauart wie das Männchen, eigene Jacke, Haut und Frisur
const FOLK = { nele: ['#7a3d34', 1, 3], bosse: ['#4f5a3c', 2, 4], yusuf: ['#d8cfb4', 3, 5], ada: ['#c8932b', 4, 1], oda: ['#4d5d73', 1, 3], hinnerk: ['#b98c2b', 0, 3], levke: ['#6f3f58', 2, 5],
  ruest: ['#5a3d2a', 1, 3], kran: ['#b0532f', 0, 2], werkstatt: ['#2f6a74', 2, 5], turm: ['#3d4a38', 3, 1], trupp: ['#24505a', 4, 1], destille: ['#8a5a3c', 2, 2], garten: ['#5b7a44', 1, 0], presse: ['#4a4f5a', 0, 0], palisade: ['#93693f', 3, 2] };
const FACE = [['#b57b55', '#dca57c'], ['#c98f66', '#e6b58c'], ['#d6a07a', '#f0c6a0'], ['#8a5638', '#b87f57'], ['#5f3f2b', '#8a6044']], COATS = ['#4c6a72', '#6e5a3a', '#5a4a66', '#4f6a48', '#8a4a3c', '#3f5560', '#7d6a48'], HAIR = ['#3a281c', '#1c1816', '#a8854a', '#8b8a82', '#2f3f48', '#8f2d20'];
const lookOf = q => FOLK[q.k] ?? [COATS[(q.n * 3 + 2) % 7], (q.n * 7 + 1) % 5, (q.n * 5) % 4];
const coat = c => part('mantel' + c, 34, 40, (g, r) => {
  solid(g, r, () => { g.beginPath(); g.moveTo(-7.5, -9.5); g.bezierCurveTo(-4, -14.5, 3, -14.5, 5.5, -10.5); g.bezierCurveTo(8, -5, 8, 5, 5.5, 10.5); g.bezierCurveTo(3, 14.5, -4, 14.5, -7.5, 9.5); g.bezierCurveTo(-9.6, 4, -9.6, -4, -7.5, -9.5); }, c, { R: 14, spots: [['#1c1612', 4, 1.5]] });
  for (const s of [-1, 1]) { curve(g, 'rgba(10,8,6,.5)', 0.8, [-7, s * 8], [-2, s * 6], [4, s * 9.5]); curve(g, 'rgba(255,240,205,.35)', 0.7, [-4, s * 12.4], [0, s * 13.2], [4, s * 10.6]); } line(g, 'rgba(10,8,6,.55)', 0.8, [[-1, 0], [7.6, 0]]);
});
const face = (skin, hair) => part('gesicht' + skin + hair, 30, 30, (g, r) => {
  g.fillStyle = 'rgba(6,8,8,.45)'; g.beginPath(); g.ellipse(-0.4, 0.8, 8.4, 7.9, 0, 0, TAU); g.fill(); const [a, b] = FACE[skin], c = HAIR[hair];
  solid(g, r, () => { g.beginPath(); g.ellipse(0.6, 0, 7, 6.8, 0, 0, TAU); }, a, { R: 8, x: 2, y: -2, grain: 10 }); g.fillStyle = b; g.beginPath(); g.ellipse(7.2, 0, 1.5, 1, 0, 0, TAU); g.fill();
  solid(g, r, () => { g.beginPath(); g.moveTo(3.4, -5.8); g.bezierCurveTo(-2, -9.4, -9, -7, -9, 0); g.bezierCurveTo(-9, 7, -2, 9.4, 3.4, 5.8); g.quadraticCurveTo(1.6, 0, 3.4, -5.8); }, c, { R: 9, x: -4, y: -3, grain: 8 });
  for (let k = 0; k < 26; k++) { const t = Math.PI + (r() - 0.5) * 3, d = 2 + r() * 5; line(g, k % 3 ? 'rgba(0,0,0,.35)' : 'rgba(255,240,210,.28)', 0.5, [[Math.cos(t) * d, Math.sin(t) * d], [Math.cos(t) * (d + 2.4), Math.sin(t) * (d + 2.4)]]); }
});
export function person(g, q, T) {
  const [c, skin, hair] = lookOf(q), step = Math.sin((q.walk ?? 0) * 1.6), idle = Math.sin(T * 1.3 + q.x) * 0.6, s = step * 5, S = FACE[skin];
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + idle * 0.05); g.scale(SCALE, SCALE); shadow(g, 13, 13); put(g, boot('#2d302d'), 1 + s, -4.6); put(g, boot('#2d302d'), 1 - s, 4.6);
  for (const o of [-1, 1]) arm(g, [-1, o * 10.5], [5, o * 12], [10 + idle + o * step * 3, o * 6.5], 5, [c, 'rgba(255,240,210,.35)'], S);
  put(g, coat(c)); if (q.k === 'yusuf') { g.fillStyle = '#efe8d2'; g.fillRect(1, -6, 5, 12); } put(g, face(skin, hair), 1.4, 0, idle * 0.06); if (q.k === 'ada') { g.strokeStyle = '#22333a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(1, -8.6); g.lineTo(1, 8.6); g.stroke(); g.fillStyle = '#5d7a86'; for (const o of [-1, 1]) g.fillRect(-1.6, o * 8.4 - 1.6, 5.4, 3.2); }
  g.restore();
}

/* ---------- Untote ---------- */
const BLOOD = '#6a1712', SKIN = { laeufer: [['#8b9a70', '#b9c494'], ['#97957a', '#c6c2a0'], ['#7c9184', '#aabfac']], spucker: [['#93a04a', '#c9d67a'], ['#8b9a3e', '#bcca6a']], brocken: [['#7d8268', '#a9ac8a'], ['#8a7a68', '#b7a68c']] };
const CLOTH = [['#5d6b78', '#8796a1'], ['#7a3d34', '#a8604f'], ['#4e5f4b', '#76886c'], ['#8a7a5a', '#b5a47e'], ['#3e4a5e', '#64748c'], ['#6e6a70', '#97929a']];
const look = q => { const n = q.id | 0, l = SKIN[q.kind] ?? SKIN.laeufer; return { v: n % 6, skin: l[n % l.length], cloth: CLOTH[(n * 5 + 1) % 6] }; };
export const cap = (g, r, x, y, s) => { for (const [c, k, o] of [['#4a2810', 1.15, 0.5], ['#e2b172', 1, 0], ['#b8622a', 0.72, 0.1], ['#6e3614', 0.32, 0.2]]) { g.fillStyle = c; blob(g, x + o, y + o, s * k, s * k * 0.8, 9, r, 0.16); g.fill(); } }; // Pilzkappe
export const torso = (kind, L) => part(['rumpf', kind, L.v, L.skin[0]].join(), 44, 48, (g, r) => {
  const big = kind === 'brocken', w = big ? 1.18 : 1, [c] = L.cloth;
  solid(g, r, () => { g.beginPath(); g.moveTo(-9 * w, -9 * w); g.bezierCurveTo(-5, -14.5 * w, 3, -14 * w, 5.5 * w, -10 * w); g.bezierCurveTo(8.5 * w, -4, 8.5 * w, 5, 5 * w, 10.5 * w); g.bezierCurveTo(2, 14.5 * w, -5, 14 * w, -8.5 * w, 9 * w); for (let k = 0; k < 6; k++) g.lineTo((-9.4 - (k % 2) * (big ? 1.1 : 2.2) - r()) * w, (7 - k * 2.7) * w); g.closePath(); }, big ? '#7d5a2c' : c, { R: 15 * w, spots: [[BLOOD, 5, 2.6], ['#2a2118', 6, 1.7]] });
  if (big) for (const s of [-1, 1]) { line(g, '#c9b24a', 2.2, [[-9, s * 7], [7, s * 6]]); line(g, '#e9e2c0', 0.7, [[-9, s * 7], [7, s * 6]]); } // alte Arbeitsweste
  else for (let k = -1; k < 2; k++) if (L.v % 2) line(g, 'rgba(230,225,200,.22)', 1.1, [[-9, k * 6], [6, k * 6.6]]);
  for (let k = 0; k < 6; k++) curve(g, k % 2 ? 'rgba(6,10,12,.5)' : 'rgba(240,235,210,.22)', 0.7, [-7 + r() * 5, (r() - 0.5) * 20 * w], [0, (r() - 0.5) * 22 * w], [4, (r() - 0.5) * 18 * w]);
  // Aufgerissener Rücken: Fleisch, Rippen, Wirbel
  const s = L.v % 2 ? 1 : -1; g.fillStyle = '#2a0d0a'; blob(g, -4, s * 6 * w, 5.2, 3.9, 11, r, 0.35); g.fill(); g.fillStyle = '#7e2a1f'; blob(g, -4, s * 6 * w, 4.2, 3, 10, r, 0.35); g.fill();
  for (let k = 0; k < 4; k++) line(g, '#d9cfae', 0.9, [[-7.4 + k * 2.1, s * 6 * w - 2.4], [-6.8 + k * 2.1, s * 6 * w + 2.2]]);
  for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(225,214,180,.55)'; g.beginPath(); g.ellipse(-9 + k * 2.3, 0, 0.8, 1.2, 0, 0, TAU); g.fill(); }
  if (L.v % 3 === 0 || big) for (let k = 0; k < (big ? 7 : 3); k++) cap(g, r, -5 + r() * 7, -s * (4 + r() * 7) * w, 1.7 + r() * (big ? 2.4 : 1.4));
});
export const head = (kind, L) => part(['kopf', kind, L.v, L.skin[0]].join(), 30, 30, (g, r) => {
  g.fillStyle = 'rgba(6,8,8,.5)'; g.beginPath(); g.ellipse(-0.5, 1, 8.4, 7.9, 0, 0, TAU); g.fill();
  g.fillStyle = '#1d0c09'; g.beginPath(); g.ellipse(6.8, 0, 2.7, 3, 0, 0, TAU); g.fill(); for (let k = -2; k < 3; k++) { g.fillStyle = '#d9cfae'; g.fillRect(7.6 - Math.abs(k) * 0.4, k * 1.05 - 0.35, 1.2, 0.8); } // offener Kiefer
  solid(g, r, () => { g.beginPath(); g.moveTo(7, -2.6); g.bezierCurveTo(5, -7.6, -5, -8.2, -7.4, -3.6); g.bezierCurveTo(-8.6, -1, -8.6, 1.4, -7.2, 3.8); g.bezierCurveTo(-5, 8, 5, 7.6, 7, 2.6); g.quadraticCurveTo(8, 0, 7, -2.6); }, L.skin[0], { R: 8.5, x: -1, y: -2.6, hi: 'rgba(245,245,205,.5)', grain: 30, spots: [['#4c5a3c', 6, 1.2], [BLOOD, 3, 1.4], ['#d8d6a8', 4, 0.8]] });
  for (const s of [-1, 1]) { g.fillStyle = L.skin[0]; g.beginPath(); g.ellipse(0.6, s * 7.1, 1.7, 1.1, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(14,8,8,.9)'; g.beginPath(); g.ellipse(4.9, s * 2.7, 1.5, 1.6, 0, 0, TAU); g.fill(); }
  curve(g, 'rgba(20,24,14,.6)', 0.6, [3, -4.6], [4.2, -3.9], [6.2, -4]); curve(g, 'rgba(20,24,14,.6)', 0.6, [3, 4.6], [4.2, 3.9], [6.2, 4]);
  if (L.v !== 3 && kind !== 'spucker') for (let k = 0; k < 46; k++) { const a = Math.PI + (r() - 0.5) * 3.4, d = 2 + r() * 5; if (r() < 0.75) { const x = Math.cos(a) * d + 0.5, y = Math.sin(a) * d; line(g, ['#2a231c', '#4b3a28', '#6d675c', '#33291f', '#5a4a3a', '#1f1c1a'][L.v], 0.5 + r() * 0.4, [[x, y], [x - 1.5 - r() * 2, y + (r() - 0.5) * 2]]); } } // strähniges Haar
  const s = L.v % 2 ? -1 : 1; g.fillStyle = '#3a100c'; blob(g, -2, s * 3.2, 3.1, 2.3, 9, r, 0.35); g.fill(); g.fillStyle = L.v % 3 ? '#a8604f' : '#cfc5a2'; blob(g, -2.1, s * 3.1, 2.2, 1.5, 8, r, 0.3); g.fill(); if (L.v % 3) for (let k = 0; k < 3; k++) curve(g, '#6a1f18', 0.5, [-4, s * (2.4 + k * 0.7)], [-2, s * (3.4 + k * 0.4)], [0, s * (2.4 + k * 0.7)]); // Schädel offen
  if (kind === 'brocken') { for (let k = 0; k < 9; k++) cap(g, r, -6 + r() * 8, (r() - 0.5) * 11, 1.6 + r() * 2.2); } else if (L.v === 0 || L.v === 4) for (let k = 0; k < 4; k++) cap(g, r, -5 + r() * 4, -s * (1 + r() * 5), 1.2 + r() * 1.5);
});
/* Nachts erwacht der Pilz: Er bricht aus dem Rücken, die Haut wird dunkel, in den Rissen glüht es */
const DARK = { laeufer: ['#565b4c', '#a39c74'], spucker: ['#58682c', '#b9cf5a'], brocken: ['#5a4d42', '#a08a6c'] };
const bloom = (kind, v) => part(['ausbruch', kind, v % 3].join(), 56, 56, (g, r) => {
  const c = kind === 'spucker' ? ['#3d4a18', '#c4dc4e'] : ['#4a1c10', '#ff9440'];
  for (let k = 0; k < 13; k++) { const a = Math.PI + (r() - 0.5) * 3.5, l = 11 + r() * 8, x = -5 + r() * 4, y = (r() - 0.5) * 15; line(g, '#1c1410', 2.6, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]]); line(g, '#cdb27a', 1.2, [[x, y], [x + Math.cos(a) * l * 0.92, y + Math.sin(a) * l * 0.92]]); } // Knochenstacheln
  for (let k = 0; k < 7; k++) { const y = (r() - 0.5) * 20, p = [[-9 + r() * 4, y], [-3 + r() * 4, y + (r() - 0.5) * 7], [5 + r() * 2, y + (r() - 0.5) * 9]]; line(g, c[0], 2.8, p); line(g, c[1], 1, p); }
  for (let k = 0; k < 11; k++) cap(g, r, -8 + r() * 9, (r() - 0.5) * 21, 2 + r() * 3.4); for (let k = 0; k < 8; k++) { g.fillStyle = c[1]; g.beginPath(); g.arc(-7 + r() * 9, (r() - 0.5) * 20, 0.7 + r() * 0.8, 0, TAU); g.fill(); }
});
const maw = kind => part('rachen' + kind, 30, 30, (g, r) => { // der Schädel platzt vorn auf
  for (const s of [-1, 1]) { solid(g, r, () => poly(g, [[-2, s * 2], [4, s * 6.4], [11, s * 6], [13, s * 3.4], [7, s * 1.6]]), DARK[kind]?.[0] ?? '#565b4c', { R: 9, x: 4, y: s * 3, grain: 8, spots: [[BLOOD, 4, 1.2]] }); for (let k = 0; k < 4; k++) poly(g, [[5.4 + k * 2, s * (2 + k * 0.4)], [6.4 + k * 2, s * (2.2 + k * 0.4)], [5.9 + k * 2, s * (0.1 + k * 0.4)]]), g.fillStyle = '#efe5c4', g.fill(); }
  g.fillStyle = '#ff9440'; g.beginPath(); g.ellipse(4.6, 0, 1.6, 1.1, 0, 0, TAU); g.fill(); for (let k = 0; k < 5; k++) cap(g, r, -6 + r() * 5, (r() - 0.5) * 9, 1.6 + r() * 1.6);
});
/* Der Horcher: blind, ausgezehrt, statt Ohren zwei riesige Schwammfächer */
const ear = () => part('horchohr', 44, 44, (g, r) => { // Ansatz bei 0, wächst nach oben (−y)
  for (let k = 4; k >= 0; k--) { const w = 5 + k * 2.6, h = 6 + k * 3.4; solid(g, r, () => { g.beginPath(); g.moveTo(0, 3); g.bezierCurveTo(-w * 1.1, 0, -w, -h, -w * 0.2, -h - r() * 1.5); g.bezierCurveTo(w * 0.9, -h - 1, w * 1.1, -h * 0.3, 0, 3); }, ['#ffd9a0', '#d98a4a', '#a8552a', '#7c3a1e', '#4f2414'][k], { R: 12, y: -h * 0.6, grain: 8 }); }
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.19, l = 11 + r() * 5; line(g, 'rgba(255,226,170,.4)', 0.6, [[0, 1], [Math.cos(a) * l, Math.sin(a) * l]]); }
});
const husk = () => part('horcher', 60, 60, (g, r) => { // schmaler Rumpf mit offenem Rückgrat
  solid(g, r, () => { g.beginPath(); g.moveTo(-15, -4); g.bezierCurveTo(-10, -9, -2, -13, 5, -9.5); g.bezierCurveTo(9, -5, 9, 5, 5, 9.5); g.bezierCurveTo(-2, 13, -10, 9, -15, 4); g.closePath(); }, '#b9ae94', { R: 16, grain: 40, spots: [['#6a5a48', 9, 2.4], [BLOOD, 5, 2], ['#ded4b6', 6, 1.6]] });
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) curve(g, k % 2 ? 'rgba(48,32,24,.75)' : 'rgba(255,246,220,.5)', 1, [-10 + k * 2.8, s * 1.6], [-8 + k * 2.8, s * 6], [-5 + k * 2.8, s * (7 + k * 0.5)]);
  for (let k = 0; k < 9; k++) { const x = -15 + k * 2.4; g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(x, 0, 1.7, 2.6, 0, 0, TAU); g.fill(); poly(g, [[x - 0.7, -1.7], [x + 1.5, 0], [x - 0.7, 1.7], [x - 3, 0]]); g.fillStyle = '#e9dfbf'; g.fill(); }
  for (let k = 0; k < 7; k++) cap(g, r, -13 + r() * 14, (r() < 0.5 ? -1 : 1) * (4 + r() * 5), 1.4 + r() * 2);
});
const muzzle = () => part('horchkopf', 34, 34, (g, r) => { // keine Augen, nur ein langer Kiefer
  g.fillStyle = 'rgba(6,8,8,.5)'; g.beginPath(); g.ellipse(1, 1, 10, 7.4, 0, 0, TAU); g.fill();
  solid(g, r, () => { g.beginPath(); g.moveTo(14, -2); g.bezierCurveTo(8, -5, 3, -7.6, -4, -6); g.bezierCurveTo(-9, -4, -9, 4, -4, 6); g.bezierCurveTo(3, 7.6, 8, 5, 14, 2); g.closePath(); }, '#cbbf9f', { R: 11, x: 0, y: -3, grain: 24, spots: [['#7a6650', 5, 1.4], [BLOOD, 4, 1.2]] });
  line(g, '#2a0d0a', 2.4, [[5, 0], [14, 0]]); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { poly(g, [[5.6 + k * 1.5, s * 1.6], [6.8 + k * 1.5, s * 1.6], [6.2 + k * 1.5, -s * 0.3]]); g.fillStyle = '#f2ead0'; g.fill(); }
  for (const s of [-1, 1]) curve(g, 'rgba(70,46,34,.7)', 1.2, [1, s * 2], [4, s * 4.2], [7, s * 2.6]); // zugewachsene Augenhöhlen
});
function listener(g, q, T) {
  const up = q.wind > 0, run = q.hears ? 9 : 3.4, s = Math.sin(T * run), c = Math.cos(T * run), perk = q.hears ? 1.16 + Math.sin(T * 17) * 0.05 : 0.86 + Math.sin(T * 2) * 0.05, skin = ['#a2967a', '#dbcfae'];
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + s * 0.05); g.scale(1.72, 1.72); shadow(g, 18, 15, 4, 5);
  for (const o of [-1, 1]) arm(g, [-12, o * 4], [-14 - s * o * 4, o * 12], [-5 + s * o * 6, o * 14], 3.6, skin, skin); // läuft auf allen vieren
  for (const o of [-1, 1]) { const h = [up ? 13 : 22 + s * o * 5, o * (up ? 17 : 11 + c * 1.5)]; arm(g, [2, o * 9], [10 + s * o * 3, o * 17], h, 4.2, skin, skin); claw(g, h, -o * 0.2, 1.5, skin, 0.5); }
  put(g, husk()); const nod = q.hears ? Math.sin(T * 23) * 0.03 : Math.sin(T * 1.7) * 0.45;
  g.save(); g.translate(9, 0); g.rotate(nod); put(g, muzzle(), up ? 7 : 5, 0); for (const o of [-1, 1]) { g.save(); g.translate(1, o * 4.4); g.scale(1, -o); g.rotate(q.hears ? 0.35 : -0.15); put(g, ear(), 0, 0, 0, perk * 0.78); g.restore(); } g.restore();
  g.restore();
}

const sac = () => part('kehlsack', 40, 40, (g, r) => { // praller, durchscheinender Schleimsack
  const q = g.createRadialGradient(-3, -4, 1, 0, 0, 13); q.addColorStop(0, '#f2f7a6'); q.addColorStop(0.35, '#b9d24a'); q.addColorStop(0.8, '#6d8a2c'); q.addColorStop(1, '#3f5218');
  blob(g, 0, 0, 12.4, 12, 18, r, 0.06); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let k = 0; k < 9; k++) curve(g, 'rgba(96,40,30,.6)', 0.5 + r() * 0.5, [(r() - 0.5) * 24, (r() - 0.5) * 24], [(r() - 0.5) * 14, (r() - 0.5) * 14], [(r() - 0.5) * 24, (r() - 0.5) * 24]); for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(235,248,150,.4)'; g.beginPath(); g.arc((r() - 0.5) * 18, (r() - 0.5) * 18, 0.7 + r() * 1.6, 0, TAU); g.fill(); } g.restore();
  g.fillStyle = 'rgba(255,255,235,.75)'; g.beginPath(); g.ellipse(-4, -5, 3, 1.5, -0.6, 0, TAU); g.fill(); blob(g, 0, 0, 12.4, 12, 18, () => 0, 0); g.strokeStyle = 'rgba(30,40,8,.7)'; g.lineWidth = 0.7; g.stroke();
});

export function zombie(g, q, T, night) {
  if (BEASTS[q.kind]) return BEASTS[q.kind](g, q, T); if (q.kind === 'knaeuel') return knot(g, q, T); if (q.kind === 'banshee') return banshee(g, q, T); if (q.kind === 'irrlicht') return lurker(g, q, T); if (q.kind === 'jaeger') return listener(g, q, T);
  const mut = q.mut ? 1 : 0, turn = q.turning > 0 ? 1 - q.turning / 1.3 : 0, L = look(q); if (mut) L.skin = DARK[q.kind ?? 'laeufer'];
  const kind = q.kind ?? 'laeufer', big = kind === 'brocken', spit = kind === 'spucker', w = big ? 1.55 : 1, f = q.awake ? (big ? 4.2 : 6.5) : 1.2, s = Math.sin(T * f + q.ph), c = Math.cos(T * f + q.ph), wind = q.wind > 0 ? 1 : 0, up = q.awake ? 1 : 0.35;
  const big_ = 1 + (mut ? 0.2 : turn * 0.2), jerk = turn ? Math.sin(T * 60) * 1.8 : 0; g.save(); g.translate(q.x + jerk, q.y); g.rotate(q.a + s * 0.07 + jerk * 0.09); g.scale(SCALE * w * big_, SCALE * w * big_); shadow(g, 14, 13);
  const shoe = boot(['#3a3129', '#25292b', '#4a4038'][L.v % 3]); put(g, shoe, -2 + s * 5 * up, -4.6, 0.12); put(g, shoe, -2 - s * 4 * up, 4.8, -0.2);
  const dw = big ? 7.4 : 4.6, arms = (o, k) => { const y = o * 11.5, reach = (q.awake ? 17 : 8) + (wind ? -7 : 0) + k * 3, h = [reach, o * (7 + (wind ? 5 : 0)) + c * 1.6]; arm(g, [0, y], [7 + k * 1.4, y + o * 2.6], h, dw, L.cloth, L.skin); claw(g, h, (o < 0 ? 0.2 : -0.2) + k * 0.25, big ? (mut ? 1.55 : 1.35) : mut ? 1.6 : 1, L.skin, mut ? 0.5 : undefined); };
  if (spit) { arms(-1, s * 0.6); arms(1, c * 0.6); } else { arms(-1, s); arms(1, -s); }
  put(g, torso(kind, L)); if (mut || turn > 0.25) { g.globalAlpha = mut || (turn - 0.25) / 0.75; put(g, bloom(kind, L.v), 0, 0, 0, (mut ? 1 : 0.4 + turn * 0.6) * (0.96 + Math.sin(T * 5 + q.ph) * 0.04)); g.globalAlpha = 1; } const nod = Math.sin(T * f * 0.5 + q.ph) * 0.16;
  if (spit) { const puff = 0.72 + Math.sin(T * 2.6 + q.ph) * 0.06 + (wind ? (0.6 - q.wind) * 0.75 : 0); put(g, sac(), 3.4, 0, T * 0.1, Math.min(1.12, puff)); }
  put(g, head(kind, L), (spit ? 9 : big ? 5 : 6) + (wind ? 2 : 0), nod * 6, nod, big ? 0.86 : 1); if (mut && !spit) put(g, maw(kind), (big ? 5 : 6) + (wind ? 2 : 0), nod * 6, nod, big ? 0.9 : 1);
  if (spit) { g.strokeStyle = 'rgba(185,210,74,.85)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(16.5, nod * 6); g.quadraticCurveTo(20, nod * 8 + s * 1.5, 21 + c * 2, nod * 8 + s * 3); g.stroke(); if (wind) { g.fillStyle = '#d7ee6a'; g.beginPath(); g.arc(18, nod * 6, 2 + (0.6 - q.wind) * 5, 0, TAU); g.fill(); } }
  g.restore();
}

// Das Knäuel: vier ineinander verwachsene Untote. Mit jedem, der sich losreißt, fehlt einer
const CREW = [{ a: 0.15, d: 12, t: 0.1, id: 1 }, { a: 1.75, d: 13, t: 2.1, id: 2 }, { a: 3.3, d: 12, t: 2.9, id: 4 }, { a: 4.75, d: 13, t: 4.3, id: 3 }];
const crew = q => CREW.slice(0, 4 - (q.torn ?? 0));
const mass = () => part('masse', 90, 90, (g, r) => {
  for (let k = 0; k < 16; k++) { const a = r() * TAU, d = 22 + r() * 16; g.globalAlpha = 0.5; g.fillStyle = k % 3 ? '#5a1914' : '#6d8a2c'; blob(g, Math.cos(a) * d, Math.sin(a) * d, 3 + r() * 5, 2 + r() * 4, 7, r, 0.4, a); g.fill(); } g.globalAlpha = 1;
  solid(g, r, () => blob(g, 0, 0, 27, 25, 17, rng(4), 0.2), '#76493c', { R: 27, grain: 90, spots: [[BLOOD, 12, 4], ['#a9705c', 12, 3], ['#8b9a70', 10, 3.4]] });
  for (let k = 0; k < 22; k++) { const a = r() * TAU; curve(g, k % 2 ? 'rgba(60,14,12,.7)' : 'rgba(214,150,126,.45)', 0.7 + r(), [Math.cos(a) * 24, Math.sin(a) * 22], [(r() - 0.5) * 18, (r() - 0.5) * 18], [Math.cos(a + 2) * 22, Math.sin(a + 2) * 22]); }
});
const ropes = () => part('straenge', 90, 90, (g, r) => { // Sehnen und Pilzfäden halten alles zusammen
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * 0.4, b = a + 2 + r() * 1.6, p = [Math.cos(a) * 25, Math.sin(a) * 24], q = [Math.cos(b) * 25, Math.sin(b) * 24], m = [(r() - 0.5) * 16, (r() - 0.5) * 16], w = 1.6 + r() * 2.2; curve(g, 'rgba(14,6,6,.7)', w + 1.4, p, m, q); curve(g, k % 3 ? '#8c4a3d' : '#c9ad7e', w, p, m, q); curve(g, 'rgba(255,226,190,.4)', w * 0.3, [p[0], p[1] - 0.6], [m[0], m[1] - 0.6], [q[0], q[1] - 0.6]); }
  for (let k = 0; k < 17; k++) { const a = r() * TAU, d = r() * 21; cap(g, r, Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 3.6); }
});
function knot(g, q, T) {
  const up = q.awake ? 1 : 0.4, roll = q.dash > 0 ? T * 9 : Math.sin(T * 1.1) * 0.22, wind = q.wind > 0, all = crew(q), size = 1.34 - (q.torn ?? 0) * 0.07 + Math.sin(T * 2.2) * 0.015 + (wind ? 0.06 : 0);
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + roll); g.scale(size, size); shadow(g, 33, 32, 4, 5);
  for (const o of all) { // Arme und Beine ragen nach allen Seiten heraus
    const L = look({ id: o.id }), s = Math.sin(T * 5 * up + o.id * 2), x = Math.cos(o.a), y = Math.sin(o.a);
    g.save(); g.translate(x * o.d, y * o.d); g.rotate(o.a - 0.9); put(g, boot('#2f2a26'), 21 + s * 3, 3); g.restore();
    g.save(); g.translate(x * o.d, y * o.d); g.rotate(o.a);
    for (const e of [-1, 1]) { const h = [23 + s * e * 4 + (wind ? 6 : 0), e * (13 + s * 2)]; arm(g, [2, e * 9], [13, e * 14], h, 5, L.cloth, L.skin); claw(g, h, e * 0.1 + s * 0.3, 1.15, L.skin, 0.5); }
    g.restore();
  }
  put(g, mass(), 0, 0, 0, 0.8 + all.length * 0.05);
  for (const o of all) { const L = look({ id: o.id }), n = Math.sin(T * 2.4 + o.id * 1.7) * 0.2; g.save(); g.translate(Math.cos(o.a) * o.d, Math.sin(o.a) * o.d); g.rotate(o.a + n * 0.4); put(g, torso('laeufer', L), 0, 0, 0, 0.95); g.restore(); }
  put(g, ropes(), 0, 0, 0, 0.86);
  for (const o of all) { const L = look({ id: o.id }), n = Math.sin(T * 2.4 * up + o.id * 1.7) * 0.35; g.save(); g.translate(Math.cos(o.a) * (o.d + 9), Math.sin(o.a) * (o.d + 9)); g.rotate(o.a + n); put(g, head('laeufer', L), 0, 0, 0, 1.12); g.restore(); }
  g.restore();
}
// Wo die Augen im Dunkeln glimmen
export function eyes(q, T) {
  const at = (x, y, a, f, s, r) => [-1, 1].map(e => [x + Math.cos(a) * f - Math.sin(a) * s * e, y + Math.sin(a) * f + Math.cos(a) * s * e, r]);
  if (q.kind === 'jaeger' || q.kind === 'irrlicht') return []; // blind, oder nur an der Leuchtangel zu erkennen
  if (q.kind === 'banshee') return q.fade > 0 ? [] : at(q.x, q.y, q.a, 18.5, 4.4, 2);
  if (BEASTS[q.kind]) return beastEyes(q, T);
  if (q.kind !== 'knaeuel') { const w = (q.kind === 'brocken' ? 1.55 : 1) * (q.mut ? 1.2 : 1); return at(q.x, q.y, q.a, (q.kind === 'spucker' ? 14 : 11) * SCALE * w, 2.7 * SCALE * w, 1.25 * w); }
  const roll = q.a + (q.dash > 0 ? T * 9 : Math.sin(T * 1.1) * 0.22), s = 1.34;
  return crew(q).flatMap(o => { const a = roll + o.a, d = (o.d + 9) * s; return at(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, a + Math.sin(T * 2.4 * (q.awake ? 1 : 0.4) + o.id * 1.7) * 0.35, 5.5 * s, 3 * s, 1.35); });
}
// Liegen bleibt, was gefallen ist
const corpseArt = (kind, v) => part(['leiche', kind, v].join(), 80, 80, (g, r) => {
  const L = look({ id: v, kind }), ears = kind === 'jaeger', w = kind === 'brocken' || ears ? 1.4 : 1; if (ears) L.skin = ['#a2967a', '#dbcfae']; g.fillStyle = 'rgba(74,16,12,.75)'; blob(g, 2, 1, 24 * w, 17 * w, 26, r, 0.24); g.fill(); g.fillStyle = kind === 'spucker' ? 'rgba(122,146,48,.7)' : 'rgba(40,8,6,.6)'; blob(g, 3, 0, 15 * w, 11 * w, 20, r, 0.25); g.fill();
  g.scale(w, w); for (const [a, b, h] of [[[-6, -4], [-15, -7], [-24, -4]], [[-6, 4], [-16, 8], [-22, 13]]]) arm(g, a, b, h, 6, ['#3a3f42', '#565d60'], ['#3a3f42', '#565d60']);
  for (const [a, b, h, t] of [[[0, -10], [9, -16], [18, -14], 0.3], [[0, 10], [-3, 19], [5, 24], 1]]) { arm(g, a, b, h, 4.6, L.cloth, L.skin); claw(g, h, t, 1, L.skin); }
  if (ears) { put(g, husk()); for (const o of [-1, 1]) { g.save(); g.translate(8, 2 + o * 4); g.scale(1, -o); put(g, ear(), 0, 0, 0.9, 0.7); g.restore(); } put(g, muzzle(), 11, 3, 0.9); } else { put(g, torso(kind, L)); put(g, head(kind, L), 9, 3, 0.9); } g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,20,20,.34)'; g.fillRect(-60, -60, 120, 120);
});
export const corpse = (g, o) => { if (beastCorpse(g, o)) return; g.globalAlpha = Math.min(1, o.t * 5); put(g, corpseArt(o.kind ?? 'laeufer', o.v), o.x, o.y, o.a, SCALE); g.globalAlpha = 1; };
export function glob(g, q, T) { // fliegender Schleim
  if (q.ghost) return wisp(g, q, T);
  const a = Math.atan2(q.vy, q.vx); g.save(); g.translate(q.x, q.y); g.rotate(a);
  g.fillStyle = 'rgba(4,9,11,.35)'; g.beginPath(); g.ellipse(-2, 8, 8, 4, 0, 0, TAU); g.fill();
  for (const [c, k] of [['#4c6418', 1], ['#a9c43e', 0.8], ['#eef7a0', 0.34]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-15 * k, Math.sin(T * 30) * 2); g.quadraticCurveTo(0, -8 * k, 6 * k, -3 * k); g.quadraticCurveTo(9 * k, 0, 6 * k, 3 * k); g.quadraticCurveTo(0, 8 * k, -15 * k, Math.sin(T * 30) * 2); g.fill(); }
  g.restore();
}
