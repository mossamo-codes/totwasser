// Anlegen: Das Boot fährt von allein an den Steg, schiebt sich seitlich heran und macht fest.
// S.moor hält fest, wo es hingeht. k: 0 Anfahrt, 1 seitlich heran, 2 Leinen fest
import { HARBOR, pier, buildings, inSolid, pushOut, ray, MALL, ISLE } from './world.js';
import { SHAPE, stage } from './ship.js';
import { dormant } from './house.js';

const RANGE = 135, HOME = 230, SIDE = 0.75, TIE = 0.6, GAP = 22; // Reichweite am Haus und am Hafen, Sekunden fürs Heranschieben und Festmachen, Abstand davor
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const INTO = [[0, 1], [0, -1], [1, 0], [-1, 0]]; // von der Tür ins Haus
const hull = S => { const q = SHAPE[stage(S)]; return { w: q.w * q.s, l: Math.max(q.n, -q.e) * q.s, r: 15 + 2 * (1 + S.up.laderaum * 0.13) }; };

// Liegeplätze: Mitte des Bootes, Richtung zum Steg (nx, ny), Richtung am Steg entlang und die beiden Poller
export function berths(S, i) {
  const { w, l, r } = hull(S);
  if (i === 'hafen') return [[pier.x + 74, -1], [pier.x + 246, 1]].map(([x, n]) => ({ x: x - n * (w + 3), y: pier.y - 6 - l, nx: n, ny: 0, a: Math.PI / 2, posts: [-56, -14].map(o => [x + n * 4, pier.y + o]) }));
  const { side, x, y } = buildings[i].door, [nx, ny] = INTO[side], wide = i === MALL ? 44 : 13; let off = 18 + w;
  while (off > 0 && inSolid(x - nx * off, y - ny * off, r + 1)) off -= 3; // schmale Straße: dichter heran
  return [{ x: x - nx * off, y: y - ny * off, nx, ny, a: Math.atan2(nx, -ny), posts: [-wide, wide].map(o => [x - nx * 10 - ny * o, y - ny * 10 + nx * o]) }];
}
const open = (S, i) => !!buildings[i]?.door && !S.clean[i] && !dormant(S, i);
const seen = (b, x, y, d) => ray(b.x, b.y, Math.atan2(y - b.y, x - b.x), d) >= d - 2;
// Wo man von hier aus anlegen kann: eine Hausnummer, 'hafen' oder null
export function landing(S) {
  if (S.in || S.salv || S.unl || S.moor || S.mode !== 'play') return null;
  const b = S.boat, home = Math.hypot(HARBOR.x - b.x, HARBOR.y - b.y); if (home < HARBOR.dockR) return 'hafen';
  let best = null, bd = 1e9; if (home < HOME && seen(b, HARBOR.x, HARBOR.y, home)) { best = 'hafen'; bd = home; }
  for (const i of [MALL, ISLE, ...buildings.keys()]) {
    const p = buildings[i]?.door; if (!p) continue; const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < RANGE && d < bd && open(S, i) && seen(b, p.x, p.y, d)) { best = i; bd = d; }
  }
  return best;
}
// Haus, an dessen Steg man liegt. Die Tür des Nachbarn kann näher sein, zählt dann aber nicht
export function tiedTo(S) { const q = lying(S); return q && q.i !== 'hafen' && open(S, q.i) ? q.i : null; }
const near = (b, q) => Math.hypot(b.x - q.x, b.y - q.y) < 4 && Math.abs(Math.sin(b.a - q.a)) < 0.12;
// Liegt das Boot gerade fest? Dann der Liegeplatz, für die Leinen im Bild
export function lying(S) {
  const b = S.boat; if (S.in || S.moor?.k < 2 || Math.hypot(b.vx, b.vy) > 6) return null;
  const at = [...(Math.hypot(HARBOR.x - b.x, HARBOR.y - b.y) < HARBOR.dockR ? ['hafen'] : []), ...[MALL, ISLE, ...buildings.keys()].filter(i => { const p = buildings[i]?.door; return p && Math.abs(p.x - b.x) < 80 && Math.abs(p.y - b.y) < 80; })];
  for (const i of at) { const q = berths(S, i).find(q => near(b, q)); if (q) return { ...q, i }; } return null;
}

const point = (p, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
const length = p => { let l = 0, [x, y] = p; for (let k = 1; k <= 12; k++) { const [u, v] = point(p, k / 12); l += Math.hypot(u - x, v - y); x = u; y = v; } return l; };
// Losfahren. go: am Ziel gleich hineingehen oder den Hafen öffnen
export function moor(S, i, go) {
  const b = S.boat, { r } = hull(S), list = berths(S, i), there = list.findIndex(q => near(b, q));
  if (there >= 0) { S.moor = { i, go: !!go, n: there, k: 2, t: TIE, h: b.a }; return; } // liegt schon da
  let best = null;
  list.forEach((q, n) => { // Kurven ausprobieren und die kürzeste nehmen, die nirgends aneckt
    let gap = GAP; while (gap > 0 && inSolid(q.x - q.nx * gap, q.y - q.ny * gap, r)) gap -= 3; const x = q.x - q.nx * gap, y = q.y - q.ny * gap, d = Math.hypot(x - b.x, y - b.y), to = Math.atan2(y - b.y, x - b.x);
    for (const h of [q.a, q.a + Math.PI]) for (const mix of [1, 0.5, 0]) for (const s of [0.45, 0.25]) {
      const a = b.a + wrap(to - b.a) * (1 - mix), l = d * s, p = [b.x, b.y, b.x + Math.cos(a) * l, b.y + Math.sin(a) * l, x - Math.cos(h) * l, y - Math.sin(h) * l, x, y];
      let cost = length(p) + 45 * Math.abs(wrap(a - b.a)) + 25 * Math.abs(wrap(h - a));
      for (let k = 2; k < 16; k++) { const [u, v] = point(p, k / 16); if (inSolid(u, v, r)) cost += 1000; for (const z of list) if (Math.abs(u - z.x - z.nx * 34) < 24 && Math.abs(v - z.y - z.ny * 34) < 30) cost += 60; } // nicht quer über den Steg
      if (!best || cost < best.cost) best = { cost, p, h: wrap(h), n };
    }
  });
  S.moor = { i, go: !!go, n: best.n, k: 0, t: 0, T: clamp(length(best.p) / 95, 0.5, 2.4), p: best.p, v: Math.hypot(b.vx, b.vy), h: best.h };
}
// Ein Schritt. Gibt true zurück, wenn das Boot fest liegt. Wer neu lenkt, übernimmt wieder selbst
export function stepMoor(S, inp, dt, ev) {
  const m = S.moor, b = S.boat, mag = Math.hypot(inp.x, inp.y), q = berths(S, m.i)[m.n], x0 = b.x, y0 = b.y;
  if (mag < 0.15) m.free = 1; else if (m.free && mag > 0.4 && m.k < 2) { S.moor = null; return false; }
  m.t += dt; b.hurt = Math.max(0, b.hurt - dt); let to = m.h;
  if (m.k === 0) {
    const L = length(m.p), u = Math.min(1, m.t / m.T), s = Math.min(2.5, m.v * m.T / L || 0), f = clamp(s * (u * u * u - 2 * u * u + u) + 3 * u * u - 2 * u * u * u + 0.4 * (u * u * u - u * u), 0, 1);
    if (u < 1) { [b.x, b.y] = point(m.p, f); const [p, o] = point(m.p, Math.min(1, f + 0.04)); if (Math.hypot(p - b.x, o - b.y) > 0.5) to = Math.atan2(o - b.y, p - b.x); }
    pushOut(b, hull(S).r); if (u >= 1 && Math.abs(wrap(m.h - b.a)) < 0.15) Object.assign(m, { k: 1, t: 0, x: b.x, y: b.y });
  } else if (m.k === 1) {
    const u = Math.min(1, m.t / SIDE), f = u * u * (3 - 2 * u); b.x = m.x + (q.x - m.x) * f; b.y = m.y + (q.y - m.y) * f;
    if (u >= 1) { m.k = 2; m.t = 0; ev.push({ k: 'leine', x: q.x + q.nx * hull(S).w, y: q.y + q.ny * hull(S).w }); }
  }
  b.a = m.k === 2 ? m.h : wrap(b.a + clamp(wrap(to - b.a), -4.5 * dt, 4.5 * dt));
  b.vx = dt ? (b.x - x0) / dt : 0; b.vy = dt ? (b.y - y0) / dt : 0;
  if (m.k < 2 || m.t < TIE) return false;
  b.vx = b.vy = 0; return true;
}
export const tied = S => S.moor ? clamp(S.moor.t / (TIE * 0.7), 0, 1) : 1; // wie weit die Leinen geworfen sind
