// Die vier besonderen Häuser der großen Karte: Polizeistation, Krankenhaus und Schule sind riesige Dungeons, das Aquarium führt in den Keller.
// Jede Etage ist von Hand gezeichnet, Beute und Gegner wechseln mit dem Tag, und die Hälfte aller Häuser ist gespiegelt.
// # Wand, E Eingang, U Treppe weiter, G Durchgang zum Endraum, T Truhe, X Endgegner, V verschlossene Tür, R Beute dahinter, B Kiste,
// Z Läufer, S Spucker, K Brocken, O Brocken mit Schlüssel, 1 Krabbe, 2 Qualle, 3 Molch, * hier löst die Falle aus, kleine Buchstaben und A sind Einrichtung
import { rng } from './world.js';
import { tr } from './lang.js';

export const placeName = k => ({ polizei: tr('Polizeistation'), hospital: tr('Krankenhaus'), schule: tr('Schule'), aquarium: tr('Aquarium') })[k];

const CLEAR = 175; // so viel Abstand halten die Gegner beim Hereinkommen
const T = 36, C = 26, R = 17, WALL = '#'.repeat(C), INWARD = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const LOOKS = { d: 'schreibtisch', c: 'pritsche', i: 'gitter', n: 'theke', p: 'topf', t: 'tischplatte', l: 'spind', h: 'bett', m: 'monitor', o: 'optisch', e: 'grossherd', y: 'turnkasten', a: 'tafel', u: 'pult', f: 'buecher', A: 'becken', q: 'saeule' };
const FOES = { Z: 'laeufer', S: 'spucker', K: 'brocken', O: 'brocken', 1: 'krabbe', 2: 'qualle', 3: 'molch' };
const HOUSES = {
  polizei: { boss: 'waechter', trap: 'sirene', look: [1, 0, 1, 1], floors: [[
    '####UU####################', '#B....#.......#c.#c.#c..B#', '#.....#..Z....#..#..#....#', '#.dd..#.......#Z.#..#.Z..#', '#.............#i.#i.#i...#', '#.............#..........#', '#..Z..#..................#',
    '###..###.....#####..######', '#......#........Z........#', '#.dd...#.................#', '#......#..nnnnnn....#...B#', '#...Z..#.................#', '#B.....#.................#', '#####..#............#..S.#', '#.................pp#....#', '#p..................#B...#', '############EE############'], [
    '####EE####################', '#........#......#.......B#', '#........#.dd...#..dd....#', '#..........Z....#....Z...#', '#........#...............#', '#.dd.....#B.....#.......p#', '####..#####..########..###',
    '#........................#', '#....S...........K.......#', '####..####..#####..#######', '#B......#......#.........#', '#.dd....#.dddd.#..dd.dd..#', '#...Z...#......#.........#', '#.......#..Z.........Z...#', '#..dd............dd......#', '#B......#p....B#........p#', '####################UU####'], [
    '##UU######################', '#........#R.l.R#........B#', '#........#.....#.........#', '#..dd....#.....#...dd....#', '#....Z...#.....#......Z..#', '#........##VV###.........#', '###..##.........##..######',
    '#..........**............#', '#..Z.....................#', '####..######..#####..#####', '#.......#.......#........#', '#.tt.O..#..tt...#..B.....#', '#.......#.......#........#', '#B......#.Z.....#....S...#', '#####..###..#####........#', '#....Z.....B#............#', '####################EE####'], [
    '##EE######################', '#.......#B......#.......B#', '#..........Z....#........#', '#.dd....#............dd..#', '#.......#.dddd..#....Z...#', '####..####..#####..#######', '#........................#',
    '#..S.........K........Z..#', '###########GG#############', '#........................#', '#..l..................l..#', '#........................#', '#...........X............#', '#........................#', '#..l..................l..#', '#...........T............#', WALL]] },
  hospital: { boss: 'knaeuel', trap: 'strom', look: [5, 1, 5, 1], floors: [[
    '#####################UU###', '#B....#hh..hh..hh#.......#', '#.....#..........#.......#', '#.............Z..#..Z....#', '#.nn..#..........#.......#', '#.....#hh..hh..hh........#', '###..####..#####..###..###',
    '#........................#', '#....Z..........S........#', '##..###............###..##', '#.....#............#....B#', '#.mm..#...nnnnnn...#.mm..#', '#.....#............#.....#', '#..Z...............#..Z..#', '#B....#.pp......pp.......#', '#.....#............#....p#', '############EE############'], [
    '#####################EE###', '#hh...#hh...#hh..B#......#', '#.....#.....#.....#......#', '#...Z.#..S..#.Z..........#', '#hh...#hh..B#hh...#......#', '##..####..####..###..#####', '#........................#',
    '#.........Z........K.....#', '#........................#', '##..####..####..###..#####', '#hh...#hh...#.....#.mm...#', '#.....#.....#.....#......#', '#..Z..#....Z#..nn.#...Z..#', '#.....#.....#.....#......#', '#hh...#B.hh.#B....#......#', '#.....#.....#.....#....B.#', '###UU#####################'], [
    '############UU############', '#.......#........#......B#', '#..oo...#........#..oo...#', '#.......#........#.......#', '#m..O.m.#........#m..S.m.#', '###..####...Z....###..####', '#........................#',
    '#..Z......**.........Z...#', '#.........**.............#', '####..####VV####..########', '#......#........#........#', '#.hh...#R......R#...mm...#', '#......#........#........#', '#...Z..##########..Z....B#', '#......#B................#', '#......#........S........#', '###EE#####################'], [
    '############EE############', '#....#..............#....#', '#.B..#..............#..B.#', '#..........Z.............#', '#....#...........S..#....#', '#######..#########..######', '#........................#',
    '#.....Z.........K........#', '###########GG#############', '#eeee................eeee#', '#........................#', '#.....tt..........tt.....#', '#...........X............#', '#.....tt..........tt.....#', '#........................#', '#l..........T...........l#', WALL]] },
  schule: { boss: 'rektor', trap: 'glocke', look: [1, 0, 3], floors: [[
    '###UU#####################', '#........#...............#', '#........#..y.........y..#', '#....Z...#...............#', '#............Z...........#', '#...............K........#', '#ll...ll.#...............#', '#........#..y.........y..#', '#........#..............B#',
    '###..#########..##########', '#........................#', '#........S...........Z...#', '#........###..#####..#####', '#........#B.............B#', '#........#..uu..uu..uu...#', '#p......p#..Z............#', '######EE##################'], [
    '###EE#####################', '#.......#aaaa...#..aaaa..#', '#.......#.......#........#', '#.......#.uu.uu.#.uu.uu.B#', '#..Z....#....Z..#....Z...#', '#.......#....uu.#...uu...#', '###..#####..#####..#######',
    '#...........**...........#', '#.....S.....**..Z........#', '###..#####..#####..#######', '#....aaa#...aaaa#...aaaa.#', '#.......#.......#........#', '#.uu.uu.#.uu.uu.#.uu.uu..#', '#....S..#...Z...#...Z....#', '#.uu.uu.#.uu.uu.#.uu.uu..#', '#B......#......B#........#', '#####################UU###'], [
    WALL, '#...........T............#', '#l......................l#', '#........................#', '#...........X............#', '#........................#', '#l......................l#', '###########GG#############',
    '#....................Z...#', '#..Z.........K...........#', '###..#####VV#####..#######', '#.......#.......#.......B#', '#ff.fff.#R.....R#........#', '#..O....#.......#.tt.....#', '#ff.fff.#########....Z...#', '#B......S................#', '#####################EE###']] },
  aquarium: { boss: 'panzer', trap: 'glas', look: [5, 1, 1], floors: [[
    '############UU############', '#AAAAA..............AAAAA#', '#AAAAA..............AAAAA#', '#........................#', '#...........qq.......Z...#', '#B..........qq..........B#', '#........................#', '#AAAA..............S.AAAA#', '#AAAA................AAAA#', '#........................#',
    '######..##########..######', '#.......#........#.......#', '#.tt....#.nnnnnn.#....tt.#', '#...Z................Z...#', '#.......#........#.......#', '#B......#p......p#......B#', '############EE############'], [
    '############EE############', '#........................#', '#.AAAAAAAA....AAAAAAAA...#', '#.AAAAAAAA....AAAAAAAA...#', '#.....1..........2.......#', '#........................#', '#AAAAAAA..AAAAAA..AAAAAAA#', '#AAAAAAA..AAAAAA..AAAAAAA#', '#...3.......**.....1.....#', '#B..........**..........B#',
    '#.AAAAAAAA....AAAAAAAA...#', '#.AAAAAAAA....AAAAAAAA...#', '#.......2.......3........#', '#........................#', '#AAAAAAAA........AAAAAAAA#', '#AAAAAAAAB......BAAAAAAAA#', '############UU############'], [
    '############EE############', '#........................#', '#.AAAAAA........AAAAAA...#', '#.AAAAAA........AAAAAA...#', '#....2........1......3...#', '#B......................B#', '###########GG#############', '#AAAAAAAA........AAAAAAAA#', '#AAAAAAAA........AAAAAAAA#', '#........................#', '#........................#',
    '#...........X............#', '#........................#', '#........................#', '#........................#', '#...........T............#', WALL]] },
};
export const special = b => b.kind in HOUSES && (b.size === 'koloss' || b.kind === 'aquarium');
export const TWO = b => b?.size === 'koloss' ? 2 : 1; // nur in den ganz großen Häusern dürfen zwei Menschen auf Rettung warten
export function dungeonPlan(b, day, f, roll) {
  const H = HOUSES[b.kind], seed = b.seed + f * 104729, r = rng(seed + day * 7919), flip = b.seed % 2 === 1, rows = H.floors[f].map(q => flip ? [...q].reverse().join('') : q);
  const g = new Uint8Array(C * R), items = [], foes = [], seen = new Set(), mark = {}, sideOf = ([x, y]) => y === 0 ? 0 : y === R - 1 ? 1 : x === 0 ? 2 : 3, mid = ([a, z]) => [(a[0] + z[0] + 1) / 2 * T, (a[1] + z[1] + 1) / 2 * T];
  const add = (x, y, w, h, look, more) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { g[(y + j) * C + x + i] = 3; seen.add((y + j) * C + x + i); } items.push({ x, y, w, h, look, id: items.length, ...more }); };
  for (const pass of [0, 1]) rows.forEach((row, y) => [...row].forEach((c, x) => { // erst die Kisten, dann die Einrichtung
    const n = y * C + x; if (seen.has(n)) return;
    if (pass) { if (!(c in LOOKS)) return; let w = 1, h = 1; while (row[x + w] === c) w++; while (rows[y + h]?.slice(x, x + w) === c.repeat(w) && (c === 'A' || c === 'q')) h++; add(x, y, w, h, LOOKS[c]); return; }
    if (c === '#') g[n] = 1; else if (c === 'E' || c === 'U') { g[n] = 2; (mark[c] ??= []).push([x, y]); } else if ('GVX*'.includes(c)) (mark[c] ??= []).push([x, y]);
    else if (c === 'B') add(x, y, 1, 1, Math.floor(r() * 4), { box: true, loot: roll(b.kind, r) }); else if (c === 'R') add(x, y, 1, 1, 11, { box: true, rich: true, loot: [] }); else if (c === 'T') { mark.T = [x, y]; }
    else if (c in FOES) foes.push({ x, y, kind: FOES[c], a: r() * 6.28, ...(c === 'O' && { key: 1 }) });
  }));
  if (mark.T) add(...mark.T, 1, 1, 11, { box: true, big: true, loot: [] });
  // Abgeschlossene Bereiche: alles, was man von innen erreicht, ohne durch die Tür zu gehen
  const area = (from, gate) => {
    const q = [from[1] * C + from[0]], all = new Set(q), shut = new Set(gate.map(([x, y]) => y * C + x)); for (const c of q) for (const n of [c - 1, c + 1, c - C, c + C]) if (!all.has(n) && !shut.has(n) && g[n] !== 1 && g[n] !== 2) { all.add(n); q.push(n); }
    const xs = q.map(c => c % C), ys = q.map(c => Math.floor(c / C)), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1, gate };
  };
  const end = mark.T ? area(mark.T, mark.G) : null, rich = items.find(q => q.rich), vault = rich ? area([rich.x, rich.y], mark.V) : null, inside = (q, x, y) => q && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
  const far = new Int16Array(C * R).fill(-1), way = mark.E.map(([x, y]) => y * C + x); way.forEach(n => { far[n] = 0; });
  for (const c of way) for (const n of [c % C ? c - 1 : -1, c % C < C - 1 ? c + 1 : -1, c - C, c + C]) if (n >= 0 && n < g.length && far[n] < 0 && g[n] !== 1 && g[n] !== 3) { far[n] = far[c] + 1; way.push(n); }
  // Der mit dem Schlüssel ist immer dabei. Der Rest wird gemischt, dahinter kommen Plätze für schwere Stufen
  const base = foes.length, kinds = foes.filter(q => !q.key).map(q => q.kind), head = foes.filter(q => q.key), tail = foes.filter(q => !q.key).sort(() => r() - 0.5), l = [...head, ...tail];
  for (let n = 0; n < 500 && l.length < base * 2; n++) { const x = 1 + Math.floor(r() * (C - 2)), y = 1 + Math.floor(r() * (R - 2)); if (g[y * C + x] === 0 && far[y * C + x] >= 7 && !inside(end, x, y) && !inside(vault, x, y) && ![...(mark.G ?? []), ...(mark.V ?? [])].some(([a, z]) => a === x && z === y) && !l.some(q => Math.hypot(q.x - x, q.y - y) < 2)) l.push({ x, y, kind: kinds[Math.floor(r() * kinds.length)], a: r() * 6.28 }); }
  // Direkt am Eingang wartet keiner: Wer zu nah steht, rückt auf den nächsten freien Platz weiter hinten
  const door = mid(mark.E), off = (x, y) => Math.hypot((x + 0.5) * T - door[0], (y + 0.5) * T - door[1]);
  for (const q of l) if (off(q.x, q.y) < CLEAR) {
    const free = []; for (let n = 0; n < g.length; n++) { const x = n % C, y = Math.floor(n / C); if (g[n] === 0 && far[n] >= 0 && off(x, y) >= CLEAR + 8 && !inside(end, x, y) && !inside(vault, x, y) && ![...(mark.G ?? []), ...(mark.V ?? [])].some(([a, z]) => a === x && z === y) && !l.some(o => o !== q && Math.hypot(o.x - x, o.y - y) < 2)) free.push([x, y]); }
    const to = free.sort((a, b) => Math.hypot(a[0] - q.x, a[1] - q.y) - Math.hypot(b[0] - q.x, b[1] - q.y))[0]; if (to) [q.x, q.y] = to;
  }
  const at = mark['*'], inn = mark.E, up = mark.U, s = sideOf(inn[0]);
  const rooms = [{ x: 1, y: 1, w: C - 2, h: R - 2, look: H.look[f] }]; if (end) rooms.unshift({ x: end.x, y: end.y, w: end.w, h: end.h, look: b.kind === 'hospital' ? 1 : b.kind === 'aquarium' ? 5 : 2 }); if (vault) rooms.unshift({ x: vault.x, y: vault.y, w: vault.w, h: vault.h, look: 5 });
  return {
    C, R, g, far, items, zombies: l, want: Math.min(base + 5, Math.round(base * 0.95 + day * 0.35)), exit: mid(inn), inward: INWARD[s], seed, f, end, vault, size: b.size, kind: b.kind, rooms, special: true,
    boss: mark.X ? { x: mark.X[0][0], y: mark.X[0][1], kind: H.boss } : null, up: up ? { side: sideOf(up[0]), cells: up, at: mid(up), inward: INWARD[sideOf(up[0])] } : null,
    trap: at ? { kind: H.trap, x: Math.min(...at.map(q => q[0])) * T, y: Math.min(...at.map(q => q[1])) * T, w: 2 * T, h: (Math.max(...at.map(q => q[1])) - Math.min(...at.map(q => q[1])) + 1) * T, vault: b.kind === 'polizei', foes: b.kind === 'aquarium' ? ['molch', 'krabbe', 'qualle'] : b.kind === 'hospital' ? ['laeufer', 'spucker'] : ['laeufer'] } : null,
  };
}
