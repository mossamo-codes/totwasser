// Im Haus: Grundriss, Männchen, Zombies. Zustand liegt in S.in und ist reines JSON,
// der Grundriss entsteht jedes Mal gleich aus Haus und Tag.
import { PUNCH } from './ship.js';
import { level, age } from './level.js';
import { gift } from './story.js';
import { stats, isPart, PARTS, partTier } from './armor.js';
import { ghost, reveal, spell, cast, chase, SLOW } from './geister.js';
import { legend, KITS, ARMS, SHARP, equipped, bestMelee, drop, treasure, itemTier, tire, refill, BREATH, PAUSE, clipMax, loaded, uses, isGear, loadTime } from './arms.js';
import { guestAt, guestsOn, freed } from './crew.js';
import { special, dungeonPlan } from './dungeon.js';
import { buildings, rng, MALL, ISLE, haven } from './world.js';
import { islePlan } from './isle.js';
import { mallPlan } from './mall.js';
import { waiting, hidden, rescued, locked, placeClean, arrivePlace, keepsake, found, coins, bellAt, cook, COOK } from './quests.js';
import { GREENS } from './harbour.js';

export const TILE = 36;
/* ---------- Gegner im Haus ----------
   Läufer kommt direkt, Spucker hält Abstand, Brocken ist langsam und zäh, das Knäuel bewacht die Truhe im großen Haus.
   In den besonderen Häusern gibt es eigene Endgegner (boss) und im Aquarium mutierte Tiere (beast): Die Krabbe läuft seitwärts, die Qualle
   gibt einen Stromschlag, der die Ausdauer kostet (zap), der Molch springt. shield: von vorn prallt fast alles ab, solange er nicht ausholt.
   Banshee und Irrlicht wechseln sich mit dem Knäuel ab, siehe geister.js.
   Werte als [Tag, Nacht]. kick: wie weit ein Treffer ihn schiebt, firm: lässt sich beim Ausholen nicht stören */
export const KINDS = {
  laeufer: { hp: 64, v: [68, 96], dmg: [9, 15], wind: [0.4, 0.28], cool: [1.05, 0.7], reach: 42, near: 32, r: 11, kick: 1 },
  spucker: { hp: 52, v: [58, 78], dmg: [8, 12], wind: [0.6, 0.45], cool: [2.6, 2], reach: 0, near: 235, r: 11, kick: 1.1 },
  brocken: { hp: 170, v: [44, 60], dmg: [18, 26], wind: [0.7, 0.55], cool: [1.4, 1.1], reach: 54, near: 40, r: 14, kick: 0.25, firm: 1 },
  jaeger: { hp: 850, v: [98, 98], dmg: [28, 28], wind: [0.65, 0.65], cool: [1.1, 1.1], reach: 66, near: 48, r: 15, kick: 0.04, firm: 1 }, // der Horcher, siehe nightfall()
  knaeuel: { hp: 440, v: [46, 60], dmg: [17, 23], wind: [0.65, 0.5], cool: [1.3, 1], reach: 68, near: 50, r: 16, kick: 0.05, firm: 1, boss: 1 },
  waechter: { hp: 460, v: [52, 66], dmg: [18, 24], wind: [0.6, 0.5], cool: [1.4, 1.1], reach: 62, near: 46, r: 15, kick: 0.05, firm: 1, boss: 1, shield: 1 },
  rektor: { hp: 430, v: [60, 76], dmg: [16, 22], wind: [0.55, 0.45], cool: [1.2, 1], reach: 60, near: 44, r: 14, kick: 0.08, firm: 1, boss: 1 },
  panzer: { hp: 490, v: [50, 62], dmg: [19, 25], wind: [0.65, 0.5], cool: [1.3, 1], reach: 72, near: 54, r: 17, kick: 0.04, firm: 1, boss: 1, beast: 1 },
  banshee: { hp: 450, v: [58, 72], dmg: [19, 25], wind: [0.6, 0.5], cool: [1.4, 1.1], reach: 58, near: 44, r: 13, kick: 0.05, firm: 1, boss: 1, ghost: 1 },
  irrlicht: { hp: 500, v: [56, 70], dmg: [19, 25], wind: [0.65, 0.5], cool: [1.4, 1.1], reach: 62, near: 46, r: 14, kick: 0.05, firm: 1, boss: 1, ghost: 1 },
  krabbe: { hp: 105, v: [74, 92], dmg: [11, 16], wind: [0.45, 0.35], cool: [1.1, 0.8], reach: 46, near: 34, r: 13, kick: 0.5, beast: 1 },
  qualle: { hp: 60, v: [40, 54], dmg: [9, 13], wind: [0.75, 0.6], cool: [2, 1.6], reach: 66, near: 52, r: 12, kick: 1.2, beast: 1, zap: 1 },
  molch: { hp: 72, v: [92, 116], dmg: [10, 15], wind: [0.38, 0.3], cool: [1, 0.75], reach: 42, near: 32, r: 12, kick: 0.9, beast: 1, leap: 1 },
};
export const isBoss = kind => !!KINDS[kind]?.boss, bossy = b => b.size === 'gross' || b.size === 'koloss';
export const kindOf = z => KINDS[z.kind] ?? KINDS.laeufer;
const spawn = (S, id, kind, x, y, a, more) => { const hp = KINDS[kind].hp * level(S).life * (isBoss(kind) ? Math.min(1.5, 0.5 + S.day * 0.08) : kind === 'jaeger' ? Math.min(1.7, 0.75 + S.day * 0.07) : age(S)); // das Knäuel fängt schwächer an und wächst mit den Tagen
  return { id, kind, x, y, a, hp, max: hp, awake: 0, wind: 0, cool: 0, stun: 0, lit: 0, say: 1 + (id * 1.7) % 6, ph: id * 2, ...more }; };
export const maxLife = S => stats(S).life + GREENS[S.hafen?.garten | 0] + (cook(S) ? COOK : 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random;

/* ---------- Grundriss: 0 Boden, 1 Wand, 2 Ausgang, 3 Möbel ----------
   Der hinterste Raum ist der Endraum. Sein Durchgang (end.gate) ist mit Pilz zugewachsen,
   bis das Haus gesäubert ist, also alle seine Zombies tot sind. */
const INWARD = [[0, 1], [0, -1], [1, 0], [-1, 0]], middle = ([a, b]) => [(a[0] + b[0] + 1) / 2 * TILE, (a[1] + b[1] + 1) / 2 * TILE];
let cache = null, cacheKey = '';
export function plan(i, day, f = 0, n = 0) { // n: weiterer Versuch, wenn der Raum für das Knäuel zu eng wurde
  if (i === MALL) return mallPlan(f); if (i === ISLE) return islePlan(f);
  const b = buildings[i], key = b.seed + '/' + day + '/' + f, small = b.size === 'klein', large = b.size === 'gross', top = f === b.floors - 1;
  if (key === cacheKey && !n) return cache;
  if (special(b)) { cacheKey = key; return (cache = dungeonPlan(b, day, f, roll)); }
  const below = f ? plan(i, day, f - 1) : null; // die Treppe kommt dort an, wo sie unten losging
  const seed = b.seed + f * 104729, r = rng(seed + day * 7919 + n * 15485863), [lo, hi] = small ? [9, 10] : large ? [12, 15] : [11, 17], int = (a, z) => a + Math.floor(r() * (z - a + 1));
  const C = clamp(Math.round(b.w / 17), lo, hi), R = clamp(Math.round(b.h / 17), lo, hi), g = new Uint8Array(C * R).fill(1);
  const at = (x, y) => g[y * C + x], set = (x, y, v) => { g[y * C + x] = v; };
  for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) set(x, y, 0);
  const s = below ? below.up.side : b.door.side, mx = C >> 1, my = R >> 1;
  const exits = below ? below.up.cells : s === 0 ? [[mx - 1, 0], [mx, 0]] : s === 1 ? [[mx - 1, R - 1], [mx, R - 1]] : s === 2 ? [[0, my - 1], [0, my]] : [[C - 1, my - 1], [C - 1, my]];
  for (const [x, y] of exits) set(x, y, 2);
  const gaps = [...exits], rooms = [];
  const divide = (x0, y0, x1, y1) => {
    const w = x1 - x0 + 1, h = y1 - y0 + 1, vert = w === h ? r() < 0.5 : w > h;
    if (Math.max(w, h) >= (large && top ? 9 : 7)) for (let n = 0; n < 14; n++) {
      if (vert) {
        const k = int(x0 + 3, x1 - 3); if (at(k, y0 - 1) !== 1 || at(k, y1 + 1) !== 1) continue;
        const q = int(y0, y1 - 1); for (let y = y0; y <= y1; y++) set(k, y, y === q || y === q + 1 ? 0 : 1);
        gaps.push([k, q], [k, q + 1]); divide(x0, y0, k - 1, y1); divide(k + 1, y0, x1, y1); return;
      }
      const k = int(y0 + 3, y1 - 3); if (at(x0 - 1, k) !== 1 || at(x1 + 1, k) !== 1) continue;
      const q = int(x0, x1 - 1); for (let x = x0; x <= x1; x++) set(x, k, x === q || x === q + 1 ? 0 : 1);
      gaps.push([q, k], [q + 1, k]); divide(x0, y0, x1, k - 1); divide(x0, k + 1, x1, y1); return;
    }
    rooms.push({ x: x0, y: y0, w, h, look: int(0, 3) });
  };
  divide(1, 1, C - 2, R - 2);
  const reach = () => {
    const d = new Int16Array(C * R).fill(-1), q = exits.map(([x, y]) => y * C + x); q.forEach(c => { d[c] = 0; });
    for (let a = 0; a < q.length; a++) { const c = q[a], x = c % C, y = (c - x) / C; for (const [i2, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i2, Y = y + j; if (X < 0 || Y < 0 || X >= C || Y >= R) continue; const n = Y * C + X; if (d[n] < 0 && (g[n] === 0 || g[n] === 2)) { d[n] = d[c] + 1; q.push(n); } } }
    return { d, n: q.length };
  };
  // Treppe nach oben: eine Nische in der Außenwand, möglichst weit weg vom Eingang
  let up = null;
  if (!top) {
    const d = reach().d, spots = []; // side wie beim Einstieg
    const nook = (side, a, b2, ia, ib) => { const q = Math.min(d[ia[1] * C + ia[0]], d[ib[1] * C + ib[0]]); if (at(...a) === 1 && at(...b2) === 1 && q >= 0) spots.push({ side, cells: [a, b2], q }); };
    for (let x = 1; x < C - 2; x++) { nook(0, [x, 0], [x + 1, 0], [x, 1], [x + 1, 1]); nook(1, [x, R - 1], [x + 1, R - 1], [x, R - 2], [x + 1, R - 2]); }
    for (let y = 1; y < R - 2; y++) { nook(2, [0, y], [0, y + 1], [1, y], [1, y + 1]); nook(3, [C - 1, y], [C - 1, y + 1], [C - 2, y], [C - 2, y + 1]); }
    up = spots.sort((a, b2) => b2.q - a.q)[0]; for (const [x, y] of up.cells) set(x, y, 2); gaps.push(...up.cells);
    up.at = middle(up.cells); up.inward = INWARD[up.side];
  }
  // Endraum: der am weitesten entfernte Raum, durch den kein anderer Weg führt
  const block = (cells, v) => cells.forEach(([x, y]) => set(x, y, v)), away = reach().d;
  const ends = rooms.map(q => {
    const next = ([x, y]) => (x >= q.x && x < q.x + q.w && (y === q.y - 1 || y === q.y + q.h)) || (y >= q.y && y < q.y + q.h && (x === q.x - 1 || x === q.x + q.w));
    if (exits.some(next)) return null;
    const gate = gaps.filter(next), all = reach().n; block(gate, 1); const cut = reach().n; block(gate, 0);
    return cut === all - gate.length - q.w * q.h ? { ...q, gate, d: Math.min(...gate.map(([x, y]) => away[y * C + x])) } : null;
  }).filter(Boolean).sort((a, b2) => large ? b2.w * b2.h - a.w * a.h : b2.d - a.d); // das Knäuel braucht Platz
  const end = (!small && top && ends[0]) || null, inEnd = (x, y) => end && ((x >= end.x && x < end.x + end.w && y >= end.y && y < end.y + end.h) || end.gate.some(([p, q]) => p === x && q === y)); // samt Durchgang
  if (large && top && n < 25 && !(end && Math.min(end.w, end.h) >= 4 && end.w * end.h >= 24)) return plan(i, day, f, n + 1);
  // Möbel an die Wände, ohne einen Weg zu verstellen
  const items = [], area = C * R, boxes = small ? 3 : large ? 4 : 4 + Math.floor(area / 70);
  for (let n = 0; n < 400 && items.length < boxes + 6 + area / 28; n++) {
    const x = int(1, C - 2), y = int(1, R - 2), wide = items.length >= boxes && r() < 0.4;
    const cells = wide ? [[x, y], [x + 1, y]] : [[x, y]];
    if (cells.some(([X, Y]) => at(X, Y) !== 0 || inEnd(X, Y) || gaps.some(([p, q]) => Math.abs(p - X) + Math.abs(q - Y) < 3))) continue;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => at(x + p, y + q) === 1)) continue;
    const before = reach().n; cells.forEach(([X, Y]) => set(X, Y, 3));
    const now = reach(), open = ([X, Y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => now.d[(Y + q) * C + X + p] >= 0);
    if (now.n !== before - cells.length || !open([x, y]) || items.some(i2 => i2.box && !open([i2.x, i2.y]))) { cells.forEach(([X, Y]) => set(X, Y, 0)); continue; }
    const box = items.length < boxes;
    items.push({ x, y, w: cells.length, box, look: box ? int(0, 3) : wide ? int(4, 6) : int(7, 10), loot: box ? roll(b.kind, r) : null, id: items.length });
  }
  if (end) { // die große Truhe steht im Endraum ganz hinten
    const d = reach().d; let best = -1, bx, by;
    for (let y = end.y; y < end.y + end.h; y++) for (let x = end.x; x < end.x + end.w; x++) if (d[y * C + x] > best && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => at(x + p, y + q) === 1)) { best = d[y * C + x]; bx = x; by = y; }
    set(bx, by, 3); items.push({ x: bx, y: by, w: 1, box: true, big: true, look: 11, loot: [], id: items.length });
  }
  const far = reach().d, zombies = [], want = small ? 2 + (day > 2) + (day > 6) + (day > 11) : large ? Math.min(11, (top ? 4 : 7) + Math.floor(day / 2)) : Math.min(10, 3 + Math.floor(area / 80) + Math.floor(day / 2));
  const kr = rng(seed + day * 31 + 7), spit = day < 2 ? 0.16 : 0.26, tank = day < 2 ? 0 : large ? 0.13 : small ? 0 : 0.07;
  for (let n = 0; n < 400 && zombies.length < Math.ceil(want * 1.5); n++) {
    const x = int(1, C - 2), y = int(1, R - 2);
    if (at(x, y) === 0 && !inEnd(x, y) && far[y * C + x] >= (small ? 4 : 6) && !zombies.some(z => Math.hypot(z.x - x, z.y - y) < 2)) { const q = kr(); zombies.push({ x, y, a: r() * 6.28, kind: !zombies.length ? 'laeufer' : q < spit ? 'spucker' : q > 1 - tank ? 'brocken' : 'laeufer' }); }
  }
  let boss = null;
  if (large && end) { // steht auf dem freien Feld, das der Truhe am nächsten ist
    const q = items.at(-1); let best = 1e9;
    for (let y = end.y; y < end.y + end.h; y++) for (let x = end.x; x < end.x + end.w; x++) { const d = Math.abs(Math.hypot(x - q.x, y - q.y) - 1.5); if (at(x, y) === 0 && d < best) { best = d; boss = { x, y, kind: ROSTER[(bigs().indexOf(b) >> 1) % 3] }; } }
  }
  cacheKey = key;
  return (cache = { C, R, g, rooms, items, zombies, want, exit: middle(exits), inward: INWARD[s], seed, f, up, boss, size: b.size, kind: b.kind, far, end });
}
// Zustand einer Etage. Das Erdgeschoss ist der Eintrag des Hauses selbst, darüberliegende stehen in up
const bigs = () => buildings.filter(q => q.size === 'gross' && !special(q)), ROSTER = ['banshee', 'irrlicht', 'knaeuel']; // wer in welchem großen Haus wartet, reihum. Das Knäuel kommt zuletzt, denn es haust immer auch im Krankenhaus
export const floorOf = (S, i = S.in.i, f = S.in.f | 0) => f ? S.houses[i].up?.[f] : S.houses[i];
// Eine gesäuberte Etage behält ihren Grundriss, auch wenn Tage vergehen
export const planOf = (S, i = S.in.i, f = S.in?.f | 0) => plan(i, floorOf(S, i, f)?.day ?? S.day, f);
const all = (S, i, test) => { const h = S.houses[i]; for (let f = 0; f < buildings[i].floors; f++) { const q = f ? h?.up?.[f] : h; if (!q || !test(q)) return false; } return true; };
export const cleaned = (S, i) => all(S, i, q => q.gate);
export const chestFree = S => { const q = floorOf(S); return !!q.gate && (!planOf(S).boss || !!q.boss); }; // im großen Haus erst nach dem Knäuel
const FRESH = z => z.id < 99; // ab 99 sind es Nachzügler von draußen, die zählen nicht
export const infected = S => S.in.z.filter(FRESH).length;
function gate(S, P, ev) { // zugewachsen gilt der Durchgang als Wand
  const done = floorOf(S);
  if (!done.gate && !S.in.z.some(z => FRESH(z) && !isBoss(z.kind))) { done.gate = 1; const [x, y] = P.end?.gate[0] ?? [0, 0]; if (haven(S.in.i)) placeClean(S, S.in.i, ev); ev.push({ k: 'clean', place: haven(S.in.i) && S.in.i, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, end: !!P.end, boss: bossOn(S), more: !!P.up }); }
  for (const [x, y] of P.end?.gate ?? []) P.g[y * P.C + x] = done.gate ? 0 : 1;
  if (P.vault) { // die Panzertür geht mit dem Schlüssel auf, sobald man davorsteht
    const h = S.houses[S.in.i], [a, b] = P.vault.gate, x = (a[0] + b[0] + 1) / 2 * TILE, y = (a[1] + b[1] + 1) / 2 * TILE;
    if (!done.vault && h.key && Math.hypot(S.in.x - x, S.in.y - y) < 64) { done.vault = 1; ev.push({ k: 'vault', x, y }); }
    for (const [x, y] of P.vault.gate) P.g[y * P.C + x] = done.vault ? 0 : 1;
  }
}
// Fallen in den besonderen Häusern, jede geht einmal je Haus los: Alarm, Schulglocke, Stromausfall oder ein Becken, das platzt.
// Danach kommt eine Welle nach. Sie zählt nicht zum Säubern
export const nearVault = S => { const P = planOf(S), q = P.vault?.gate; return !!q && !floorOf(S).vault && Math.hypot((q[0][0] + q[1][0] + 1) / 2 * TILE - S.in.x, (q[0][1] + q[1][1] + 1) / 2 * TILE - S.in.y) < 130; };
function trap(S, P, dt, ev) {
  const m = S.in, done = floorOf(S), t = P.trap; if (m.black > 0) m.black = Math.max(0, m.black - dt);
  if (t && !done.trap && (t.vault ? done.vault : m.x > t.x - 20 && m.x < t.x + t.w + 20 && m.y > t.y - 6 && m.y < t.y + t.h + 6)) {
    done.trap = 1; m.wave = { n: Math.max(2, Math.round((4 + Math.min(3, S.day / 4)) * (t.kind === 'glas' ? 0.7 : 1) * level(S).many)), t: 1.5 }; if (t.kind === 'strom') m.black = 45;
    for (const z of m.z) if (!isBoss(z.kind) && Math.hypot(z.x - m.x, z.y - m.y) < 330) z.awake = 1; ev.push({ k: 'trap', kind: t.kind, x: t.x + t.w / 2, y: t.y + t.h / 2 });
  }
  const w = m.wave; if (!w || (w.t -= dt) > 0) return; w.t = 0.8; if (--w.n <= 0) m.wave = null;
  const doors = t?.kind === 'glas' ? [[t.x + 8, t.y + 14], [t.x + t.w - 8, t.y + 14]] : [[P.exit[0] + P.inward[0] * 16, P.exit[1] + P.inward[1] * 16], ...(P.up ? [[P.up.at[0] + P.up.inward[0] * 16, P.up.at[1] + P.up.inward[1] * 16]] : [])];
  const [x, y] = doors.sort((a, b) => Math.hypot(b[0] - m.x, b[1] - m.y) - Math.hypot(a[0] - m.x, a[1] - m.y))[rnd() < 0.7 ? 0 : doors.length - 1], kind = t?.foes[Math.floor(rnd() * t.foes.length)] ?? 'laeufer';
  m.z.push(spawn(S, Math.max(99, ...m.z.map(z => z.id)) + 1, kind, x, y, 0, { awake: 1, cool: 0.5, stun: 0.3 })); ev.push({ k: 'groan', kind, x, y });
}
function roll(kind, r) {
  const q = r(), out = []; // gewichtet nach dem, was die Ausbauten kosten: am meisten Holz, dann Schrott, wenig Technik
  if (kind === 'polizei') out.push(q < 0.3 ? 'technik' : q < 0.75 ? 'schrott' : 'verband'); else if (kind === 'aquarium') out.push(q < 0.35 ? 'technik' : q < 0.7 ? 'schrott' : 'kanister');
  else if (kind === 'hospital') out.push(q < 0.45 ? 'verband' : 'technik'); else if (kind === 'church') out.push(q < 0.5 ? 'holz' : q < 0.75 ? 'kanister' : 'verband');
  else out.push(q < 0.12 ? 'technik' : q < 0.44 ? 'schrott' : q < 0.82 ? 'holz' : q < 0.91 ? 'kanister' : 'verband');
  if (r() < 0.55) out.push(['technik', 'schrott', 'holz', 'schrott', 'holz', 'holz'][Math.floor(r() * 6)]);
  return out;
}

const cell = (P, x, y) => { const X = Math.floor(x / TILE), Y = Math.floor(y / TILE); return X < 0 || Y < 0 || X >= P.C || Y >= P.R ? 1 : P.g[Y * P.C + X]; };
export function sight(P, x, y, a, max, low = false) { // Wände halten den Blick auf, Möbel nicht
  const dx = Math.cos(a) * 6, dy = Math.sin(a) * 6;
  for (let d = 0; d < max; d += 6) { const v = cell(P, x, y); if (v === 1 || (low && v === 3)) return d; x += dx; y += dy; }
  return max;
}
const sees = (P, a, b, low) => { const d = Math.hypot(b.x - a.x, b.y - a.y); return sight(P, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d, low) >= d; };
function push(P, o, rad) {
  const cx = Math.floor(o.x / TILE), cy = Math.floor(o.y / TILE);
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
    const v = x < 0 || y < 0 || x >= P.C || y >= P.R ? 1 : P.g[y * P.C + x];
    if (v !== 1 && v !== 3) continue;
    const qx = clamp(o.x, x * TILE, x * TILE + TILE), qy = clamp(o.y, y * TILE, y * TILE + TILE), dx = o.x - qx, dy = o.y - qy, d = Math.hypot(dx, dy);
    if (d > 0 && d < rad) { o.x = qx + dx / d * rad; o.y = qy + dy / d * rad; }
  }
  o.x = clamp(o.x, rad, P.C * TILE - rad); o.y = clamp(o.y, rad, P.R * TILE - rad);
}

/* ---------- Betreten und Verlassen ---------- */
export function nearDoor(S) {
  let best = -1, bd = 64;
  for (const k of [MALL, ISLE]) { const m = buildings[k]; if (m && Math.hypot(m.door.x - S.boat.x, m.door.y - S.boat.y) < 72) return k; }
  buildings.forEach((b, i) => { if (S.clean[i] || dormant(S, i)) return; const d = Math.hypot(b.door.x - S.boat.x, b.door.y - S.boat.y); if (d < bd) { bd = d; best = i; } });
  return best;
}
export function enter(S, i, ev) {
  S.boat.vx = S.boat.vy = 0; S.salv = null; arrive(S, i, 0, false, ev);
  ev.push({ k: 'door' });
}
// Wo ein Endgegner wartet: in den besonderen Häusern und in jedem zweiten großen Haus, und nur beim ersten Mal. Steht ein Haus
// wieder offen, weil es mürbe oder zugewachsen war, bleibt der Endraum ohne ihn. done.none: Hier war keiner
const lair = (S, i) => { const b = buildings[i]; return !worn(S, i) && S.over?.[i] === undefined && (special(b) || bigs().indexOf(b) % 2 === 0); };
export const bossOn = (S, i = S.in.i, f = S.in.f | 0) => !!planOf(S, i, f).boss && !floorOf(S, i, f)?.none;
// Eine Etage betreten, von unten her am Eingang, von oben her an der Treppe
function arrive(S, i, f, down, ev) {
  const old = S.in?.folk?.filter(q => q.with) ?? [];
  const h = (S.houses[i] ??= { open: [], dead: [], day: S.day }), done = f ? ((h.up ??= {})[f] ??= { open: [], dead: [], day: h.day }) : h, P = planOf(S, i, f); crumble(S, i, done, P);
  if (P.safe) Object.assign(done, { gate: 1, fin: 1 });
  const at = down ? P.up.at : P.exit, dir = down ? P.up.inward : P.inward;
  S.in = {
    i, f, shy: at, spit: [], x: at[0] + dir[0] * 34, y: at[1] + dir[1] * 34, a: Math.atan2(dir[1], dir[0]), cool: 0, swing: 0, walk: 0, search: null,
    z: done.gate ? [] : P.zombies.slice(0, Math.max(1, Math.round(P.want * level(S).many))).map((z, id) => spawn(S, id, z.kind, (z.x + 0.5) * TILE, (z.y + 0.5) * TILE, z.a, z.key && !h.key && { key: 1 })).filter(z => !done.dead.includes(z.id)),
  };
  if (P.boss && !done.boss && !lair(S, i)) done.boss = done.none = 1;
  if (P.boss && !done.boss) S.in.z.push(spawn(S, 98, P.boss.kind ?? 'knaeuel', (P.boss.x + 0.5) * TILE, (P.boss.y + 0.5) * TILE, 0, { torn: 0, dash: 0 }));
  S.in.folk = old.map((q, k) => ({ ...q, x: S.in.x, y: S.in.y })); S.in.trail = [];
  const lost = hidden(S, i, f), pros = guestsOn(S, i, f), at_ = hideouts(P, lost + pros.length); // in den ganz großen Häusern sitzen sie auf verschiedenen Etagen
  S.in.folk.push(...at_.map((q, k) => k < lost ? q : { ...q, pro: pros[k - lost].k }));
  field = null; if (haven(i)) arrivePlace(S, i, ev); gate(S, P, ev);
  for (const q of S.beutel ?? []) if (q.i === i && q.f === f) { // an einem neuen Tag sind Möbel und Wände anders: dann liegt der Beutel auf dem nächsten freien Feld
    const free = (x, y) => !cell(P, x, y) && P.far[Math.floor(y / TILE) * P.C + Math.floor(x / TILE)] >= 0; q.hold = 0; if (free(q.x, q.y)) continue;
    let best = 1e9, at = null; for (const c of P.g.keys()) { const x = (c % P.C + 0.5) * TILE, y = (Math.floor(c / P.C) + 0.5) * TILE, d = Math.hypot(x - q.x, y - q.y); if (d < best && free(x, y)) { best = d; at = [x, y]; } }
    if (at) [q.x, q.y] = at;
  }
}
// In einem mürben Haus ist je Stufe ein Teil der Kisten verschüttet: von vier Kisten eine bei 75 %, zwei bei 50 %, drei bei 25 %
function crumble(S, i, done, P) {
  const now = worth(S, i); if (now === 100 || done.lost) return;
  const l = P.items.filter(it => it.box && !it.big && !done.open.includes(it.id)), n = l.length + P.items.some(it => it.big);
  done.lost = l.sort((a, b) => (a.id * 7 + P.seed) % 11 - (b.id * 7 + P.seed) % 11).slice(0, Math.min(n - 1, Math.round(n * (1 - now / 100)))).map(it => it.id); done.open.push(...done.lost);
}
export const bagHere = S => (S.beutel ?? []).find(q => q.i === S.in.i && q.f === S.in.f);
// Wo sich Überlebende verstecken: so weit weg von der Tür wie möglich, aber nie im verschlossenen Endraum
function hideouts(P, n) {
  const l = [], shut = (x, y) => [P.end, P.vault].some(e => e && ((x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) || e.gate.some(([p, q]) => p === x && q === y)));
  const cells = [...P.g.keys()].filter(c => P.g[c] === 0 && P.far[c] > 0 && !shut(c % P.C, Math.floor(c / P.C))).sort((a, b) => P.far[b] - P.far[a]);
  for (const c of cells) { const x = (c % P.C + 0.5) * TILE, y = (Math.floor(c / P.C) + 0.5) * TILE; if (l.length < n && l.every(q => Math.hypot(q.x - x, q.y - y) > 50)) l.push({ x, y, a: c % 6, n: (P.seed + c) % 23, with: 0 }); }
  while (l.length < n) l.push({ ...l[0], x: l[0].x + l.length * 6, n: l.length }); return l;
}
// Wen man gerade ansprechen kann: Bewohner im Kaufhaus oder Überlebende im Haus
export function near(S) {
  const m = S.in, P = planOf(S); let best = null, bd = P.safe ? 80 : 62; // auch über den Tresen hinweg
  for (const q of P.safe ? residents(S, P) : (m.folk ?? []).filter(q => !q.with)) { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; best = q; } }
  return best;
}
export const residents = (S, P = planOf(S)) => (P.npc ?? []).filter(q => q.k !== 'gast' || q.n <= 7 || q.n >= 14 || S.town.saved >= (q.n - 7) * 2); // mit jeder Rettung wird es voller
export const safe = S => !!planOf(S).safe;
export function meet(S, ev) { // ansprechen oder mitnehmen
  const q = near(S); if (!q) return false;
  if (q.k) { ev.push({ k: 'talk', who: q.k, n: q.n }); return true; }
  if (!(q.pro ? freed(S, S.in.i, q.pro) : rescued(S, S.in.i, S.in.f | 0))) return false;
  q.with = 1; S.in.folk.sort((a, b) => b.with - a.with); ev.push({ k: 'folk', pro: q.pro, x: q.x, y: q.y, left: S.in.folk.filter(q => !q.with).length }); return true;
}
// Gerettete laufen hinterher, genau auf deiner Spur
function follow(m, dt) {
  const t = (m.trail ??= []), l = t.at(-1); if (!l || Math.hypot(l[0] - m.x, l[1] - m.y) > 9) { t.push([m.x, m.y]); if (t.length > 40) t.shift(); }
  m.folk?.filter(q => q.with).forEach((q, k) => {
    const p = t[t.length - 1 - (k + 1) * 3] ?? t[0], dx = p[0] - q.x, dy = p[1] - q.y, d = Math.hypot(dx, dy); if (d < 3) return;
    const v = Math.min(d, (d > 90 ? 190 : 118) * dt); q.x += dx / d * v; q.y += dy / d * v; q.a += clamp(wrap(Math.atan2(dy, dx) - q.a), -9 * dt, 9 * dt); q.walk = (q.walk ?? 0) + v / 13;
  });
}
export const atStairs = S => { const u = planOf(S).up; return !!u && !locked(S, S.in.i, S.in.f) && Math.hypot(S.in.x - u.at[0], S.in.y - u.at[1]) < 44; };
export function climb(S, step, ev) { arrive(S, S.in.i, (S.in.f | 0) + step, step < 0, ev); ev.push({ k: 'stairs', f: S.in.f, of: buildings[S.in.i].floors }); }
export const atExit = S => { const P = planOf(S); return Math.hypot(S.in.x - P.exit[0], S.in.y - P.exit[1]) < 44; };
// Wer auf Treppe oder Ausgang zuläuft, geht von allein hindurch: 'up', 'down', 'out' oder ''. shy ist der Punkt, an dem man
// gerade angekommen ist. Er zählt erst wieder, wenn man den Daumen gehoben hat oder ein Stück weg war, sonst ginge es hin und her.
// Steht ein Zombie direkt vor einem, muss man kurz drücken, damit ein Schritt zurück beim Kämpfen nicht gleich hinausführt
export function through(S, inp, dt) {
  const m = S.in, P = planOf(S), mag = Math.hypot(inp.x, inp.y);
  if (m.shy && (mag <= 0.15 || Math.hypot(m.x - m.shy[0], m.y - m.shy[1]) > 60)) m.shy = null;
  if (m.shy || mag <= 0.15) return '';
  const into = (at, n) => { // auf die Tür zu, oder schon in der Nische und nicht wieder heraus
    const x = m.x - at[0], y = m.y - at[1], out = -(inp.x * n[0] + inp.y * n[1]) / mag; return Math.hypot(x, y) < 27 && (out > 0.5 || (x * n[0] + y * n[1] < 10 && out > -0.3));
  };
  const w = atStairs(S) && into(P.up.at, P.up.inward) ? 'up' : into(P.exit, P.inward) ? (m.f ? 'down' : 'out') : '';
  m.push = w ? (m.push ?? 0) + dt : 0; return m.push > (threat(S, 150) ? 0.35 : 0) ? w : '';
}
export const threat = (S, r) => S.in.z.some(z => z.awake && Math.hypot(z.x - S.in.x, z.y - S.in.y) < r);
// Was aus einem geschafften Haus wird, jedes gleich wahrscheinlich: es wird mürbe, versinkt im Meer oder wächst mit Pilzen zu.
// Mürbe heißt: Es verliert mit jedem Besuch ein Viertel, S.decay merkt sich, wie viel Prozent noch stehen. Am nächsten Morgen ist es wieder offen
// (S.shut), mit neuen Zombies und einer Kiste weniger. Bei 0 liegt es in Trümmern. Einmal mürbe, kann es nicht mehr versinken oder zuwachsen.
// S.over merkt sich, wann es zugewachsen ist. Nach zwei Tagen ist es wieder offen, mit neuen Zombies und neuer Beute
export const FATES = ['einsturz', 'meer', 'pilz'], REGROW = 2;
export const overgrown = (S, i) => S.over?.[i] !== undefined && !S.clean[i];
export const worth = (S, i) => S.clean[i] ? 0 : S.decay?.[i] ?? 100, worn = (S, i) => worth(S, i) < 100;
export const dormant = (S, i) => (overgrown(S, i) && S.day < S.over[i] + REGROW) || (S.shut?.[i] === S.day && !S.clean[i]);
const fateOf = (S, i) => worn(S, i) ? 'einsturz' : FATES[Math.floor(rnd() * FATES.length)];
export function shutDoor(S) { return buildings.findIndex((b, i) => dormant(S, i) && Math.hypot(b.door.x - S.boat.x, b.door.y - S.boat.y) < 64); }
export function leave(S, ev) {
  if (S.in.z.some(z => z.kind === 'jaeger')) S.hunted = S.day; // entkommen: heute Nacht kommt er nicht wieder
  const i = S.in.i, out = S.in.folk?.filter(q => q.with) ?? [], n = out.filter(q => !q.pro).length; S.in = null; ev.push({ k: 'door' });
  for (const q of out) if (q.pro) { S.pals.push(q.pro); ev.push({ k: 'pal', who: q.pro }); }
  if (n) { S.aboard += n; ev.push({ k: 'saved', n }); }
  if (!S.houses[i].clear || waiting(S, i) || guestAt(S, i)) return; // solange noch jemand wartet, steht das Haus
  if (bellAt(S) === i) found(S, ev);
  const fate = S.houses[i].fate ?? fateOf(S, i); delete S.houses[i]; S.stats.houses++;
  if (fate === 'pilz') { (S.over ??= {})[i] = S.day; ev.push({ k: 'overgrow', i, days: REGROW }); return; }
  if (fate === 'einsturz') {
    const was = worth(S, i), now = was - 25; delete S.over?.[i];
    if (now > 0) { (S.decay ??= {})[i] = now; (S.shut ??= {})[i] = S.day; ev.push({ k: 'worn', i, was, now }); return; }
    delete S.decay[i];
  }
  S.clean[i] = S.day; const gone = fate === 'meer'; if (gone) (S.gone ??= {})[i] = S.day; // eingestürzt bleibt es für immer sauber, versunken gibt es auch den Platz frei
  ev.push({ k: 'collapse', i, gone, n: Object.keys(S.clean).length, all: buildings.length });
}

/* ---------- Kampf ---------- */
const wake = (m, r) => { for (const z of m.z) if (!z.awake && Math.hypot(z.x - m.x, z.y - m.y) < r) { z.awake = 1; z.stun = 0.5; } }; // Lärm weckt
const body = z => kindOf(z).r - 11; // dicke Gegner trifft man schon von weiter weg
// Alles, worauf man zielen kann. Verschwundene nicht, dafür auch die falschen Lichter
const foes = m => m.z.flatMap(z => z.fade > 0 ? [] : z.hidden && z.fake ? [z, ...z.fake.map(o => ({ x: o.x, y: o.y, fake: o, of: z }))] : [z]);
function hurt(z, a, dmg, kick, ev) {
  if (z.fake && z.of) { z.of.fake = z.of.fake.filter(o => o !== z.fake); ev.push({ k: 'pop', x: z.x, y: z.y, cold: 1 }); return; } // ein falsches Licht zerplatzt
  const K = kindOf(z); if (z.kind === 'jaeger') dmg = z.stun > 0 ? dmg * 1.4 : dmg > 60 ? 60 + (dmg - 60) * 0.5 : dmg; // Pilzplatten fangen schwere Treffer ab, außer er taumelt
  if (K.shield && !(z.stun > 0) && !(z.wind > 0) && Math.abs(wrap(a + Math.PI - z.a)) < 1.05) { dmg *= 0.3; ev.push({ k: 'block', x: z.x + Math.cos(z.a) * 20, y: z.y + Math.sin(z.a) * 20 }); }
  if (z.hidden) { dmg *= 0.6; reveal(z, ev, 0); } // im Dunkeln getroffen: er zeigt sich
  z.hp -= dmg; z.awake = 1; if (!K.firm) { z.stun = Math.max(z.stun, 0.2); if (z.wind > 0.14) z.wind = 0; }
  z.kx = Math.cos(a) * kick * K.kick; z.ky = Math.sin(a) * kick * K.kick; z.flash = 0.12;
  ev.push({ k: 'whack', x: z.x, y: z.y, kind: z.kind });
}
export function attack(S, night, ev) {
  const m = S.in; if (m.cool > 0) return; if (equipped(S).gun && S.ammo < uses(S.weapon)) S.weapon = bestMelee(S); const w = equipped(S);
  if (w.gun && (m.load || loaded(S) < 1)) { reload(S, ev); return; }
  if (w.gun) shoot(S, w, night, ev); else swing(S, w, night, ev);
}
// Nachladen dauert, und wer dabei die Waffe wechselt, fängt später von vorn an
export function reload(S, ev) {
  const m = S.in; if (!m || m.load || !equipped(S).gun || loaded(S) >= Math.min(clipMax(S), Math.floor(S.ammo / uses(S.weapon)))) return false;
  m.load = { k: S.weapon, t: 0, of: loadTime(S) }; ev.push({ k: 'reload', x: m.x, y: m.y }); return true;
}
function loading(S, dt, ev) {
  const m = S.in, l = m.load; if (!l) return;
  if (l.k !== S.weapon) { m.load = null; return; }
  if ((l.t += dt) >= l.of) { m.load = null; S.clip[l.k] = Math.min(clipMax(S), Math.floor(S.ammo / uses(l.k))); ev.push({ k: 'loaded', x: m.x, y: m.y }); }
}
const straight = (P, m, a, range) => { let r = 20; while (r < range && !cell(P, m.x + Math.cos(a) * (r + 6), m.y + Math.sin(a) * (r + 6))) r += 6; return { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r }; };
// Ist jemand in Schussweite? Ohne Ziel feuert die gedrückte Taste nicht von allein weiter, jeder Schuss braucht einen eigenen Tipp
export const aimed = S => { const m = S.in, P = planOf(S), r = equipped(S).range; return foes(m).some(z => Math.hypot(z.x - m.x, z.y - m.y) < r && sees(P, m, z)); };
function shoot(S, w, night, ev) {
  const m = S.in, all = foes(m); let near = null, nd = w.range;
  if (w.spin) { const cold = !(m.spin > 0); m.spin = w.spin + 0.3; if (cold) { m.cool = w.spin; ev.push({ k: 'spin', x: m.x, y: m.y }); return; } } // die Läufe müssen erst anlaufen
  for (const z of all) { const d = Math.hypot(z.x - m.x, z.y - m.y); if (d < nd && sees(planOf(S), m, z)) { nd = d; near = z; } }
  const left = loaded(S), cost = uses(S.weapon); if (!w.quiet) noise(m);
  m.cool = w.wait; m.swing = 0; m.recoil = 0.09; m.search = null; S.ammo -= cost; S.clip[S.weapon] = left - 1;
  const a = near ? m.a = Math.atan2(near.y - m.y, near.x - m.x) : m.a, to = near ?? straight(planOf(S), m, a, w.range); // ohne Ziel geht der Schuss geradeaus, bis etwas im Weg ist
  ev.push({ k: w.blind ? 'flare' : w.fire ? 'flame' : w.quiet ? 'bolt' : w.cone ? 'blast' : w.pierce ? 'magnum' : 'gun', a, r: w.range, x: m.x + Math.cos(a) * 26 - Math.sin(a) * 6, y: m.y + Math.sin(a) * 26 + Math.cos(a) * 6, x2: to.x, y2: to.y });
  const force = w.dmg * PUNCH[S.hafen.presse], line = w.pierce && straight(planOf(S), m, a, w.range), hit = w.cone ? all.filter(z => { const b = Math.atan2(z.y - m.y, z.x - m.x); return Math.hypot(z.x - m.x, z.y - m.y) - body(z) < w.range && Math.abs(wrap(b - a)) < w.cone && sees(planOf(S), m, z); }) : line ? all.filter(z => { const x = z.x - m.x, y = z.y - m.y, l = x * Math.cos(a) + y * Math.sin(a); return z === near || l > 0 && l < Math.hypot(line.x - m.x, line.y - m.y) + 20 && Math.abs(y * Math.cos(a) - x * Math.sin(a)) < 9 + kindOf(z).r; }) : near ? [near] : []; // der Magnum-Schuss geht durch alle, die hintereinanderstehen
  if (w.fire) for (const z of hit) scorch(z, force, w.fire, ev); else for (const z of hit) hurt(z, w.cone ? Math.atan2(z.y - m.y, z.x - m.x) : a, force, w.kick ?? 80, ev); wake(m, w.wake ?? (w.quiet ? 60 : w.blind ? 700 : 330));
  if (w.pin) { if (near && !kindOf(near).firm) { near.stun = w.pin; near.pin = w.pin; near.kx = 0; near.wind = 0; } floorDrop(S, { k: 'munition', n: 1, x: to.x, y: to.y }); }
  if (w.blind) { // alle in Sicht taumeln, aber das Licht lockt neue an
    for (const z of m.z) if (Math.hypot(z.x - m.x, z.y - m.y) < 330 && sees(planOf(S), m, z)) { z.stun = Math.max(z.stun, isBoss(z.kind) ? 1.2 : w.blind); z.wind = 0; z.dash = 0; z.blind = z.stun; }
    if (night) S.knock = Math.min(S.knock, 5);
  }
  if (S.ammo < cost) { S.weapon = bestMelee(S); ev.push({ k: 'empty', x: m.x, y: m.y }); } else if (left < 2) reload(S, ev);
}
// Feuer hält niemanden auf, aber wer brennt, verliert weiter Leben. Auch ein Schild hilft dagegen nicht
function scorch(z, dmg, t, ev) {
  if (z.of) { hurt(z, 0, 0, 0, ev); return; } if (z.hidden) reveal(z, ev, 0);
  z.hp -= dmg; z.awake = 1; z.flash = 0.06; z.burn = t; z.heat = dmg * 1.3;
}
function swing(S, w, night, ev) {
  const m = S.in, cost = tire(S, w); if (S.breath < cost) { m.cool = 0.12; if (!(m.puff > 0)) { m.puff = 0.9; ev.push({ k: 'puff', x: m.x, y: m.y }); } return; } // außer Atem
  S.breath -= cost; m.rest = PAUSE; m.cool = w.wait; m.swing = 0.24; m.search = null;
  let near = null, nd = Math.max(84, w.reach + 6); noise(m); const all = foes(m);
  for (const z of all) { const d = Math.hypot(z.x - m.x, z.y - m.y) - body(z) * 2; if (d < nd) { nd = d; near = z; } }
  if (near) m.a = Math.atan2(near.y - m.y, near.x - m.x);
  ev.push({ k: 'swing' }); wake(m, 130);
  m.spit = (m.spit ?? []).filter(q => { if (!q.ghost || Math.hypot(q.x - m.x, q.y - m.y) > w.reach + 14) return true; ev.push({ k: 'pop', x: q.x, y: q.y }); return false; }); // Irrwische kann man wegschlagen
  for (const z of all) {
    const d = Math.hypot(z.x - m.x, z.y - m.y) - body(z) * 2, a = Math.atan2(z.y - m.y, z.x - m.x);
    if (d > w.reach || Math.abs(wrap(a - m.a)) > w.arc) continue;
    hurt(z, a, w.dmg * SHARP[S.gear.axt], w.pull ? (kindOf(z).firm ? 0 : -Math.min(w.pull, Math.max(0, d - 30) * 9)) : w.kick ?? 150, ev);
    if (w.stun && !z.of && !isBoss(z.kind) && z.kind !== 'jaeger' && !(w.pull && kindOf(z).firm)) { z.stun = Math.max(z.stun, w.stun); z.wind = 0; } // der Hammer wirft auch einen Brocken aus dem Tritt
  }
}
// Beute liegt nie in einem Möbel oder einer Wand, auch wenn ein Zombie beim Zurückstoßen dort hineingeraten ist
function openSpot(P, x, y) {
  if (!cell(P, x, y)) return { x, y }; const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE), l = [];
  for (let r = 1; r < 4 && !l.length; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = (cx + a + 0.5) * TILE, Y = (cy + b + 0.5) * TILE; if (P.far[(cy + b) * P.C + cx + a] >= 0 && !cell(P, X, Y)) l.push({ x: X, y: Y, d: Math.hypot(X - x, Y - y) }); }
  l.sort((a, b) => a.d - b.d); return l.length ? { x: l[0].x, y: l[0].y } : { x, y };
}
const floorDrop = (S, q) => (floorOf(S).drops ??= []).push(q);
const noise = m => { m.hush = 0; }; // Schritte, Schläge und Schüsse hört der Horcher
// Aufheben geht von allein, wer darüberläuft. Material braucht Platz im Rucksack.
function pickup(S, fit, items, ev) {
  const m = S.in, done = floorOf(S), P = planOf(S);
  // Nichts bleibt in der Türnische liegen, sonst ginge man beim Aufheben aus Versehen hindurch
  for (const q of done.drops ?? []) for (const [at, n] of [[P.exit, P.inward], [P.up?.at, P.up?.inward]]) if (at && Math.hypot(q.x - at[0], q.y - at[1]) < 32) { q.x = at[0] + n[0] * 40; q.y = at[1] + n[1] * 40; }
  done.drops = (done.drops ?? []).filter(q => {
    if (q.hold) { if (Math.hypot(q.x - m.x, q.y - m.y) > 46) q.hold = 0; return true; }
    if (isPart(q.k) && (q.tier | 0) <= partTier(S, PARTS[q.k].set, PARTS[q.k].slot)) { q.left = 1; return true; } // man hat schon eine bessere, das Haus gilt trotzdem als geschafft
    if (q.left && isGear(q.k)) { q.near = Math.hypot(q.x - m.x, q.y - m.y) < 26 ? (q.near | 0) + 1 : 0; if (q.near < 40) return true; } // liegen gelassene Waffen nur, wenn man darauf stehen bleibt // liegen gelassen: erst nach dem Weggehen wieder anbieten
    q.t = (q.t ?? 0) + 1; // erst kurz liegen lassen, damit man es sieht
    if (q.t < 14 || Math.hypot(q.x - m.x, q.y - m.y) > 34) return true;
    if (isGear(q.k) || q.k === 'tasche') { if (S.look || threat(S, 90)) return true; S.look = { from: 'drop', x: q.x, y: q.y, items: [{ k: q.k, n: 1, tier: itemTier(q), used: q.used }], got: [] }; return false; } // das Spiel hält an
    if (q.k in items) { const all = q.n || 1, n = Math.min(all, fit(q.k)); if (!n) { m.full = true; return true; } for (let j = 0; j < n; j++) S.pack.push(q.k); if (!q.used) S.stats.found += n; if (n < all) { q.n = all - n; m.full = true; return true; } }
    else if (q.k === 'munition') S.ammo += q.n;
    else if (q.k === 'muenzen') S.money += q.n;
    else if (q.k === 'verband') { if (S.kits >= KITS) return true; S.kits++; }
    ev.push({ k: 'pick', x: q.x, y: q.y, item: q.k, n: q.n });
    return false;
  });
}
// Gleiche Teile zusammenfassen: ['holz', 'holz'] wird zu zwei Holz
export const group = l => { const n = {}; for (const k of l) if (typeof k === 'string') n[k] = (n[k] || 0) + 1; return [...l.filter(q => typeof q !== 'string').map(q => ({ ...q })), ...Object.entries(n).map(([k, n]) => ({ k, n }))]; }; // Waffen, Münzen und Munition liegen als ganze Einträge darin
let field = null, fieldAge = 0;
function flow(P, tx, ty) {
  const d = new Int16Array(P.C * P.R).fill(-1), s = clamp(Math.floor(ty / TILE), 0, P.R - 1) * P.C + clamp(Math.floor(tx / TILE), 0, P.C - 1), q = [s];
  d[s] = 0;
  for (let a = 0; a < q.length; a++) { const c = q[a], x = c % P.C; for (const n of [x ? c - 1 : -1, x < P.C - 1 ? c + 1 : -1, c - P.C, c + P.C]) if (n >= 0 && n < d.length && d[n] < 0 && P.g[n] !== 1 && P.g[n] !== 3) { d[n] = d[c] + 1; q.push(n); } }
  return d;
}

// Nachts ist kein Haus ein Versteck: erst hämmert es an der Tür, dann kommt einer nach
const KNOCK = 2.2;
function intruder(S, P, dt, ev) {
  const m = S.in, was = S.knock;
  if (m.z.length >= Math.round(7 * level(S).many) && was > KNOCK) return;
  S.knock -= dt;
  if (was > KNOCK && S.knock <= KNOCK) ev.push({ k: 'knock', x: P.exit[0], y: P.exit[1] });
  if (S.knock > 0) return;
  S.knock = Math.max(8, 16 - S.day) / level(S).many;
  const id = Math.max(99, ...m.z.map(z => z.id)) + 1;
  const kind = S.day > 2 && rnd() < 0.2 ? 'spucker' : 'laeufer', x = P.exit[0] + P.inward[0] * 14, y = P.exit[1] + P.inward[1] * 14;
  m.z.push(spawn(S, id, kind, x, y, Math.atan2(P.inward[1], P.inward[0]), { awake: 1, cool: 0.4, stun: 0.3 }));
  ev.push({ k: 'groan', kind, x, y });
}

/* ---------- Die Nacht ----------
   Im Dunkeln erwacht der Pilz in den Toten: Sie verwandeln sich und werden größer, zäher und wilder. Läufer springen, Spucker werfen drei
   Kugeln, Brocken stürmen. Bei Tageslicht schläft er wieder. In den ersten Nächten trifft es nur einen Teil von ihnen.
   Wer lange in Häusern bleibt, lockt den Horcher an. Er ist blind und hört nur: Wer stillsteht, den verliert er.
   S.dread zählt die Sekunden, die man in dieser Nacht schon in Häusern war */
const TOUGH = 1.4, mutable = z => !isBoss(z.kind) && !kindOf(z).beast && z.kind !== 'jaeger', turns = (S, z) => mutable(z) && ((z.id * 37 + 11) % 100) / 100 < 0.2 + S.day * 0.15;
// Der Horcher ist selten: frühestens in der dritten Nacht, nie in zwei Nächten hintereinander, und auch sonst nur in jeder zweiten
export const huntAt = S => S.stalk ? Math.max(55, 90 - S.day * 4) : Infinity;
const stalks = S => S.day > 2 && S.day - (S.stalked ?? 0) > 1 && rnd() < 0.5;
const swell = z => { z.mut = 1; z.max = (z.max ?? z.hp) * TOUGH; z.hp *= TOUGH; };
let trail = null, trailTo = '', trailAge = 0;
function nightfall(S, P, dt, ev, night) {
  const m = S.in; if (S.dreadDay !== S.day) { S.dreadDay = S.day; S.dread = 0; S.hunterHp = 0; S.stalk = +stalks(S); }
  if (!night || haven(m.i)) {
    for (const z of m.z) if (z.mut) { z.mut = 0; z.turning = 0; z.max /= TOUGH; z.hp = Math.min(z.hp / TOUGH, z.max); }
    if (m.z.some(z => z.kind === 'jaeger')) m.z = m.z.filter(z => z.kind !== 'jaeger'); m.dusk = 0; return;
  }
  if (m.dusk === undefined) { m.dusk = 99; for (const z of m.z) if (!z.mut && turns(S, z)) swell(z); } // wer nachts hereinkommt, trifft sie schon verwandelt
  m.dusk += dt;
  for (const z of m.z) if (!z.mut && turns(S, z)) { // einer nach dem anderen krümmt sich, dann ist er ein anderer
    if (z.turning > 0) { z.stun = Math.max(z.stun, 0.1); if ((z.turning -= dt) <= 0) { swell(z); ev.push({ k: 'mutated', kind: z.kind, x: z.x, y: z.y }); } }
    else if (m.dusk > 0.6 + (z.id * 1.3) % 5) { z.turning = 1.3; z.wind = 0; z.dash = 0; ev.push({ k: 'mutate', kind: z.kind, x: z.x, y: z.y }); }
  }
  const was = S.dread, past = t => was < t && S.dread >= t; S.dread += dt; if (S.hunted === S.day) return;
  if (past(huntAt(S) - 12)) ev.push({ k: 'lurk' });
  if (S.dread < huntAt(S) || m.z.some(z => z.kind === 'jaeger') || (m.away = (m.away ?? 2.5) - dt) > 0) return;
  const d = flow(P, m.x, m.y), l = [...d.keys()].filter(c => d[c] >= 6 && !P.g[c]), far = l.length ? l : [...d.keys()].filter(c => d[c] >= 3 && !P.g[c]); if (!far.length) return;
  far.sort((a, b) => P.far[b] - P.far[a]); const c = far[Math.floor(rnd() * Math.ceil(far.length / 3))], x = (c % P.C + 0.5) * TILE, y = (Math.floor(c / P.C) + 0.5) * TILE; // so weit weg vom Ausgang wie möglich
  m.z.push(spawn(S, 90000 + Math.floor(S.dread), 'jaeger', x, y, 0, { awake: 1, cool: 1, stun: 0.8, ...(S.hunterHp && { hp: S.hunterHp }) })); S.stalked = S.day; ev.push({ k: 'hunter', x, y });
}
function hunt(S, P, z, dt, bite, ev) {
  S.hunterHp = z.hp; const m = S.in, K = KINDS.jaeger, dx = m.x - z.x, dy = m.y - z.y, d = Math.hypot(dx, dy) || 1, hears = m.hush < 0.9 && d < (m.swing || m.recoil ? 999 : stats(S).hear);
  if ((z.voice = (z.voice ?? 1.2) - dt) <= 0) { z.voice = (hears ? 1.1 : 2.4) + rnd() * 1.4; ev.push({ k: 'moan', kind: z.kind, x: z.x, y: z.y }); } // sein Klicken verrät, wo er ist
  z.cool = Math.max(0, z.cool - dt); z.hears = hears; if (z.stun > 0) { z.stun -= dt; return; }
  if (z.wind > 0) { z.wind -= dt; if (z.wind <= 0) { z.cool = K.cool[1]; if (d < K.reach) { bite(K.dmg[1]); z.to = null; } else { z.stun = 1.1; ev.push({ k: 'snap', kind: z.kind, x: z.x, y: z.y }); } } return; } // wer ausweicht, bringt ihn ins Taumeln
  if (d < K.near && z.cool <= 0 && hears && sees(P, z, m)) { z.wind = K.wind[1]; ev.push({ k: 'windup', kind: z.kind, x: z.x, y: z.y }); return; }
  // Wer stillsteht, um den macht er einen Bogen: Felder dicht an ihm gelten beim Suchen als Wand
  const GAP = 66; if (!hears && d < GAP) { const x = z.x, y = z.y; z.x -= dx / d * 60 * dt; z.y -= dy / d * 60 * dt; push(P, z, K.r); z.a = Math.atan2(-dy, -dx); if (z.lost) z.lost -= dt; if (Math.hypot(z.x - x, z.y - y) > 25 * dt) return; }
  const Q = hears ? P : { ...P, g: P.g.map((v, c) => v || (Math.hypot((c % P.C + 0.5) * TILE - m.x, (Math.floor(c / P.C) + 0.5) * TILE - m.y) < GAP ? 1 : 0)) };
  if (hears) { z.to = [m.x, m.y]; z.lost = 0; }
  else if (!z.to || !z.lost || (z.lost -= dt) <= 0) { // Spur verloren: er sucht in der Nähe, dann irgendwo
    const near = z.lost === 0, can = flow(Q, z.x, z.y), l = [...P.g.keys()].filter(c => can[c] >= 0).filter(c => !P.g[c] && P.far[c] >= 0).map(c => [(c % P.C + 0.5) * TILE, (Math.floor(c / P.C) + 0.5) * TILE]).filter(([x, y]) => { const q = Math.hypot(x - m.x, y - m.y); return q > 85 && (!near || q < 210); });
    z.to = l[Math.floor(rnd() * l.length)] ?? [z.x, z.y]; z.lost = 3.5 + rnd() * 2; if (near) ev.push({ k: 'losttrack', x: z.x, y: z.y });
  }
  const key = z.to.map(v => Math.floor(v / TILE)).join() + hears; trailAge += dt; if (!trail || trail.length !== P.g.length || key !== trailTo || trailAge > 0.5) { trail = flow(Q, ...z.to); trailTo = key; trailAge = 0; }
  let ux = z.to[0] - z.x, uy = z.to[1] - z.y, l = Math.hypot(ux, uy) || 1; if (l < 20 || (hears && d < K.near - 6)) return;
  if (!hears || !(l < 90 && sees(P, z, { x: z.to[0], y: z.to[1] }, true))) {
    const X = Math.floor(z.x / TILE), Y = Math.floor(z.y / TILE); let best = trail[Y * P.C + X], t = null; if (best < 0) best = 999;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = trail[(Y + j) * P.C + X + i]; if (v >= 0 && v < best) { best = v; t = [X + i, Y + j]; } }
    if (!t) return; ux = (t[0] + 0.5) * TILE - z.x; uy = (t[1] + 0.5) * TILE - z.y; l = Math.hypot(ux, uy) || 1;
  }
  const v = (hears ? K.v[1] : 52) * dt; z.x += ux / l * v; z.y += uy / l * v; z.a += clamp(wrap(Math.atan2(uy, ux) - z.a), -5 * dt, 5 * dt); push(P, z, K.r);
}

export function stepHouse(S, inp, dt, ev, { night, rage, fit, items }) { // rage: Nebel in der Nacht macht sie noch schneller und stärker
  const m = S.in, P = planOf(S), done = floorOf(S);
  m.cool = Math.max(0, m.cool - dt); m.swing = Math.max(0, m.swing - dt); m.recoil = Math.max(0, (m.recoil ?? 0) - dt); m.puff = Math.max(0, (m.puff ?? 0) - dt); m.rest = Math.max(0, (m.rest ?? 0) - dt);
  if (!m.rest) S.breath = Math.min(BREATH, S.breath + refill(S) * dt); loading(S, dt, ev);
  m.spin = Math.max(0, (m.spin ?? 0) - dt); m.slow = Math.max(0, (m.slow ?? 0) - dt);
  const mag = Math.min(1, Math.hypot(inp.x, inp.y)), drag = (m.slow ? SLOW : 1) * (m.spin ? equipped(S).heavy ?? 1 : 1);
  if (mag > 0.15) {
    const a = Math.atan2(inp.y, inp.x);
    if (!m.swing) m.a = wrap(m.a + clamp(wrap(a - m.a), -11 * dt, 11 * dt));
    const v = 112 * stats(S).speed * mag * drag * dt; noise(m); m.x += Math.cos(a) * v; m.y += Math.sin(a) * v; m.walk += mag * dt * 9; m.search = null;
  }
  m.hush = (m.hush ?? 9) + dt; gate(S, P, ev); push(P, m, 11);

  if (m.folk?.length) follow(m, dt);

  if (night && !haven(m.i)) intruder(S, P, dt, ev);
  nightfall(S, P, dt, ev, night); trap(S, P, dt, ev);

  // Stehen bleiben genügt zum Durchsuchen
  const free = chestFree(S), away = P.items.find(it => it.id === m.skip); let box = null, bd = 50;
  if (away && Math.hypot((away.x + 0.5) * TILE - m.x, (away.y + 0.5) * TILE - m.y) > 74) m.skip = null; // eine Kiste mit Rest geht erst wieder auf, wenn man kurz weg war
  for (const it of P.items) if (it.box && it.id !== m.skip && !done.open.includes(it.id) && (!it.big || free)) { const d = Math.hypot((it.x + 0.5) * TILE - m.x, (it.y + 0.5) * TILE - m.y); if (d < bd) { bd = d; box = it; } }
  m.full = false;
  if (box && mag <= 0.15 && !m.swing && !threat(S, 80)) {
    if (m.search?.id !== box.id) { m.search = { id: box.id, p: 0 }; ev.push({ k: 'start' }); }
    m.search.p += dt / (box.big ? 2.4 : 1.5);
    if (m.search.p >= 1) { // Deckel auf: das Spiel hält an, bis man sich etwas genommen hat. Der Rest bleibt für später liegen
      const rest = done.rest?.[box.id], x = (box.x + 0.5) * TILE, y = (box.y + 0.5) * TILE; m.search = null;
      S.look = { from: 'box', id: box.id, big: !!box.big, x, y, got: [], items: rest ? rest.map(q => typeof q === 'string' ? { k: q, n: 1 } : q) : gift(S, box.big ? treasure(S, bossOn(S), night || !!P.boss) : box.rich ? (S.luck = 9, treasure(S, false, true)) : group(box.loot)) };
      if (!rest) { const n = coins(box.big || box.rich, bossOn(S) && !box.rich); if (n) S.look.items.push({ k: 'muenzen', n }); }
      if (!rest && (box.big || box.rich)) { const q = legend(S, bossOn(S) || box.rich ? P.special ? 0.08 : 0.05 : 0.012); if (q) S.look.items.unshift(q); } // die drei legendären Waffen gibt es nur in diesen Truhen
      { const k = keepsake(S, m.i, box, P, done.open); if (k) S.look.items.unshift({ k, n: 1 }); }
      if (box.big || box.rich) { (done.rest ??= {})[box.id] = S.look.items; ev.push({ k: 'treasure', x, y }); }
    }
  } else m.search = null;

  pickup(S, fit, items, ev);
  const sack = (S.beutel ?? []).findIndex(q => q.i === m.i && q.f === m.f && Math.hypot(q.x - m.x, q.y - m.y) < (q.hold ? 46 : 32)); // der eigene Beutel hält das Spiel an wie eine Kiste
  for (const q of S.beutel ?? []) if (q.hold && Math.hypot(q.x - m.x, q.y - m.y) >= 46) q.hold = 0;
  if (sack >= 0 && !S.beutel[sack].hold && !S.look && !threat(S, 80)) { const q = S.beutel[sack]; S.look = { from: 'beutel', id: sack, again: 1, x: q.x, y: q.y, items: group(q.loot), got: [] }; }
  // Geschafft ist ein Haus, wenn es gesäubert, durchsucht und alles aufgehoben ist. Verbandszeug zählt nicht, das braucht man nicht immer.
  const h = S.houses[m.i], was = done.fin;
  done.fin = !!done.gate && (!P.boss || !!done.boss) && P.items.every(it => !it.box || done.open.includes(it.id)) && (done.drops ?? []).every(q => q.k === 'verband' || q.left) && !bagHere(S); // solange der eigene Beutel dort liegt, stürzt nichts ein
  if (!h.sure && !haven(m.i) && m.z.every(z => z.kind === 'jaeger') && cleaned(S, m.i) && (!bossy(buildings[m.i]) || floorOf(S, m.i, buildings[m.i].floors - 1)?.boss)) { // letzter Zombie im ganzen Haus erledigt
    h.sure = 1; ev.push({ k: 'secured', x: m.x, y: m.y, end: !!P.end, boss: bossy(buildings[m.i]), floors: buildings[m.i].floors, n: [h, ...Object.values(h.up ?? {})].reduce((n, q) => n + q.dead.length, 0) });
  }
  h.clear = !haven(m.i) && all(S, m.i, q => q.fin); if (h.clear) h.fate ??= fateOf(S, m.i);
  if (done.fin && !was) ev.push(h.clear ? { k: 'rumble', fate: h.fate, now: worth(S, m.i) - 25 } : { k: 'floor', f: m.f });

  fieldAge += dt;
  if (!field || field.length !== P.g.length || fieldAge > 0.22) { field = flow(P, m.x, m.y); fieldAge = 0; }
  m.numb = Math.max(0, (m.numb ?? 0) - dt); m.leap = Math.max(0, (m.leap ?? 0) - dt); // nachts beißen nicht alle im selben Augenblick zu, und es springt immer nur einer
  const ruhe = level(S).ruhe ?? 1, N = night ? 1 : 0, guard = 1 - stats(S).def / 100, bite = (dmg, zap, x = m.x, y = m.y) => { dmg *= level(S).hit * (rage ? 1.2 : 1); if (night) { if (m.numb > 0) dmg *= 0.4; m.numb = 0.6; } if (zap) { S.breath = Math.max(0, S.breath - 45); m.rest = 1.2; ev.push({ k: 'zap', x: m.x, y: m.y }); } S.life -= dmg * guard; S.hit = 0.25; S.why = 'haus'; ev.push({ k: 'bite', x, y }); };
  for (const z of [...m.z]) {
    const K = kindOf(z), dx = m.x - z.x, dy = m.y - z.y, d = Math.hypot(dx, dy) || 1, view = Math.abs(wrap(Math.atan2(-dy, -dx) - m.a)) < 0.5 && d < 250;
    const clear = d < 260 && sees(P, z, m);
    z.lit = view && clear ? Math.min(0.29, z.lit + dt) : 0; // im Haus blendet die Lampe nur, sie verbrennt nicht
    z.flash = Math.max(0, (z.flash ?? 0) - dt);
    if ((z.say = (z.say ?? 2) - dt) <= 0) { z.say = (z.awake ? 2.2 : 5) + rnd() * 5; if (d < 420) ev.push({ k: 'moan', kind: z.kind, awake: z.awake, x: z.x, y: z.y }); }
    if (z.pin > 0) z.pin -= dt; if (z.blind > 0) z.blind -= dt;
    if (z.burn > 0) { z.burn -= dt; z.hp -= z.heat * dt; }
    if (z.kind === 'jaeger') { hunt(S, P, z, dt, bite, ev); continue; }
    if (K.boss && !done.gate) { z.awake = 0; continue; } // man hört es schon durch die Wand, aber es kann nicht heraus
    if (!z.awake) { if (clear && (d < (night ? 175 : 125) || (view && d < 200))) { z.awake = 1; z.stun = 0.35; ev.push({ k: 'groan', kind: z.kind, first: K.boss, x: z.x, y: z.y }); } else { z.a += Math.sin(S.t * 0.7 + z.ph) * 0.4 * dt; continue; } }
    if (z.kx) { z.x += z.kx * dt; z.y += z.ky * dt; z.kx *= Math.exp(-9 * dt); z.ky *= Math.exp(-9 * dt); if (Math.hypot(z.kx, z.ky) < 6) z.kx = 0; }
    z.cool = Math.max(0, z.cool - dt);
    if (K.boss && z.torn < 2 && z.hp < z.max * (z.torn ? 0.33 : 0.66)) { // einer reißt sich los, oder der Endgegner ruft jemanden herbei
      const a = Math.atan2(-dy, -dx) + 1.6; z.torn++; m.z.push(spawn(S, 98 - z.torn, K.beast ? 'krabbe' : 'laeufer', z.x + Math.cos(a) * 14, z.y + Math.sin(a) * 14, z.a, { awake: 1, stun: 0.7 }));
      ev.push({ k: z.kind === 'rektor' ? 'bell' : 'tear', x: z.x, y: z.y, kind: z.kind });
    }
    if (K.ghost && ghost(S, P, z, dt, { ev, d, seen: view && clear, push, sees, TILE })) continue;
    if (z.stun > 0) { z.stun -= dt; push(P, z, K.r); continue; }
    if (z.dash > 0) { // das Knäuel wälzt sich geradeaus, bis eine Wand oder du es aufhält
      z.dash -= dt; const x = z.x, y = z.y; { const v = z.kind === 'laeufer' || K.leap ? 330 : 290; z.x += Math.cos(z.a) * v * dt; z.y += Math.sin(z.a) * v * dt; } push(P, z, K.r);
      if (d < 44 - (z.mut || K.leap ? 8 : 0)) { bite(K.dmg[N]); z.dash = 0; z.cool = 1.2; } else if (Math.hypot(z.x - x, z.y - y) < 120 * dt) { z.dash = 0; z.stun = 1.1; ev.push({ k: 'thud', x: z.x, y: z.y }); }
      continue;
    }
    if (z.wind > 0) { // holt aus, danach trifft es nur, wer noch nah ist
      z.wind -= dt; const aim = Math.atan2(dy, dx);
      if (z.move === 'spit' || z.move === 'fan') z.a = aim;
      if (z.wind > 0) continue;
      z.cool = K.cool[N] * ruhe;
      if (z.move === 'scream' || z.move === 'hex') cast(S, z, { ev, d, bite, dmg: K.dmg[N], free: sees(P, z, m, true) });
      else if (z.move === 'dash') z.dash = z.kind === 'laeufer' || K.leap ? 0.5 : 0.75;
      else if (z.move === 'spit' || z.move === 'fan') {
        for (const o of z.move !== 'fan' ? [0] : z.mut ? [-0.24, 0, 0.24] : [-0.5, -0.25, 0, 0.25, 0.5]) m.spit.push({ x: z.x + Math.cos(aim) * 14, y: z.y + Math.sin(aim) * 14, vx: Math.cos(aim + o) * 185, vy: Math.sin(aim + o) * 185, t: 1.7, dmg: z.move === 'fan' ? K.dmg[N] * 0.5 : K.dmg[N] });
        ev.push({ k: 'spit', x: z.x, y: z.y, kind: z.kind });
      } else if (d < K.reach) bite(K.dmg[N], K.zap); else ev.push({ k: 'snap', kind: z.kind, x: z.x, y: z.y });
      continue;
    }
    if (d < K.near && clear && z.cool <= 0) { z.move = z.kind === 'spucker' ? z.mut ? 'fan' : 'spit' : ''; z.wind = K.wind[N] * ruhe; ev.push({ k: 'windup', kind: z.kind, x: z.x, y: z.y }); continue; }
    if (z.kind === 'banshee' && clear && (z.trick = (z.trick ?? 1.5) - dt) <= 0) { z.trick = 2.6 + rnd() * 1.6; const [move, t] = spell(z, d); z.move = move; z.wind = t * ruhe; ev.push({ k: 'windup', kind: z.kind, move, x: z.x, y: z.y }); continue; }
    if (K.boss && z.kind !== 'banshee' && clear && d > 85 && (z.trick = (z.trick ?? 2) - dt) <= 0) { z.trick = 3.5 + rnd() * 2; z.move = rnd() < 0.55 || K.ghost ? 'dash' : 'fan'; z.wind = (z.move === 'dash' ? 0.85 : 0.7) * ruhe; z.a = Math.atan2(dy, dx); ev.push({ k: 'windup', kind: z.kind, x: z.x, y: z.y }); continue; }
    if ((z.mut || K.leap) && z.kind !== 'spucker' && clear && d > 80 && d < 230 && sees(P, z, m, true) && (z.trick = (z.trick ?? 1.2 + (z.id % 4) * 0.5) - dt) <= 0 && !m.leap) { m.leap = 1.1; // springt oder stürmt los
      z.trick = 3 + rnd() * 2.5; z.move = 'dash'; z.wind = (z.kind === 'brocken' ? 0.85 : 0.6) * ruhe; z.a = Math.atan2(dy, dx); ev.push({ k: 'windup', kind: z.kind, x: z.x, y: z.y }); continue; }
    let ux = dx / d, uy = dy / d, still = false;
    const straight = clear && d < 90 && sees(P, z, m, true);
    if (z.kind === 'spucker' && clear && d < 215) { if (d < 115) { ux = -ux; uy = -uy; } else still = true; } // hält Abstand
    else if (!straight) {
      const X = Math.floor(z.x / TILE), Y = Math.floor(z.y / TILE); let best = field[Y * P.C + X], tx = -1, ty = 0; if (best < 0) best = 999;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (Y + j) * P.C + X + i, v = field[n]; if (v >= 0 && v < best) { best = v; tx = X + i; ty = Y + j; } }
      if (tx >= 0) { ux = (tx + 0.5) * TILE - z.x; uy = (ty + 0.5) * TILE - z.y; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; }
    }
    if (z.kind === 'krabbe' && d > 46) { const s = Math.sin(S.t * 1.7 + z.ph * 3) > 0 ? 0.9 : -0.9, X = ux; ux = ux * 0.7 - uy * s; uy = uy * 0.7 + X * s; } // läuft seitwärts im Zickzack
    for (const o of m.z) if (o !== z && o.awake) { // Schläfer weichen nie aus, an ihnen bliebe man hängen
      const l = Math.hypot(z.x - o.x, z.y - o.y); if (l > 0 && l < 3 + K.r + kindOf(o).r) { ux += (z.x - o.x) / l * 0.8; uy += (z.y - o.y) / l * 0.8; } }
    const v = still || (d < K.near - 4 && straight) ? 0 : (K.v[N] + (z.id % 3) * 7) * (rage ? 1.12 : 1);
    { const w = K.shield ? 1.25 / ruhe : 6; z.a += clamp(wrap(Math.atan2(dy, dx) - z.a), -w * dt, w * dt); } // hinter dem Schild dreht er sich nur langsam um
    z.x += ux * v * dt; z.y += uy * v * dt; push(P, z, K.r);
  }
  m.spit = (m.spit ?? []).filter(q => {
    if (q.ghost) chase(q, m, dt);
    q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
    if (Math.hypot(q.x - m.x, q.y - m.y) < 14) { bite(q.dmg); ev.push({ k: q.ghost ? 'pop' : 'splat', x: q.x, y: q.y }); return false; }
    if (q.t > 0 && cell(P, q.x, q.y) !== 1) return true;
    ev.push({ k: q.ghost ? 'pop' : 'splat', x: q.x, y: q.y }); return false;
  });
  m.z = m.z.filter(z => {
    if (z.hp > 0) return true;
    done.dead.push(z.id); S.stats.kills++; ev.push({ k: 'slain', x: z.x, y: z.y, kind: z.kind }); done.drops ??= [];
    if (z.key && !S.houses[m.i].key) { S.houses[m.i].key = 1; ev.push({ k: 'key', x: z.x, y: z.y }); }
    if (z.kind === 'jaeger') { S.hunted = S.day; S.hunterHp = 0; ev.push({ k: 'hunterdead', x: z.x, y: z.y }); const w = treasure(S, true)[0]; Object.assign(z, openSpot(P, z.x, z.y)); done.drops.push({ ...w, x: z.x, y: z.y }, { k: 'munition', n: 9, ...openSpot(P, z.x + 14, z.y) }, { k: 'muenzen', n: 20, ...openSpot(P, z.x - 14, z.y) }); return false; }
    const give = (q, k = 0) => { const p = { x: z.x + (k ? (rnd() - 0.5) * 30 : 0), y: z.y + (k ? (rnd() - 0.5) * 30 : 0) }; done.drops.push({ ...(cell(P, p.x, p.y) ? openSpot(P, z.x, z.y) : p), ...q }); };
    if (isBoss(z.kind)) { done.boss = 1; if (z.kind === 'irrlicht') m.black = 0; m.spit = m.spit.filter(q => !q.ghost); ev.push({ k: 'bossdead', x: z.x, y: z.y, kind: z.kind }); give({ k: 'verband', n: 1 }); give({ k: 'munition', n: 8 }, 1); } else { give(drop(S)); if (z.kind === 'brocken') give({ k: 'munition', n: 4 }, 1); }
    return false;
  });
}
