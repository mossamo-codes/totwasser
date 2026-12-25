// Bergen: vier kleine Spiele und die besonderen Wracks. Regeln ohne Anzeige, gezeichnet wird in berg-render.js
import { W, H, HARBOR, buildings, inSolid, calmAt, flow, reaches, BIG, HUGE } from './world.js';
import { treasure, lucky, legend, isGear, gearFind } from './arms.js';
import { coins } from './quests.js';
const rnd = Math.random, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

// Welches Spiel zu welchem Fund gehört. Große Wracks bestehen aus mehreren Abschnitten, fertige bleiben fertig
export const FINDS = {
  container: { games: ['winde'] }, tonne: { games: ['winde'] },
  streife: { name: 'Polizeiboot', big: 1, games: ['haken'], r: 40 },
  rettung: { name: 'Krankenwagen', big: 1, games: ['haken'], r: 40 },
  wagen: { name: 'Regierungswagen', big: 1, games: ['winde', 'schloss'], r: 40 },
  heli: { name: 'Hubschrauber', big: 2, games: ['winde', 'haken', 'schloss'], r: 74 },
};
export const findOf = s => FINDS[s?.type] ?? { games: ['ring'] };
export const HELI_DAY = 3;
const REST = 3; // so viele Tage dauert es nach einem geborgenen Hubschrauber bis zum nächsten

// Schwierigkeit: 0 leicht, 1 mittel, 2 schwer
const WINDE = [{ wide: 0.36, pull: 0.27, sway: 0 }, { wide: 0.27, pull: 0.19, sway: 0 }, { wide: 0.21, pull: 0.15, sway: 0.13 }];
const HAKEN = [{ n: 4, v: 1.15, gap: 1.1 }, { n: 6, v: 1.4, gap: 0.95 }, { n: 9, v: 1.6, gap: 0.98 }];
const SCHLOSS = [{ n: 2, half: 0.17, creep: 0 }, { n: 2, half: 0.14, creep: 0 }, { n: 3, half: 0.11, creep: 0.06 }];
const UP = 0.62, DOWN = 0.5, SLIP = 0.95, TRIES = 3;

function begin(S, v) {
  const s = S.spots[v.i], f = findOf(s), first = !S.played?.[v.g];
  const hard = v.hard = first ? Math.max(0, (f.big ?? 0) - 1) : f.big ?? 0; v.p = 0; v.good = 0; v.miss = 0; v.t = 0;
  if (v.g === 'ring') Object.assign(v, { ang: -Math.PI / 2, zone: 0.6 + rnd() * 2, half: 0.42 });
  if (v.g === 'winde') Object.assign(v, { z: 0, mid: 0.62, wide: WINDE[hard].wide });
  if (v.g === 'haken') {
    const K = HAKEN[hard]; v.x = 0; v.r = 0; v.snags = []; let x = 1.5, r = 0;
    for (let n = 0; n < K.n; n++) { r = rnd() < 0.72 ? r : 1 - r; v.snags.push({ x, r }); r = 1 - r; x += K.gap * (0.9 + rnd() * 0.3); } // meist liegt die nächste Kante dort, wohin man gerade ausgewichen ist
    v.len = x + 0.2;
  }
  if (v.g === 'schloss') Object.assign(v, { d: 0, done: 0, half: SCHLOSS[hard].half, need: SCHLOSS[hard].n, dir: rnd() < 0.5 ? 1 : -1 }, spotOf(0));
}
const spotOf = d => ({ aim: wrap(d + (rnd() < 0.5 ? 1 : -1) * (1.3 + rnd() * 1.5)) });
export function start(S, i, ev) {
  const s = S.spots[i], f = findOf(s); if (s.jam === S.day) { ev.push({ k: 'jammed' }); return; }
  S.played ??= {}; const games = S.played.ring || f.big ? f.games : ['ring']; // das allererste Bergen ist immer der Kreis aus der Einführung
  S.salv = { i, n: Math.min(s.done | 0, games.length - 1), of: games.length, lock: 0 }; S.salv.g = games[S.salv.n]; begin(S, S.salv); ev.push({ k: 'start' });
}
const oops = (S, ev, night) => { ev.push({ k: 'miss' }); if (night) S.seaT -= 4; }; // Lärm lockt an

// Ein Tipp auf die Taste oder irgendwo auf den Bildschirm
export function tap(S, ev, night) {
  const v = S.salv; if (v.lock > 0 || v.wait > 0) return; const g = v.g ?? 'ring';
  if (g === 'ring') {
    if (Math.abs(wrap(v.ang - v.zone)) < v.half) { v.p += 0.3; v.zone = wrap(v.ang + 1.8 + rnd() * 2.4); v.good = 0.35; ev.push({ k: 'good' }); }
    else { v.p = Math.max(0, v.p - 0.08); v.lock = 0.55; oops(S, ev, night); }
  } else if (g === 'haken') { v.r = 1 - v.r; ev.push({ k: 'switch' }); }
  else if (g === 'schloss') {
    if (Math.abs(wrap(v.d - v.aim)) < v.half) { v.done++; v.p = v.done / v.need; v.good = 0.5; ev.push({ k: 'good' }); if (v.done < v.need) Object.assign(v, spotOf(v.d)); }
    else {
      v.lock = 0.7; v.miss++; oops(S, ev, night);
      if (v.miss >= TRIES) { S.spots[v.i].jam = S.day; S.salv = null; ev.push({ k: 'jam' }); }
    }
  }
}
// Wie nah man der richtigen Stelle am Schloss ist, 0 bis 1
export const warmth = v => { const d = Math.abs(wrap(v.d - v.aim)); return d < v.half ? 1 : clamp(1 - (d - v.half) / 1.3, 0, 1) ** 1.8 * 0.85; };

// inp.hold: Taste gedrückt, inp.turn: wie weit das Schloss gedreht wurde. Gibt true zurück, wenn alles geborgen ist
export function stepSalvage(S, inp, dt, ev, night) {
  const v = S.salv, g = v.g ?? 'ring'; v.t = (v.t ?? 0) + dt; v.lock = Math.max(0, v.lock - dt); v.good = Math.max(0, v.good - dt);
  if (inp.wait) v.wait = Math.max(v.wait ?? 0, 0.3); if (v.wait > 0) { v.wait -= dt; return false; } // eine Meldung liegt darüber, das Spiel wartet
  if (g === 'ring') { v.ang = wrap(v.ang + 4.1 * dt); v.p += 0.15 * dt; }
  if (g === 'winde') {
    const K = WINDE[v.hard]; v.mid = 0.62 + Math.sin(v.t * 0.9) * K.sway; const pull = inp.hold && !v.lock; v.on = pull ? 1 : 0;
    v.z = clamp(v.z + (pull ? UP : -DOWN) * dt, 0, 1); v.in = Math.abs(v.z - v.mid) < v.wide / 2 ? 1 : 0;
    if (v.in) v.p += K.pull * dt; else if (v.z < v.mid) v.p = Math.max(0, v.p - 0.03 * dt);
    if (pull && (v.reel = (v.reel ?? 0) - dt) <= 0) { v.reel = 0.2; ev.push({ k: 'reel' }); }
    if (v.z > SLIP) { v.p = Math.max(0, v.p - (v.hard ? 0.25 : 0.12)); v.z = 0.25; v.lock = 0.8; ev.push({ k: 'slip' }); oops(S, ev, night); }
  }
  if (g === 'haken' && !v.lock) {
    v.x += HAKEN[v.hard].v * dt;
    const hit = v.snags.find(q => !q.hit && q.r === v.r && Math.abs(q.x - v.x) < 0.13);
    if (hit) { hit.hit = 1; v.miss++; v.lock = 0.6; oops(S, ev, night); if (v.miss >= TRIES) { v.miss = 0; v.x = Math.max(0, v.x - 2.4); for (const q of v.snags) if (q.x > v.x + 0.3) delete q.hit; v.lock = 0.9; ev.push({ k: 'slip' }); } }
    v.p = v.x / v.len;
  }
  if (g === 'schloss') {
    const K = SCHLOSS[v.hard], was = v.d; v.d = wrap(v.d + clamp(inp.turn ?? 0, -0.35, 0.35)); v.aim = wrap(v.aim + v.dir * K.creep * dt);
    v.way = (v.way ?? 0) + Math.abs(wrap(v.d - was)); if (v.way > 0.2) { v.way = 0; ev.push({ k: 'click', v: 0.2 + warmth(v) * 0.8 }); }
  }
  if (v.p < 1) return false;
  (S.played ??= {})[g] = (S.played[g] | 0) + 1; const s = S.spots[v.i];
  if (v.n + 1 >= (v.of ?? 1)) { if (findOf(s).big) ev.push({ k: 'wreck', type: s.type, x: s.x, y: s.y }); return true; }
  s.done = v.n + 1; v.n++; v.g = findOf(s).games[v.n]; begin(S, v); v.lock = 0.9; ev.push({ k: 'part', n: v.n, of: v.of }); return false;
}

// Was im Wrack liegt, entscheidet sich beim ersten Öffnen: So passt die Waffe zu dem, was man schon hat
export function open(S, s) {
  const f = findOf(s); if (!f.big || s.opened) return; s.opened = 1; s.lost = S.day; if (f.big > 1) S.heli = S.day + REST; const L = (k, n) => Array(n).fill(k);
  if (f.big > 1) { const [arm, ...rest] = treasure(S, true), rare = legend(S, 0.05); s.loot = [...(rare ? [rare] : []), arm, ...rest.filter(q => (['munition', 'verband'].includes(q.k) || isGear(q.k))), { k: 'muenzen', n: coins(true, true) + 10 }, ...L('technik', 4), ...L('schrott', 2)]; return; }
  const arm = rnd() < 0.35 ? lucky(S) : null, base = s.type === 'rettung' ? [{ k: 'verband', n: 2 }, ...L('technik', 2), 'kanister'] : s.type === 'streife' ? [{ k: 'munition', n: int(8, 14) }, ...L('technik', 2), ...L('kanister', 2)] : [{ k: 'muenzen', n: int(8, 14) }, { k: 'munition', n: int(4, 7) }, ...L('technik', 3), 'schrott'];
  const part = gearFind(S, 'truhe', 0.35); s.loot = [...(arm ? [arm] : []), ...(part ? [part] : []), ...base];
}

// Besondere Wracks bleiben liegen, bis man sie geborgen hat. Jeden Morgen kommt höchstens eins von jeder Größe dazu
export const wrecksOf = S => S.spots.filter(s => findOf(s).big && s.loot.length && !s.opened);
export function wrecks(S, fresh) {
  const have = wrecksOf(S), f = flow(HARBOR.x, HARBOR.y), mids = (S.map < BIG ? 2 : S.map < HUGE ? 3 : 4) + (S.wide ? 2 : 0);
  const put = type => {
    const r = FINDS[type].r, far = type === 'heli' ? 800 : 480;
    for (let n = 0; n < 700; n++) {
      const x = r + 30 + rnd() * (W - 2 * r - 60), y = r + 30 + rnd() * (H - 2 * r - 60), home = Math.hypot(x - HARBOR.x, y - HARBOR.y);
      if (home < far * (n > 400 ? 0.7 : 1) || inSolid(x, y, r) || calmAt(x, y) || !reaches(f, { x, y }) || buildings.some(b => b?.door && Math.hypot(b.door.x - x, b.door.y - y) < r + 85) || S.spots.some(s => s.loot.length && Math.hypot(s.x - x, s.y - y) < r + 75)) continue;
      const s = { x, y, rot: type === 'heli' ? -0.5 + rnd() : rnd() * 6.28, type, loot: ['technik'] }; S.spots.push(s); return s;
    }
    return null;
  };
  let n = have.filter(s => findOf(s).big === 1).length, add = fresh ? mids : 1;
  while (n < mids && add-- > 0) { const kinds = ['wagen', 'rettung', 'streife'], few = kinds.map(k => [k, S.spots.filter(s => s.type === k && s.loot.length).length + rnd() * 0.9]).sort((a, b) => a[1] - b[1]); put(n === 0 && fresh ? 'wagen' : few[0][0]); n++; }
  if (S.day >= HELI_DAY && S.day >= (S.heli ?? 0) && !have.some(s => s.type === 'heli')) { const s = put('heli'); if (s) S.crash = { x: s.x, y: s.y }; }
}
