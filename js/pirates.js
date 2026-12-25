// Piraten. Kapitel 1: Eine Patrouille sucht die Stadt ab und jagt dich, wenn sie dich entdeckt. An den Hafen geht sie nie.
// Kapitel 2, sobald die Suche in Kehrwieder geschafft ist: Überfälle auf den Hafen, in Wellen und ohne festen Rhythmus
import { world, HARBOR, flow, flowDir, pushOut, ray, buildings } from './world.js';
import { GUARD, SPIKES } from './harbour.js';
import { level } from './level.js';
import { reached } from './quests.js';

const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const CALM = 7, SIGHT = 290, LOSE = 5; // Ruhe in Tagen nach einem Überfall, Sichtweite der Patrouille, Sekunden bis sie aufgibt
export const chapter = S => S.town && reached(S, 'frei') ? 2 : 1;
export const newRaid = () => ({ sight: 0, day: 0, at: 0, seen: false, n: 0 });
export const raiders = S => S.bandits.filter(q => q.mode === 'raid' || q.mode === 'flee');
export const raiding = S => !!S.raid.live;
export const hunted = S => S.bandits.some(q => q.mode === 'hunt');
export const pirates = S => chapter(S) > 1 && (S.raid.seen || raiding(S)); // Überfall angekündigt oder im Gang

/* ---------- Wege ---------- */
let known, toHarbor, toExit; const paths = new Map();
function ways() {
  const key = world.key + world.land; if (key === known) return;
  known = key; paths.clear(); toHarbor = flow(HARBOR.x, HARBOR.y); toExit = world.exits.map(e => flow(...e));
}
function to(x, y) { // Wegfeld zu einem Punkt, die letzten paar werden aufgehoben
  const k = Math.floor(x / 80) + ',' + Math.floor(y / 80); if (paths.has(k)) return paths.get(k);
  if (paths.size > 5) paths.delete(paths.keys().next().value); const f = flow(x, y); paths.set(k, f); return f;
}
function boat(S, x, y, a, mode, hp, more) { S.bandits.push({ x, y, a, vx: 0, vy: 0, hp, max: hp, mode, loot: [], cool: 1 + rnd(), bash: 0, side: 0, ...more }); }

/* ---------- Überfall ---------- */
const plan = (S, sight) => { S.raid = { sight, day: sight + 1 + Math.floor(rnd() * 3), at: 60 + rnd() * 90, seen: false, n: S.raid?.n | 0, on: 1 }; };
function wave(S, ev, first) {
  const side = rnd() < 0.5 ? 0 : 1, n = Math.max(1, Math.round((S.raid.n > 2 ? 3 : 2) * level(S).many)), hp = (60 + S.day * 5) * level(S).sea;
  for (let i = 0; i < n; i++) boat(S, world.exits[side][0] + (side ? -1 : 1) * (i % 2) * 34, world.exits[side][1] - 60 + i * 46, side ? Math.PI : 0, 'raid', hp, { side, wait: 3 * GUARD[S.hafen.palisade] });
  S.raid.live.left--; if (S.raid.n > 1 && !S.raid.live.left) Object.assign(S.bandits[S.bandits.length - 1], { hp: hp * 2.2, max: hp * 2.2, big: 1 }); // ab dem dritten Überfall kommt zum Schluss ein gepanzertes Boot
  ev.push({ k: first ? 'raid' : 'wave' });
}
function finish(S, ev) {
  const lost = S.raidLost, beat = S.raidBeat; S.raid.n = (S.raid.n | 0) + 1; plan(S, S.day + CALM + Math.floor(rnd() * 5)); S.raidLost = 0; ev.push({ k: 'raidend', lost, beat });
}
// Stirbt man während eines Überfalls, nehmen sie ein Drittel vom Lager mit und ziehen ab
export function plunder(S) {
  S.robbed = {};
  for (const k in S.store) { const n = Math.min(Math.ceil(S.store[k] / 3), Math.max(0, S.store[k] - (k === 'kanister' ? 2 : 0))); if (n) { S.store[k] -= n; S.robbed[k] = n; } }
  S.bandits = S.bandits.filter(q => q.mode !== 'raid' && q.mode !== 'flee'); S.balls = []; finish(S, []);
}
// Am Morgen ist jeder Überfall vorbei, und die Patrouille ist weg
export function rest(S) { if (raiding(S)) finish(S, []); if (S.patrol?.on) S.patrol = { next: S.day + 2 + Math.floor(rnd() * 2) }; S.bandits = []; S.balls = []; }

/* ---------- Patrouille ---------- */
const far = (x, y) => Math.hypot(x - HARBOR.x, y - HARBOR.y);
function target(S, x, y) { // nächste Tür, zu der sie fahren: nicht zu nah am Hafen und nicht gleich um die Ecke
  const l = Object.values(buildings).filter(b => b?.door && far(b.door.x, b.door.y) > 620 && b.door.x < world.city && Math.hypot(b.door.x - x, b.door.y - y) > 420); return l.length ? pick(l).door : { x: world.exits[0][0], y: world.exits[0][1] };
}
function sendPatrol(S, ev) {
  const side = rnd() < 0.5 ? 0 : 1, n = clamp(Math.round(3 * level(S).many), 2, 4), hp = Math.min(75, 32 + S.day * 3) * level(S).sea, [x, y] = world.exits[side], d = target(S, x, y);
  S.patrol = { on: 1, to: { x: d.x, y: d.y }, sus: 0, lost: 0, last: null };
  for (let i = 0; i < n; i++) boat(S, x + (side ? 1 : -1) * i * 12, y - 40 + i * 36, side ? Math.PI : 0, 'patrol', hp, { side, no: i, hold: i * 2.6 }); // eins fährt voraus, die anderen mit Abstand
  ev.push({ k: 'patrol', n });
}
const sees = (q, b, d, dx, dy) => d < SIGHT && ray(q.x, q.y, Math.atan2(dy, dx), d) >= d - 2;
function watch(S, dt, ev, zone) { // Suchen, entdecken, verlieren
  const p = S.patrol, b = S.boat, crew = S.bandits.filter(q => q.mode === 'patrol' || q.mode === 'hunt'); if (!crew.length) return;
  const hidden = S.in || Math.hypot(b.x - HARBOR.lampX, b.y - HARBOR.lampY) < zone; let seen = false;
  if (!hidden) for (const q of crew) { const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if ((d < 120 || q.mode === 'hunt' || Math.abs(wrap(Math.atan2(dy, dx) - q.a)) < 0.9) && sees(q, b, d, dx, dy)) seen = true; if (q.mode === 'patrol' && q.hp < q.max && d < 420) seen = true; }
  if (hunted(S)) {
    if (seen) { p.lost = 0; p.last = { x: b.x, y: b.y }; } else p.lost += dt;
    if (hidden || p.lost > LOSE) { for (const q of crew) q.mode = 'patrol'; for (const q of crew) q.max = q.hp; p.sus = 0; p.lost = 0; const d = target(S, crew[0].x, crew[0].y); p.to = { x: d.x, y: d.y }; ev.push({ k: 'lostyou' }); }
    return;
  }
  p.sus = seen ? p.sus + dt / 1.5 : Math.max(0, p.sus - dt / 3);
  if (p.sus >= 1) { p.lost = 0; p.last = { x: b.x, y: b.y }; for (const q of crew) { q.mode = 'hunt'; q.cool = 1.2 + rnd(); } ev.push({ k: 'spotted' }); }
}

/* ---------- Jeder Schritt ---------- */
// o: harm, sp (Tempo des Boots), size, ram, zone (Schutzbereich), items, day (Länge des Tages)
export function stepPirates(S, dt, ev, o) {
  ways(); const b = S.boat, r = S.raid, two = chapter(S) > 1, out = !S.in; S.patrol ??= { next: S.day + 2 };
  if (two) {
    if (!r.on) plan(S, S.day + 3 + Math.floor(rnd() * 3)); // die ersten Tage danach bleibt es ruhig
    const r2 = S.raid;
    if (!r2.live && !r2.seen && S.day >= r2.sight && S.t > 30 && S.t < o.day - 25) { r2.seen = true; ev.push({ k: 'sighted' }); }
    if (!r2.live && r2.seen && S.day >= r2.day && S.t >= r2.at && S.t < o.day - 90) { if (S.patrol.on) { S.bandits = []; S.patrol = {}; } r2.live = { left: Math.min(4, 2 + (r2.n > 0) + (r2.n > 2)), t: 0 }; r2.seen = false; S.raidLost = 0; S.raidBeat = false; wave(S, ev, true); }
    if (r2.live && !raiders(S).length) {
      r2.live.t += dt; if (!r2.live.left || S.t > o.day - 45) finish(S, ev); else if (r2.live.t > 14) { r2.live.t = 0; wave(S, ev); }
    }
  } else if (S.story.step === 'fertig' && !S.patrol.on && S.day >= (S.patrol.next ?? 1e9) && S.t > 45 && S.t < o.day - 110) sendPatrol(S, ev);
  if (!S.bandits.length) return;
  watch(S, dt, ev, o.zone);
  const crew = S.bandits.filter(q => q.mode === 'patrol'), lead = crew[0];
  if (lead && Math.hypot(lead.x - S.patrol.to.x, lead.y - S.patrol.to.y) < 90) { const d = target(S, lead.x, lead.y); S.patrol.to = { x: d.x, y: d.y }; }
  for (const q of S.bandits) {
    q.cool -= dt; q.bash = Math.max(0, q.bash - dt); const search = q.mode === 'patrol' || q.mode === 'hunt';
    if (S.t > o.day - (search ? 22 : 6)) q.mode = search || q.mode === 'leave' ? 'leave' : 'flee';
    const dH = far(q.x, q.y), dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1; let ux = 0, uy = 0, v = 0;
    if (q.mode === 'flee' || q.mode === 'leave') { [ux, uy] = flowDir(toExit[q.side], q.x, q.y); v = 104; }
    else if (q.mode === 'raid') { [ux, uy] = flowDir(toHarbor, q.x, q.y); v = 112; }
    else if (q.mode === 'hunt') { const p = S.patrol.last, clear = sees(q, b, d, dx, dy); [ux, uy] = clear ? (d > 95 ? [dx / d, dy / d] : [-dy / d, dx / d]) : flowDir(to(p.x, p.y), q.x, q.y); v = 98; }
    else { [ux, uy] = flowDir(to(S.patrol.to.x, S.patrol.to.y), q.x, q.y); v = q.hold > 0 ? 0 : 60 + (q.no ? 3 : 0); q.hold -= dt; if (q !== lead && lead && Math.hypot(lead.x - q.x, lead.y - q.y) < 110 * (crew.indexOf(q))) v = 34; }
    if (q.mode === 'raid' && dH < 85) { // am Kai: Lager plündern
      const a = Math.atan2(q.y - HARBOR.y, q.x - HARBOR.x) + 1.2; ux = Math.cos(a); uy = Math.sin(a); v = 34;
      q.wait -= dt; q.hp -= SPIKES[S.hafen.palisade] * dt; if (S.hafen.palisade > 1 && rnd() < dt * 2) ev.push({ k: 'scrape', x: q.x, y: q.y });
      if (q.wait <= 0) {
        q.wait = 3.2 * GUARD[S.hafen.palisade];
        const have = Object.keys(o.items).filter(k => S.store[k] > (k === 'kanister' ? 2 : 0)); // zwei Kanister bleiben immer übrig
        if (have.length) { const k = pick(have); S.store[k]--; q.loot.push(k); ev.push({ k: 'steal', x: q.x, y: q.y, item: k }); }
        if (q.loot.length >= 2 || !have.length) q.mode = 'flee';
      }
    }
    for (const w of S.bandits) if (w !== q) { const l = Math.hypot(q.x - w.x, q.y - w.y); if (l > 0 && l < 46) { ux += (q.x - w.x) / l; uy += (q.y - w.y) / l; } }
    if (search) { const hx = q.x - HARBOR.lampX, hy = q.y - HARBOR.lampY, h = Math.hypot(hx, hy) || 1; if (h < o.zone + 70) { ux += hx / h * 2.4; uy += hy / h * 2.4; v = Math.max(v, 60); } } // der Hafen ist tabu
    q.a += clamp(wrap(Math.atan2(uy, ux) - q.a), -3 * dt, 3 * dt);
    const k = 1 - Math.exp(-2.4 * dt);
    q.vx += (Math.cos(q.a) * v - q.vx) * k; q.vy += (Math.sin(q.a) * v - q.vy) * k;
    q.x += q.vx * dt; q.y += q.vy * dt; pushOut(q, 16);
    if (out && q.mode !== 'patrol' && q.mode !== 'leave' && d < 215 && q.cool <= 0 && ray(q.x, q.y, Math.atan2(dy, dx), d) >= d - 2) { // schießen, die Kugel ist langsam genug zum Ausweichen
      q.cool = (q.mode === 'hunt' ? 2.8 : 2.1) + rnd() * 0.8;
      const a = Math.atan2(dy, dx) + (rnd() - 0.5) * 0.16;
      S.balls.push({ x: q.x + Math.cos(a) * 18, y: q.y + Math.sin(a) * 18, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, t: 1.7 });
      ev.push({ k: 'shot', x: q.x, y: q.y });
    }
    const touch = 18 + 18 * o.size;
    if (d < touch) {
      const front = Math.abs(wrap(Math.atan2(-dy, -dx) - b.a)) < 0.85;
      if (front && o.sp > 90 && !q.bash) { // rammen
        q.hp -= o.ram; q.bash = 0.8; o.harm(4);
        q.vx -= (dx / d) * 150; q.vy -= (dy / d) * 150; b.vx *= 0.45; b.vy *= 0.45;
        ev.push({ k: 'ram', x: q.x, y: q.y });
      }
      q.x -= (dx / d) * (touch - d); q.y -= (dy / d) * (touch - d); pushOut(q, 16);
    }
  }
  const search = S.bandits.some(q => q.mode !== 'raid' && q.mode !== 'flee');
  S.bandits = S.bandits.filter(q => {
    if (q.hp <= 0) {
      S.stats.sunk++; S.raidBeat = true;
      S.spots.push({ x: q.x, y: q.y, rot: rnd() * 6, type: 'beute', loot: [...q.loot, pick(['schrott', 'holz']), pick(['kanister', 'technik'])] });
      ev.push({ k: 'sunk', x: q.x, y: q.y }); return false;
    }
    if ((q.mode === 'flee' || q.mode === 'leave') && Math.hypot(q.x - world.exits[q.side][0], q.y - world.exits[q.side][1]) < 60) {
      S.raidLost += q.loot.length; if (q.hp < q.max) S.raidBeat = true; return false;
    }
    return true;
  });
  if (search && !S.bandits.length) { S.patrol = { next: S.day + 2 + Math.floor(rnd() * 2) }; ev.push({ k: 'patrolend' }); }
}
