// Die Karte: ein überflutetes Stadtviertel mit Hafen. Jedes Spiel hat einen eigenen Startwert (S.map),
// daraus entsteht immer dieselbe Karte. Startwert 0 ist das erste, von Hand gelegte Viertel, bis BIG sind es
// die kleinen Karten der ersten Alpha, ab BIG die großen, ab HUGE die noch größeren mit viel Wasser um den Hafen. Alte Spielstände behalten so ihre Stadt.
export const BIG = 1e7, HUGE = 2e7;
export let W = 2480, H = 2760;
export const HARBOR = { x: 1240, y: 2500, lampX: 1240, lampY: 2585, dockR: 95 };
export const world = { seed: -1, land: '', edge: true, cols: 5, rows: 6, exits: [], wide: false, city: 2480, key: '', rocks: [], wrecks: [], isle: null }; // edge: der Kai liegt am unteren Kartenrand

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
export const CW = 440, CH = 420, X0 = 140, Y0 = 130;

export const buildings = [], parks = [], spots = [];
// Das Kaufhaus der Überlebenden steht als buildings[MALL] neben der Liste: es zählt nirgends als Haus zum Säubern mit
export const MALL = 'kaufhaus';
// Genauso die Insel Kehrwieder. Sie liegt im offenen Meer östlich der Stadt, das erst mit der „Glocke“ auf die Karte kommt (S.wide)
export const ISLE = 'kehrwieder';
export const haven = i => i === MALL || i === ISLE; // Orte mit Bewohnern statt Häuser zum Säubern
export const deepAt = x => world.wide && x > world.city + 40; // hier draußen jagen andere Ungeheuer
export const calmAt = (x, y) => { const d = buildings[ISLE]?.door; return !!d && Math.hypot(x - d.x, y - d.y) < 200; }; // am Steg der Insel ist es sicher
let fields = []; // Felder ohne Häuser, dort kann es stehen
// Der Kai ist ebenfalls fest, wird aber eigens gezeichnet.
export const pier = { x: 1080, y: 2560, w: 320, h: 200, kind: 'pier' };
export const solids = [];

export function inSolid(x, y, pad = 0) {
  for (const b of solids)
    if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return b;
  return null;
}

// Wegfeld: Abstand jeder Wasserzelle zum Ziel. Zombies laufen darin bergab.
export const CELL = 40;
export let GW, GH;
let blocked, queue;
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
function resize(cols, rows, w, h) {
  Object.assign(world, { cols, rows }); if (GW && w === W && h === H) return;
  W = w; H = h; GW = Math.ceil(W / CELL); GH = Math.ceil(H / CELL); blocked = new Uint8Array(GW * GH); queue = new Int32Array(GW * GH);
}
// Was gerade im Weg steht: Häuser ohne die versunkenen, der Kai und seine Anbauten
export function terrain(gone = [], decks = []) {
  buildings.forEach((b, i) => { b.gone = gone.includes(i); });
  solids.length = 0; solids.push(...buildings.filter(b => !b.gone), pier, ...decks); if (buildings[MALL]) solids.push(buildings[MALL]);
  if (world.isle) solids.push(...world.isle, ...world.rocks, ...world.wrecks);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) blocked[y * GW + x] = inSolid(x * CELL + 20, y * CELL + 20, 14) ? 1 : 0;
}
// Stege liegen oft in einer Zelle am Haus, deshalb zählen auch die Nachbarzellen
export const reaches = (f, q) => !!q && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => f[cellOf(q.x + i * CELL, q.y + j * CELL)] >= 0);

/* Große Karte: 7 mal 8 Felder mit vielen kleinen, einigen mittleren und wenigen großen Häusern.
   Q = vier kleine, D = zwei kleine über Eck, N = ein mittleres mit zwei kleinen, V und S = zwei mittlere,
   C = Kirche, G = großes Haus, H = Krankenhaus, P = Park, . = offenes Wasser,
   K = Hafen, links und rechts davon Wasser zum Anbauen, darunter X = zwei kleine Häuser auf künftigem Baugrund */
const MIX_BIG = [...'HGGGGCC' + 'VVVVSSSS' + 'NNNNNN' + 'QQQQQQQQQ' + 'DDDDDD' + 'PPPPPPPPP' + '.......'];
/* Ab HUGE: 8 mal 9 Felder. Rund um den Hafen bleibt ein ganzer Ring aus Feldern offenes Wasser. Dazu kommen vier besondere Häuser:
   B = Polizeistation, H = Krankenhaus, U = Schule, jeweils über zwei Felder, dahinter > oder v für die Richtung. A = Aquarium.
   Zwei Felder bleiben für das Kaufhaus frei */
const MIX_HUGE = [...'GGGGCC' + 'VVVVVSSSSS' + 'NNNNNNNN' + 'QQQQQQQQQQQQQQ' + 'DDDDDD' + 'PPPPPPP' + '...'];
function fieldsHuge(cols, rows, mix) {
  const at = Array(cols * rows).fill(''), any = n => Math.floor(mix() * n), get = (i, j) => i < 0 || j < 0 || i >= cols || j >= rows ? '#' : at[j * cols + i], put = (i, j, c) => { at[j * cols + i] = c; };
  const ki = 2 + any(cols - 4), kj = 2 + any(rows - 4), off = (i, j) => Math.max(Math.abs(i - ki), Math.abs(j - kj));
  for (let j = kj - 1; j <= kj + 1; j++) for (let i = ki - 1; i <= ki + 1; i++) put(i, j, '~');
  put(ki, kj, 'K'); put(ki, kj - 2, 'Q'); put(ki + (mix() < 0.5 ? 2 : -2), kj, 'Q'); // die ersten kleinen Häuser für den Anfang
  const placed = [], wide = (c, far, more = '>v') => { for (let n = 0; n < 400; n++) { const i = any(cols), j = any(rows), d = more[any(more.length)], [a, b] = d === '>' ? [i + 1, j] : [i, j + 1], near = placed.some(([x, y]) => Math.hypot(x - i, y - j) < 3.2 - n / 160);
    if (get(i, j) || get(a, b) || near || off(i, j) > far + n / 100) continue; put(i, j, c + d); put(a, b, '-'); placed.push([i, j]); return; } };
  wide('M', 3, '>'); for (const c of 'BHU') wide(c, 9);
  const l = [...MIX_HUGE, 'A']; l.splice(l.indexOf('Q'), 2); for (let i = l.length - 1; i > 0; i--) { const k = any(i + 1); [l[i], l[k]] = [l[k], l[i]]; }
  for (let n = 0; n < at.length; n++) if (!at[n]) at[n] = l.pop() ?? '.';
  return { at, ki, kj };
}
function fieldsBig(cols, rows, mix) {
  const l = [...MIX_BIG];
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(mix() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  const ki = 1 + Math.floor(mix() * (cols - 2)), kj = 1 + Math.floor(mix() * (rows - 2)), at = Array(cols * rows).fill(''), put = (i, j, c) => { at[j * cols + i] = c; };
  put(ki, kj, 'K'); put(ki - 1, kj, '.'); put(ki + 1, kj, '.'); put(ki, kj + 1, 'X');
  l.splice(l.indexOf('Q'), 1); put(ki, kj - 1, 'Q'); // gegenüber vom Hafen stehen kleine Häuser für den Anfang
  for (let n = 0; n < at.length; n++) if (!at[n]) at[n] = l.pop();
  return { at, ki, kj };
}
function layBig(seed) {
  const huge = seed >= HUGE, cols = huge ? 8 : 7, rows = huge ? 9 : 8, r = rng(seed * 3 + 1); resize(cols, rows, 2 * X0 + cols * CW, Y0 + rows * CH + 110);
  const { at, ki, kj } = (huge ? fieldsHuge : fieldsBig)(cols, rows, rng(seed));

  buildings.length = parks.length = spots.length = 0; world.edge = false; fields = []; buildings[MALL] = null;
  const add = (x, y, w, h, size, kind = 'block') => { const b = { x, y, w, h, kind, size, tall: size === 'koloss' ? 205 : size === 'gross' ? 175 : size === 'klein' ? 44 + r() * 26 : kind === 'church' ? 90 : 84 + r() * 46, seed: Math.floor(r() * 1e9) }; floorsOf(b); buildings.push(b); };
  Object.assign(pier, { x: X0 + ki * CW + 60, y: Y0 + kj * CH + 150 });
  at.forEach((c, n) => {
    const i = n % cols, j = (n - i) / cols, q = m => r() * m; if (c === '.' || c === 'P') fields.push([i, j]); if (c[0] === 'M') fields.push([i, j], [i + 1, j]);
    const x = X0 + i * CW + 75 + q(20), y = Y0 + j * CH + 75 + q(20), w = CW - 150 - q(20), h = CH - 150 - q(20);
    const small = (px, py) => add(px + q(8), py + q(8), 92 + q(18), 80 + q(16), 'klein');
    if (c === 'G') add(x, y, w, h, 'gross');
    if (c === 'H') add(x, y, w, h, 'gross', 'hospital');
    if (c.length > 1 && c[0] !== 'M') add(x, y, w + (c[1] === '>' ? CW : 0), h + (c[1] === 'v' ? CH : 0), 'koloss', { B: 'polizei', H: 'hospital', U: 'schule' }[c[0]]);
    if (c === 'A') add(x, y, w, h, 'gross', 'aquarium');
    if (c === 'C') add(x + 55, y, w - 110, h, 'normal', 'church');
    if (c === 'V') { add(x - 14, y, w / 2 - 34, h, 'normal'); add(x + w / 2 + 48, y, w / 2 - 34, h, 'normal'); }
    if (c === 'S') { add(x, y - 12, w, h / 2 - 34, 'normal'); add(x, y + h / 2 + 46, w, h / 2 - 34, 'normal'); }
    if (c === 'N') { const left = r() < 0.5, X = X0 + i * CW + 58; add(X + (left ? 0 : 186), y, 132, h, 'normal'); small(X + (left ? 212 : 0), y - 6); small(X + (left ? 212 : 0), y + h / 2 + 34); }
    if (c === 'Q') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) small(X0 + i * CW + 62 + a * 204, Y0 + j * CH + 62 + b * 190);
    if (c === 'D') { const f = r() < 0.5; small(X0 + i * CW + (f ? 80 : 240), Y0 + j * CH + 80); small(X0 + i * CW + (f ? 240 : 80), Y0 + j * CH + 230); }
    if (c === 'X') { small(pier.x + 6, pier.y + 288); small(pier.x + 200, pier.y + 288); }
    if (c === 'P') parks.push({ x, y, w, h, seed: Math.floor(r() * 1e9) });
  });
  Object.assign(HARBOR, { x: pier.x + 160, y: pier.y - 60, lampX: pier.x + 160, lampY: pier.y + 25 });
  const front = Y0 + kj * CH; world.exits = [[60, front], [W - 60, front]];
  terrain();
  const free = flow(HARBOR.x, HARBOR.y); doors(rng(seed * 5 + 2), q => reaches(free, q)); finds(rng(seed * 7 + 3), seed, huge ? 60 : 46, free);
}
// Zufallskarte: 5 mal 6 Felder, eines davon ist die Hafeninsel. Immer 29 Häuser.
const MIX = [...'HC' + 'F'.repeat(11) + 'VVVVSSSS' + 'PPPPPP' + '..'];
function shuffled(r) {
  const l = [...MIX]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  l.splice(Math.floor(r() * 30), 0, 'K');
  return Array.from({ length: 6 }, (_, j) => l.slice(j * 5, j * 5 + 5));
}
function lay(seed) {
  Object.assign(world, { rocks: [], wrecks: [], isle: null, wide: false }); buildings[ISLE] = null;
  if (seed >= BIG) { layBig(seed); return; }
  resize(5, 6, 2480, 2760);
  const r = rng(seed ? seed * 3 + 1 : 77);
  buildings.length = parks.length = spots.length = 0; fields = []; buildings[MALL] = null;
  Object.assign(pier, { x: 1080, y: 2560 }); world.edge = !seed; let front = 2330;
  const add = (x, y, w, h, kind) =>
    buildings.push({ x, y, w, h, kind, tall: kind === 'church' ? 90 : 80 + r() * 80, seed: Math.floor(r() * 1e9) });
  (seed ? shuffled(rng(seed)) : PLAN).forEach((row, j) => [...row].forEach((c, i) => {
    if (c === 'K') { pier.x = X0 + i * CW + 60; pier.y = Y0 + j * CH + 150; front = Y0 + j * CH; return; }
    if (c === '.' || c === 'P') fields.push([i, j]);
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
  world.exits = [[60, front], [W - 60, front]]; // hier kommen Piraten herein
  sizes(); terrain();
  doors(rng(seed ? seed * 5 + 2 : 515)); finds(rng(seed ? seed * 7 + 3 : 4242), seed);
}
// Drei Größen: das Krankenhaus und drei Blöcke sind groß und gehen über drei Etagen, schmale Häuser sind oft klein
const floorsOf = b => { b.floors = b.kind === 'schule' ? 3 : b.size === 'koloss' ? 4 : b.size === 'gross' ? 3 : 1; };
function sizes() {
  const by = [...buildings].sort((a, b) => a.seed - b.seed), narrow = b => Math.min(b.w, b.h) < 140, big = by.filter(b => b.kind === 'block' && !narrow(b)).slice(0, 3);
  for (const b of buildings) {
    b.size = b.kind === 'hospital' || big.includes(b) ? 'gross' : narrow(b) && b.seed % 5 < 3 ? 'klein' : 'normal';
    floorsOf(b); b.tall = b.size === 'gross' ? 175 : b.size === 'klein' ? b.tall * 0.6 : b.tall;
  }
}
// Jedes Haus hat einen Steg vor einem Einstieg. side: 0 oben, 1 unten, 2 links, 3 rechts
function doors(r, ok = () => true) {
  for (const b of buildings) {
    const o = 24, u = 0.42 + r() * 0.16;
    const sides = [[b.x + b.w * u, b.y - o], [b.x + b.w * u, b.y + b.h + o], [b.x - o, b.y + b.h * u], [b.x + b.w + o, b.y + b.h * u]];
    const order = r() < 0.6 ? [1, 2, 3, 0] : r() < 0.5 ? [2, 3, 1, 0] : [3, 1, 2, 0];
    const side = order.find(i => !inSolid(...sides[i], 20) && sides[i][0] > 60 && sides[i][0] < W - 60 && ok({ x: sides[i][0], y: sides[i][1] }));
    if (side !== undefined) b.door = { side, x: sides[side][0], y: sides[side][1] };
  }
}
// Fundstellen: am Hausrand, in Parks und auf Kreuzungen
function finds(r, seed, max = 28, free = null) {
  const cand = [];
  for (const b of buildings) for (let k = 0; k < 5; k++) {
    const s = Math.floor(r() * 4), f = 0.15 + r() * 0.7, o = 36;
    cand.push(s === 0 ? { x: b.x + b.w * f, y: b.y - o, wall: 1 } : s === 1 ? { x: b.x + b.w * f, y: b.y + b.h + o, wall: 1 }
      : s === 2 ? { x: b.x - o, y: b.y + b.h * f, wall: 1 } : { x: b.x + b.w + o, y: b.y + b.h * f, wall: 1 });
  }
  for (const p of parks) for (let k = 0; k < 4; k++) cand.push({ x: p.x + p.w * r(), y: p.y + p.h * r() });
  for (let k = 0; k < max + 12; k++) cand.push({ x: 90 + r() * (W - 180), y: 90 + r() * (seed ? H - 180 : 2250) });
  cand.sort(() => r() - 0.5);
  for (const c of cand) {
    if (spots.length >= max) break;
    if (c.x < 50 || c.y < 50 || c.x > W - 50 || c.y > H - 50 || inSolid(c.x, c.y, 26) || (free && free[cellOf(c.x, c.y)] < 0)) continue;
    if (seed && Math.hypot(c.x - HARBOR.x, c.y - HARBOR.y) < 175) continue; // Anlegestelle frei halten
    if (buildings.some(b => b.door && Math.hypot(b.door.x - c.x, b.door.y - c.y) < (free ? 80 : 105))) continue; // Einstiege frei halten
    if (spots.some(s => Math.hypot(s.x - c.x, s.y - c.y) < 165)) continue;
    const q = r();
    spots.push({ x: c.x, y: c.y, rot: r() * 6.28, type: q < 0.38 ? 'auto' : q < 0.74 ? 'container' : 'tonne' });
  }
}


const sound = () => { // alles muss mit dem Boot erreichbar sein
  const f = flow(HARBOR.x, HARBOR.y), ok = q => reaches(f, q);
  return spots.length >= 24 && spots.every(ok) && buildings.every(b => ok(b.door)) && world.exits.every(([x, y]) => ok({ x, y }));
};
// Danach kommt das Kaufhaus dazu, am liebsten über zwei freie Felder. Alles andere bleibt, wo es ist, deshalb passen auch alte Spielstände
function mall(seed) {
  const GAP = 48, has = (i, j) => fields.some(q => q[0] === i && q[1] === j), rect = (i, j, n, m) => ({ x: X0 + i * CW + GAP, y: Y0 + j * CH + GAP, w: n * CW - 2 * GAP, h: m * CH - 2 * GAP });
  const far = q => Math.hypot(Math.max(q.x - HARBOR.x, 0, HARBOR.x - q.x - q.w), Math.max(q.y - HARBOR.y, 0, HARBOR.y - q.y - q.h)), sort = l => l.filter(q => far(q) > 330).sort((a, b) => far(a) - far(b));
  const list = [...sort(fields.filter(([i, j]) => has(i + 1, j)).map(([i, j]) => rect(i, j, 2, 1))), ...sort(fields.filter(([i, j]) => has(i, j + 1)).map(([i, j]) => rect(i, j, 1, 2))), ...sort(fields.map(([i, j]) => rect(i, j, 1, 1)))];
  for (const q of list) {
    const b = { ...q, kind: MALL, size: 'riesig', floors: 4, tall: 235, seed: 1 + seed * 11 % 1e9 }; buildings[MALL] = b; terrain(); const f = flow(HARBOR.x, HARBOR.y), ok = p => reaches(f, p);
    const side = [[1, b.x + b.w / 2, b.y + b.h + 26], [0, b.x + b.w / 2, b.y - 26], [2, b.x - 26, b.y + b.h / 2], [3, b.x + b.w + 26, b.y + b.h / 2]].find(([, x, y]) => !inSolid(x, y, 20) && x > 60 && x < W - 60 && y > 60 && y < H - 60 && ok({ x, y }));
    if (!side || !buildings.every(h => ok(h.door)) || !world.exits.every(([x, y]) => ok({ x, y }))) continue;
    b.door = { side: side[0], x: side[1], y: side[2] }; const inside = (p, pad) => p.x > b.x - pad && p.x < b.x + b.w + pad && p.y > b.y - pad && p.y < b.y + b.h + pad;
    const keep = (l, test) => l.splice(0, l.length, ...l.filter(test)); keep(parks, p => !inside({ x: p.x + p.w / 2, y: p.y + p.h / 2 }, 0)); keep(spots, s => !inside(s, 26) && Math.hypot(s.x - b.door.x, s.y - b.door.y) > 95); return;
  }
  buildings[MALL] = null; terrain();
}
// Offenes Meer im Osten: Die Karte wird gut doppelt so breit, alles bisherige behält seinen Platz
function ocean(seed) {
  const r = rng(seed * 11 + 5), x0 = world.city; resize(world.cols, world.rows, x0 * 2 + 320, H); world.wide = true;
  const w = 620, h = 460, x = Math.round(x0 + (W - x0) * 0.56 + r() * 180), y = Math.round(H * 0.3 + r() * H * 0.22);
  world.isle = [{ x: x + 85, y, w: w - 170, h }, { x, y: y + 95, w, h: h - 190 }]; // ein Kreuz aus zwei Flächen, so bleibt das Ufer rund
  buildings[ISLE] = { x, y, w, h, kind: ISLE, size: 'riesig', floors: 3, tall: 60, seed: 5 + seed * 13 % 1e9, door: { side: 2, x: x - 62, y: y + h / 2 } };
  const off = (px, py, m) => px > x - m && px < x + w + m && py > y - m && py < y + h + m, apart = (l, a, b, m) => l.every(q => Math.hypot(q.x + q.w / 2 - a, q.y + q.h / 2 - b) > m);
  for (let n = 0; n < 900 && world.rocks.length + world.wrecks.length < 34; n++) {
    const ship = n % 4 === 1, long = 120 + r() * 60, up = r() < 0.5, [a, b] = ship ? (up ? [50, long] : [long, 50]) : [44 + r() * 70, 40 + r() * 60], px = x0 + 200 + r() * (W - x0 - 330), py = 110 + r() * (H - 220);
    if (off(px, py, 230) || !apart([...world.rocks, ...world.wrecks], px, py, 290)) continue;
    (ship ? world.wrecks : world.rocks).push({ x: px - a / 2, y: py - b / 2, w: a, h: b, seed: Math.floor(r() * 1e9), up });
  }
  terrain(); const free = flow(HARBOR.x, HARBOR.y), put = (px, py, type) => { if (px > x0 + 60 && px < W - 60 && py > 60 && py < H - 60 && !inSolid(px, py, 24) && Math.hypot(px - buildings[ISLE].door.x, py - buildings[ISLE].door.y) > 110 && !off(px, py, 60) && free[cellOf(px, py)] >= 0 && spots.every(s => Math.hypot(s.x - px, s.y - py) > 90)) spots.push({ x: px, y: py, rot: r() * 6.28, type }); };
  for (const q of world.wrecks) for (const s of [-1, 1]) put(q.x + q.w / 2 + (q.up ? s * 62 : s * 30), q.y + q.h / 2 + (q.up ? s * 34 : s * 60), r() < 0.55 ? 'container' : 'tonne');
  for (let n = 0; n < 26; n++) put(x0 + 90 + r() * (W - x0 - 180), 80 + r() * (H - 160), r() < 0.5 ? 'container' : 'tonne');
}
export function build(seed, wide = false) {
  if (seed === world.seed && !!wide === world.wide) return;
  lay(seed); for (let n = 1; seed && !sound() && n < 20; n++) lay(seed + n * 1000003);
  mall(seed); world.city = W; if (wide) ocean(seed);
  world.seed = seed; world.key = seed + (wide ? 'w' : ''); world.land = '';
}
build(0);
