// Das alte Kaufhaus: vier Ebenen, von Hand gelegt. Unten der Markt, darüber wohnen die Überlebenden,
// der zweite Stock ist verseucht, auf dem Dach steht das Funkgerät.
import { MALL } from './world.js';

const T = 36, INWARD = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const middle = ([a, b]) => [(a[0] + b[0] + 1) / 2 * T, (a[1] + b[1] + 1) / 2 * T];
const HALL = [
  '##########################', '#........................#', '#........................#', '#........................#', '#........................#',
  '#.....#............#.....#', '#........................#', '#........................#', '#........................#', '#........................#', '#........................#',
  '#.....#............#.....#', '#........................#', '#........................#', '#........................#', '#........................#', '##########################'];
const MAZE = [
  '##########################', '#.......#........#.......#', '#.......#........#.......#', '#........................#', '#........................#',
  '#.......#........#.......#', '#.......#........#.......#', '####..########..######..##', '#........................#', '#........................#', '####..#######..#####..####',
  '#.......#........#.......#', '#.......#........#.......#', '#................#.......#', '#................#.......#', '#.......#........#.......#', '##########################'];
const ROOF = [
  '##########################', '#........#...............#', '#........#...............#', '#........................#', '#........................#',
  '#........#...............#', '##########...............#', ...Array(9).fill('#........................#'), '##########################'];
const O = [['oben', 0, [[21, 0], [22, 0]]], ['links', 2, [[0, 3], [0, 4]]], ['unten', 1, [[21, 16], [22, 16]]]];
// it: [x, y, Breite, Höhe, Bild]. Alles davon steht im Weg
const FLOORS = [
  { map: HALL, exit: [1, [[12, 16], [13, 16]]], up: O[0], safe: 1, rooms: [[1, 1, 24, 15, 1]],
    it: [[2, 1, 5, 1, 'regal'], [2, 5, 4, 1, 'tresen'], [9, 1, 3, 1, 'schaufenster'], [14, 1, 3, 1, 'schaufenster'], [12, 5, 2, 4, 'rolltreppe'], [8, 9, 3, 1, 'stand'], [15, 9, 3, 1, 'stand2'], [2, 9, 2, 1, 'kisten'], [2, 14, 2, 1, 'kisten'], [8, 14, 1, 1, 'pflanze'], [17, 14, 1, 1, 'pflanze'], [23, 12, 2, 2, 'generator'], [22, 6, 2, 1, 'kisten'], [6, 12, 2, 1, 'bank'], [20, 9, 1, 1, 'pflanze']],
    npc: [['bosse', 4, 4.1, 1.57], ['gast', 9.5, 10.9, -1.57, 1], ['gast', 16.6, 7.9, 1.57, 2], ['gast', 21.4, 13.2, 0, 3], ['gast', 7.2, 7.2, 0.5, 10]],
    lamps: [[4, 3.6, 170], [13, 7, 210], [9.5, 8.6, 130], [16.5, 8.6, 130], [22, 3, 150], [21.5, 12, 150], [4, 12.5, 150], [13, 14, 170]] },
  { map: HALL, exit: O[0], up: O[1], safe: 1, rooms: [[1, 1, 11, 15, 0], [12, 1, 13, 15, 3]],
    it: [[13, 2, 5, 1, 'herd'], [14, 6, 3, 1, 'tisch'], [14, 8, 3, 1, 'tisch'], [2, 7, 2, 2, 'zelt'], [2, 11, 2, 2, 'zelt2'], [7, 13, 2, 2, 'zelt3'], [12, 13, 2, 2, 'zelt'], [17, 13, 2, 2, 'zelt2'], [22, 13, 2, 2, 'zelt3'], [22, 8, 2, 1, 'matratze'], [22, 10, 2, 1, 'matratze'], [7, 1, 4, 1, 'regal'], [8, 5, 2, 1, 'karte'], [10, 10, 1, 1, 'feuer'], [20, 6, 1, 1, 'pflanze'], [4, 14, 1, 1, 'kisten']],
    npc: [['nele', 9, 6.6, 1.57], ['yusuf', 15.5, 3.6, 1.57], ['gast', 9, 10.6, 0, 4], ['gast', 11.8, 9.6, 2.6, 5], ['gast', 20.7, 8.6, 0, 6], ['gast', 4.6, 8.4, 0.3, 7], ['gast', 15.4, 9.6, -1.57, 8], ['gast', 10.4, 13.6, -1, 9], ['gast', 5, 12, 0, 11], ['gast', 15.4, 13.2, 3, 12], ['gast', 20.4, 13.6, -2, 13]],
    lamps: [[9, 6, 170], [15.5, 3.5, 190], [15.5, 7.5, 160], [10.5, 10.5, 200], [3.4, 9.6, 130], [18, 12.5, 150], [22.5, 9, 140], [21.5, 2, 130], [2, 3.6, 110]] },
  { map: MAZE, exit: O[1], up: O[2], rooms: [[1, 1, 7, 6, 2], [9, 1, 8, 6, 1], [18, 1, 7, 6, 3], [1, 8, 24, 2, 1], [1, 11, 7, 5, 0], [9, 11, 8, 5, 2], [18, 11, 7, 5, 3]],
    box: [[5, 1, 0, 'schrott', 'holz'], [13, 1, 1, 'technik', 'kanister'], [24, 5, 2, 'holz', 'schrott'], [1, 15, 3, 'verband', 'schrott'], [10, 15, 1, 'technik'], [24, 12, 2, 'kanister', 'holz']], // Kisten zum Durchsuchen
    it: [[2, 6, 2, 1, 5], [10, 6, 2, 1, 6], [20, 1, 2, 1, 4], [7, 12, 1, 1, 8], [15, 12, 1, 1, 9], [19, 15, 1, 1, 10], [24, 1, 1, 1, 7]],
    z: [[6, 5], [11, 3, 'spucker'], [15, 5], [21, 4], [23, 2], [8, 8], [16, 9, 'brocken'], [22, 9], [3, 12, 'spucker'], [6, 14], [12, 13], [14, 14], [21, 12], [4, 9], [23, 14, 'spucker']] },
  { map: ROOF, exit: O[2], safe: 1, open: 1, rooms: [[1, 1, 8, 5, 0], [10, 1, 15, 15, 3], [1, 7, 9, 9, 3]],
    it: [[2, 1, 4, 1, 'funk'], [7, 1, 1, 1, 'kisten'], [1, 5, 2, 1, 'matratze'], [12, 2, 2, 2, 'mast'], [16, 2, 4, 1, 'beet'], [16, 4, 4, 1, 'beet'], [22, 2, 2, 2, 'tank'], [3, 9, 4, 2, 'glas'], [3, 13, 4, 1, 'beet'], [11, 12, 2, 2, 'zelt2'], [15, 9, 1, 1, 'feuer'], [23, 8, 2, 1, 'solar'], [23, 10, 2, 1, 'solar']],
    npc: [['ada', 4, 2.9, -1.57], ['gast', 14, 9.8, 0, 14], ['gast', 18, 5.9, -1.57, 15]],
    lamps: [[4, 3, 170], [15, 9, 190], [12.5, 3, 90], [21.5, 14, 130]] },
];
const cache = [];
export const mallPlan = f => cache[f] ??= makePlan(FLOORS[f], f, MALL, 7700);
// Aus einer von Hand gelegten Ebene wird ein begehbarer Grundriss, auch für die Insel
export function makePlan(F, f, kind, seed) {
  const C = 26, R = 17, g = new Uint8Array(C * R), items = [], side = F.exit.at(-2), cells = F.exit.at(-1);
  F.map.forEach((row, y) => [...row].forEach((c, x) => { g[y * C + x] = c === '#' ? 1 : 0; }));
  for (const [x, y] of [...cells, ...(F.up?.[2] ?? [])]) g[y * C + x] = 2;
  const add = (x, y, w, h, look, more) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[(y + j) * C + x + i] = 3; items.push({ x, y, w, h, look, id: items.length, ...more }); };
  for (const [x, y, look, ...loot] of F.box ?? []) add(x, y, look === 11 ? 2 : 1, 1, look, { box: true, loot, big: look === 11 });
  for (const q of F.it) add(...q);
  // Wie weit jedes Feld vom Eingang weg ist, danach richten sich Bewuchs und nachkommende Zombies
  const far = new Int16Array(C * R).fill(-1), way = cells.map(([x, y]) => y * C + x); way.forEach(n => { far[n] = 0; });
  for (let k = 0; k < way.length; k++) for (const [n, ok] of [[way[k] - 1, way[k] % C > 0], [way[k] + 1, way[k] % C < C - 1], [way[k] - C, 1], [way[k] + C, 1]]) if (ok && n >= 0 && n < g.length && far[n] < 0 && g[n] !== 1 && g[n] !== 3) { far[n] = far[way[k]] + 1; way.push(n); }
  const z = (F.z ?? []).map(([x, y, kind = 'laeufer'], i) => ({ x, y, kind, a: i * 2.1 }));
  return {
    C, R, g, far, items, zombies: z, want: Math.min(z.length, 10), exit: middle(cells), inward: INWARD[side], seed: seed + f, f, end: null, boss: null, size: 'riesig', kind, safe: !!F.safe, open: !!F.open,
    rooms: F.rooms.map(([x, y, w, h, look]) => ({ x, y, w, h, look })), up: F.up ? { side: F.up[1], cells: F.up[2], at: middle(F.up[2]), inward: INWARD[F.up[1]] } : null,
    npc: (F.npc ?? []).map(([k, x, y, a, n = 0]) => ({ k, n, x: (x + 0.5) * T, y: (y + 0.5) * T, a })), lamps: (F.lamps ?? []).map(([x, y, r]) => [(x + 0.5) * T, (y + 0.5) * T, r]),
  };
}
