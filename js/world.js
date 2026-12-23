// Die Karte: ein überflutetes Stadtviertel mit Hafen. Jedes Spiel hat einen eigenen Startwert (S.map),
// daraus entsteht immer dieselbe Karte. Startwert 0 ist das erste, von Hand gelegte Viertel.
export const W = 2480, H = 2760;
export const HARBOR = { x: 1240, y: 2500, lampX: 1240, lampY: 2585, dockR: 95 };
export const TOWER = { x: 1368, y: 2590 };
export const world = { seed: -1, edge: true, exits: [] }; // edge: der Kai liegt am unteren Kartenrand

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// F = ein Haus, V = zwei nebeneinander, S = zwei übereinander, C = Kirche,
// H = Krankenhaus, P = Park (befahrbar), . = offenes Wasser
const PLAN = ['HFVPF', 'VFCSF', 'FPFVF', 'SFVFP', 'FV.FS'];
const CW = 440, CH = 420, X0 = 140, Y0 = 130;

export const buildings = [], parks = [], spots = [];
// Der Kai ist ebenfalls fest, wird aber eigens gezeichnet.
export const pier = { x: 1080, y: 2560, w: 320, h: 200, kind: 'pier' };
export const solids = [];

export function inSolid(x, y, pad = 0) {
  for (const b of solids)
    if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return b;
  return null;
}

// Wegfeld: Abstand jeder Wasserzelle zum Ziel. Zombies laufen darin bergab.
export const CELL = 40, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
const blocked = new Uint8Array(GW * GH);
const queue = new Int32Array(GW * GH);
export const cellOf = (x, y) =>
  Math.max(0, Math.min(GH - 1, Math.floor(y / CELL))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / CELL)));

export function flow(tx, ty, out = new Int16Array(GW * GH)) {
  out.fill(-1);
  let a = 0, b = 0;
  const s = cellOf(tx, ty);
  out[s] = 0; queue[b++] = s;
  while (a < b) {
    const c = queue[a++], x = c % GW, d = out[c] + 1;
    if (x > 0 && out[c - 1] < 0 && !blocked[c - 1]) { out[c - 1] = d; queue[b++] = c - 1; }
    if (x < GW - 1 && out[c + 1] < 0 && !blocked[c + 1]) { out[c + 1] = d; queue[b++] = c + 1; }
    if (c >= GW && out[c - GW] < 0 && !blocked[c - GW]) { out[c - GW] = d; queue[b++] = c - GW; }
    if (c < GW * (GH - 1) && out[c + GW] < 0 && !blocked[c + GW]) { out[c + GW] = d; queue[b++] = c + GW; }
  }
  return out;
}

// Richtung zum Ziel aus dem Wegfeld
export function flowDir(f, x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  let best = f[cellOf(x, y)], bx = 0, by = 0;
  if (best < 0) best = 9999;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const nx = cx + i, ny = cy + j;
    if ((!i && !j) || nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    if (i && j && (blocked[cy * GW + nx] || blocked[ny * GW + cx])) continue;
    const v = f[ny * GW + nx];
    if (v >= 0 && v < best) { best = v; bx = nx * CELL + 20 - x; by = ny * CELL + 20 - y; }
  }
  const l = Math.hypot(bx, by) || 1;
  return [bx / l, by / l];
}

// Kreis aus festen Flächen und Kartenrand schieben. Liefert die Normale des Aufpralls oder null.
export function pushOut(o, rad) {
  let n = null;
  for (const b of solids) {
    const qx = Math.max(b.x, Math.min(o.x, b.x + b.w)), qy = Math.max(b.y, Math.min(o.y, b.y + b.h));
    let dx = o.x - qx, dy = o.y - qy, d = Math.hypot(dx, dy);
    if (d >= rad) continue;
    if (d < 0.001) {
      const e = [o.x - b.x, b.x + b.w - o.x, o.y - b.y, b.y + b.h - o.y], m = e.indexOf(Math.min(...e));
      n = [[-1, 0], [1, 0], [0, -1], [0, 1]][m];
      o.x += n[0] * (e[m] + rad); o.y += n[1] * (e[m] + rad);
    } else { n = [dx / d, dy / d]; o.x = qx + n[0] * rad; o.y = qy + n[1] * rad; }
  }
  if (o.x < 30) { o.x = 30; n = [1, 0]; } if (o.x > W - 30) { o.x = W - 30; n = [-1, 0]; }
  if (o.y < 30) { o.y = 30; n = [0, 1]; } if (o.y > H - 30) { o.y = H - 30; n = [0, -1]; }
  return n;
}

// Wie weit reicht ein Strahl, bis er auf ein Haus trifft?
export function ray(x, y, a, max, list = solids) {
  const dx = Math.cos(a) || 1e-6, dy = Math.sin(a) || 1e-6;
  let best = max;
  for (const b of list) {
    let t1 = (b.x - x) / dx, t2 = (b.x + b.w - x) / dx, t3 = (b.y - y) / dy, t4 = (b.y + b.h - y) / dy;
    const lo = Math.max(Math.min(t1, t2), Math.min(t3, t4)), hi = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (hi > 0 && lo < hi && lo > 0 && lo < best) best = lo;
  }
  return best;
}

/* ---------- Karte bauen ---------- */
// Zufallskarte: 5 mal 6 Felder, eines davon ist die Hafeninsel. Immer 29 Häuser.
const MIX = [...'HC' + 'F'.repeat(11) + 'VVVVSSSS' + 'PPPPPP' + '..'];
function shuffled(r) {
  const l = [...MIX]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  l.splice(Math.floor(r() * 30), 0, 'K');
  return Array.from({ length: 6 }, (_, j) => l.slice(j * 5, j * 5 + 5));
}
function lay(seed) {
  const r = rng(seed ? seed * 3 + 1 : 77);
  buildings.length = parks.length = spots.length = solids.length = 0;
  Object.assign(pier, { x: 1080, y: 2560 }); world.edge = !seed; let front = 2330;
  const add = (x, y, w, h, kind) =>
    buildings.push({ x, y, w, h, kind, tall: kind === 'church' ? 90 : 80 + r() * 80, seed: Math.floor(r() * 1e9) });
  (seed ? shuffled(rng(seed)) : PLAN).forEach((row, j) => [...row].forEach((c, i) => {
    if (c === 'K') { pier.x = X0 + i * CW + 60; pier.y = Y0 + j * CH + 150; front = Y0 + j * CH; return; }
    const j1 = () => r() * 24;
    const x = X0 + i * CW + 75 + j1(), y = Y0 + j * CH + 75 + j1();
    const w = CW - 150 - j1(), h = CH - 150 - j1();
    if (c === 'F') add(x, y, w, h, 'block');
    if (c === 'H') add(x, y, w, h, 'hospital');
    if (c === 'C') add(x + 45, y, w - 90, h, 'church');
    if (c === 'V') { add(x - 10, y, w / 2 - 38, h, 'block'); add(x + w / 2 + 42, y, w / 2 - 38, h, 'block'); }
    if (c === 'S') { add(x, y - 10, w, h / 2 - 38, 'block'); add(x, y + h / 2 + 42, w, h / 2 - 38, 'block'); }
    if (c === 'P') parks.push({ x, y, w, h, seed: Math.floor(r() * 1e9) });
  }));
  Object.assign(HARBOR, { x: pier.x + 160, y: pier.y - 60, lampX: pier.x + 160, lampY: pier.y + 25 });
  Object.assign(TOWER, { x: pier.x + 288, y: pier.y + 30 });
  world.exits = [[60, front], [W - 60, front]]; // hier kommen Piraten herein
  sizes(); solids.push(...buildings, pier);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) blocked[y * GW + x] = inSolid(x * CELL + 20, y * CELL + 20, 14) ? 1 : 0;
  doors(rng(seed ? seed * 5 + 2 : 515)); finds(rng(seed ? seed * 7 + 3 : 4242), seed);
}
// Drei Größen: das Krankenhaus und drei Blöcke sind groß und gehen über drei Etagen, schmale Häuser sind oft klein
function sizes() {
  const by = [...buildings].sort((a, b) => a.seed - b.seed), narrow = b => Math.min(b.w, b.h) < 140, big = by.filter(b => b.kind === 'block' && !narrow(b)).slice(0, 3);
  for (const b of buildings) {
    b.size = b.kind === 'hospital' || big.includes(b) ? 'gross' : narrow(b) && b.seed % 5 < 3 ? 'klein' : 'normal';
    b.floors = b.size === 'gross' ? 3 : 1; b.tall = b.size === 'gross' ? 175 : b.size === 'klein' ? b.tall * 0.6 : b.tall;
  }
}
// Jedes Haus hat einen Steg vor einem Einstieg. side: 0 oben, 1 unten, 2 links, 3 rechts
function doors(r) {
  for (const b of buildings) {
    const o = 24, u = 0.42 + r() * 0.16;
    const sides = [[b.x + b.w * u, b.y - o], [b.x + b.w * u, b.y + b.h + o], [b.x - o, b.y + b.h * u], [b.x + b.w + o, b.y + b.h * u]];
    const order = r() < 0.6 ? [1, 2, 3, 0] : r() < 0.5 ? [2, 3, 1, 0] : [3, 1, 2, 0];
    const side = order.find(i => !inSolid(...sides[i], 20) && sides[i][0] > 60 && sides[i][0] < W - 60);
    if (side !== undefined) b.door = { side, x: sides[side][0], y: sides[side][1] };
  }
}
// Fundstellen: am Hausrand, in Parks und auf Kreuzungen
function finds(r, seed) {
  const cand = [];
  for (const b of buildings) for (let k = 0; k < 5; k++) {
    const s = Math.floor(r() * 4), f = 0.15 + r() * 0.7, o = 36;
    cand.push(s === 0 ? { x: b.x + b.w * f, y: b.y - o, wall: 1 } : s === 1 ? { x: b.x + b.w * f, y: b.y + b.h + o, wall: 1 }
      : s === 2 ? { x: b.x - o, y: b.y + b.h * f, wall: 1 } : { x: b.x + b.w + o, y: b.y + b.h * f, wall: 1 });
  }
  for (const p of parks) for (let k = 0; k < 4; k++) cand.push({ x: p.x + p.w * r(), y: p.y + p.h * r() });
  for (let k = 0; k < 40; k++) cand.push({ x: 90 + r() * (W - 180), y: 90 + r() * (seed ? H - 180 : 2250) });
  cand.sort(() => r() - 0.5);
  for (const c of cand) {
    if (spots.length >= 28) break;
    if (c.x < 50 || c.y < 50 || c.x > W - 50 || c.y > H - 50 || inSolid(c.x, c.y, 26)) continue;
    if (seed && Math.hypot(c.x - HARBOR.x, c.y - HARBOR.y) < 175) continue; // Anlegestelle frei halten
    if (buildings.some(b => Math.hypot(b.door?.x - c.x, b.door.y - c.y) < 105)) continue; // Einstiege frei halten
    if (spots.some(s => Math.hypot(s.x - c.x, s.y - c.y) < 165)) continue;
    const q = r();
    spots.push({ x: c.x, y: c.y, rot: r() * 6.28, type: q < 0.38 ? 'auto' : q < 0.74 ? 'container' : 'tonne' });
  }
}


const sound = () => { // alles muss mit dem Boot erreichbar sein
  const f = flow(HARBOR.x, HARBOR.y), ok = q => q && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => f[cellOf(q.x + i * CELL, q.y + j * CELL)] >= 0); // Stege liegen oft in einer Zelle am Haus
  return spots.length >= 24 && spots.every(ok) && buildings.every(b => ok(b.door)) && world.exits.every(([x, y]) => ok({ x, y }));
};
export function build(seed) {
  if (seed === world.seed) return;
  lay(seed); for (let n = 1; seed && !sound() && n < 20; n++) lay(seed + n * 1000003);
  world.seed = seed;
}
build(0);
