// Banshee und Irrlicht: die beiden Endgegner mit übernatürlichen Kräften. Was beide mit dem Knäuel gemeinsam haben, steht in house.js.
// Die Banshee schreit (laut, aber nur so weit der Ring reicht und nicht um Möbel herum), schickt Irrwische hinterher und verschwindet,
// wenn man ihr zusetzt. Das Irrlicht versteckt sich im Dunkeln unter einem von drei Lichtern: Seins brennt ruhig, die falschen flackern.
const rnd = Math.random, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SCREAM = 185, SLOW = 0.55; // wie weit der Schrei reicht, und wie schnell man danach noch ist
const FADE = 0.55, WISPS = 3, SEEN = 5, REVEAL = 0.5;

// Freie Felder rund um den Spieler, von denen aus er zu sehen ist
function spots(P, m, TILE, sees, lo, hi) {
  const l = [];
  for (const c of P.g.keys()) { if (P.g[c] || P.far[c] < 0) continue; const x = (c % P.C + 0.5) * TILE, y = (Math.floor(c / P.C) + 0.5) * TILE, d = Math.hypot(x - m.x, y - m.y); if (d > lo && d < hi && sees(P, { x, y }, m)) l.push([x, y]); }
  return l.sort(() => rnd() - 0.5);
}
function vanish(z, to, ev) { z.fade = FADE; z.to = to; z.wind = z.dash = 0; ev.push({ k: 'vanish', kind: z.kind, x: z.x, y: z.y }); }
// Die Lichter gehen aus und an anderen Stellen wieder an
function mix(z, P, m, q) {
  const l = spots(P, m, q.TILE, q.sees, 80, 210), at = [];
  for (const p of l) if (at.length < 3 && at.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > 70)) at.push(p);
  z.fake = at.slice(1).map(([x, y], n) => ({ x, y, n: n + 1, way: rnd() < 0.5 ? 1 : -1 })); z.hidden = 1; z.glow = 0; z.was = z.torn; vanish(z, at[0] ?? [z.x, z.y], q.ev);
}
// Gibt true zurück, wenn der Gegner in diesem Augenblick nichts anderes tut
export function ghost(S, P, z, dt, q) {
  const m = S.in, { ev, d, seen, push } = q;
  if (z.fade > 0) { if ((z.fade -= dt) <= 0) { [z.x, z.y] = z.to; z.fade = 0; z.stun = 0.3; ev.push({ k: 'appear', kind: z.kind, x: z.x, y: z.y }); } return true; }
  if (z.kind === 'banshee') { // nach jedem Fünftel Leben verschwindet sie und taucht woanders auf
    z.mark ??= z.hp; if (z.hp < z.mark - z.max * 0.2 && !(z.wind > 0)) { z.mark = z.hp; const l = spots(P, m, q.TILE, q.sees, 110, 230); if (l.length) { vanish(z, l[0], ev); return true; } }
    return false;
  }
  m.black = Math.max(m.black ?? 0, 5); if (z.was === undefined || z.was !== z.torn) { mix(z, P, m, q); return true; }
  for (const o of z.fake) { // die falschen Lichter kommen näher wie er, bleiben aber vor dir stehen und kreisen
    const x = m.x - o.x, y = m.y - o.y, l = Math.hypot(x, y) || 1, go = clamp((l - 95) / 30, -1, 1) * 50; o.x += (x / l * go - y / l * 26 * o.way) * dt; o.y += (y / l * go + x / l * 26 * o.way) * dt; push(P, o, 11);
  }
  if (z.hidden) { z.glow = seen ? z.glow + dt : Math.max(0, z.glow - dt * 2); if (z.glow > REVEAL) reveal(z, ev, 1.1); return false; }
  if (!(z.wind > 0) && !(z.dash > 0) && !(z.stun > 0) && (z.seen -= dt) <= 0) { mix(z, P, m, q); return true; }
  return false;
}
export function reveal(z, ev, stun) { z.hidden = 0; z.seen = SEEN; z.glow = 0; if (stun) z.stun = Math.max(z.stun, stun); ev.push({ k: 'found', x: z.x, y: z.y }); }
// Welcher Zauber als nächstes kommt, und wie lange sie dafür ausholt
export const spell = (z, d) => d < SCREAM && rnd() < 0.55 ? ['scream', 1.25] : ['hex', 0.8];
export function cast(S, z, q) {
  const m = S.in;
  if (z.move === 'scream') { z.stun = 1.4; q.ev.push({ k: 'shriek', x: z.x, y: z.y }); if (q.d < SCREAM && q.free) { q.bite(q.dmg * 0.9); m.slow = 1.8; } return; } // danach ist sie heiser und offen
  const a = Math.atan2(m.y - z.y, m.x - z.x);
  for (let n = 0; n < WISPS; n++) { const b = a + (n - 1) * 0.9; m.spit.push({ ghost: 1, x: z.x + Math.cos(b) * 18, y: z.y + Math.sin(b) * 18, vx: Math.cos(b) * 100, vy: Math.sin(b) * 100, t: 3.6, dmg: q.dmg * 0.5 }); }
  q.ev.push({ k: 'hex', x: z.x, y: z.y });
}
// Irrwische drehen dem Spieler langsam hinterher
export function chase(q, m, dt) { const v = Math.hypot(q.vx, q.vy), a = Math.atan2(q.vy, q.vx), b = a + clamp(wrap(Math.atan2(m.y - q.y, m.x - q.x) - a), -1.7 * dt, 1.7 * dt); q.vx = Math.cos(b) * v; q.vy = Math.sin(b) * v; }
