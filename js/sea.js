// Was nachts im Wasser lebt: tote Seeschlangen in drei Arten und der Krake, der unter dem Boot lauert.
import { level } from './level.js';
import { HARBOR, inSolid, pushOut, ray, W, H } from './world.js';

export const KRAKEN = { warn: 1.6, hold: 2.4, r: 82 };
// Beißer umkreist und stößt zu, Spucker bleibt auf Abstand und schleudert Schleim, Brut kommt klein und schnell im Schwarm.
// orbit: Abstand beim Umkreisen, v: Tempo beim Lauern, Verfolgen und Zustoßen, link: Länge eines Körperglieds
export const SERPENTS = {
  beisser: { hp: 1, dmg: 14, orbit: 175, v: [112, 170, 255], aim: 0.75, size: 1, link: 12, loot: ['technik', 'technik', 'kanister'] },
  spucker: { hp: 0.85, dmg: 8, orbit: 235, v: [92, 150, 0], aim: 0.95, size: 1.08, link: 11.5, loot: ['technik', 'kanister', 'kanister'] },
  brut: { hp: 0.3, dmg: 6, orbit: 125, v: [138, 190, 285], aim: 0.5, size: 0.55, link: 7, loot: ['technik'] },
};
export const serpent = q => SERPENTS[q.kind] ?? SERPENTS.beisser;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random;

function spawn(S, ev, zone) {
  const r = rnd(), kind = S.day > 2 && r < 0.22 ? 'brut' : r > (S.day > 1 ? 0.56 : 0.72) ? 'spucker' : 'beisser', K = SERPENTS[kind], hp = (115 + S.day * 12) * level(S).life * K.hp;
  for (let n = 0; n < 30; n++) {
    const a = rnd() * 6.28, d = 380 + rnd() * 120, x = S.boat.x + Math.cos(a) * d, y = S.boat.y + Math.sin(a) * d;
    if (x < 40 || y < 40 || x > W - 40 || y > H - 60 || inSolid(x, y, 30) || Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) < zone + 60) continue;
    for (let m = 0; m < (kind === 'brut' ? 3 : 1); m++) S.sea.push({ kind, x: x + m * 9, y: y + m * 7, a: a + Math.PI, hp, max: hp, mode: 'stalk', t: 3 + rnd() * 3 + m * 1.1, turn: rnd() < 0.5 ? 1 : -1, lit: 0, trail: Array.from({ length: 15 }, () => [x, y]) });
    ev.push({ k: 'snake', kind }); return;
  }
}

function spew(S, q, a, K, ev) {
  for (const o of S.day > 3 ? [-0.2, 0, 0.2] : [-0.1, 0.1]) S.globs.push({ x: q.x + Math.cos(a) * 26, y: q.y + Math.sin(a) * 26, vx: Math.cos(a + o) * 205, vy: Math.sin(a + o) * 205, t: 1.75 });
  ev.push({ k: 'spew', x: q.x, y: q.y });
}
// ctx: harm(n, warum), beam(x, y), burn, safe(x, y), zone, left = Sekunden bis zum Morgen, ram = Schaden des Rammsporns, size = Bootsgröße
export function stepSea(S, dt, ev, ctx) {
  const b = S.boat, hidden = ctx.safe(b.x, b.y);
  S.seaT -= dt;
  if (S.seaT <= 0 && ctx.left > 12) { S.seaT = Math.max(11, 25 - S.day * 2) / level(S).many; if (S.sea.length < Math.max(1, Math.floor(Math.min(4, 1 + Math.floor((S.day - 1) / 2)) * level(S).many)) && !hidden) spawn(S, ev, ctx.zone); }

  for (const q of S.sea) {
    const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1;
    const K = serpent(q); q.t -= dt; q.bash = Math.max(0, (q.bash ?? 0) - dt);
    if (ctx.ram && !q.bash && d < 20 + 20 * ctx.size && Math.hypot(b.vx, b.vy) > 85 && Math.abs(wrap(Math.atan2(-dy, -dx) - b.a)) < 0.9) { q.hp -= ctx.ram; q.bash = 1; q.mode = 'flee'; q.t = 2; b.vx *= 0.55; b.vy *= 0.55; ev.push({ k: 'ram', x: q.x, y: q.y }); }
    q.lit = ctx.beam(q.x, q.y) ? q.lit + dt : Math.max(0, q.lit - dt * 0.7);
    if (q.lit > 0) q.hp -= ctx.burn * 0.25 * dt * (q.lit > 0.1 ? 1 : 0);
    // Licht hält sie auf Abstand, aber einen begonnenen Angriff bricht nur die Harpune ab
    if (q.mode !== 'flee' && ((q.lit > 1.5 && q.mode === 'stalk') || hidden || ctx.safe(q.x, q.y))) { q.mode = 'flee'; q.t = 3.5 + rnd() * 1.5; ev.push({ k: 'hiss', x: q.x, y: q.y }); }
    let want, v;
    if (q.mode === 'flee') { want = Math.atan2(-dy, -dx); v = 165; if (hidden) q.t = Math.max(q.t, 0.5); if (q.t <= 0) { q.mode = 'stalk'; q.t = 3 + rnd() * 3; q.lit = 0; } }
    else if (q.mode === 'aim') { want = Math.atan2(dy + b.vy * 0.45, dx + b.vx * 0.45); v = 22; if (q.t <= 0 && q.kind === 'spucker') { q.mode = 'stalk'; q.t = 2.4 + rnd() * 1.6; spew(S, q, want, K, ev); } else if (q.t <= 0) { q.mode = 'charge'; q.t = 1.25; q.a = want; ev.push({ k: 'lunge', x: q.x, y: q.y }); } }
    else if (q.mode === 'charge') {
      want = q.a; v = K.v[2];
      if (d < 34 && !hidden) { ctx.harm(K.dmg, 'meer'); b.vx += Math.cos(q.a) * 130 * K.size; b.vy += Math.sin(q.a) * 130 * K.size; q.mode = 'flee'; q.t = 2.2; ev.push({ k: 'chomp', x: b.x, y: b.y }); }
      else if (q.t <= 0) { q.mode = 'stalk'; q.t = 3.5 + rnd() * 2.5; }
    } else { // umkreisen
      const o = Math.atan2(-dy, -dx) + q.turn * 0.55, R = K.orbit;
      want = Math.atan2(b.y + Math.sin(o) * R - q.y, b.x + Math.cos(o) * R - q.x); v = d > 320 ? K.v[1] : K.v[0];
      if (q.t <= 0) { if (!hidden && d < (q.kind === 'spucker' ? 330 : 260) && ray(q.x, q.y, Math.atan2(dy, dx), d) >= d - 2) { q.mode = 'aim'; q.t = K.aim; ev.push({ k: q.kind === 'spucker' ? 'retch' : 'hiss', x: q.x, y: q.y }); } else q.t = 0.6; }
    }
    q.a += clamp(wrap(want - q.a), -(q.mode === 'charge' ? 0.7 : 3.2) * dt, (q.mode === 'charge' ? 0.7 : 3.2) * dt);
    q.x += Math.cos(q.a) * v * dt; q.y += Math.sin(q.a) * v * dt;
    { const X = q.x - HARBOR.lampX, Y = q.y - HARBOR.lampY, l = Math.hypot(X, Y) || 1, R = ctx.zone + 12; if (l < R) { q.x += X / l * (R - l); q.y += Y / l * (R - l); if (q.mode === 'charge') { q.mode = 'flee'; q.t = 3; } } } // in die Schutzzone kommt sie nicht
    if (pushOut(q, 14) && q.mode === 'charge') { q.mode = 'stalk'; q.t = 3; } else if (q.mode === 'stalk' && inSolid(q.x, q.y, 20)) q.turn *= rnd() < 0.05 ? -1 : 1;
    let px = q.x, py = q.y;
    for (const s of q.trail) { const l = Math.hypot(s[0] - px, s[1] - py); if (l > K.link) { s[0] = px + (s[0] - px) / l * K.link; s[1] = py + (s[1] - py) / l * K.link; } [px, py] = s; }
  }
  S.sea = S.sea.filter(q => {
    if (q.hp <= 0) { S.stats.monsters++; S.spots.push({ x: q.x, y: q.y, rot: q.a, type: 'leucht', loot: [...serpent(q).loot] }); ev.push({ k: 'slayn', x: q.x, y: q.y, kind: q.kind }); return false; }
    return Math.hypot(q.x - b.x, q.y - b.y) < 900;
  });

  // Schleimkugeln: langsam genug zum Ausweichen, ein Treffer verklebt das Boot
  S.globs = (S.globs ?? []).filter(q => {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
    if (ctx.safe(q.x, q.y)) return false;
    if (Math.hypot(q.x - b.x, q.y - b.y) < 17 * ctx.size) { ctx.harm(SERPENTS.spucker.dmg, 'meer'); S.slime = 2.4; ev.push({ k: 'slimed', x: q.x, y: q.y }); return false; }
    if (q.t > 0 && !inSolid(q.x, q.y)) return true;
    ev.push({ k: 'plop', x: q.x, y: q.y }); return false;
  });

  // Krake ab Nacht 2: Schatten voraus, dann schlagen die Arme zu
  let grip = 1;
  if (S.kraken) {
    const q = S.kraken, was = q.t; q.t += dt;
    const d = Math.hypot(b.x - q.x, b.y - q.y);
    if (was < KRAKEN.warn && q.t >= KRAKEN.warn) { ev.push({ k: 'erupt', x: q.x, y: q.y }); if (d < KRAKEN.r && !hidden) ctx.harm(14, 'meer'); }
    if (q.t > KRAKEN.warn && d < KRAKEN.r && !hidden) { grip = 0.42; ctx.harm(4 * dt, 'meer'); }
    S.krakenHp = q.hp; // Treffer bleiben, auch wenn er wieder abtaucht
    if (q.hp <= 0) { S.stats.monsters++; S.kraken = null; S.krakenHp = undefined; S.krakenT = 40; S.spots.push({ x: q.x, y: q.y, rot: 0, type: 'leucht', loot: ['technik', 'technik', 'schrott', 'kanister'] }); ev.push({ k: 'slayn', x: q.x, y: q.y, kraken: true }); }
    else if (q.t > KRAKEN.warn + KRAKEN.hold) S.kraken = null;
  } else if (S.day > 1 && !hidden && ctx.left > 8 && (S.krakenT -= dt) <= 0) {
    S.krakenT = Math.max(14, 30 - S.day * 1.5) / level(S).many + rnd() * 8;
    const full = (80 + S.day * 10) * level(S).life, x = b.x + b.vx * 1.1, y = b.y + b.vy * 1.1;
    if (!inSolid(x, y, 24) && Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) > ctx.zone + KRAKEN.r) { S.kraken = { x, y, t: 0, hp: S.krakenHp ??= full, max: Math.max(full, S.krakenHp) }; ev.push({ k: 'deep', x, y }); }
  }
  return grip;
}
