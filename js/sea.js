// Was im Wasser lebt. In der Stadt nachts: tote Seeschlangen in drei Arten und der Krake, der unter dem Boot lauert.
// Im offenen Meer auch am Tag: Zombie-Haie und ein toter Riesenkrake, der größer ist und Schleim um sich wirft.
import { level } from './level.js';
import { ISLE, buildings, HARBOR, inSolid, pushOut, ray, deepAt, W, H } from './world.js';

export const KRAKEN = { warn: 1.6, hold: 2.4, r: 82, dmg: 14, squeeze: 4 }, ROTTEN = { warn: 2.1, hold: 4.2, r: 128, dmg: 20, squeeze: 6 };
export const krakenOf = q => q?.kind === 'tot' ? ROTTEN : KRAKEN;
// Beißer umkreist und stößt zu, Spucker bleibt auf Abstand und schleudert Schleim, Brut kommt klein und schnell im Schwarm.
// orbit: Abstand beim Umkreisen, v: Tempo beim Lauern, Verfolgen und Zustoßen, link: Länge eines Körperglieds
export const SERPENTS = {
  beisser: { hp: 1, dmg: 14, orbit: 175, v: [112, 170, 255], aim: 0.75, size: 1, link: 12, loot: ['technik', 'technik', 'kanister'] },
  spucker: { hp: 0.85, dmg: 8, orbit: 235, v: [92, 150, 0], aim: 0.95, size: 1.08, link: 11.5, loot: ['technik', 'kanister', 'kanister'] },
  brut: { hp: 0.3, dmg: 6, orbit: 125, v: [138, 190, 285], aim: 0.5, size: 0.55, link: 7, loot: ['technik'] },
  // Der Hai fürchtet kein Licht. Er schwimmt weite Kreise, nur die Flosse schaut heraus, dann schießt er heran. Angeschossen wird er wilder
  hai: { hp: 1.5, dmg: 18, orbit: 215, v: [135, 205, 325], aim: 0.75, size: 1.15, link: 5.6, turn: 1.15, bold: 1, loot: ['technik', 'kanister', 'schrott', 'technik'] },
};
export const serpent = q => SERPENTS[q.kind] ?? SERPENTS.beisser;
export const CALM = 3, SOFT = 90; // Sekunden still, und bis zu diesem Tempo fährt man leise
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random;

export function spawn(S, ev, zone) {
  const r = rnd(), deep = deepAt(S.boat.x), kind = deep ? 'hai' : S.day > 2 && r < 0.22 ? 'brut' : r > (S.day > 1 ? 0.56 : 0.72) ? 'spucker' : 'beisser', K = SERPENTS[kind], hp = (115 + S.day * 12) * level(S).sea * K.hp;
  for (let n = 0; n < 30; n++) {
    const a = rnd() * 6.28, d = 380 + rnd() * 120, x = S.boat.x + Math.cos(a) * d, y = S.boat.y + Math.sin(a) * d;
    if (x < 40 || y < 40 || x > W - 40 || y > H - 60 || inSolid(x, y, 30) || deepAt(x) !== deep || Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) < zone + 60) continue;
    for (let m = 0; m < (kind === 'brut' ? 3 : 1); m++) S.sea.push({ kind, x: x + m * 9, y: y + m * 7, a: a + Math.PI, hp, max: hp, mode: 'stalk', t: 3 + rnd() * 3 + m * 1.1, turn: rnd() < 0.5 ? 1 : -1, lit: 0, trail: Array.from({ length: 15 }, () => [x, y]) });
    ev.push({ k: 'snake', kind }); return;
  }
}

/* ---------- Haie, die um die Insel kreisen: S.guard.list. Kommt man einem zu nah, jagt er (dann steht er mit post in S.sea) ---------- */
export const WATCH = 230, ROUND = 165; // ab hier bemerken sie das Boot, und so weit schwimmen sie vor dem Ufer
const guards = S => clamp(Math.round(3 * level(S).many), 2, 4);
export function patrol(S, dt, ev, ctx) {
  const I = buildings[ISLE], b = S.boat; if (!I) return;
  const cx = I.x + I.w / 2, cy = I.y + I.h / 2, rx = I.w / 2 + ROUND, ry = I.h / 2 + ROUND, G = S.guard ??= { day: 0, list: [] };
  if (Math.hypot(b.x - cx, b.y - cy) > 1500) { for (const q of G.list) q.out = 0; return; }
  if (G.day !== S.day) { // jeden Tag kommen neue nach, bis der Kreis wieder voll ist
    const n = guards(S), hp = (115 + S.day * 12) * level(S).sea * SERPENTS.hai.hp; G.day = S.day;
    for (let k = 0; G.list.length < n && k < 40; k++) { const a = 1.2 + k * (k < n ? 6.283 / n : 2.4), x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; if (G.list.every(q => Math.hypot(q.x - x, q.y - y) > 330) && Math.hypot(b.x - x, b.y - y) > WATCH + 60) G.list.push({ id: S.day * 100 + k + 1, kind: 'hai', mode: 'patrol', x, y, a: a + 1.57, hp, max: hp, turn: 1, lit: 0, t: 0, trail: Array.from({ length: 15 }, () => [x, y]) }); }
  }
  const free = !ctx.safe(b.x, b.y) && !(ctx.night && S.quiet > CALM);
  for (const q of G.list) {
    if (q.out) { const o = S.sea.find(o => o.post === q.id); if (o && free && Math.hypot(o.x - b.x, o.y - b.y) < 520) { q.hp = o.hp; continue; } q.out = 0; if (o) { Object.assign(q, { x: o.x, y: o.y, a: o.a, hp: o.hp, trail: o.trail }); S.sea.splice(S.sea.indexOf(o), 1); } }
    const p = Math.atan2((q.y - cy) / ry, (q.x - cx) / rx) + 0.3, want = Math.atan2(cy + Math.sin(p) * ry - q.y, cx + Math.cos(p) * rx - q.x);
    q.a += clamp(wrap(want - q.a), -2 * dt, 2 * dt); q.x += Math.cos(q.a) * 100 * dt; q.y += Math.sin(q.a) * 100 * dt; pushOut(q, 14); drag(q);
    if (free && Math.hypot(q.x - b.x, q.y - b.y) < WATCH) { q.out = 1; S.sea.push({ ...q, out: undefined, post: q.id, mode: 'stalk', t: 1.6 + rnd() * 1.6, turn: rnd() < 0.5 ? 1 : -1 }); ev.push({ k: 'snake', kind: 'hai' }); }
  }
}
// Der Körper zieht hinter dem Kopf her
function drag(q) {
  const link = serpent(q).link; let px = q.x, py = q.y;
  for (const s of q.trail) { const l = Math.hypot(s[0] - px, s[1] - py); if (l > link) { s[0] = px + (s[0] - px) / l * link; s[1] = py + (s[1] - py) / l * link; } [px, py] = s; }
}
function spew(S, q, a, K, ev) {
  for (const o of S.day > 3 ? [-0.2, 0, 0.2] : [-0.1, 0.1]) S.globs.push({ x: q.x + Math.cos(a) * 26, y: q.y + Math.sin(a) * 26, vx: Math.cos(a + o) * 205, vy: Math.sin(a + o) * 205, t: 1.75 });
  ev.push({ k: 'spew', x: q.x, y: q.y });
}
// ctx: harm(n, warum), beam(x, y), burn, safe(x, y), zone, left = Sekunden bis zum Morgen, ram = Schaden des Rammsporns, size = Bootsgröße
export function stepSea(S, dt, ev, ctx) {
  const b = S.boat, hidden = ctx.safe(b.x, b.y);
  // Lärm: Wer das Steuer loslässt und drei Sekunden still liegt, wird nicht mehr gefunden. Bergen, Fahren und Schießen hört man
  const speed = Math.hypot(b.vx, b.vy); S.quiet = speed < 16 && !S.salv ? (S.quiet ?? 0) + dt : 0; const calm = ctx.night && S.quiet > CALM, soft = ctx.night && speed < SOFT && !S.salv;
  if (calm && S.quiet - dt <= CALM && !hidden) ev.push({ k: 'calm' });
  const lure = calm ? 0 : S.salv ? 0.8 : 0.2 + Math.min(1, speed / 150) ** 1.4 * 1.1, spill = () => { // höchstens ein Teil je Treffer, es treibt weiter und lässt sich bergen
    if (!ctx.night || calm || !S.cargo.length || rnd() > 0.6) return; const k = S.cargo.splice(Math.floor(rnd() * S.cargo.length), 1)[0];
    for (let n = 0; n < 20; n++) { const a = rnd() * 6.28, x = b.x + Math.cos(a) * 58, y = b.y + Math.sin(a) * 58; if (inSolid(x, y, 18)) continue; S.spots.push({ x, y, rot: a, type: 'treibgut', loot: [k], lost: S.day }); break; }
    ev.push({ k: 'overboard', item: k, x: b.x, y: b.y });
  };
  S.seaT -= dt * (ctx.night ? lure : 1);
  const deep = deepAt(b.x), many = ctx.night ? Math.max(1, Math.floor(Math.min(deep ? 3 : 5, 1 + Math.floor(S.day / 2)) * level(S).many)) : deep ? 1 : 0; // am Tag jagt draußen höchstens ein Hai
  if (S.seaT <= 0 && ctx.left > 12) { S.seaT = Math.max(ctx.night ? 9 : 17, (ctx.night ? 23 : 25) - S.day * 2) / level(S).many; if (S.sea.length < many && !hidden && !calm) spawn(S, ev, ctx.zone); }

  if (deep) patrol(S, dt, ev, ctx);
  for (const q of S.sea) {
    const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1;
    const K = serpent(q); q.t -= dt; q.bash = Math.max(0, (q.bash ?? 0) - dt);
    if (ctx.ram && !q.bash && d < 20 + 20 * ctx.size && Math.hypot(b.vx, b.vy) > 85 && Math.abs(wrap(Math.atan2(-dy, -dx) - b.a)) < 0.9) { q.hp -= ctx.ram; q.bash = 1; q.mode = 'flee'; q.t = 2; b.vx *= 0.55; b.vy *= 0.55; ev.push({ k: 'ram', x: q.x, y: q.y }); }
    q.lit = ctx.beam(q.x, q.y) ? q.lit + dt : Math.max(0, q.lit - dt * 0.7);
    if (q.lit > 0) q.hp -= ctx.burn * 0.25 * dt * (q.lit > 0.1 ? 1 : 0);
    // Licht hält sie auf Abstand, aber einen begonnenen Angriff bricht nur die Harpune ab
    if (q.mode !== 'flee' && ((q.lit > 1.5 && q.mode === 'stalk' && !K.bold) || (calm && q.mode === 'stalk') || hidden || deepAt(q.x) !== (q.kind === 'hai') || deep !== (q.kind === 'hai') || ctx.safe(q.x, q.y))) { q.mode = 'flee'; q.t = 3.5 + rnd() * 1.5; if (!calm) ev.push({ k: 'hiss', x: q.x, y: q.y }); }
    let want, v;
    if (q.mode === 'flee') { want = Math.atan2(-dy, -dx); v = 165; if (hidden || calm) q.t = Math.max(q.t, 0.5); if (q.t <= 0) { q.mode = 'stalk'; q.t = 3 + rnd() * 3; q.lit = 0; } }
    else if (q.mode === 'aim') { want = Math.atan2(dy + b.vy * 0.45, dx + b.vx * 0.45); v = 22; if (q.t <= 0 && q.kind === 'spucker') { q.mode = 'stalk'; q.t = 2.4 + rnd() * 1.6; spew(S, q, want, K, ev); } else if (q.t <= 0) { q.mode = 'charge'; q.t = 1.25; q.a = want; ev.push({ k: 'lunge', x: q.x, y: q.y }); } }
    else if (q.mode === 'charge') {
      want = q.a; v = K.v[2];
      if (d < 34 && !hidden) { ctx.harm(K.dmg, 'meer'); spill(); b.vx += Math.cos(q.a) * 130 * K.size; b.vy += Math.sin(q.a) * 130 * K.size; q.mode = 'flee'; q.t = 2.2; ev.push({ k: 'chomp', x: b.x, y: b.y }); }
      else if (q.t <= 0) { q.mode = 'stalk'; q.t = 3.5 + rnd() * 2.5; }
    } else { // umkreisen
      if (soft) q.t += dt * 0.6; // leise Boote verlieren sie halb aus dem Ohr
      const o = Math.atan2(-dy, -dx) + q.turn * 0.55, R = K.orbit;
      want = Math.atan2(b.y + Math.sin(o) * R - q.y, b.x + Math.cos(o) * R - q.x); v = d > 320 ? K.v[1] : K.v[0];
      if (q.t <= 0) { if (!hidden && d < (q.kind === 'spucker' ? 330 : 260) && ray(q.x, q.y, Math.atan2(dy, dx), d) >= d - 2) { q.mode = 'aim'; q.t = K.aim * (K.bold && q.hp < q.max / 2 ? 0.85 : 1); ev.push({ k: q.kind === 'spucker' ? 'retch' : K.bold ? 'fin' : 'hiss', x: q.x, y: q.y }); } else q.t = 0.6; }
    }
    q.a += clamp(wrap(want - q.a), -(q.mode === 'charge' ? K.turn ?? 0.7 : 3.2) * dt, (q.mode === 'charge' ? K.turn ?? 0.7 : 3.2) * dt);
    q.x += Math.cos(q.a) * v * dt; q.y += Math.sin(q.a) * v * dt;
    { const X = q.x - HARBOR.lampX, Y = q.y - HARBOR.lampY, l = Math.hypot(X, Y) || 1, R = ctx.zone + 12; if (l < R) { q.x += X / l * (R - l); q.y += Y / l * (R - l); if (q.mode === 'charge') { q.mode = 'flee'; q.t = 3; } } } // in die Schutzzone kommt sie nicht
    if (pushOut(q, 14) && q.mode === 'charge') { q.mode = 'stalk'; q.t = 3; } else if (q.mode === 'stalk' && inSolid(q.x, q.y, 20)) q.turn *= rnd() < 0.05 ? -1 : 1;
    drag(q);
  }
  S.sea = S.sea.filter(q => {
    if (q.hp <= 0) { S.stats.monsters++; if (q.kind === 'hai') { S.stats.sharks++; S.stats.deep++; } if (q.post) S.guard.list = S.guard.list.filter(o => o.id !== q.post); S.spots.push({ x: q.x, y: q.y, rot: q.a, type: 'leucht', loot: [...serpent(q).loot] }); ev.push({ k: 'slayn', x: q.x, y: q.y, kind: q.kind }); return false; }
    return Math.hypot(q.x - b.x, q.y - b.y) < (deep !== (q.kind === 'hai') ? 420 : 900); // wer sein Gebiet verlässt, wird nicht weiter verfolgt
  });

  // Schleimkugeln: langsam genug zum Ausweichen, ein Treffer verklebt das Boot
  S.globs = (S.globs ?? []).filter(q => {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
    if (ctx.safe(q.x, q.y)) return false;
    if (Math.hypot(q.x - b.x, q.y - b.y) < 17 * ctx.size) { ctx.harm(SERPENTS.spucker.dmg, 'meer'); spill(); S.slime = 2.4; ev.push({ k: 'slimed', x: q.x, y: q.y }); return false; }
    if (q.t > 0 && !inSolid(q.x, q.y)) return true;
    ev.push({ k: 'plop', x: q.x, y: q.y }); return false;
  });

  // Krake ab Nacht 2: Schatten voraus, dann schlagen die Arme zu
  let grip = 1;
  if (S.kraken) {
    const q = S.kraken, was = q.t, N = krakenOf(q); q.t += dt;
    const d = Math.hypot(b.x - q.x, b.y - q.y);
    if (was < N.warn && q.t >= N.warn) {
      ev.push({ k: 'erupt', x: q.x, y: q.y }); if (d < N.r && !hidden) { ctx.harm(N.dmg, 'meer'); spill(); }
      if (N === ROTTEN) for (let k = 0; k < 9; k++) { const a = k * 0.698 + rnd() * 0.3; S.globs.push({ x: q.x + Math.cos(a) * N.r * 0.7, y: q.y + Math.sin(a) * N.r * 0.7, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, t: 1.5 }); }
    }
    if (q.t > N.warn && d < N.r && !hidden) { grip = 0.42; ctx.harm(N.squeeze * dt, 'meer'); }
    S.krakenHp = q.hp; // Treffer bleiben, auch wenn er wieder abtaucht
    if (q.hp <= 0) { S.stats.monsters++; if (q.kind === 'tot') S.stats.deep++; S.kraken = null; S.krakenHp = undefined; S.krakenT = 40; S.spots.push({ x: q.x, y: q.y, rot: 0, type: 'leucht', loot: ['technik', 'technik', 'schrott', 'kanister', ...(q.kind === 'tot' ? ['technik', 'kanister'] : [])] }); ev.push({ k: 'slayn', x: q.x, y: q.y, kraken: true, kind: q.kind }); }
    else if (q.t > N.warn + N.hold) S.kraken = null;
  } else if (S.day > 1 && (ctx.night || deep) && !hidden && ctx.left > 8 && (S.krakenT -= dt * (ctx.night ? lure : 1)) <= 0 && !calm) {
    S.krakenT = (Math.max(14, 30 - S.day * 1.5) / level(S).many + rnd() * 8) * (ctx.night ? 1 : 2.6); if (S.krakenAt !== deep) { S.krakenHp = undefined; S.krakenAt = deep; }
    const N = deep ? ROTTEN : KRAKEN, full = (80 + S.day * 10) * level(S).sea * (deep ? 1.9 : 1), x = b.x + b.vx * 1.1, y = b.y + b.vy * 1.1;
    if (!inSolid(x, y, 24) && Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) > ctx.zone + N.r && !ctx.safe(x, y) && deepAt(x) === deep) { S.kraken = { ...(deep && { kind: 'tot' }), x, y, t: 0, hp: S.krakenHp ??= full, max: Math.max(full, S.krakenHp) }; ev.push({ k: 'deep', x, y }); }
  }
  return grip;
}
