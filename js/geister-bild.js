// So sehen Banshee und Irrlicht aus. Alles von oben, der Blick geht nach rechts
import { TAU, blob, poly } from './paint.js';
import { sight } from './house.js';
import { part, put, solid, line, curve, arm, claw, shadow } from './figures.js';
import { SCREAM } from './geister.js';

const PALE = ['#a9bdbd', '#eef7f2'], WET = ['#6f8076', '#a9b8a4'];
const shroud = () => part('leichentuch', 60, 50, (g, r) => { // zerfetztes Kleid, das hinter ihr ausweht
  solid(g, r, () => { g.beginPath(); g.moveTo(7, -9); g.bezierCurveTo(2, -14, -6, -13, -13, -11); for (let k = 0; k < 7; k++) g.lineTo(k % 2 ? -14 : -23 - r() * 4, -9 + k * 3); g.bezierCurveTo(-6, 13, 2, 14, 7, 9); g.quadraticCurveTo(10, 0, 7, -9); }, '#8fa6a8', { R: 20, hi: 'rgba(235,255,250,.55)', lo: 'rgba(20,42,52,.6)', grain: 14, spots: [['#4d666c', 6, 2.2]] });
  for (let k = 0; k < 8; k++) { const y = (r() - 0.5) * 18; curve(g, k % 2 ? 'rgba(24,46,54,.6)' : 'rgba(240,255,250,.5)', 0.7, [5, y * 0.6], [-6, y], [-17 - r() * 5, y * 1.2]); }
});
const veil = () => part('bansheekopf', 34, 30, (g, r) => { // blasses Gesicht, der Mund weit offen
  solid(g, r, () => { g.beginPath(); g.ellipse(1, 0, 8, 6.8, 0, 0, TAU); }, '#cfdcd4', { R: 9, x: 2, y: -2, hi: 'rgba(255,255,255,.7)', grain: 10 });
  for (const s of [-1, 1]) { g.fillStyle = '#10181c'; g.beginPath(); g.ellipse(4.4, s * 2.8, 1.7, 1.9, 0, 0, TAU); g.fill(); line(g, 'rgba(40,62,68,.7)', 0.6, [[5, s * 3.4], [8, s * 3.8]]); }
  g.fillStyle = '#0b1013'; g.beginPath(); g.ellipse(8.2, 0, 1.6, 2.3, 0, 0, TAU); g.fill();
});
export function banshee(g, q, T) {
  const cry = q.wind > 0 && q.move === 'scream', sway = Math.sin(T * 1.7 + q.ph), gone = q.fade > 0 ? 1 - q.fade / 0.55 : 0, tired = q.stun > 0.4;
  g.save(); g.translate(q.x, q.y); g.globalAlpha = 0.2 * (1 - gone); g.fillStyle = '#04090b'; g.beginPath(); g.ellipse(6, 16, 17, 13, 0, 0, TAU); g.fill(); // sie schwebt, der Schatten liegt weit weg
  g.rotate(q.a + sway * 0.06); const s = 1.62 * (cry ? 1.08 : 1) * (1 + gone * 0.35); g.scale(s, s); g.globalAlpha = (tired ? 1 : 0.9) * (1 - gone);
  for (let k = -3; k < 4; k++) { const w = Math.sin(T * 2.6 + k * 1.3) * 5; curve(g, k % 2 ? 'rgba(160,190,190,.6)' : 'rgba(205,228,222,.5)', 3.2 - Math.abs(k) * 0.5, [-8, k * 3], [-19, k * 4 + w * 0.5], [-31 + Math.abs(k) * 2.4, k * 4.6 + w]); }
  put(g, shroud(), 0, 0);
  for (const o of [-1, 1]) { const h = cry ? [4, o * 19] : tired ? [9, o * 5] : [19 + sway * 2, o * (9 + sway)]; arm(g, [1, o * 8], [9, o * (cry ? 17 : 14)], h, 3.6, ['#7f979a', '#c6d9d6'], PALE); claw(g, h, cry ? o * 1 : -o * 0.1, 1.35, PALE, 0.42); }
  for (let k = -5; k < 6; k++) { const w = Math.sin(T * 3 + k) * 3.4; curve(g, k % 2 ? '#d9e4dc' : '#8ea2a2', 1.7, [2 - Math.abs(k) * 0.4, k * 1.3], [-9, k * 2.4 + w * 0.4], [-21 + Math.abs(k), k * 2.7 + w]); } // langes Haar
  put(g, veil(), tired ? 5 : 7, 0, tired ? 0.35 : 0, 0.96); if (cry) { g.fillStyle = '#0b1013'; g.beginPath(); g.ellipse(14.6, 0, 2.6, 4.2, 0, 0, TAU); g.fill(); }
  g.restore();
}
const oilskin = () => part('oelzeug', 46, 46, (g, r) => { // aufgedunsener Fischer im Ölzeug, Tang auf den Schultern
  solid(g, r, () => { g.beginPath(); g.moveTo(-10, -11); g.bezierCurveTo(-5, -17, 5, -16, 8, -11); g.bezierCurveTo(11, -5, 11, 5, 8, 11); g.bezierCurveTo(5, 16, -5, 17, -10, 11); g.bezierCurveTo(-13, 5, -13, -5, -10, -11); }, '#7a6a2c', { R: 17, spots: [['#3d3a1c', 9, 2.6], ['#a8963f', 6, 2.2], ['#2c4438', 6, 2.4]] });
  line(g, 'rgba(14,14,8,.7)', 1.1, [[-11, 0], [9, 0]]); for (let k = 0; k < 9; k++) { const y = (r() - 0.5) * 24; curve(g, k % 2 ? '#1f3a2c' : '#4d7a4c', 1.8, [-9 + r() * 8, y], [-3 + r() * 6, y + 5], [2 + r() * 7, y + (r() - 0.5) * 12]); }
  for (let k = 0; k < 7; k++) { g.fillStyle = '#d5d8c2'; blob(g, -8 + r() * 14, (r() - 0.5) * 24, 1.6, 1.3, 7, r, 0.3); g.fill(); g.fillStyle = '#3a3f38'; g.beginPath(); g.arc(-8 + r() * 14, (r() - 0.5) * 24, 0.6, 0, TAU); g.fill(); } // Seepocken
});
const drowned = () => part('irrkopf', 36, 34, (g, r) => { // Südwester und Fischmaul voller Zähne
  g.fillStyle = '#1c0d0b'; g.beginPath(); g.ellipse(7, 0, 5.6, 6.2, 0, 0, TAU); g.fill();
  solid(g, r, () => { g.beginPath(); g.moveTo(9, -6.4); g.bezierCurveTo(3, -10, -7, -9, -9, 0); g.bezierCurveTo(-7, 9, 3, 10, 9, 6.4); g.quadraticCurveTo(4.6, 0, 9, -6.4); }, '#7f8f7c', { R: 11, y: -3, spots: [['#4a5a48', 7, 1.6], ['#b9c4a4', 5, 1.1]] });
  for (let k = -3; k < 4; k++) { poly(g, [[7.6 - Math.abs(k) * 0.3, k * 1.7 - 0.7], [12.4 - Math.abs(k) * 0.6, k * 1.6], [7.6 - Math.abs(k) * 0.3, k * 1.7 + 0.7]]); g.fillStyle = '#efe9cf'; g.fill(); }
  solid(g, r, () => { g.beginPath(); g.ellipse(-3.4, 0, 8.6, 9, 0, 0, TAU); }, '#93802f', { R: 10, x: -5, y: -3 }); curve(g, 'rgba(20,18,8,.6)', 0.9, [-11, 0], [-4, -1], [4, 0]);
});
const lure = (q, T) => { const a = q.a + Math.sin(T * 1.3 + q.ph) * 0.12, l = q.dash > 0 ? 30 : 40; return [q.x + Math.cos(a) * l, q.y + Math.sin(a) * l]; };
export function lurker(g, q, T) {
  const gone = q.fade > 0 ? 1 - q.fade / 0.55 : 0, seen = q.hidden ? 0.1 + Math.min(1, (q.glow ?? 0) / 0.5) * 0.6 : 1, s = Math.sin(T * 4 + q.ph), up = q.wind > 0;
  g.save(); g.globalAlpha = seen * (1 - gone); g.translate(q.x, q.y); g.rotate(q.a + s * 0.04); g.scale(1.62, 1.62); shadow(g, 17, 16);
  for (const o of [-1, 1]) { const h = up ? [6, o * 19] : q.dash > 0 ? [24, o * 7] : [18 + s * o * 3, o * 10]; arm(g, [-1, o * 12], [8, o * 17], h, 5.6, ['#6a5c26', '#a8963f'], WET); claw(g, h, -o * 0.1, 1.4, WET, 0.46); }
  put(g, oilskin()); put(g, drowned(), 7, 0, s * 0.05); curve(g, '#1a211c', 2.6, [8, 0], [15, -5], [24, 0]); curve(g, '#8fa08a', 1.1, [8, -0.4], [15, -5.4], [24, -0.4]); // die Leuchtangel
  g.restore();
}
// Ring des Schreis: So weit reicht er, Möbel und Wände halten ihn ab
export function screamRing(g, P, q, T) {
  const f = 1 - Math.max(0, q.wind) / 1.25, pts = []; for (let k = 0; k < 56; k++) { const a = k / 56 * TAU, l = sight(P, q.x, q.y, a, SCREAM, true); pts.push([q.x + Math.cos(a) * l, q.y + Math.sin(a) * l]); }
  g.save(); g.globalAlpha = 0.16 + f * 0.2; g.fillStyle = '#e0452c'; poly(g, pts); g.fill(); g.globalAlpha = 0.85; g.strokeStyle = '#ff8a6a'; g.lineWidth = 3; g.closePath(); g.stroke(); g.clip();
  for (let k = 0; k < 3; k++) { const u = (T * 1.1 + k / 3) % 1; g.globalAlpha = (1 - u) * 0.6; g.lineWidth = 2.4; g.beginPath(); g.arc(q.x, q.y, SCREAM * (1 - u) * (1 - f * 0.3), 0, TAU); g.stroke(); } g.restore();
}
export function wisp(g, q, T) {
  g.save(); g.translate(q.x, q.y); g.rotate(Math.atan2(q.vy, q.vx)); for (const [c, k] of [['rgba(120,210,220,.45)', 1.5], ['#a5ecec', 1], ['#f4ffff', 0.5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-24 * k, Math.sin(T * 9) * 5); g.quadraticCurveTo(-4, -9 * k, 5 * k, -5 * k); g.quadraticCurveTo(10 * k, 0, 5 * k, 5 * k); g.quadraticCurveTo(-4, 9 * k, -24 * k, Math.sin(T * 9) * 5); g.fill(); }
  g.fillStyle = '#17343a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(3, s * 2.4, 1.5, 1.1, 0, 0, TAU); g.fill(); } g.restore();
}
// Was im Dunkeln leuchtet, gemalt über der Dunkelheit
export function ghostLight(R, q, T) {
  const g = R.g; if (q.kind === 'banshee') { if (q.fade > 0) return; const f = q.wind > 0 ? 0.24 : q.stun > 0.4 ? 0.05 : 0.13; R.glow(q.x, q.y, 84, '140,225,230', f); return; }
  if (!(q.fade > 0)) { // das echte Licht: warm, rund und ganz ruhig, vor dem Sprung wird es groß und hell
    const [x, y] = lure(q, T), up = q.wind > 0 ? 1 : 0; R.glow(x, y, 62 + up * 58, '255,205,110', 0.7 + up * 0.3); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y, 6.5 + up * 4, 0, TAU); g.fill(); g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(x, y, 3.4 + up * 2.6, 0, TAU); g.fill();
  }
  for (const o of q.fake ?? []) { // die falschen: kalt, zackig, und sie flackern
    if (q.fade > 0) continue; const f = 0.55 + Math.sin(T * 7 + o.n * 2) * 0.22 + Math.sin(T * 11.3 + o.n) * 0.18; R.glow(o.x, o.y, 50, '140,205,240', 0.6 * f); g.globalAlpha = 0.4 + f * 0.5; g.fillStyle = '#c4ecff'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + T, l = k % 2 ? 3 : 8 * (0.6 + f * 0.6); g.lineTo(o.x + Math.cos(a) * l, o.y + Math.sin(a) * l); } g.fill(); g.globalAlpha = 1;
  }
}
