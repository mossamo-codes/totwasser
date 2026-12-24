// Figuren von oben: Männchen, Läufer, Spucker, Brocken und das Knäuel.
// Körperteile werden einmal groß mit Schatten, Falten und Flecken gemalt und danach nur noch bewegt.
import { TAU, lerp, canvas, blob, poly } from './paint.js';
import { rng } from './world.js';

const Q = 5; // Bildpunkte je Einheit
const cache = {};
function part(key, w, h, draw) { // Ursprung in der Mitte
  return (cache[key] ??= (() => { const c = canvas(w * Q, h * Q), g = c.getContext('2d'); g.scale(Q, Q); g.translate(w / 2, h / 2); g.lineCap = g.lineJoin = 'round'; draw(g, rng([...key].reduce((n, q) => n * 31 + q.charCodeAt(0) | 0, 7))); return { c, w, h }; })());
}
const put = (g, p, x = 0, y = 0, a = 0, s = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (s !== 1) g.scale(s, s); g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); };

// Eine Form füllen und plastisch machen: heller Buckel, dunkler Rand, dazu Körnung im Stoff oder auf der Haut
function solid(g, r, shape, base, { hi = 'rgba(255,245,210,.34)', lo = 'rgba(8,14,18,.62)', grain = 26, spots = [], R = 13, x = -1.5, y = -2 } = {}) {
  shape(); g.fillStyle = base; g.fill(); g.save(); g.clip();
  for (let k = 0; k < grain; k++) { g.globalAlpha = 0.05 + r() * 0.13; g.fillStyle = r() < 0.5 ? '#0a1012' : '#fff2cf'; blob(g, (r() - 0.5) * R * 2.4, (r() - 0.5) * R * 2.4, 0.5 + r() * 2.4, 0.4 + r() * 1.3, 5, r, 0.4, r() * 3); g.fill(); }
  for (const [c, n, s] of spots) for (let k = 0; k < n; k++) { g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = c; blob(g, (r() - 0.5) * R * 1.8, (r() - 0.5) * R * 1.8, s * (0.4 + r()), s * (0.3 + r() * 0.8), 7, r, 0.5, r() * 3); g.fill(); }
  g.globalAlpha = 1;
  const q = g.createRadialGradient(x, y, R * 0.1, 0, 0, R * 1.15); q.addColorStop(0, hi); q.addColorStop(0.42, 'rgba(0,0,0,0)'); q.addColorStop(1, lo); g.fillStyle = q; g.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  g.restore(); shape(); g.strokeStyle = 'rgba(6,10,12,.75)'; g.lineWidth = 0.7; g.stroke();
}
const line = (g, c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of pts) g.lineTo(...p); g.stroke(); };
const curve = (g, c, w, a, b, d) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...d); g.stroke(); };

// Arm aus zwei Gliedern mit Licht auf der Oberseite
function arm(g, a, e, h, w, sleeve, skin) {
  for (const [c, k, o] of [['rgba(6,10,12,.85)', 1.35, 0], [sleeve[0], 1, 0], [sleeve[1], 0.42, -w * 0.18]]) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] + o); g.lineTo(e[0], e[1] + o); g.stroke(); }
  for (const [c, k, o] of [['rgba(6,10,12,.85)', 1.12, 0], [skin[0], 0.8, 0], [skin[1], 0.3, -w * 0.14]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(e[0], e[1] + o); g.lineTo(h[0], h[1] + o); g.stroke(); }
}
function claw(g, h, a, s, skin, spread = 0.42) { // Hand mit krummen Fingern
  g.lineCap = 'round';
  for (const [c, k] of [['rgba(6,10,12,.85)', 1], [skin[0], 0.55]]) for (let i = -1.5; i < 2; i++) { const t = a + i * spread, u = t - i * 0.25; g.strokeStyle = c; g.lineWidth = 2 * s * k; g.beginPath(); g.moveTo(...h); g.lineTo(h[0] + Math.cos(t) * 3.6 * s, h[1] + Math.sin(t) * 3.6 * s); g.lineTo(h[0] + Math.cos(t) * 3.6 * s + Math.cos(u) * 2.6 * s, h[1] + Math.sin(t) * 3.6 * s + Math.sin(u) * 2.6 * s); g.stroke(); }
  g.fillStyle = skin[1]; g.beginPath(); g.arc(h[0], h[1], 1.7 * s, 0, TAU); g.fill();
}
const shadow = (g, rx, ry, x = 3, y = 4) => { g.fillStyle = 'rgba(4,9,11,.36)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x * 0.7, y * 0.7, rx * 0.8, ry * 0.8, 0, 0, TAU); g.fill(); };
const boot = c => part('boot' + c, 18, 12, (g, r) => { solid(g, r, () => { g.beginPath(); g.moveTo(-6, -2.8); g.quadraticCurveTo(4, -4, 6.4, -1.4); g.quadraticCurveTo(7.4, 0.4, 6.2, 2); g.quadraticCurveTo(3, 3.8, -6, 2.8); g.closePath(); }, c, { R: 7, grain: 10 }); line(g, 'rgba(0,0,0,.5)', 0.7, [[2.6, -2.9], [3.2, 2.9]]); });

/* ---------- Männchen ---------- */
const OIL = ['#c8932b', '#f0cb62'];
const jacket = () => part('jacke', 34, 40, (g, r) => {
  solid(g, r, () => { g.beginPath(); g.moveTo(-8, -10); g.bezierCurveTo(-5, -15.5, 3, -15.5, 5.5, -11); g.bezierCurveTo(8.5, -5, 8.5, 5, 5.5, 11); g.bezierCurveTo(3, 15.5, -5, 15.5, -8, 10); g.bezierCurveTo(-10.5, 4, -10.5, -4, -8, -10); }, '#d2a036', { R: 15, spots: [['#7a5418', 5, 2], ['#4a3a1c', 3, 1.3]] });
  for (const s of [-1, 1]) { curve(g, 'rgba(90,56,10,.75)', 0.8, [-7, s * 9], [-2, s * 6.5], [4, s * 10]); curve(g, 'rgba(90,56,10,.6)', 0.7, [-9, s * 4], [-4, s * 4.6], [-1, s * 8]); curve(g, 'rgba(255,240,180,.7)', 0.7, [-4, s * 13], [0, s * 13.9], [4, s * 11]); curve(g, 'rgba(90,56,10,.65)', 0.9, [5.4, s * 10.6], [0, s * 9], [-2, s * 12.6]); line(g, '#dfe6d8', 1.5, [[-5.4, s * 9.2], [-4.4, s * 13.2]]); line(g, '#8d9994', 0.5, [[-4.5, s * 9.2], [-3.5, s * 13.2]]); }
  line(g, 'rgba(70,42,8,.8)', 0.8, [[-1, 0], [8, 0]]); for (const x of [3, 6]) { g.fillStyle = '#5a3a14'; g.fillRect(x - 0.5, 0.7, 1.3, 1.3); }
  g.fillStyle = 'rgba(60,36,8,.5)'; g.beginPath(); g.ellipse(-1.5, 0, 8, 8.2, 0, 0, TAU); g.fill(); // Kragen
});
const vest = n => part('weste' + n, 34, 40, (g, r) => {
  const c = ['', '#4c665f', '#57615d', '#2f3a3d'][n];
  solid(g, r, () => { g.beginPath(); g.moveTo(-7, -9); g.quadraticCurveTo(0, -12, 5, -9); g.quadraticCurveTo(7.6, 0, 5, 9); g.quadraticCurveTo(0, 12, -7, 9); g.quadraticCurveTo(-9, 0, -7, -9); }, c, { R: 13 });
  for (const y of [-7.5, -3, 3, 7.5]) { g.fillStyle = 'rgba(10,16,18,.55)'; g.fillRect(3, y - 1.9, 4, 3.8); g.fillStyle = 'rgba(220,235,215,.28)'; g.fillRect(3, y - 1.9, 4, 0.8); }
  if (n > 1) for (const s of [-1, 1]) solid(g, r, () => { g.beginPath(); g.ellipse(-2, s * 11.5, 5.4, 3.2, s * 0.2, 0, TAU); }, n > 2 ? '#414e52' : '#6d7872', { R: 12, y: s * 11, grain: 4 });
});
const pack = n => part('ranzen' + n, 34, 40, (g, r) => {
  const w = 7 + n * 1.1, h = 8.5 + n * 1.2;
  solid(g, r, () => { g.beginPath(); g.moveTo(-w, -h + 2); g.quadraticCurveTo(-w, -h, -w + 2, -h); g.lineTo(5, -h); g.lineTo(5, h); g.lineTo(-w + 2, h); g.quadraticCurveTo(-w, h, -w, h - 2); g.closePath(); }, ['#6a4f36', '#5f5a3c', '#4d5a45', '#3f4d50'][n], { R: 12, spots: [['#2b2016', 4, 1.6]] });
  for (const s of [-1, 1]) { line(g, 'rgba(20,14,8,.7)', 1.5, [[-w + 1, s * h * 0.45], [5, s * h * 0.45]]); g.fillStyle = '#d8b25a'; g.fillRect(-w + 2, s * h * 0.45 - 0.9, 1.8, 1.8); }
  curve(g, 'rgba(255,235,190,.35)', 0.7, [-w + 2, -h + 1.4], [0, -h + 0.7], [4, -h + 1.4]); line(g, 'rgba(20,14,8,.55)', 0.8, [[-1, -h + 1], [-1, h - 1]]);
  solid(g, r, () => { g.beginPath(); g.ellipse(-w - 0.5, 0, 2.7, h * 0.92, 0, 0, TAU); }, '#8a9076', { R: 9, x: -w, grain: 8 }); for (const y of [-h * 0.5, h * 0.5]) line(g, '#3a2a1a', 1, [[-w - 3, y], [-w + 2, y]]); // Schlafrolle
});
const hat = () => part('hut', 30, 30, (g, r) => {
  g.fillStyle = 'rgba(30,18,4,.45)'; g.beginPath(); g.ellipse(-0.4, 0.8, 9.6, 9.4, 0, 0, TAU); g.fill();
  solid(g, r, () => { g.beginPath(); g.ellipse(6, 0, 3.6, 3.7, 0, 0, TAU); }, '#c98f66', { R: 9, x: 6, y: -1, grain: 6 }); // Gesicht unter der Krempe
  g.fillStyle = '#4b2f1c'; g.beginPath(); g.ellipse(7.6, 0, 1.9, 3.1, 0, 0, TAU); g.fill(); g.fillStyle = '#dca57c'; g.beginPath(); g.ellipse(9, 0, 1.3, 0.9, 0, 0, TAU); g.fill(); // Bart und Nase
  solid(g, r, () => { g.beginPath(); g.moveTo(7, -4.4); g.bezierCurveTo(3, -9.6, -8, -9.6, -10.6, -4); g.bezierCurveTo(-12, -1, -12, 1, -10.6, 4); g.bezierCurveTo(-8, 9.6, 3, 9.6, 7, 4.4); g.quadraticCurveTo(8, 0, 7, -4.4); }, '#d9a83c', { R: 10, spots: [['#8a6220', 4, 1.6]] });
  solid(g, r, () => { g.beginPath(); g.ellipse(-1.6, 0, 6.3, 6, 0, 0, TAU); }, '#e8bd4c', { R: 7, x: -3.4, y: -2.4, hi: 'rgba(255,252,225,.75)', grain: 10 });
  for (const a of [-0.9, 0, 0.9]) curve(g, 'rgba(110,70,14,.65)', 0.7, [-7.4, Math.sin(a) * 2], [-2, Math.sin(a) * 4.6], [4.2, Math.sin(a) * 5]); curve(g, 'rgba(80,48,8,.7)', 0.8, [4.4, -3.2], [6, 0], [4.4, 3.2]);
});
const STEEL = ['#8d9994', '#a9b4ac', '#c9d2c6', '#e8dcb4'];
// Farbstufen: Klinge, Schneide, Schatten, Griff
const HUES = [null, ['#63a94e', '#d6f5c4', '#2c5a24', '#5a4a2a'], ['#5fb2f5', '#e2f4ff', '#1c4f86', '#2b3f55'], ['#a56be0', '#efdcff', '#4d2480', '#3b2c4a'], ['#f0902e', '#ffe7c0', '#8a3f0c', '#4a2c1a'], ['#a9ecff', '#ffffff', '#4f93ad', '#3a5560']];
const weaponArt = (k, sharp, tier) => part(['w', k, sharp, tier | 0].join('-'), 72, 30, (g, r) => { // Griff bei 0, zeigt nach rechts
  if (k === 'faust') return;
  const hue = HUES[tier | 0], steel = hue?.[0] ?? STEEL[sharp], edge = hue?.[1] ?? '#f4f6ea', dark = hue?.[2] ?? '#3d4845', wood = hue?.[3] ?? '#8a6039', form = (c, pts, o) => solid(g, r, () => poly(g, pts), c, { R: 16, grain: 12, x: 10, ...o });
  if (k === 'messer') { form(wood, [[-3, -1.8], [6, -2], [6, 2], [-3, 1.8]]); form(dark, [[6, -3.2], [8, -3.2], [8, 3.2], [6, 3.2]]); form(steel, [[8, -2.3], [18, -2], [23, 1.2], [8, 2.2]]); line(g, edge, 0.8, [[8.5, 1.7], [16, 1.6], [22, 1]]); for (const x of [0, 3]) { g.fillStyle = '#d8b25a'; g.fillRect(x, -0.5, 1, 1); } }
  else if (k === 'brechstange') { form('#5b6967', [[-3, -1.4], [24, -1.4], [29, -6.5], [31.5, -4.4], [26, 1.4], [-3, 1.4]]); line(g, '#b9c6bf', 0.7, [[-2, -0.6], [24.4, -0.6], [29.4, -5.4]]); line(g, '#a8432c', 2.4, [[2, 0], [9, 0]]); }
  else if (k === 'axt') { form(wood, [[-4, -1.6], [25, -1.4], [25, 1.4], [-4, 1.6]]); for (const x of [0, 4, 8]) line(g, 'rgba(30,16,6,.6)', 0.6, [[x, -1.4], [x + 2, 1.4]]); form(steel, [[17, -1.8], [25.5, -1.8], [26, 1.8], [17, 1.8]]); form(steel, [[17.6, -1.6], [24.6, -1.6], [28.6, -9 - sharp], [22, -10.6 - sharp], [14.4, -8.4 - sharp]]); line(g, edge, 1.1, [[14.6, -8.2 - sharp], [22, -10.2 - sharp], [28.4, -8.8 - sharp]]); }
  else if (k === 'pistole') { form('#23292b', [[1, -2.3], [16, -2.3], [16, 1.9], [1, 1.9]]); line(g, hue?.[0] ?? '#7b8886', 1.1, [[2, -1.3], [15.4, -1.3]]); for (const x of [2.6, 3.8, 5]) line(g, '#0c1012', 0.5, [[x, -2], [x, 1.6]]); g.fillStyle = '#0c1012'; g.fillRect(15.2, -1, 1.6, 1.6); }
  else { form(wood, [[-9, -2.4], [1, -2], [1, 2], [-9, 2.8]]); form('#23292b', [[0, -2.6], [17, -2.6], [17, 2.4], [0, 2.4]]); form('#39433f', [[17, -1.9], [25, -1.7], [25, 1.7], [17, 1.9]]); line(g, '#15191b', 1.8, [[25, 0], [32, 0]]); line(g, hue?.[0] ?? '#7b8886', 1, [[1, -1.7], [24, -1.3]]); form('#15191b', [[8, 2], [12, 2], [13.4, 8], [9.6, 8.4]]); form('#15191b', [[5, -4.6], [12, -4.6], [12, -2.4], [5, -2.4]]); g.fillStyle = '#8fe0bd'; g.fillRect(11.4, -4.2, 0.9, 1.4); }
});
const SCALE = 1.24;
export function man(g, m, S, tier) {
  const { gear } = S, k = S.weapon, step = Math.sin(m.walk * 1.6), s = step * 5, sw = m.swing > 0 ? 1 - m.swing / 0.24 : -1, gun = k === 'pistole' || k === 'gewehr', kick = (m.recoil ?? 0) * 50, hold = m.search ? Math.sin(m.search.p * 30) * 2 : 0;
  g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.scale(SCALE, SCALE); shadow(g, 14, 14);
  put(g, boot('#2d302d'), 1 + s, -5); put(g, boot('#2d302d'), 1 - s, 5);
  g.rotate(step * 0.05); put(g, pack(gear.rucksack ?? 0), -9, 0);
  // Linker Arm mit Taschenlampe, rechter Arm mit Waffe
  const torch = gun && k === 'gewehr' ? [15, -1.5] : [12 + hold, -9.5];
  arm(g, [-1, -11], [6, -13], torch, 5.4, OIL, ['#4a3a2a', '#7d6248']);
  if (k !== 'gewehr') { g.fillStyle = '#15191b'; g.fillRect(11 + hold, -11.4, 9, 4); g.fillStyle = '#4c5a58'; g.fillRect(11 + hold, -11.4, 9, 1.2); g.fillStyle = '#2b3537'; g.fillRect(18 + hold, -12.2, 3, 5.6); g.fillStyle = '#fff3cf'; g.fillRect(20.4 + hold, -11.8, 1.2, 4.8); }
  g.save();
  if (gun) { g.translate(-kick * 0.6, 0); arm(g, [-1, 11], [5, 12], [10, 6], 5.4, OIL, ['#4a3a2a', '#7d6248']); put(g, weaponArt(k, 0, tier), k === 'gewehr' ? 9 : 10, 5.4); }
  else { const w = sw >= 0 ? lerp(1.35, -1.55, sw) : 0.3 + step * 0.06; g.translate(-1, 9); g.rotate(w); arm(g, [0, 2], [7, 4.4], [13, 0], 5.4, OIL, ['#4a3a2a', '#7d6248']); put(g, weaponArt(k, gear.axt, tier), 13, 0, -0.15 - (sw >= 0 ? 0.3 : 0)); }
  g.restore();
  put(g, jacket()); if (gear.weste) put(g, vest(gear.weste)); put(g, hat(), 1, 0, -step * 0.05);
  g.restore();
  if (sw >= 0) { // Schwungspur
    g.save(); g.translate(m.x, m.y); g.rotate(m.a); const e = lerp(1.2, -1.2, sw), f = Math.min(1.2, e + 1.2);
    for (let n = 0; n < 6; n++) { g.globalAlpha = 0.16 * (1 - sw); g.strokeStyle = HUES[tier | 0]?.[1] ?? '#fffbe8'; g.lineWidth = 3 + n * 2.4; g.beginPath(); g.arc(0, 0, 44 - n * 1.6, e, lerp(e, f, 1 - n / 7)); g.stroke(); } g.restore();
  }
}

// Überlebende: gleiche Bauart wie das Männchen, eigene Jacke, Haut und Frisur
const FOLK = { nele: ['#7a3d34', 1, 3], bosse: ['#4f5a3c', 2, 4], yusuf: ['#d8cfb4', 3, 5], ada: ['#c8932b', 4, 1], oda: ['#4d5d73', 1, 3], hinnerk: ['#b98c2b', 0, 3], levke: ['#6f3f58', 2, 5] };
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
const cap = (g, r, x, y, s) => { for (const [c, k, o] of [['#4a2810', 1.15, 0.5], ['#e2b172', 1, 0], ['#b8622a', 0.72, 0.1], ['#6e3614', 0.32, 0.2]]) { g.fillStyle = c; blob(g, x + o, y + o, s * k, s * k * 0.8, 9, r, 0.16); g.fill(); } }; // Pilzkappe
const torso = (kind, L) => part(['rumpf', kind, L.v, L.skin[0]].join(), 44, 48, (g, r) => {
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
const head = (kind, L) => part(['kopf', kind, L.v, L.skin[0]].join(), 30, 30, (g, r) => {
  g.fillStyle = 'rgba(6,8,8,.5)'; g.beginPath(); g.ellipse(-0.5, 1, 8.4, 7.9, 0, 0, TAU); g.fill();
  g.fillStyle = '#1d0c09'; g.beginPath(); g.ellipse(6.8, 0, 2.7, 3, 0, 0, TAU); g.fill(); for (let k = -2; k < 3; k++) { g.fillStyle = '#d9cfae'; g.fillRect(7.6 - Math.abs(k) * 0.4, k * 1.05 - 0.35, 1.2, 0.8); } // offener Kiefer
  solid(g, r, () => { g.beginPath(); g.moveTo(7, -2.6); g.bezierCurveTo(5, -7.6, -5, -8.2, -7.4, -3.6); g.bezierCurveTo(-8.6, -1, -8.6, 1.4, -7.2, 3.8); g.bezierCurveTo(-5, 8, 5, 7.6, 7, 2.6); g.quadraticCurveTo(8, 0, 7, -2.6); }, L.skin[0], { R: 8.5, x: -1, y: -2.6, hi: 'rgba(245,245,205,.5)', grain: 30, spots: [['#4c5a3c', 6, 1.2], [BLOOD, 3, 1.4], ['#d8d6a8', 4, 0.8]] });
  for (const s of [-1, 1]) { g.fillStyle = L.skin[0]; g.beginPath(); g.ellipse(0.6, s * 7.1, 1.7, 1.1, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(14,8,8,.9)'; g.beginPath(); g.ellipse(4.9, s * 2.7, 1.5, 1.6, 0, 0, TAU); g.fill(); }
  curve(g, 'rgba(20,24,14,.6)', 0.6, [3, -4.6], [4.2, -3.9], [6.2, -4]); curve(g, 'rgba(20,24,14,.6)', 0.6, [3, 4.6], [4.2, 3.9], [6.2, 4]);
  if (L.v !== 3 && kind !== 'spucker') for (let k = 0; k < 46; k++) { const a = Math.PI + (r() - 0.5) * 3.4, d = 2 + r() * 5; if (r() < 0.75) { const x = Math.cos(a) * d + 0.5, y = Math.sin(a) * d; line(g, ['#2a231c', '#4b3a28', '#6d675c', '#33291f', '#5a4a3a', '#1f1c1a'][L.v], 0.5 + r() * 0.4, [[x, y], [x - 1.5 - r() * 2, y + (r() - 0.5) * 2]]); } } // strähniges Haar
  const s = L.v % 2 ? -1 : 1; g.fillStyle = '#3a100c'; blob(g, -2, s * 3.2, 3.1, 2.3, 9, r, 0.35); g.fill(); g.fillStyle = L.v % 3 ? '#a8604f' : '#cfc5a2'; blob(g, -2.1, s * 3.1, 2.2, 1.5, 8, r, 0.3); g.fill(); if (L.v % 3) for (let k = 0; k < 3; k++) curve(g, '#6a1f18', 0.5, [-4, s * (2.4 + k * 0.7)], [-2, s * (3.4 + k * 0.4)], [0, s * (2.4 + k * 0.7)]); // Schädel offen
  if (kind === 'brocken') { for (let k = 0; k < 9; k++) cap(g, r, -6 + r() * 8, (r() - 0.5) * 11, 1.6 + r() * 2.2); } else if (L.v === 0 || L.v === 4) for (let k = 0; k < 4; k++) cap(g, r, -5 + r() * 4, -s * (1 + r() * 5), 1.2 + r() * 1.5);
});
const sac = () => part('kehlsack', 40, 40, (g, r) => { // praller, durchscheinender Schleimsack
  const q = g.createRadialGradient(-3, -4, 1, 0, 0, 13); q.addColorStop(0, '#f2f7a6'); q.addColorStop(0.35, '#b9d24a'); q.addColorStop(0.8, '#6d8a2c'); q.addColorStop(1, '#3f5218');
  blob(g, 0, 0, 12.4, 12, 18, r, 0.06); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let k = 0; k < 9; k++) curve(g, 'rgba(96,40,30,.6)', 0.5 + r() * 0.5, [(r() - 0.5) * 24, (r() - 0.5) * 24], [(r() - 0.5) * 14, (r() - 0.5) * 14], [(r() - 0.5) * 24, (r() - 0.5) * 24]); for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(235,248,150,.4)'; g.beginPath(); g.arc((r() - 0.5) * 18, (r() - 0.5) * 18, 0.7 + r() * 1.6, 0, TAU); g.fill(); } g.restore();
  g.fillStyle = 'rgba(255,255,235,.75)'; g.beginPath(); g.ellipse(-4, -5, 3, 1.5, -0.6, 0, TAU); g.fill(); blob(g, 0, 0, 12.4, 12, 18, () => 0, 0); g.strokeStyle = 'rgba(30,40,8,.7)'; g.lineWidth = 0.7; g.stroke();
});

export function zombie(g, q, T, night) {
  if (q.kind === 'knaeuel') return knot(g, q, T);
  const L = look(q), kind = q.kind ?? 'laeufer', big = kind === 'brocken', spit = kind === 'spucker', w = big ? 1.55 : 1, f = q.awake ? (big ? 4.2 : 6.5) : 1.2, s = Math.sin(T * f + q.ph), c = Math.cos(T * f + q.ph), wind = q.wind > 0 ? 1 : 0, up = q.awake ? 1 : 0.35;
  g.save(); g.translate(q.x, q.y); g.rotate(q.a + s * 0.07); g.scale(SCALE * w, SCALE * w); shadow(g, 14, 13);
  const shoe = boot(['#3a3129', '#25292b', '#4a4038'][L.v % 3]); put(g, shoe, -2 + s * 5 * up, -4.6, 0.12); put(g, shoe, -2 - s * 4 * up, 4.8, -0.2);
  const dw = big ? 7.4 : 4.6, arms = (o, k) => { const y = o * 11.5, reach = (q.awake ? 17 : 8) + (wind ? -7 : 0) + k * 3, h = [reach, o * (7 + (wind ? 5 : 0)) + c * 1.6]; arm(g, [0, y], [7 + k * 1.4, y + o * 2.6], h, dw, L.cloth, L.skin); claw(g, h, (o < 0 ? 0.2 : -0.2) + k * 0.25, big ? 1.35 : 1, L.skin); };
  if (spit) { arms(-1, s * 0.6); arms(1, c * 0.6); } else { arms(-1, s); arms(1, -s); }
  put(g, torso(kind, L)); const nod = Math.sin(T * f * 0.5 + q.ph) * 0.16;
  if (spit) { const puff = 0.72 + Math.sin(T * 2.6 + q.ph) * 0.06 + (wind ? (0.6 - q.wind) * 0.75 : 0); put(g, sac(), 3.4, 0, T * 0.1, Math.min(1.12, puff)); }
  put(g, head(kind, L), (spit ? 9 : big ? 5 : 6) + (wind ? 2 : 0), nod * 6, nod, big ? 0.86 : 1);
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
  if (q.kind !== 'knaeuel') { const w = q.kind === 'brocken' ? 1.55 : 1; return at(q.x, q.y, q.a, (q.kind === 'spucker' ? 14 : 11) * SCALE * w, 2.7 * SCALE * w, 1.25 * w); }
  const roll = q.a + (q.dash > 0 ? T * 9 : Math.sin(T * 1.1) * 0.22), s = 1.34;
  return crew(q).flatMap(o => { const a = roll + o.a, d = (o.d + 9) * s; return at(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, a + Math.sin(T * 2.4 * (q.awake ? 1 : 0.4) + o.id * 1.7) * 0.35, 5.5 * s, 3 * s, 1.35); });
}
// Liegen bleibt, was gefallen ist
const corpseArt = (kind, v) => part(['leiche', kind, v].join(), 80, 80, (g, r) => {
  const L = look({ id: v, kind }), w = kind === 'brocken' ? 1.4 : 1; g.fillStyle = 'rgba(74,16,12,.75)'; blob(g, 2, 1, 24 * w, 17 * w, 26, r, 0.24); g.fill(); g.fillStyle = kind === 'spucker' ? 'rgba(122,146,48,.7)' : 'rgba(40,8,6,.6)'; blob(g, 3, 0, 15 * w, 11 * w, 20, r, 0.25); g.fill();
  g.scale(w, w); for (const [a, b, h] of [[[-6, -4], [-15, -7], [-24, -4]], [[-6, 4], [-16, 8], [-22, 13]]]) arm(g, a, b, h, 6, ['#3a3f42', '#565d60'], ['#3a3f42', '#565d60']);
  for (const [a, b, h, t] of [[[0, -10], [9, -16], [18, -14], 0.3], [[0, 10], [-3, 19], [5, 24], 1]]) { arm(g, a, b, h, 4.6, L.cloth, L.skin); claw(g, h, t, 1, L.skin); }
  put(g, torso(kind, L)); put(g, head(kind, L), 9, 3, 0.9); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,20,20,.34)'; g.fillRect(-60, -60, 120, 120);
});
export const corpse = (g, o) => { g.globalAlpha = Math.min(1, o.t * 5); put(g, corpseArt(o.kind ?? 'laeufer', o.v), o.x, o.y, o.a, SCALE); g.globalAlpha = 1; };
export function glob(g, q, T) { // fliegender Schleim
  const a = Math.atan2(q.vy, q.vx); g.save(); g.translate(q.x, q.y); g.rotate(a);
  g.fillStyle = 'rgba(4,9,11,.35)'; g.beginPath(); g.ellipse(-2, 8, 8, 4, 0, 0, TAU); g.fill();
  for (const [c, k] of [['#4c6418', 1], ['#a9c43e', 0.8], ['#eef7a0', 0.34]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-15 * k, Math.sin(T * 30) * 2); g.quadraticCurveTo(0, -8 * k, 6 * k, -3 * k); g.quadraticCurveTo(9 * k, 0, 6 * k, 3 * k); g.quadraticCurveTo(0, 8 * k, -15 * k, Math.sin(T * 30) * 2); g.fill(); }
  g.restore();
}
