// Spielregeln ohne Anzeige. Der ganze Spielstand S ist reines JSON und lässt sich jederzeit speichern.
import { MALL, ISLE, haven, deepAt, calmAt, world, build, BIG, HARBOR, buildings, spots, inSolid, flow, flowDir, pushOut, ray, W, H } from './world.js';
import { newTown, townGoal, found, reached, KEEPSAKES } from './quests.js';
export * as Q from './quests.js';
import { near, meet, safe, residents, nearDoor, planOf, floorOf, cleaned, overgrown, dormant, shutDoor, REGROW, chestFree, atStairs, climb, infected, enter, leave, atExit, threat, attack, stepHouse, maxLife, VEST, group } from './house.js';
import { tr, comma } from './lang.js';
import { LEVELS, level } from './level.js';
import { stepSea, krakenOf } from './sea.js';
import { BUILD, PRICE, CAP, MEND, PRESS, GUARD, TANK, PURSE, CREW, SPIKES, MAG, CLIP, MEN, SAVE, stageName, RAFT, STORY, CLEAR, settle, rafts, raftState, ruinsOn, room, sites, siteOf, taken, assign, upgradeOld } from './harbour.js';
import { BOATS, BOAT_COST, SLOTS, TURRETS, TURRET_COST, PUNCH, SPARE, stage, slots, slotAt } from './ship.js';
import { STEPS, newStory, oldStory, stepStory, fixRadio, calling, heard, goal as storyGoal, parts, radioOn, NEED } from './story.js';
import { ARMS, FISTS, MAX_ARMS, SHARP, TIERS, MAX_BAGS, carried, full, drop1, stash, fetchArm, scrapOf, scrapArm, nextWeapon, equipped, tierOf, damage } from './arms.js';
export { BUILD, SAVE, MAG, MEN, CLIP, stageName, MALL, ISLE, haven, near, safe, residents, BOATS, SLOTS, TURRETS, PUNCH, SPARE, stage, slots, heard, parts, radioOn, NEED, STEPS, rafts, room, sites, siteOf, taken, RAFT, STORY, CLEAR, LEVELS, level, nearDoor, planOf, floorOf, cleaned, overgrown, dormant, shutDoor, REGROW, chestFree, atStairs, TIERS, tierOf, damage, infected, atExit, threat, maxLife, ARMS, FISTS, MAX_ARMS, carried, stash, fetchArm, scrapOf, scrapArm, nextWeapon, equipped };

export const DAY = 300, NIGHT = 165, CYCLE = DAY + NIGHT; // Sekunden
export const EVENING = DAY - 50, DAWNING = CYCLE - 28; // ab hier wird angekündigt, was kommt
export const ITEMS = { holz: 'Holz', schrott: 'Schrott', technik: 'Technik', kanister: 'Kanister' };
const SPEED = [135, 158, 182, 206], HULL = [100, 140, 180, 230], CARGO = [10, 18, 28, 40], PACK = [6, 9, 12, 16];
const RANGE = [215, 265, 315, 365], WIDTH = [0.36, 0.41, 0.46, 0.52], BURN = [26, 36, 48, 62];
// Stufe 0 ist die Handharpune: man schießt selbst, langsam, aber ein Treffer bricht den Angriff ab
const GUN = [{ range: 200, wait: 2.6, dmg: 24 }, { range: 190, wait: 1.9, dmg: 22 }, { range: 220, wait: 1.35, dmg: 28 }, { range: 250, wait: 0.95, dmg: 34 }];
// Turm am Hafen: Bogen, schwere Harpune, Geschütz. Ohne Munition oder Besatzung greift das Geschütz zum Bogen zurück
export const TURRET = [null, { range: 290, wait: 1.7, dmg: 21 }, { range: 350, wait: 1.9, dmg: 48 }, { range: 440, wait: 0.5, dmg: 34 }];
const THRIFT = [1, 0.8, 0.64, 0.5], RAM = [45, 75, 110, 160]; // Verbrauch mit Zusatztank, Schaden beim Rammen
const SAFE_R = 250, LIGHT_R = [320, 360, 405, 450], LIGHT_SEC = [45, 57, 70, 87];
const to = (list, unit, f = x => x) => l => l < 3 ? `${f(list[l])} → ${f(list[l + 1])} ${tr(unit)}` : `${f(list[3])} ${tr(unit)}`;
const kmh = v => Math.round(v / 5), hours = v => comma(Math.round(v / NIGHT * 20) / 2);
const c = (holz, schrott, technik = 0, kanister = 0) => Object.fromEntries(Object.entries({ holz, schrott, technik, kanister }).filter(e => e[1]));

// Ausbau: Stufe 0 bis 3, bezahlt mit Material aus dem Lager
export const UPGRADES = {
  laderaum: { name: 'Boot', need: l => l + 1, info: l => tr`${CARGO[Math.min(3, l + 1)]} Plätze, ${l ? Math.min(3, l + 1) + tr(' Geschützplätze') : tr('1 Geschützplatz')}, mehr Rumpf`, cost: BOAT_COST },
  motor: { name: 'Motor', info: to(SPEED, 'km/h', kmh), cost: [c(0, 5, 1), c(0, 9, 3, 1), c(0, 14, 6, 2)] },
  rumpf: { name: 'Rumpf', info: l => tr('Hält mehr aus, ') + to(HULL, 'Punkte')(l), cost: [c(4, 4), c(8, 8, 1), c(13, 13, 3)] },
  licht: { name: 'Scheinwerfer', info: () => tr('Leuchtet weiter und brennt heißer'), cost: [c(0, 2, 2), c(0, 4, 4), c(0, 7, 7)] },
  harpune: { name: 'Harpune', info: l => l ? tr('Schießt schneller und weiter') : tr('Zielt und schießt von allein'), cost: [c(0, 6, 1), c(0, 10, 4), c(0, 15, 8)] },
  tank: { name: 'Zusatztank', shop: 1, info: l => tr('Ein Tank reicht länger, ') + to(THRIFT, 'mal so weit', x => comma(Math.round(10 / x) / 10))(l), cost: [c(0, 5, 0, 2), c(0, 8, 2, 3), c(0, 12, 4, 5)] },
  ramme: { name: 'Rammsporn', shop: 1, info: l => l ? tr('Rammt noch härter') : tr('Fahr Seemonster und Piraten einfach um'), cost: [c(4, 7), c(6, 12, 2), c(9, 18, 5)] },
};
export const HARBOR_UPGRADES = {
  licht: { name: 'Hafenlicht', info: l => tr('Leuchtet weiter, ') + to(LIGHT_SEC, 'Stunden je Kanister', hours)(l), cost: [c(0, 3, 2), c(3, 5, 3), c(5, 8, 5)] },
  ...BUILD,
};
export const GEAR = {
  axt: { name: 'Klingen', info: l => tr('Nahkampf ') + to(SHARP, '%', x => Math.round(x * 100))(l), cost: [c(2, 4), c(3, 7, 2), c(4, 11, 4)] },
  rucksack: { name: 'Rucksack', info: l => tr('Mehr dabei, ') + to(PACK, 'Plätze')(l), cost: [c(3, 2), c(6, 5, 1), c(9, 9, 3)] },
  weste: { name: 'Schutzweste', info: to(VEST, 'Leben'), cost: [c(2, 3, 1), c(4, 5, 3), c(6, 8, 5)] },
};
export const maxHull = S => HULL[S.up.rumpf] + S.up.laderaum * 20, maxCargo = S => CARGO[S.up.laderaum], maxPack = S => PACK[S.gear.rucksack] + S.bags * 2, maxSpeed = S => SPEED[S.up.motor];
export const boatSize = S => 1 + S.up.laderaum * 0.13;
export const genSec = S => LIGHT_SEC[S.hafen.licht], lightR = S => LIGHT_R[S.hafen.licht];
// Schutzzone rund um den Hafen: hier greift nie ein Monster an. Brennt das Hafenlicht, reicht sie weiter
export const zoneR = S => genOn(S) ? lightR(S) : SAFE_R;
export const lamp = S => ({ range: RANGE[S.up.licht], half: WIDTH[S.up.licht], burn: BURN[S.up.licht] });
export const isNight = S => S.t >= DAY;
// Funkgerät: reparieren, und ob gerade jemand ruft. Bei Gefahr wartet der Funkspruch
export const radio = S => fixRadio(S, DAY);
export const called = S => S.mode === 'play' && calling(S, DAY) && !S.look && !S.salv && (S.in ? !threat(S, 170) : !S.sea.some(q => Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < 260) && !(S.kraken?.t < 3));
export const genOn = S => S.gen > 0;
export const canWait = S => S.t >= DAY + NIGHT * 0.4; // ab Mitternacht

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = Math.random;
const pick = a => a[Math.floor(rnd() * a.length)];

// 0 = heller Tag, 1 = tiefe Nacht
export function dark(t) {
  return clamp(Math.min((t - EVENING - 6) / 56, (CYCLE - t) / 26), 0, 1);
}
export function clock(S) {
  const h = S.t < DAY ? 6 + (S.t / DAY) * 14 : 20 + ((S.t - DAY) / NIGHT) * 10;
  const m = Math.floor((h % 1) * 6) * 10;
  return String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function loot(type) {
  if (type === 'auto') return ['schrott', 'schrott', ...(rnd() < 0.45 ? ['kanister'] : [])];
  if (type === 'container') return ['holz', 'holz', ...(rnd() < 0.5 ? ['holz'] : [])];
  if (type === 'tonne') return ['kanister', ...(rnd() < 0.5 ? ['kanister'] : [])];
  return ['technik', 'technik', pick(['kanister', 'schrott', 'holz'])]; // Leuchtkiste
}

// Die Karte ist Teil des Spielstands: vor dem Spielen muss sie aufgebaut sein
let toHarbor, toExit, known;
export function useMap(S) { // Karte samt Pontons und versunkenen Häusern
  build(S.map, S.wide); settle(S); const key = world.key + world.land; if (key === known) return;
  known = key; toHarbor = flow(HARBOR.x, HARBOR.y); toExit = world.exits.map(e => flow(...e));
}
// Die Karte wächst: neues Meer im Osten, alles andere bleibt liegen, wo es ist
export function grow(S) {
  S.wide = 1; useMap(S); S.spots = S.spots.filter(s => s.x < world.city); S.spots.push(...spots.filter(s => s.x > world.city).map(s => ({ ...s, loot: loot(s.type) })));
}
export function newGame(lv = 'mittel', map = BIG + 1 + Math.floor(rnd() * 1e6)) {
  useMap({ map });
  const S = {
    v: 1, map, level: lv, day: 1, t: 0, mode: 'play', up: { laderaum: 0, motor: 0, rumpf: 0, licht: 0, harpune: 0, tank: 0, ramme: 0 }, hafen: { licht: 0, turm: 0, trupp: 0, kran: 0, werkstatt: 0 }, decks: [], gone: {}, place: {}, extra: 0, globs: [], slime: 0,
    store: { holz: 0, schrott: 0, technik: 0, kanister: 1 }, gen: 0,
    boat: { x: HARBOR.x, y: HARBOR.y - 30, a: -Math.PI / 2, vx: 0, vy: 0, hp: 100, fuel: 100, hurt: 0 },
    cargo: [], pack: [], salv: null, spots: [], hit: 0,
    gear: { axt: 0, rucksack: 0, weste: 0 }, arms: { brechstange: 1 }, rack: [], rare: {}, tier: {}, look: null, weapon: 'brechstange', ammo: 0, bags: 0, dry: 0, luck: 2, news: [], life: 100, in: null, houses: {}, clean: {}, over: {}, sea: [], seaT: 6, kraken: null, krakenT: 14,
    stats: { found: 0, kills: 0, sunk: 0, monsters: 0, houses: 0, sharks: 0, deep: 0 },
    guns: [], gunCool: [], gunAim: [], bandits: [], balls: [], raid: { sight: 3, day: 5, at: 120, seen: false }, pace: 2, raidLost: 0, gun: 0, tower: 0,
  };
  S.money = 0; S.aboard = 0; S.town = newTown();
  S.before = { ...S.stats }; S.story = newStory(); S.tut = {}; upgradeOld(S);
  fillSpots(S);
  return S;
}
// Ältere Spielstände ergänzen
export function migrate(S) {
  S.up.laderaum ??= S.up.rumpf; S.up.harpune ??= 0;
  S.hafen ??= { licht: 0, turm: 0, trupp: 0 };
  S.guns ??= []; S.gunCool ??= []; S.gunAim ??= []; S.stats.sunk ??= 0; S.bandits ??= []; S.balls ??= []; S.raidLost ??= 0; S.gun ??= 0; S.tower ??= 0;
  S.gear ??= { axt: 0, weste: 0 }; S.life ??= 100; S.in ??= null; S.houses ??= {}; S.over ??= {}; S.sea ??= []; S.seaT ??= 6; S.kraken ??= null; S.krakenT ??= 14; S.knock ??= 12; S.stats.monsters ??= 0;
  if (S.z) { delete S.z; delete S.spawn; S.spots = S.spots.filter(s => s.type !== 'fenster'); S.salv = null; }
  if (S.pace !== 2) { // früher dauerte ein Tag 150 und eine Nacht 110 Sekunden
    S.pace = 2; S.t = S.t < 150 ? S.t / 150 * DAY : DAY + (S.t - 150) / 110 * NIGHT; S.gen *= NIGHT / 110; if (S.raid) S.raid.at *= 2;
  }
  if (!S.arms) { S.arms = { brechstange: 1, axt: 1 }; S.weapon = 'axt'; } // bisher hatte jeder eine Axt
  S.level ??= 'mittel'; S.ammo ??= 0; S.bags ??= 0; S.dry ??= 0; S.news ??= []; S.before ??= { ...S.stats };
  if (!S.clean) { S.clean = {}; S.luck = 2; S.houses = {}; S.in = null; } // die Häuser haben seitdem andere Grundrisse
  S.map ??= 0; delete S.flares; delete S.shots; delete S.unl; // ältere Stände spielen im ersten Viertel weiter
  if (!S.rare) { S.rare = {}; S.houses = {}; S.in = null; } // seit es kleine und große Häuser gibt, sind die Grundrisse anders
  S.pack ??= []; S.gear.rucksack ??= 0;
  S.tier ??= Object.fromEntries(Object.keys(S.rare).map(k => [k, 2])); S.look ??= null;
  if (!S.rack) S.in = null; // Stände aus den ersten Fassungen: Die Häuser sind heute anders geschnitten, also steht man wieder vor der Tür
  if (!S.rack) { // früher trug man alle fünf Waffen: die drei stärksten bleiben am Mann, der Rest liegt im Schrank
    S.rack = []; const l = carried(S).filter(k => k !== S.weapon).sort((a, b) => damage(a, tierOf(S, a)) - damage(b, tierOf(S, b))); while (carried(S).length > MAX_ARMS) stash(S, l.shift());
  } // früher gab es nur Weiß und Blau
  S.up.tank ??= 0; S.up.ramme ??= 0; S.globs ??= []; S.slime ??= 0; upgradeOld(S);
  S.story ??= oldStory(); S.tut ??= { off: 1 }; S.stats.houses ??= 0; S.before.houses ??= S.stats.houses;
  S.money ??= 0; S.aboard ??= 0; if (!S.town) { S.town = newTown(); const at = S.spots; useMap(S); S.spots = at.filter(s => !inSolid(s.x, s.y, 14)); if (inSolid(S.boat.x, S.boat.y)) Object.assign(S.boat, { x: HARBOR.x, y: HARBOR.y - 30, vx: 0, vy: 0 }); S.salv = null; } // bis Alpha 3 stand dort noch kein Kaufhaus
  S.stats.sharks ??= 0; S.stats.deep ??= 0; if (!S.wide && reached(S, 'glocke')) { S.salv = null; grow(S); } // bis Alpha 4.0 endete die Karte am Stadtrand
  if (S.kraken && !S.kraken.hp) S.kraken = null;
  if (!S.raid) { delete S.raidAt; planRaid(S, Math.max(3, S.day + 1)); }
  return S;
}
function fillSpots(S) {
  S.spots = spots.filter(s => !inSolid(s.x, s.y, 20)).map(s => ({ x: s.x, y: s.y, rot: s.rot, type: s.type, loot: loot(s.type) }));
}
function addNightCrates(S) {
  const free = spots.filter(s => !inSolid(s.x, s.y, 20) && Math.hypot(s.x - HARBOR.x, s.y - HARBOR.y) > 500).sort(() => rnd() - 0.5).slice(0, (S.map < BIG ? 6 : 10) + (S.wide ? 6 : 0));
  for (const s of free) {
    const a = rnd() * 6.28, x = s.x + Math.cos(a) * 62, y = s.y + Math.sin(a) * 62;
    if (!inSolid(x, y, 26) && x > 50 && y > 50 && x < W - 50) S.spots.push({ x, y, rot: a, type: 'leucht', loot: loot('leucht') });
  }
}

export const speedOf = b => Math.hypot(b.vx, b.vy);
export function nearSpot(S) {
  let best = -1, bd = 58;
  S.spots.forEach((s, i) => {
    if (!s.loot.length) return;
    const d = Math.hypot(s.x - S.boat.x, s.y - S.boat.y);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
// Treibende Beute hat Vorrang vor dem Anlegen, sonst käme man am Kai nie an sie heran
export const canSalvage = S => S.cargo.length < maxCargo(S) && nearSpot(S) >= 0;
export const atDock = S => Math.hypot(S.boat.x - HARBOR.x, S.boat.y - HARBOR.y) < HARBOR.dockR;
export const inZone = (S, x, y) => Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) < zoneR(S);

// Hafen
export const canPay = (S, c) => Object.entries(c).every(([k, n]) => S.store[k] >= n);
const pay = (S, c) => { for (const k in c) S.store[k] -= c[k]; };
export const load = S => S.cargo.length + S.pack.length;
// Ausladen läuft Teil für Teil, solange das Boot am Kai liegt. menu: danach den Hafen öffnen
export function startUnload(S, menu) {
  S.boat.vx = S.boat.vy = 0; S.life = maxLife(S);
  S.unl ??= { n: load(S), t: -0.25, got: {}, menu: false }; S.unl.menu ||= menu;
}
function unloading(S, inp, dt, ev) {
  if (S.salv || !load(S) || !atDock(S) || Math.hypot(inp.x, inp.y) > 0.15) { S.unl = null; return; } // Wegfahren bricht ab
  if (!S.unl && speedOf(S.boat) > 40) return;
  if (!S.unl) startUnload(S, false);
  const u = S.unl, per = clamp(2.4 / u.n, 0.1, 0.3); u.t += dt;
  while (u.t >= per && load(S)) { u.t -= per; const k = S.cargo.pop() ?? S.pack.pop(); S.store[k]++; u.got[k] = (u.got[k] || 0) + 1; ev.push({ k: 'stow', item: k, n: Object.values(u.got).reduce((a, b) => a + b, 0) }); }
  if (!load(S)) { S.unl = null; ev.push({ k: 'unloaded', got: u.got, n: u.n, menu: u.menu }); }
}
// Zurück am Boot wandert der Rucksack in den Laderaum, so weit Platz ist
function stow(S, ev) {
  let n = 0; while (S.pack.length && S.cargo.length < maxCargo(S)) { S.cargo.push(S.pack.shift()); n++; }
  if (n && !atDock(S)) ev.push({ k: 'aboard', n, rest: S.pack.length });
}
// Wegwerfen: aus dem Rucksack immer, aus dem Laderaum nur an Bord
export function toss(S, from, k) {
  const list = S[from], i = list.lastIndexOf(k); if (i < 0 || (from === 'cargo' && S.in)) return false;
  list.splice(i, 1); return true;
}
// Was der nächste Ausbau kostet und was ihm noch fehlt. Ohne Werkstatt gibt es nur die Grundausstattung, und die ist teuer
const FIRST = { licht: 1, kran: 1, werkstatt: 1 }; // mehr gibt der Hafen am Anfang nicht her
export function offer(S, tab, k) {
  const [list, lv] = { up: [UPGRADES, S.up], gup: [GEAR, S.gear], hup: [HARBOR_UPGRADES, S.hafen] }[tab], l = lv[k], shop = S.hafen.werkstatt;
  let cost = list[k].cost[l]; if (!cost) return { cost: null, why: '' };
  if (tab === 'hup') return { cost, why: !shop && !(k in FIRST) ? tr('Braucht eine Werkstatt') : k in BUILD && !l && room(S) < 1 ? tr('Kein Bauplatz frei') : '' };
  cost = Object.fromEntries(Object.entries(cost).map(([m, n]) => [m, Math.ceil(n * PRICE[shop] - 0.001)]));
  return { cost, why: (list[k].shop ?? 0) > shop ? tr('Braucht eine Werkstatt') : list[k].need?.(l) > shop ? (l ? tr('Braucht Werkstatt Stufe ') + (l + 1) : tr('Braucht eine Werkstatt')) : l >= CAP[shop] ? (shop ? tr('Braucht Werkstatt Stufe ') + (shop + 1) : tr('Braucht eine Werkstatt')) : '' };
}
const buy = (S, tab, k) => { const { cost, why } = offer(S, tab, k); if (!cost || why || !canPay(S, cost)) return false; pay(S, cost); return true; };
export function upgrade(S, k) {
  const old = maxHull(S);
  if (!buy(S, 'up', k)) return false;
  S.up[k]++;
  S.boat.hp += maxHull(S) - old;
  return true;
}
// Geschützturm auf einen Platz an Bord heben oder dort ausbauen. Der Kran bestimmt, wie schwer er sein darf
export function gunOffer(S, i) {
  const l = S.guns[i] | 0, cost = TURRET_COST[l]; if (!cost) return { cost: null, why: '' };
  return { cost: Object.fromEntries(Object.entries(cost).map(([m, n]) => [m, Math.ceil(n * PRICE[S.hafen.werkstatt] - 0.001)])), why: S.hafen.kran > l ? '' : l ? tr('Braucht Kran Stufe ') + (l + 1) : tr('Braucht einen Kran') };
}
export function mountGun(S, i) {
  if (!(i in SLOTS[stage(S)])) return false;
  const { cost, why } = gunOffer(S, i); if (!cost || why || !canPay(S, cost)) return false;
  pay(S, cost); for (let k = 0; k <= i; k++) S.guns[k] |= 0; S.guns[i]++; S.gunCool[i] = 0; return true;
}
// Geschütze an Bord feuern von allein, solange genug Munition da ist
function turrets(S, dt, ev) {
  for (const q of slots(S)) {
    if (!q.lv) continue; S.gunCool[q.i] = (S.gunCool[q.i] ?? 0) - dt; if (S.gunCool[q.i] > 0 || S.ammo <= SPARE) continue;
    const t = TURRETS[q.lv], a = shootNearest(S, ...slotAt(S, q), { ...t, dmg: t.dmg * PUNCH[S.hafen.presse] }, undefined, ev, 'geschuetz');
    if (a === false) { S.gunCool[q.i] = 0.15; continue; } S.gunCool[q.i] = t.wait; S.gunAim[q.i] = a; S.ammo--;
  }
}
export function upgradeHarbor(S, k) {
  if (!buy(S, 'hup', k)) return false;
  if (k in BUILD && !S.hafen[k]) assign(S, k);
  S.hafen[k]++;
  return true;
}
// Plattform: Pontons auf dem Wasser, Stockwerke darüber
export const raftCost = S => RAFT[S.decks.length];
export function addRaft(S, k) {
  if (!S.hafen.werkstatt || raftState(S, k) !== 'frei' || !canPay(S, raftCost(S))) return false;
  pay(S, raftCost(S)); S.decks.push(k); useMap(S); S.spots = S.spots.filter(s => !inSolid(s.x, s.y, 14)); return true;
}
export function addStory(S) {
  const c = STORY[S.hafen.stock]; if (!c || !S.hafen.werkstatt || !canPay(S, c)) return false;
  pay(S, c); S.hafen.stock++; return true;
}
export function clearRuin(S, k, ev) { // ab Kran Stufe 2
  if (S.hafen.kran < 2 || raftState(S, k) !== 'ruine' || !canPay(S, CLEAR)) return false;
  pay(S, CLEAR); for (const i of ruinsOn(S, k)) { S.gone[i] = S.day; ev.push({ k: 'haul', i }); } useMap(S); return true;
}
export function upgradeGear(S, k) {
  if (!buy(S, 'gup', k)) return false;
  S.gear[k]++; S.life = maxLife(S);
  return true;
}
export function repair(S) {
  if (!S.hafen.kran || S.store.holz < 1 || S.boat.hp >= maxHull(S)) return false;
  S.store.holz--; S.boat.hp = Math.min(maxHull(S), S.boat.hp + MEND[S.hafen.kran]); return true;
}
export function refuel(S) {
  if (S.store.kanister < 1 || S.boat.fuel > 99) return false;
  S.store.kanister--; S.boat.fuel = Math.min(100, S.boat.fuel + TANK[S.hafen.destille | 0]); return true;
}
// Geschützturm am Hafen: Munition ins Magazin legen und Gerettete als Besatzung holen
export const helpers = S => Math.max(0, S.town.saved - S.men); // wer schon gerettet ist und noch keine Aufgabe hat
export const armed = S => S.hafen.turm > 2 && S.men >= MEN && S.mag > 0;
export function loadTower(S, n = CLIP) {
  n = Math.min(n, S.ammo, MAG - S.mag); if (S.hafen.turm < 3 || n < 1) return false;
  S.ammo -= n; S.mag += n; return true;
}
export function manTower(S) {
  if (S.hafen.turm < 3 || S.men >= MEN || !helpers(S)) return false;
  S.men++; return true;
}
export function feedGen(S) {
  if (S.store.kanister < 1 || S.gen >= NIGHT) return false;
  S.store.kanister--; S.gen = Math.min(NIGHT, S.gen + genSec(S)); return true;
}
// In der Schutzzone am Hafen bis zum Morgen warten
export function sleep(S, ev) {
  if (S.mode !== 'play' || !canWait(S)) return false;
  S.gen = 0; S.t = CYCLE;
  morning(S, ev);
  return true;
}
function morning(S, ev) {
  S.mode = 'dawn'; S.salv = null; S.unl = null;
  if (S.in) { leave(S, ev); useMap(S); } S.sea = []; S.globs = []; S.slime = 0; S.kraken = null; S.life = Math.min(maxLife(S), S.life + 40); S.gen = 0; S.bandits = []; S.balls = [];
  // Der Bergungstrupp bringt vor allem das, was im Lager am knappsten ist
  S.brought = {};
  for (let i = 0; i < CREW[S.hafen.trupp]; i++) {
    const k = rnd() < 0.5 ? Object.keys(ITEMS).sort((a, b) => S.store[a] - S.store[b])[0] : pick(Object.keys(ITEMS));
    S.store[k]++; S.brought[k] = (S.brought[k] || 0) + 1;
  }
  const purse = PURSE[S.hafen.trupp]; if (purse) { S.money += purse; S.brought.muenzen = purse; }
  if (S.hafen.destille) { S.store.kanister += S.hafen.destille; S.brought.kanister = (S.brought.kanister || 0) + S.hafen.destille; }
  if (S.hafen.presse) { S.ammo += PRESS[S.hafen.presse]; S.brought.munition = PRESS[S.hafen.presse]; if (S.hafen.presse > 1) loadTower(S, MAG); }
  if (S.hafen.destille > 2) S.boat.fuel = 100;
  if (S.hafen.garten > 1) S.life = maxLife(S);
  if (S.hafen.kran > 2) S.boat.hp = maxHull(S);
  ev.push({ k: 'dawn' });
}
export function nextDay(S) {
  S.day++; S.t = 0; S.mode = 'play'; 
  for (const i in S.houses) { if (haven(i)) continue; // gesäuberte Etagen bleiben, wie sie sind
    const h = S.houses[i]; for (const f in h.up) if (!h.up[f].gate) delete h.up[f];
    if (!h.gate) { if (Object.keys(h.up ?? {}).length) S.houses[i] = { open: [], dead: [], day: h.day, up: h.up }; else delete S.houses[i]; }
  }
  S.seaT = 6; S.krakenT = 14; S.knock = 12;
  S.boat.fuel = Math.max(40, S.boat.fuel); S.boat.hp = Math.max(maxHull(S) * 0.4, S.boat.hp); // nie mit leerem Tank oder sinkendem Boot in den Tag
  S.before = { ...S.stats }; S.news = [];
  fillSpots(S);
}

export const atDoor = S => nearDoor(S) !== -1;
// Wohin der weiße Pfeil zeigt: erst die Funk-Geschichte, dann die Aufträge aus dem Kaufhaus
export const goal = S => S.story.step !== 'fertig' ? storyGoal(S) : S.in || S.salv ? null : townGoal(S);
// Tür oder Treppe, die man gerade benutzen kann
export const way = S => threat(S, 70) ? '' : atStairs(S) ? 'up' : atExit(S) ? (S.in.f ? 'down' : 'out') : '';

// Raus aus dem Haus. Ist es geschafft, stürzt es ein, versinkt oder wächst zu
function outside(S, ev) {
  leave(S, ev); const e = ev.at(-1); if (e?.k !== 'collapse' || !e.gone) return;
  useMap(S); const b = buildings[e.i], type = pick(['container', 'container', 'auto', 'tonne']); S.spots.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, rot: rnd() * 6, type, loot: [...loot(type), 'holz'] }); // Treibgut steigt auf
}
// Tasten
export function action(S, ev) {
  if (S.mode !== 'play' || S.look) return;
  if (S.in) { if (!threat(S, 80) && meet(S, ev)) return; if (safe(S) && !way(S)) return; if (way(S)) { if (way(S) === 'up') climb(S, 1, ev); else if (S.in.f) climb(S, -1, ev); else outside(S, ev); } else attack(S, isNight(S), ev); return; }
  if (S.salv) {
    const v = S.salv;
    if (v.lock > 0) return;
    if (Math.abs(wrap(v.ang - v.zone)) < v.half) {
      v.p += 0.3; v.zone = wrap(v.ang + 1.8 + rnd() * 2.4); v.good = 0.35;
      ev.push({ k: 'good' });
    } else {
      v.p = Math.max(0, v.p - 0.08); v.lock = 0.55;
      ev.push({ k: 'miss' });
      if (isNight(S)) S.seaT -= 4; // Lärm lockt an
    }
    return;
  }
  const i = nearSpot(S);
  if (i >= 0 && S.cargo.length < maxCargo(S)) {
    S.salv = { i, p: 0, ang: -Math.PI / 2, zone: 0.6 + rnd() * 2, half: 0.42, lock: 0, good: 0 };
    ev.push({ k: 'start' });
  } else if (atDoor(S)) enter(S, nearDoor(S), ev);
}
export function inBeam(S, x, y) {
  const b = S.boat, L = lamp(S), dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  if (d > L.range || d < 8) return false;
  const a = Math.atan2(dy, dx);
  return Math.abs(wrap(a - b.a)) < L.half && ray(b.x, b.y, a, d) >= d - 2;
}

// Überfall: Piraten fahren zum Hafen, plündern das Lager und fliehen mit der Beute
// Erst werden Piraten gesichtet, zwei Tage später kommen sie. Danach ist lange Ruhe.
function planRaid(S, sight) { S.raid = { sight, day: sight + 2, at: 80 + rnd() * 100, seen: false }; }
export const pirates = S => S.raid.seen || S.bandits.length > 0;
function startRaid(S, ev) {
  const side = rnd() < 0.5 ? 0 : 1, n = Math.round(Math.min(4, 2 + Math.floor((S.day - 1) / 4)) * level(S).many), hp = (60 + S.day * 5) * level(S).life;
  planRaid(S, S.day + 3 + Math.floor(rnd() * 3)); S.raidLost = 0; S.raidBeat = false;
  for (let i = 0; i < n; i++) S.bandits.push({
    x: world.exits[side][0] + (side ? -1 : 1) * (i % 2) * 34, y: world.exits[side][1] - 60 + i * 46, a: side ? Math.PI : 0,
    vx: 0, vy: 0, hp, max: hp, mode: 'raid', loot: [], wait: 3 * GUARD[S.hafen.palisade], cool: 1 + rnd(), bash: 0, side });
  ev.push({ k: 'raid' });
}
function bandits(S, dt, ev) {
  const b = S.boat, sp = speedOf(b), size = boatSize(S), out = !S.in; // im Haus ist nur das Boot da
  const r = S.raid;
  if (!r.seen && S.day >= r.sight && S.t > 30 && S.t < DAY - 25) { r.seen = true; ev.push({ k: 'sighted' }); }
  if (r.seen && S.day >= r.day && S.t >= r.at && S.t < DAY - 25 && !S.bandits.length) startRaid(S, ev);
  if (!S.bandits.length) return;
  for (const q of S.bandits) {
    q.cool -= dt; q.bash = Math.max(0, q.bash - dt);
    if (S.t > DAY - 6) q.mode = 'flee';
    const dH = Math.hypot(q.x - HARBOR.x, q.y - HARBOR.y), dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1;
    let [ux, uy] = q.mode === 'flee' ? flowDir(toExit[q.side], q.x, q.y) : flowDir(toHarbor, q.x, q.y), v = q.mode === 'flee' ? 104 : 112;
    if (q.mode === 'raid' && dH < 85) { // am Kai: Lager plündern
      const o = Math.atan2(q.y - HARBOR.y, q.x - HARBOR.x) + 1.2; ux = Math.cos(o); uy = Math.sin(o); v = 34;
      q.wait -= dt; q.hp -= SPIKES[S.hafen.palisade] * dt; if (S.hafen.palisade > 1 && rnd() < dt * 2) ev.push({ k: 'scrape', x: q.x, y: q.y });
      if (q.wait <= 0) {
        q.wait = 3.2 * GUARD[S.hafen.palisade];
        const have = Object.keys(ITEMS).filter(k => S.store[k] > (k === 'kanister' ? 2 : 0)); // zwei Kanister bleiben immer übrig
        if (have.length) { const k = pick(have); S.store[k]--; q.loot.push(k); ev.push({ k: 'steal', x: q.x, y: q.y, item: k }); }
        if (q.loot.length >= 2 || !have.length) q.mode = 'flee';
      }
    }
    for (const o of S.bandits) if (o !== q) { const l = Math.hypot(q.x - o.x, q.y - o.y); if (l > 0 && l < 46) { ux += (q.x - o.x) / l; uy += (q.y - o.y) / l; } }
    q.a += clamp(wrap(Math.atan2(uy, ux) - q.a), -3 * dt, 3 * dt);
    const k = 1 - Math.exp(-2.4 * dt);
    q.vx += (Math.cos(q.a) * v - q.vx) * k; q.vy += (Math.sin(q.a) * v - q.vy) * k;
    q.x += q.vx * dt; q.y += q.vy * dt; pushOut(q, 16);
    if (out && d < 215 && q.cool <= 0 && ray(q.x, q.y, Math.atan2(dy, dx), d) >= d - 2) { // schießen, die Kugel ist langsam genug zum Ausweichen
      q.cool = 2.1 + rnd() * 0.8;
      const a = Math.atan2(dy, dx) + (rnd() - 0.5) * 0.16;
      S.balls.push({ x: q.x + Math.cos(a) * 18, y: q.y + Math.sin(a) * 18, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, t: 1.7 });
      ev.push({ k: 'shot', x: q.x, y: q.y });
    }
    const touch = 18 + 18 * size;
    if (d < touch) {
      const front = Math.abs(wrap(Math.atan2(-dy, -dx) - b.a)) < 0.85;
      if (front && sp > 90 && !q.bash) { // rammen
        q.hp -= RAM[S.up.ramme]; q.bash = 0.8; harm(S, ev, 4, 'bandit');
        q.vx -= (dx / d) * 150; q.vy -= (dy / d) * 150; b.vx *= 0.45; b.vy *= 0.45;
        ev.push({ k: 'ram', x: q.x, y: q.y });
      }
      q.x -= (dx / d) * (touch - d); q.y -= (dy / d) * (touch - d); pushOut(q, 16);
    }
  }
  S.bandits = S.bandits.filter(q => {
    if (q.hp <= 0) {
      S.stats.sunk++; S.raidBeat = true;
      S.spots.push({ x: q.x, y: q.y, rot: rnd() * 6, type: 'beute', loot: [...q.loot, pick(['schrott', 'holz']), pick(['kanister', 'technik'])] });
      ev.push({ k: 'sunk', x: q.x, y: q.y }); return false;
    }
    if (q.mode === 'flee' && Math.hypot(q.x - world.exits[q.side][0], q.y - world.exits[q.side][1]) < 60) {
      S.raidLost += q.loot.length;
      if (q.hp < (q.max ?? 60 + S.day * 5)) S.raidBeat = true;
      return false;
    }
    return true;
  });
  if (!S.bandits.length) ev.push({ k: 'raidend', lost: S.raidLost, beat: S.raidBeat });
}
function balls(S, dt, ev) {
  const b = S.boat, r = 15 * boatSize(S);
  S.balls = S.balls.filter(q => {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt;
    if (Math.hypot(q.x - b.x, q.y - b.y) < r) { harm(S, ev, 5, 'bandit'); ev.push({ k: 'hit', x: q.x, y: q.y }); return false; }
    return q.t > 0 && !inSolid(q.x, q.y);
  });
}
// Harpune und Wachturm nehmen sich den nächsten Feind in Sicht
function shootNearest(S, x, y, gun, list, ev, from) {
  let best = null, bd = gun.range;
  for (const q of [...S.bandits, ...S.sea, ...(S.kraken?.t > krakenOf(S.kraken).warn ? [S.kraken] : [])]) {
    const d = Math.hypot(q.x - x, q.y - y);
    if (d < bd && ray(x, y, Math.atan2(q.y - y, q.x - x), d, list) >= d - 2) { best = q; bd = d; }
  }
  if (!best) return false;
  best.hp -= gun.dmg;
  if (from === 'hand' && (best.mode === 'aim' || best.mode === 'charge')) { best.mode = 'flee'; best.t = 2.6; ev.push({ k: 'hiss', x: best.x, y: best.y }); }
  ev.push({ k: 'bolt', x, y, x2: best.x, y2: best.y, from });
  return Math.atan2(best.y - y, best.x - x);
}

// Handharpune: hat jedes Boot von Anfang an, bis eine bessere von allein schießt
export const handGun = S => !S.in && S.up.harpune === 0;
export const reload = S => clamp(1 - S.gun / GUN[0].wait, 0, 1);
export const inRange = S => [...S.bandits, ...S.sea, ...(S.kraken?.t > krakenOf(S.kraken).warn ? [S.kraken] : [])].some(q => Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < GUN[0].range);
export function harpoon(S, ev) {
  if (S.mode !== 'play' || S.look || !handGun(S) || S.gun > 0) return false;
  const a = shootNearest(S, S.boat.x, S.boat.y, GUN[0], undefined, ev, 'hand');
  if (a === false) return false;
  S.gun = GUN[0].wait; S.boat.aim = a; return true;
}

// inp: { x, y } Lenkrichtung mit Länge 0..1
export function step(S, inp, dt, ev) {
  if (S.mode !== 'play' || S.look) return; // solange man Beute ansieht, steht alles still
  const b = S.boat, wasNight = isNight(S);
  S.t += dt; stepStory(S, ev);
  const past = t => S.t >= t && S.t - dt < t;
  if (past(EVENING)) ev.push({ k: 'evening' });
  if (past(DAWNING)) ev.push({ k: 'dawning' });
  if (!wasNight && isNight(S)) { addNightCrates(S); ev.push({ k: 'night', inside: !!S.in }); }
  if (S.t >= CYCLE) { S.t = CYCLE; morning(S, ev); return; }
  if (isNight(S) && S.gen > 0) { S.gen = Math.max(0, S.gen - dt); if (!S.gen) ev.push({ k: 'genout' }); }
  bandits(S, dt, ev);
  balls(S, dt, ev);
  S.gun -= dt; S.tower -= dt;
  const g1 = GUN[S.up.harpune], big = armed(S), g2 = TURRET[S.hafen.turm > 2 && !big ? 1 : S.hafen.turm];
  if (g2 && S.tower <= 0) { const a = shootNearest(S, siteOf(S, 'turm').x, siteOf(S, 'turm').y, big ? { ...g2, dmg: g2.dmg * PUNCH[S.hafen.presse] } : g2, buildings, ev, big ? 'kanone' : S.hafen.turm === 2 ? 'speer' : 'pfeil'); S.tower = a === false ? 0.15 : g2.wait; if (big && a !== false) { S.mag--; if (!S.mag) ev.push({ k: 'dryTower' }); } if (a !== false) S.towerAim = a; }

  if (S.in) {
    S.sea = []; S.globs = []; S.kraken = null; // ein vertäutes, dunkles Boot lässt das Meer in Ruhe
    if (S.hafen.garten > 2 && !threat(S, 200)) S.life = Math.min(maxLife(S), S.life + dt * 1.2); // Proviant aus dem Obstgarten
    stepHouse(S, inp, dt, ev, { night: isNight(S), room: maxPack(S), items: ITEMS });
    if (S.life <= 0) { S.life = 0; S.mode = 'dead'; ev.push({ k: 'dead', x: S.in.x, y: S.in.y }); }
    return;
  }
  if (!handGun(S) && S.gun <= 0) { const a = shootNearest(S, b.x, b.y, g1, undefined, ev, 'boot'); S.gun = a === false ? 0.15 : g1.wait; if (a !== false) b.aim = a; }
  turrets(S, dt, ev); stow(S, ev);
  const wild = deepAt(b.x) || S.sea.length || S.globs.length || S.kraken, grip = isNight(S) || wild ? stepSea(S, dt, ev, {
    harm: (n, why) => harm(S, ev, n, why), beam: (x, y) => inBeam(S, x, y), burn: lamp(S).burn, zone: zoneR(S),
    safe: (x, y) => inZone(S, x, y) || calmAt(x, y), night: isNight(S), left: CYCLE - S.t, ram: S.up.ramme ? RAM[S.up.ramme] : 0, size: boatSize(S) }) : 1;
  if (S.slime > 0) S.slime = Math.max(0, S.slime - dt);
  sail(S, inp, dt, ev, grip);
  if (S.salv) salvage(S, dt, ev);
  unloading(S, inp, dt, ev);
  if (b.hp <= 0) { b.hp = 0; S.mode = 'dead'; S.salv = null; ev.push({ k: 'dead', x: b.x, y: b.y }); }
}

function sail(S, inp, dt, ev, grip) {
  const b = S.boat, mag = Math.min(1, Math.hypot(inp.x, inp.y));
  if (mag > 0.15) {
    if (S.salv) S.salv = null;
    b.a = wrap(b.a + clamp(wrap(Math.atan2(inp.y, inp.x) - b.a), -3.4 * dt, 3.4 * dt));
    const dry = b.fuel <= 0, top = maxSpeed(S) * (dry ? 0.35 : 1) * grip * (S.slime > 0 ? 0.55 : 1), k = 1 - Math.exp(-2.1 * dt);
    b.vx += (Math.cos(b.a) * top * mag - b.vx) * k;
    b.vy += (Math.sin(b.a) * top * mag - b.vy) * k;
    if (!dry) { b.fuel = Math.max(0, b.fuel - mag * 0.52 * THRIFT[S.up.tank] * dt); if (!b.fuel) ev.push({ k: 'dry' }); }
  } else {
    const k = Math.exp(-2.4 * dt); b.vx *= k; b.vy *= k;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.hurt = Math.max(0, b.hurt - dt);
  const n = pushOut(b, 15 + 2 * boatSize(S));
  if (!n) return;
  const into = -(b.vx * n[0] + b.vy * n[1]);
  if (into <= 0) return;
  b.vx += n[0] * into * 1.25; b.vy += n[1] * into * 1.25;
  if (into > 85 && b.hurt <= 0 && !inZone(S, b.x, b.y)) { harm(S, ev, 5, 'wand'); b.hurt = 0.8; ev.push({ k: 'bump', x: b.x, y: b.y }); }
}

// Bergen läuft von allein, gutes Timing beschleunigt
function salvage(S, dt, ev) {
  const b = S.boat, v = S.salv, s = S.spots[v.i];
  b.vx *= 0.9; b.vy *= 0.9;
  v.ang = wrap(v.ang + 4.1 * dt); v.lock = Math.max(0, v.lock - dt); v.good = Math.max(0, v.good - dt);
  v.p += 0.15 * dt;
  if (v.p < 1) return;
  S.salv = null; S.look = { from: 'spot', id: v.i, x: s.x, y: s.y, items: group(s.loot), got: [] };
}

/* ---------- Beute ansehen: S.look hält das Spiel an, bis man genommen hat, was man will ---------- */
const bagOf = S => S.in ? [S.pack, maxPack(S)] : [S.cargo, maxCargo(S)];
export const space = S => bagOf(S)[1] - bagOf(S)[0].length;
// Was einem Teil im Weg steht, leer heißt: man kann es nehmen
export const blocked = (S, q) => q.k in ITEMS ? (space(S) > 0 ? '' : S.in ? tr('Rucksack voll') : tr('Schiff voll')) : q.k === 'verband' && S.life >= maxLife(S) ? tr('Du bist gesund') : q.k === 'tasche' && S.bags >= MAX_BAGS ? tr('Mehr Taschen kannst du nicht tragen') : q.k in ARMS && full(S, q.k) ? tr('Du trägst schon 3 Waffen') : '';
export const swappable = (S, q) => q.k in ARMS && full(S, q.k); // geht nur im Tausch
// swap: die Waffe, die man dafür liegen lässt
export function take(S, i, swap) {
  const L = S.look, q = L?.items[i]; if (q && swap && S.arms[swap] && swappable(S, q)) L.items.push(drop1(S, swap));
  if (!q || blocked(S, q)) return false;
  if (q.k in ITEMS) { const n = Math.min(q.n, space(S)); for (let k = 0; k < n; k++) { bagOf(S)[0].push(q.k); L.got.push(q.k); } S.stats.found += n; q.n -= n; }
  else {
    if (q.k === 'verband') { S.life = Math.min(maxLife(S), S.life + 35); q.n--; }
    else if (q.k === 'munition') { S.ammo += q.n; q.n = 0; }
    else if (q.k === 'muenzen') { S.money += q.n; q.n = 0; }
    else if (KEEPSAKES.includes(q.k)) { L.kept = 1; q.n = 0; }
    else if (q.k === 'tasche') { S.bags++; S.news.push(q.k); q.n = 0; }
    else { S.arms[q.k] = 1; S.tier[q.k] = q.tier | 0; S.weapon = q.k; if (!q.used) { S.ammo += ARMS[q.k].with ?? 0; S.news.push(q.k + (q.tier ? '+' + q.tier : '')); } q.n = 0; }
  }
  L.items = L.items.filter(q => q.n > 0); return true;
}
export function takeAll(S) { let any = false; for (let i = S.look.items.length - 1; i >= 0; i--) while (take(S, i)) { any = true; if (!S.look.items[i]) break; } return any; }
// Fenster zu. Material bleibt in der Kiste, alles andere landet neben dir auf dem Boden
export function closeLook(S, ev) {
  const L = S.look; if (!L) return; S.look = null;
  if (L.kept || L.items.some(q => KEEPSAKES.includes(q.k))) { L.items = L.items.filter(q => !KEEPSAKES.includes(q.k)); found(S, ev); }
  if (L.from === 'spot') { const s = S.spots[L.id]; if (s) s.loot = L.items.flatMap(q => Array(q.n).fill(q.k)); }
  else if (S.in) {
    const done = floorOf(S), keep = L.from === 'box' ? L.items.filter(q => q.k in ITEMS) : [];
    for (const q of L.items) if (!keep.includes(q)) (done.drops ??= []).push({ x: S.in.x, y: S.in.y, ...q, t: 99, hold: 1, left: 1 });
    if (L.from === 'box') { S.in.skip = L.id; done.rest ??= {}; if (keep.length) done.rest[L.id] = keep; else { delete done.rest[L.id]; done.open.push(L.id); } }
  }
  if (L.got.length) ev.push({ k: 'loot', x: L.x, y: L.y, got: L.got });
}
// Waffe im Haus auf den Boden legen
export function layDown(S, k) {
  if (!S.in || !S.arms[k]) return false; (floorOf(S).drops ??= []).push({ ...drop1(S, k), x: S.in.x, y: S.in.y, t: 99, hold: 1, left: 1 }); return true;
}
function harm(S, ev, n, why) { S.boat.hp -= n; S.why = why; S.hit = 0.25; }
