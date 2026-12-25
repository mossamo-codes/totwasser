// Spielregeln ohne Anzeige. Der ganze Spielstand S ist reines JSON und lässt sich jederzeit speichern.
import { MALL, ISLE, haven, deepAt, calmAt, world, build, BIG, HUGE, HARBOR, buildings, spots, inSolid, pushOut, ray, W, H } from './world.js';
import { waiting, newTown, townGoal, found, reached, KEEPSAKES } from './quests.js';
export * as Q from './quests.js';
import { aimed, bossOn, nearVault, isBoss, near, meet, safe, residents, nearDoor, planOf, floorOf, cleaned, overgrown, dormant, shutDoor, worth, REGROW, chestFree, atStairs, climb, infected, enter, leave, atExit, threat, attack, stepHouse, through, maxLife, reload as reloadGun, group, bagHere } from './house.js';
export { bagHere };
import { PROS, needsPro, callPros, arrivePros, guestAt, bearing, bearingTo } from './crew.js';
import { tr, comma } from './lang.js';
import { LEVELS, level } from './level.js';
import { newSky, fogAt, rainAt, sunAt, foggy } from './weather.js';
import { explore, startMap, known } from './known.js';
export { fogAt, rainAt, sunAt, foggy, known };
import { CALM, SOFT, stepSea, krakenOf, spawn } from './sea.js';
import { start as startSalvage, tap, stepSalvage, open as openWreck, findOf, wrecks, wrecksOf, FINDS, warmth } from './berg.js';
export { findOf, wrecks, wrecksOf, FINDS, warmth };
import { BUILD, PRICE, CAP, MEND, PRESS, TANK, PURSE, CREW, MAG, CLIP, MEN, SAVE, stageName, HALL, HOLD, RAFT, STORY, CLEAR, settle, rafts, raftState, ruinsOn, room, sites, siteOf, taken, assign, upgradeOld } from './harbour.js';
import { BOATS, BOAT_COST, SLOTS, TURRETS, TURRET_COST, PUNCH, SPARE, stage, slots, slotAt, PAINTS } from './ship.js';
import { STEPS, newStory, oldStory, stepStory, fixRadio, calling, heard, goal as storyGoal, parts, radioOn, NEED } from './story.js';
import { STACK, filled, fits, piles } from './stack.js';
import { KITS, KIT, drawSpare, putAway, rackSpares, ARMS, FISTS, MAX_ARMS, SHARP, TIERS, MAX_BAGS, carried, full, drop1, stash, fetchArm, scrapOf, scrapArm, nextWeapon, equipped, tierOf, damage, BREATH, tire, clipMax, uses, loaded, loadTime, setLevel, betterOffer, isGear, SETBONUS } from './arms.js';
import { SETS, SLOTS4, PARTS, MADE, isPart, keyOf, partTier, piece, partStats, stats, setLevel as fullSet, migrateArmor } from './armor.js';
import { stepPirates, plunder, rest, raiding, raiders, hunted, pirates, chapter, newRaid } from './pirates.js';
export { PROS, needsPro, guestAt, bearing, bearingTo, PAINTS, BREATH, tire, clipMax, uses, loaded, loadTime, setLevel, betterOffer, reloadGun };
import { moor, stepMoor, landing, lying, tiedTo } from './moor.js';
export { landing, lying, tied } from './moor.js';
export { KITS, KIT, STACK, filled, piles, drawSpare, aimed, bossOn, nearVault, isBoss, BUILD, HOLD, SAVE, MAG, MEN, CLIP, stageName, MALL, ISLE, haven, near, safe, residents, BOATS, SLOTS, TURRETS, PUNCH, SPARE, stage, slots, heard, parts, radioOn, NEED, STEPS, rafts, room, sites, siteOf, taken, RAFT, STORY, CLEAR, LEVELS, level, nearDoor, planOf, floorOf, cleaned, overgrown, dormant, shutDoor, worth, REGROW, chestFree, atStairs, TIERS, tierOf, damage, infected, atExit, threat, maxLife, ARMS, FISTS, MAX_ARMS, carried, stash, fetchArm, scrapOf, scrapArm, nextWeapon, equipped };

export const DAY = 300, NIGHT = 165, CYCLE = DAY + NIGHT; // Sekunden
export const EVENING = DAY - 50, DAWNING = CYCLE - 28; // ab hier wird angekündigt, was kommt
export const ITEMS = { holz: 'Holz', schrott: 'Schrott', technik: 'Technik', kanister: 'Kanister' };
const SPEED = [135, 158, 182, 206], HULL = [100, 140, 180, 230], CARGO = [12, 20, 32, 45], PACK = [6, 9, 12, 16];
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
  lager: HALL, ...BUILD,
};
// Was ein Teil bringt, in Worten
export function says(set, slot, t) {
  const q = partStats(set, slot, t), l = [];
  if (q.life) l.push(tr`${q.life} Leben`); if (q.def) l.push(tr`${q.def} % Abwehr`); if (q.speed) l.push(tr`Tempo ${pm(q.speed)} %`); if (q.tire) l.push(tr`Schläge kosten ${pm(q.tire)} % Ausdauer`); if (q.load) l.push(tr`Nachladen ${pm(q.load)} % Zeit`); if (q.loud) l.push(tr`Lärm +${Math.round(q.loud / 10)}`);
  return l.join(', ').replaceAll(' %', '\u00a0%');
}
const pm = f => (f < 1 ? '−' : '+') + Math.abs(Math.round((f - 1) * 100)), made = slot => l => says('mittel', slot, Math.min(MADE - 1, l));
export const GEAR = {
  helm: { name: PARTS['m-helm'].name, part: 1, info: made('helm'), cost: [c(2, 5), c(3, 10, 3), c(5, 15, 7), c(7, 21, 11)] },
  axt: { name: 'Klingen', info: l => tr('Nahkampf ') + to(SHARP, '%', x => Math.round(x * 100))(l), cost: [c(3, 6), c(5, 11, 3), c(7, 18, 7)] },
  rucksack: { name: 'Rucksack', info: l => tr('Mehr dabei, ') + to(PACK, 'Plätze')(l), cost: [c(3, 2), c(6, 5, 1), c(9, 9, 3)] },
  weste: { name: PARTS['m-weste'].name, part: 1, info: made('weste'), cost: [c(3, 5, 1), c(6, 9, 5), c(10, 13, 8), c(13, 20, 14)] },
  handschuhe: { name: PARTS['m-handschuhe'].name, part: 1, info: made('handschuhe'), cost: [c(3, 3), c(5, 8, 2), c(7, 13, 5), c(8, 18, 8)] },
  schuhe: { name: PARTS['m-schuhe'].name, part: 1, info: made('schuhe'), cost: [c(5, 2), c(8, 7, 2), c(11, 12, 5), c(15, 16, 8)] },
  griff: { name: 'Griffband', kit: 1, info: l => tr`Schläge kosten ${[10, 20, 30][Math.min(2, l)]} % weniger Ausdauer`, cost: [c(5, 3), c(8, 7, 3), c(11, 12, 7)] },
  magazin: { name: 'Magazine', kit: 1, info: l => tr`${[25, 50, 80][Math.min(2, l)]} % mehr Schuss im Magazin, Nachladen geht schneller`, cost: [c(0, 8, 2), c(0, 14, 5), c(0, 21, 10)] },
};
export const maxHull = S => HULL[S.up.rumpf] + S.up.laderaum * 20, maxCargo = S => CARGO[S.up.laderaum], maxPack = S => PACK[S.gear.rucksack] + S.bags * 2, maxSpeed = S => SPEED[S.up.motor];
// Belegte Plätze: Gleiche Teile stapeln sich, jede zusätzliche Waffe braucht im Rucksack einen eigenen Platz
export const cargoUsed = S => filled(S.cargo), packUsed = S => filled(S.pack) + S.spare.length;
export const cargoFits = (S, k) => fits(S.cargo, maxCargo(S), k), packFits = (S, k) => fits(S.pack, maxPack(S) - S.spare.length, k);
export const boatSize = S => 1 + S.up.laderaum * 0.13;
export const genSec = S => LIGHT_SEC[S.hafen.licht], lightR = S => LIGHT_R[S.hafen.licht];
// Schutzzone rund um den Hafen: hier greift nie ein Monster an. Brennt das Hafenlicht, reicht sie weiter
export const zoneR = S => genOn(S) ? lightR(S) : SAFE_R;
export const lamp = S => ({ range: RANGE[S.up.licht], half: WIDTH[S.up.licht], burn: BURN[S.up.licht] });
export const isNight = S => S.t >= DAY;
export const eerie = S => isNight(S) || foggy(S); // im Nebel gilt am Tag, was sonst nur nachts gilt
export const mapless = S => !!level(S).over;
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
  if (type === 'auto') return ['schrott', ...(rnd() < 0.75 ? ['schrott'] : []), ...(rnd() < 0.3 ? ['holz'] : []), ...(rnd() < 0.4 ? ['kanister'] : [])];
  if (type === 'container') return ['holz', 'holz', 'holz', ...(rnd() < 0.6 ? ['holz'] : [])];
  if (type === 'tonne') return ['kanister', ...(rnd() < 0.45 ? ['kanister'] : []), ...(rnd() < 0.35 ? ['holz'] : [])];
  return ['technik', 'technik', pick(['kanister', 'schrott', 'holz', 'holz'])]; // Leuchtkiste
}

// Die Karte ist Teil des Spielstands: vor dem Spielen muss sie aufgebaut sein
export function useMap(S) { // Karte samt Pontons und versunkenen Häusern
  build(S.map, S.wide); settle(S);
}
// Die Karte wächst: neues Meer im Osten, alles andere bleibt liegen, wo es ist
export function grow(S) {
  S.wide = 1; useMap(S); S.spots = S.spots.filter(s => s.x < world.city); S.spots.push(...spots.filter(s => s.x > world.city).map(s => ({ ...s, loot: loot(s.type) })));
}
export function newGame(lv = 'mittel', map = HUGE + 1 + Math.floor(rnd() * 1e6)) {
  useMap({ map });
  const S = {
    v: 1, time: 0, map, level: lv, day: 1, t: 0, mode: 'play', up: { laderaum: 0, motor: 0, rumpf: 0, licht: 0, harpune: 0, tank: 0, ramme: 0 }, decay: {}, shut: {}, hafen: { lager: 1, licht: 0, turm: 0, trupp: 0, kran: 0, werkstatt: 0 }, decks: [], gone: {}, place: {}, extra: 0, globs: [], slime: 0,
    store: { holz: 0, schrott: 0, technik: 0, kanister: 1 }, gen: 0,
    boat: { x: HARBOR.x, y: HARBOR.y - 30, a: -Math.PI / 2, vx: 0, vy: 0, hp: 100, fuel: 100, hurt: 0 },
    cargo: [], pack: [], salv: null, spots: [], hit: 0,
    gear: { axt: 0, rucksack: 0, weste: 0, helm: 0, handschuhe: 0, schuhe: 0, griff: 0, magazin: 0 }, fund: { leicht: {}, schwer: {} }, worn: { helm: 'mittel', weste: 'mittel', handschuhe: 'mittel', schuhe: 'mittel' }, breath: BREATH, clip: {}, arms: { brechstange: 1 }, rack: [], spare: [], kits: 0, rare: {}, tier: {}, look: null, weapon: 'brechstange', ammo: 0, bags: 0, dry: 0, luck: 2, news: [], life: 100, in: null, houses: {}, clean: {}, over: {}, sea: [], seaT: 6, kraken: null, krakenT: 14,
    stats: { found: 0, kills: 0, sunk: 0, monsters: 0, houses: 0, sharks: 0, deep: 0 },
    guns: [], gunCool: [], gunAim: [], bandits: [], balls: [], raid: newRaid(), patrol: null, pace: 2, raidLost: 0, gun: 0, tower: 0,
  };
  S.money = 0; S.aboard = 0; S.town = newTown();
  S.before = { ...S.stats }; S.story = newStory(); S.tut = {}; upgradeOld(S); newSky(S, DAY, NIGHT); startMap(S);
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
    S.pace = 2; S.t = S.t < 150 ? S.t / 150 * DAY : DAY + (S.t - 150) / 110 * NIGHT; S.gen *= NIGHT / 110;
  }
  if (!S.arms) { S.arms = { brechstange: 1, axt: 1 }; S.weapon = 'axt'; } // bisher hatte jeder eine Axt
  S.level ??= 'mittel'; S.ammo ??= 0; S.bags ??= 0; S.dry ??= 0; S.news ??= []; S.before ??= { ...S.stats };
  if (!S.clean) { S.clean = {}; S.luck = 2; S.houses = {}; S.in = null; } // die Häuser haben seitdem andere Grundrisse
  S.map ??= 0; delete S.flares; delete S.shots; delete S.unl; // ältere Stände spielen im ersten Viertel weiter
  if (!S.rare) { S.rare = {}; S.houses = {}; S.in = null; } // seit es kleine und große Häuser gibt, sind die Grundrisse anders
  S.kits ??= 0; S.pack ??= []; for (const k in GEAR) S.gear[k] ??= 0; S.breath ??= BREATH; S.clip ??= {};
  S.tier ??= Object.fromEntries(Object.keys(S.rare).map(k => [k, 2])); S.look ??= null;
  if (!S.rack) S.in = null; // Stände aus den ersten Fassungen: Die Häuser sind heute anders geschnitten, also steht man wieder vor der Tür
  if (!S.rack) { // früher trug man alle fünf Waffen: die drei stärksten bleiben am Mann, der Rest liegt im Schrank
    S.rack = []; const l = carried(S).filter(k => k !== S.weapon).sort((a, b) => damage(a, tierOf(S, a)) - damage(b, tierOf(S, b))); while (carried(S).length > MAX_ARMS) stash(S, l.shift());
  } // früher gab es nur Weiß und Blau
  S.spare ??= []; S.keep ??= 0; S.up.tank ??= 0; S.up.ramme ??= 0; S.globs ??= []; S.slime ??= 0; upgradeOld(S);
  S.story ??= oldStory(); S.tut ??= { off: 1 }; S.stats.houses ??= 0; S.before.houses ??= S.stats.houses;
  S.money ??= 0; S.aboard ??= 0; if (!S.town) { S.town = newTown(); const at = S.spots; useMap(S); S.spots = at.filter(s => !inSolid(s.x, s.y, 14)); if (inSolid(S.boat.x, S.boat.y)) Object.assign(S.boat, { x: HARBOR.x, y: HARBOR.y - 30, vx: 0, vy: 0 }); S.salv = null; } // bis Alpha 3 stand dort noch kein Kaufhaus
  S.time ??= (S.day - 1) * CYCLE + S.t; // vor Alpha 5.5 lief keine Uhr mit, deshalb geschätzt aus den gespielten Tagen
  S.stats.sharks ??= 0; S.stats.deep ??= 0; if (!S.wide && reached(S, 'glocke')) { S.salv = null; grow(S); } // bis Alpha 4.0 endete die Karte am Stadtrand
  if (S.up.farbe && !S.lack) S.store.schrott += 8 * PAINT_COST.schrott; S.lack = 1; // in der ersten 5.0 kostete schon das Ansehen einer Farbe Schrott
  if (S.kraken && !S.kraken.hp) S.kraken = null;
  if (S.hafen.lager === undefined) { const n = stored(S); S.hafen.lager = n > HOLD[2] ? 3 : n > HOLD[1] ? 2 : 1; } // früher war das Lager unbegrenzt
  S.decay ??= {}; S.shut ??= {}; if (!S.sky) { S.fog = { day: Math.max(4, S.day + 1) }; newSky(S, DAY, NIGHT); }
  if (!S.known) { useMap(S); startMap(S); }
  delete S.raidAt; migrateArmor(S); if (!S.raid || S.patrol === undefined) { S.patrol = null; S.raid = newRaid(); S.bandits = []; S.balls = []; } // bis zur ersten 5.0 gab es schon in Kapitel 1 Überfälle
  return S;
}
function fillSpots(S) {
  const lost = (S.spots ?? []).filter(s => (s.lost >= S.day - 1 || s.type === 'beutel' || (findOf(s).big && !s.opened)) && s.loot.length); // was nachts über Bord ging, treibt noch einen Tag
  S.spots = spots.filter(s => !inSolid(s.x, s.y, 20)).map(s => ({ x: s.x, y: s.y, rot: s.rot, type: s.type, loot: loot(s.type) })); S.spots.push(...lost);
}
function addNightCrates(S) {
  const free = spots.filter(s => !inSolid(s.x, s.y, 20) && Math.hypot(s.x - HARBOR.x, s.y - HARBOR.y) > 500).sort(() => rnd() - 0.5).slice(0, (S.map < BIG ? 6 : S.map < HUGE ? 10 : 13) + (S.wide ? 6 : 0));
  for (const s of free) {
    const a = rnd() * 6.28, x = s.x + Math.cos(a) * 62, y = s.y + Math.sin(a) * 62;
    if (!inSolid(x, y, 26) && x > 50 && y > 50 && x < W - 50) S.spots.push({ x, y, rot: a, type: 'leucht', loot: loot('leucht') });
  }
}

// Wie laut man gerade ist: 0 still bis 3 laut, null: niemand hört zu
export function loud(S) {
  if (!eerie(S) || S.mode !== 'play') return null;
  if (S.in) return haven(S.in.i) ? null : S.in.swing || S.in.recoil ? 3 : S.in.hush < 0.9 ? 2 : 0;
  if (inZone(S, S.boat.x, S.boat.y) || calmAt(S.boat.x, S.boat.y)) return null; return S.quiet > CALM ? 0 : S.salv ? 2 : speedOf(S.boat) < SOFT ? 1 : speedOf(S.boat) < 130 ? 2 : 3;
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
export const letGo = S => { S.salv = null; };
export const canSalvage = S => { const i = nearSpot(S); return i >= 0 && (cargoUsed(S) < maxCargo(S) || S.spots[i].loot.some(q => typeof q !== 'string' || cargoFits(S, q) > 0)); };
export const atDock = S => Math.hypot(S.boat.x - HARBOR.x, S.boat.y - HARBOR.y) < HARBOR.dockR;
export const inZone = (S, x, y) => Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY) < zoneR(S);

// Hafen
export const canPay = (S, c) => Object.entries(c).every(([k, n]) => S.store[k] >= n);
// Das Lager an Land fasst je Stufe nur eine bestimmte Menge, alles zusammengezählt
export const stored = S => Object.values(S.store).reduce((a, b) => a + b, 0), hold = S => HOLD[S.hafen.lager ?? 1], shelf = S => Math.max(0, hold(S) - stored(S));
export function put(S, k, n = 1) { const m = Math.min(n, shelf(S)); S.store[k] += m; return m; }
export function dump(S, k, n = 5) { const m = Math.min(n, S.store[k]); S.store[k] -= m; return m; }
export function scrapRack(S, i) { const q = S.rack[i], n = q ? Object.values(scrapOf(q)).reduce((a, b) => a + b, 0) : 0; return q && n <= shelf(S) ? scrapArm(S, i) : null; }
const pay = (S, c) => { for (const k in c) S.store[k] -= c[k]; };
export const load = S => S.cargo.length + S.pack.length;
// Ausladen läuft Teil für Teil, solange das Boot am Kai liegt. menu: danach den Hafen öffnen
export function startUnload(S, menu) {
  S.boat.vx = S.boat.vy = 0; S.life = maxLife(S); S.keep = 0;
  S.unl ??= { n: Math.min(load(S), shelf(S)), t: -0.25, got: {}, menu: false }; S.unl.menu ||= menu;
}
// Lagerverwaltung: von Hand zwischen Lager und Boot umladen. S.keep: Das ist mit Absicht an Bord und wird nicht gleich wieder ausgeladen
export function toBoat(S, k, n = STACK) { const m = Math.min(n, S.store[k], cargoFits(S, k)); for (let i = 0; i < m; i++) S.cargo.push(k); S.store[k] -= m; if (m) S.keep = 1; return m; }
export function toStore(S, k, n = STACK) {
  const m = Math.min(n, [...S.cargo, ...S.pack].filter(q => q === k).length, shelf(S)); for (let i = 0; i < m; i++) { const l = S.cargo.includes(k) ? S.cargo : S.pack; l.splice(l.lastIndexOf(k), 1); }
  S.store[k] += m; if (!load(S)) S.keep = 0; return m;
}
// Wird es eng, kommt zuerst an Land, wovon am wenigsten da ist
function next(S) {
  const l = S.cargo.length ? S.cargo : S.pack; if (load(S) <= shelf(S)) return l.pop();
  let at = 0; l.forEach((k, i) => { if (S.store[k] < S.store[l[at]]) at = i; }); return l.splice(at, 1)[0];
}
function unloading(S, inp, dt, ev) {
  if (S.keep) { if (!load(S) || Math.hypot(S.boat.x - HARBOR.x, S.boat.y - HARBOR.y) > 260) S.keep = 0; else if (!S.unl) return; }
  if (S.moor) { S.unl = null; return; }
  if (S.salv || !load(S) || !atDock(S) || Math.hypot(inp.x, inp.y) > 0.15) { S.unl = null; return; } // Wegfahren bricht ab
  if (!S.unl && (speedOf(S.boat) > 40 || !shelf(S))) return;
  if (!S.unl && !canSalvage(S) && lying(S)?.i !== 'hafen') { moor(S, 'hafen', false); return; } // erst an den Steg, dann ausladen
  if (!S.unl) startUnload(S, false);
  const u = S.unl, per = clamp(2.4 / u.n, 0.02, 0.3), some = Math.ceil(u.n / 24); u.t += dt;
  while (u.t >= per && load(S) && shelf(S)) { u.t -= per; const k = next(S); S.store[k]++; u.got[k] = (u.got[k] || 0) + 1; const n = Object.values(u.got).reduce((a, b) => a + b, 0); if (n % some === 0) ev.push({ k: 'stow', item: k, n }); }
  if (!load(S) || !shelf(S)) { S.unl = null; ev.push({ k: 'unloaded', got: u.got, n: u.n, menu: u.menu, left: load(S) }); }
}
// Zurück am Boot wandert der Rucksack in den Laderaum, so weit Platz ist
function stow(S, ev) {
  if (!S.pack.length) return; let n = 0; S.pack = S.pack.filter(k => { if (!cargoFits(S, k)) return true; S.cargo.push(k); n++; return false; });
  if (n && !atDock(S)) ev.push({ k: 'aboard', n, rest: S.pack.length });
}
// Wegwerfen: aus dem Rucksack immer, aus dem Laderaum nur an Bord
export function toss(S, from, k) {
  const list = S[from], i = list.lastIndexOf(k); if (i < 0 || (from === 'cargo' && S.in)) return false;
  list.splice(i, 1); return true;
}
// Was der nächste Ausbau kostet und was ihm noch fehlt. Ohne Werkstatt gibt es nur die Grundausstattung, und die ist teuer
const tight = (S, cost) => Object.values(cost).reduce((a, b) => a + b, 0) > hold(S) ? tr('Dafür ist dein Lager zu klein') : ''; // so viel passt gar nicht hinein
const FIRST = { licht: 1, kran: 1, werkstatt: 1 }; // mehr gibt der Hafen am Anfang nicht her
export function offer(S, tab, k) {
  const [list, lv] = { up: [UPGRADES, S.up], gup: [GEAR, S.gear], hup: [HARBOR_UPGRADES, S.hafen] }[tab], l = lv[k], shop = S.hafen.werkstatt;
  let cost = list[k].cost[l]; if (!cost) return { cost: null, why: '' };
  if (tab === 'gup') { const r = S.hafen.ruest, max = list[k].part ? (r ? r + 1 : k === 'weste' ? 1 : 0) : r + (list[k].kit ? 0 : 1); return { cost: Object.fromEntries(Object.entries(cost).map(([m, n]) => [m, Math.ceil(n * PRICE[r] - 0.001)])), why: l < max ? '' : r ? tr('Braucht Rüstkammer Stufe ') + (r + 1) : tr('Braucht eine Rüstkammer') }; }
  if (tab === 'hup') return { cost, why: !shop && !(k in FIRST) ? tr('Braucht eine Werkstatt') : k in BUILD && !l && room(S) < 1 ? tr('Kein Bauplatz frei') : (l || k === 'ruest') && needsPro(S, k) ? tr`Braucht ${PROS[k].name}, ${tr(PROS[k].job)}` : tight(S, cost) };
  cost = Object.fromEntries(Object.entries(cost).map(([m, n]) => [m, Math.ceil(n * PRICE[shop] - 0.001)]));
  return { cost, why: (list[k].shop ?? 0) > shop ? tr('Braucht eine Werkstatt') : list[k].need?.(l) > shop ? (l ? tr('Braucht Werkstatt Stufe ') + (l + 1) : tr('Braucht eine Werkstatt')) : l >= CAP[shop] ? (shop ? tr('Braucht Werkstatt Stufe ') + (shop + 1) : tr('Braucht eine Werkstatt')) : tight(S, cost) };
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
  S.gear[k]++; if (k in S.worn && !(S.worn[k] !== 'mittel' && piece(S, k))) S.worn[k] = 'mittel'; S.life = maxLife(S);
  return true;
}
// Waffe um eine Farbe aufwerten
export function better(S, k) {
  const { cost, why } = betterOffer(S, k); if (!S.arms[k] || !cost || why !== '' || !canPay(S, cost)) return false;
  pay(S, cost); S.tier[k] = tierOf(S, k) + 1; return true;
}
// Rüstung: jeder Platz trägt genau ein Teil, mischen ist erlaubt. Wechseln geht überall und kostet nichts, der Anteil Leben bleibt
export { SETBONUS, SETS, SLOTS4, PARTS, MADE, isPart, isGear, keyOf, partTier, piece, partStats, stats, raiding, raiders, hunted, pirates, chapter, plunder };
export function wearPart(S, set, slot) {
  if (partTier(S, set, slot) < 0 || S.worn[slot] === set) return false;
  const f = S.life / maxLife(S); S.worn[slot] = set; S.life = maxLife(S) * f; return true;
}
// Ablegen: das Teil bleibt im Inventar, nur der Platz am Körper wird frei
export function strip(S, slot) {
  if (!piece(S, slot)) return false; const f = S.life / maxLife(S); S.worn[slot] = ''; S.life = maxLife(S) * f; return true;
}
export function wearSet(S, set) { let any = false; for (const k of SLOTS4) any = wearPart(S, set, k) || any; return any; }
// Ein gefundenes Teil zieht man gleich an, wenn der Platz leer ist oder dort schon dieselbe Rüstung sitzt
function gain(S, q) {
  const { set, slot } = PARTS[q.k], f = S.life / maxLife(S), bare = !piece(S, slot); S.fund[set][slot] = q.tier | 0; if (bare) S.worn[slot] = set; S.life = maxLife(S) * f; S.news.push(q.k + (q.tier ? '+' + q.tier : ''));
}
// Neuer Anstrich für das Boot, sobald es eine Werkstatt gibt
export const PAINT_COST = c(0, 2);
export function paintBoat(S, k) {
  if (!S.hafen.werkstatt || !(k in PAINTS) || (S.up.farbe ?? 'natur') === k || !canPay(S, PAINT_COST)) return false;
  pay(S, PAINT_COST); S.up.farbe = k; S.lack = 1; return true;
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
// Munition selbst herstellen: geht überall, aus einem Schrott wird mit einer besseren Munitionsfabrik mehr. land: aus dem Lager am Hafen
export const SHOTS = [5, 7, 9, 12], AMMO_COST = 2;
export const shotsPer = S => SHOTS[S.hafen.presse | 0];
export const scrapFor = (S, land) => land ? S.store.schrott : [...(S.in ? [] : S.cargo), ...S.pack].filter(k => k === 'schrott').length;
export function makeAmmo(S, land) {
  if (scrapFor(S, land) < AMMO_COST) return 0; if (land) S.store.schrott -= AMMO_COST; else for (let i = 0; i < AMMO_COST; i++) { const l = !S.in && S.cargo.includes('schrott') ? S.cargo : S.pack; l.splice(l.lastIndexOf('schrott'), 1); }
  S.ammo += shotsPer(S); return shotsPer(S);
}
// In der Schutzzone am Hafen bis zum Morgen warten
export function sleep(S, ev) {
  if (S.mode !== 'play' || !canWait(S)) return false;
  S.gen = 0; S.t = CYCLE;
  morning(S, ev);
  return true;
}
function morning(S, ev) {
  S.mode = 'dawn'; S.salv = null; S.unl = null; S.moor = null;
  if (S.in) { leave(S, ev); useMap(S); } S.sea = []; S.globs = []; S.slime = 0; S.kraken = null; S.life = Math.min(maxLife(S), S.life + 40); S.gen = 0; rest(S);
  // Der Bergungstrupp bringt vor allem das, was im Lager am knappsten ist
  S.brought = {}; S.spilled = 0;
  const bring = (k, n = 1) => { const m = put(S, k, n); if (m) S.brought[k] = (S.brought[k] || 0) + m; S.spilled += n - m; };
  for (let i = 0; i < CREW[S.hafen.trupp]; i++) {
    const k = rnd() < 0.5 ? Object.keys(ITEMS).sort((a, b) => S.store[a] - S.store[b])[0] : pick(Object.keys(ITEMS));
    bring(k);
  }
  const purse = PURSE[S.hafen.trupp]; if (purse) { S.money += purse; S.brought.muenzen = purse; }
  if (S.hafen.destille) bring('kanister', S.hafen.destille);
  if (S.hafen.presse) { S.ammo += PRESS[S.hafen.presse]; S.brought.munition = PRESS[S.hafen.presse]; if (S.hafen.presse > 1) loadTower(S, MAG); }
  if (S.hafen.destille > 2) S.boat.fuel = 100;
  if (S.hafen.garten > 1) S.life = maxLife(S);
  if (S.hafen.kran > 2) S.boat.hp = maxHull(S);
  ev.push({ k: 'dawn' });
}
export function nextDay(S) {
  S.day++; S.t = 0; S.mode = 'play'; newSky(S, DAY, NIGHT);
  for (const i in S.houses) { if (haven(i)) continue; // gesäuberte Etagen bleiben, wie sie sind
    const h = S.houses[i]; for (const f in h.up) if (!h.up[f].gate) delete h.up[f];
    if (!h.gate) { if (Object.keys(h.up ?? {}).length) S.houses[i] = { open: [], dead: [], day: h.day, up: h.up }; else delete S.houses[i]; }
  }
  S.seaT = 6; S.krakenT = 14; S.knock = 12;
  S.boat.fuel = Math.max(40, S.boat.fuel); S.boat.hp = Math.max(maxHull(S) * 0.4, S.boat.hp); // nie mit leerem Tank oder sinkendem Boot in den Tag
  S.before = { ...S.stats }; S.news = []; S.call = callPros(S, i => buildings[i].door && !haven(i) && !S.clean[i] && !S.gone[i] && !dormant(S, i), i => waiting(S, i));
  fillSpots(S); wrecks(S);
}

export const atDoor = S => nearDoor(S) !== -1;
// Wohin der weiße Pfeil zeigt: erst die Funk-Geschichte, dann die Aufträge aus dem Kaufhaus
export const goal = S => S.story.step !== 'fertig' ? storyGoal(S) : S.in || S.salv ? null : townGoal(S);

// Raus aus dem Haus. Ist es geschafft, stürzt es ein, versinkt oder wächst zu
function outside(S, ev) {
  leave(S, ev); const e = ev.at(-1); if (e?.k !== 'collapse' || !e.gone) return;
  useMap(S); const b = buildings[e.i], type = pick(['container', 'container', 'auto', 'tonne']); S.spots.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, rot: rnd() * 6, type, loot: [...loot(type), 'holz'] }); // Treibgut steigt auf
}
// Hinaus und über Treppen geht es ohne Taste, nur ins Haus hinein muss man wollen
export function pass(S, inp, ev, dt = 1) {
  if (!S.in) return;
  const w = S.look ? '' : through(S, inp, dt); if (w === 'out') outside(S, ev); else if (w) climb(S, w === 'up' ? 1 : -1, ev);
}
// Tür, in die man gerade hineinkann. Treibt etwas noch näher, will man erst das
export function entry(S) {
  if (S.in || S.salv || S.unl || S.moor || S.mode !== 'play') return -1;
  const i = tiedTo(S) ?? nearDoor(S); if (i === -1) return -1;
  const k = canSalvage(S) ? nearSpot(S) : -1, d = q => Math.hypot(q.x - S.boat.x, q.y - S.boat.y);
  return k < 0 || d(S.spots[k]) > d(buildings[i].door) ? i : -1;
}
// Anlegen: von allein an den Steg. Steht man schon vor der Tür, geht es danach gleich hinein, aus der Ferne legt man erst nur an
export function dockAt(S) {
  if (S.unl) { S.unl.menu = true; return true; } // der Hafen öffnet sich, wenn alles an Land ist
  const door = entry(S), i = door !== -1 ? door : canSalvage(S) ? null : landing(S); if (i === null) return false;
  moor(S, i, door !== -1 || i === 'hafen'); return true;
}
function landed(S, ev) {
  const { i, go } = S.moor; S.moor = null; ev.push({ k: 'moored', i, go });
  if (i === 'hafen') { S.life = maxLife(S); const n = rackSpares(S); if (n) ev.push({ k: 'racked', n }); if (load(S) && !S.keep) startUnload(S, go); } else if (go) enter(S, i, ev);
}
// Tasten
export function action(S, ev) {
  if (S.mode !== 'play' || S.look || S.moor) return;
  if (S.in) { if (!threat(S, 80) && meet(S, ev)) return; if (!safe(S)) attack(S, eerie(S), ev); return; }
  if (S.salv) {
    tap(S, ev, isNight(S)); if (S.salv?.p >= 1 && S.salv.g === 'schloss') salvage(S, { x: 0, y: 0 }, 0, ev);
    return;
  }
  const door = entry(S); if (door !== -1) { enter(S, door, ev); return; }
  const i = nearSpot(S);
  if (canSalvage(S)) {
    if (S.spots[i].opened) S.look = lookAt(S, i); else startSalvage(S, i, ev);
  }
}
export function inBeam(S, x, y) {
  const b = S.boat, L = lamp(S), dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  if (d > L.range || d < 8) return false;
  const a = Math.atan2(dy, dx);
  return Math.abs(wrap(a - b.a)) < L.half && ray(b.x, b.y, a, d) >= d - 2;
}

/* ---------- Kugeln der Piraten ---------- */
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
  S.gun = GUN[0].wait; S.boat.aim = a; S.quiet = 0; return true;
}

// inp: { x, y } Lenkrichtung mit Länge 0..1
export function step(S, inp, dt, ev) {
  if (S.mode !== 'play' || S.look) return; // solange man Beute ansieht, steht alles still
  const b = S.boat, wasNight = isNight(S);
  S.t += dt; stepStory(S, ev); if (!S.wr) { S.wr = 1; wrecks(S, true); }
  if (S.crash && S.t > 14 && !S.in && !isNight(S)) { ev.push({ k: 'crash', ...S.crash }); S.crash = null; }
  const past = t => S.t >= t && S.t - dt < t;
  if (S.fog?.day === S.day && S.fog.at !== undefined) {
    if (past(S.fog.at)) ev.push({ k: 'fog', night: isNight(S) });
    if (past(S.fog.at + S.fog.len - 6)) { ev.push({ k: 'fogend', night: isNight(S) }); if (!isNight(S) && !deepAt(b.x)) { S.kraken = null; for (const q of S.sea) { q.mode = 'flee'; q.t = 60; } } } // im Hellen verschwinden sie wieder
  }
  if (!S.in) explore(S);
  if (past(EVENING)) ev.push({ k: 'evening' });
  if (past(DAWNING)) ev.push({ k: 'dawning' });
  if (!wasNight && isNight(S)) { addNightCrates(S); ev.push({ k: 'night', inside: !!S.in }); }
  if (S.t >= CYCLE) { S.t = CYCLE; morning(S, ev); return; }
  if (isNight(S) && S.gen > 0) { S.gen = Math.max(0, S.gen - dt); if (!S.gen) ev.push({ k: 'genout' }); }
  stepPirates(S, dt, ev, { harm: n => harm(S, ev, n, 'bandit'), sp: speedOf(b), size: boatSize(S), ram: RAM[S.up.ramme], zone: zoneR(S), items: ITEMS, day: DAY });
  balls(S, dt, ev);
  S.gun -= dt; S.tower -= dt;
  const g1 = GUN[S.up.harpune], big = armed(S), g2 = TURRET[S.hafen.turm > 2 && !big ? 1 : S.hafen.turm];
  if (g2 && S.tower <= 0) { const a = shootNearest(S, siteOf(S, 'turm').x, siteOf(S, 'turm').y, big ? { ...g2, dmg: g2.dmg * PUNCH[S.hafen.presse] } : g2, buildings, ev, big ? 'kanone' : S.hafen.turm === 2 ? 'speer' : 'pfeil'); S.tower = a === false ? 0.15 : g2.wait; if (big && a !== false) { S.mag--; if (!S.mag) ev.push({ k: 'dryTower' }); } if (a !== false) S.towerAim = a; }

  if (S.in) {
    S.sea = []; S.globs = []; S.kraken = null; // ein vertäutes, dunkles Boot lässt das Meer in Ruhe
    if (S.hafen.garten > 2 && !threat(S, 200)) S.life = Math.min(maxLife(S), S.life + dt * 1.2); // Proviant aus dem Obstgarten
    stepHouse(S, inp, dt, ev, { night: eerie(S), rage: isNight(S) && foggy(S), fit: k => packFits(S, k), items: ITEMS });
    if (S.life <= 0) { S.life = 0; S.mode = 'dead'; fall(S); ev.push({ k: 'dead', x: S.in.x, y: S.in.y }); }
    else pass(S, inp, ev, dt);
    return;
  }
  const still = eerie(S) && S.quiet > CALM && !S.kraken && !S.sea.some(q => q.mode === 'aim' || q.mode === 'charge') && !S.bandits.length; // wer still liegt, schießt nicht von allein
  if (!handGun(S) && S.gun <= 0 && !still) { const a = shootNearest(S, b.x, b.y, g1, undefined, ev, 'boot'); S.gun = a === false ? 0.15 : g1.wait; if (a !== false) b.aim = a; }
  S.breath = BREATH; if (S.pals.length && atDock(S)) arrivePros(S, ev);
  if (!still) turrets(S, dt, ev); stow(S, ev);
  const wild = deepAt(b.x) || S.sea.length || S.globs.length || S.kraken, grip = eerie(S) || wild ? stepSea(S, dt, ev, {
    harm: (n, why) => harm(S, ev, n * (isNight(S) && foggy(S) ? 1.2 : 1), why), beam: (x, y) => inBeam(S, x, y), burn: lamp(S).burn, zone: zoneR(S),
    safe: (x, y) => inZone(S, x, y) || calmAt(x, y), night: eerie(S), left: (isNight(S) || !foggy(S) ? CYCLE : S.fog.at + S.fog.len) - S.t, ram: S.up.ramme ? RAM[S.up.ramme] : 0, size: boatSize(S) }) : 1;
  if (S.slime > 0) S.slime = Math.max(0, S.slime - dt);
  if (S.moor) { if (stepMoor(S, inp, dt, ev)) landed(S, ev); if (S.in) return; } else sail(S, inp, dt, ev, grip);
  if (S.salv) salvage(S, inp, dt, ev);
  unloading(S, inp, dt, ev);
  if (b.hp <= 0) { b.hp = 0; S.mode = 'dead'; S.salv = null; S.moor = null; fall(S); ev.push({ k: 'dead', x: b.x, y: b.y }); }
  pass(S, inp, ev, dt);
}

/* ---------- Sterben: auf Leicht und Mittel bleibt ein Beutel liegen, und man wacht am Hafen auf ---------- */
// Material und Münzen fallen in den Beutel, im Haus nur das aus dem Rucksack. Waffen, Munition und Ausrüstung behält man
export function fall(S) {
  S.robbed = null; if (raiding(S)) plunder(S); // stirbt man im Überfall, plündern sie das Lager und ziehen ab
  const share = level(S).bag; if (!share || S.fell) return;
  const all = [...S.pack, ...(S.in ? [] : S.cargo)], n = Math.ceil(all.length * share), coins = Math.ceil(S.money * share);
  for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; } // welche Hälfte bleibt, entscheidet der Zufall
  const loot = [...all.slice(0, n), ...(coins ? [{ k: 'muenzen', n: coins }] : [])];
  S.fell = { n: loot.length, gone: all.length - n, home: S.in ? 1 : 0 }; S.pack = []; S.money = 0; if (!S.in) S.cargo = [];
  if (!loot.length) return;
  if (S.in) (S.beutel ??= []).push({ i: S.in.i, f: S.in.f, x: S.in.x, y: S.in.y, loot }); else S.spots.push({ x: S.boat.x, y: S.boat.y, rot: 0, type: 'beutel', loot, opened: 1, seen: 1 });
}
export const softDeath = S => !!(S.fell || level(S).bag);
export function wakeUp(S) {
  fall(S); Object.assign(S, { mode: 'play', in: null, salv: null, moor: null, unl: null, look: null, sea: [], globs: [], balls: [], slime: 0, kraken: null, seaT: 8, krakenT: 20, breath: BREATH, hit: 0, fell: null, why: undefined });
  S.bandits = []; if (S.patrol?.on) S.patrol = { next: S.day + 2 }; // die Patrouille hält dich für tot
  useMap(S); Object.assign(S.boat, { x: HARBOR.x, y: HARBOR.y - 30, a: -Math.PI / 2, vx: 0, vy: 0, hurt: 0, hp: Math.max(S.boat.hp, maxHull(S) * 0.6), fuel: Math.max(40, S.boat.fuel) }); S.life = maxLife(S) * 0.6;
}
// Wo noch Beutel liegen: auf dem Wasser direkt, sonst an der Tür des Hauses
export const bags = S => [...S.spots.filter(s => s.type === 'beutel' && s.loot.length), ...(S.beutel ?? []).map(q => ({ x: buildings[q.i].door.x, y: buildings[q.i].door.y, i: q.i, f: q.f }))];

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

const lookAt = (S, i) => { const s = S.spots[i]; return { from: 'spot', id: i, ...(findOf(s).big ? { wreck: s.type } : {}), ...(s.type === 'beutel' ? { again: 1 } : {}), x: s.x, y: s.y, items: group(s.loot), got: [] }; };
// Bergen: die Spiele stehen in berg.js. Beim Hubschrauber kommt am Tag etwas nachsehen, sobald der erste Abschnitt geschafft ist
function salvage(S, inp, dt, ev) {
  const b = S.boat, v = S.salv, s = S.spots[v.i];
  b.vx *= 0.9; b.vy *= 0.9; const was = v.n, all = stepSalvage(S, inp, dt, ev, isNight(S));
  if (!all) { if (v.n === 1 && !was && s.type === 'heli' && !isNight(S) && s.woke !== S.day) { s.woke = S.day; spawn(S, ev, zoneR(S)); S.salv.wait = 1.5; ev.push({ k: 'woken' }); } return; }
  openWreck(S, s); S.salv = null; S.look = lookAt(S, v.i);
}

/* ---------- Beute ansehen: S.look hält das Spiel an, bis man genommen hat, was man will ---------- */
const bagOf = S => S.in ? S.pack : S.cargo;
export const space = S => S.in ? maxPack(S) - packUsed(S) : maxCargo(S) - cargoUsed(S);
const fit = (S, k) => S.in ? packFits(S, k) : cargoFits(S, k);
export const carry = S => packUsed(S) < maxPack(S); // Platz für eine weitere Waffe im Rucksack
const upper = (S, q) => S.arms[q.k] && (q.tier | 0) > tierOf(S, q.k); // besser als die gleiche Waffe, die man schon trägt
// Was einem Teil im Weg steht, leer heißt: man kann es nehmen
export const blocked = (S, q) => q.k in ITEMS ? (fit(S, q.k) > 0 ? '' : S.in ? tr('Rucksack voll') : tr('Schiff voll')) : q.k === 'verband' && S.kits >= KITS ? tr`Mehr als ${KITS} kannst du nicht tragen` : q.k === 'tasche' && S.bags >= MAX_BAGS ? tr('Mehr Taschen kannst du nicht tragen') : isPart(q.k) && (q.tier | 0) <= partTier(S, PARTS[q.k].set, PARTS[q.k].slot) ? tr('Du hast schon ein besseres') : q.k in ARMS && swappable(S, q) ? tr('Du trägst schon 4 Waffen, und der Rucksack ist voll') : q.k in ARMS && S.arms[q.k] && !carry(S) && !upper(S, q) ? tr('Rucksack voll') : '';
export const swappable = (S, q) => q.k in ARMS && full(S, q.k) && !carry(S); // geht nur im Tausch
// Neue Waffen kommen in den Rucksack, in der Hand bleibt, was man hält. Ist er voll, geht es auf einen freien Platz.
// Nur mit leeren Händen nimmt man sie gleich in die Hand
function stow1(S, q, L) {
  const bare = !S.arms[S.weapon], was = S.weapon; if (!S.arms[q.k]) delete S.clip[q.k];
  if (carry(S) && !bare) { S.spare.push({ k: q.k, tier: q.tier | 0 }); return; }
  if (S.arms[q.k]) L.items.unshift(drop1(S, q.k)); // die schwächere gleiche Waffe bleibt liegen
  S.arms[q.k] = 1; S.tier[q.k] = q.tier | 0; if (bare || was === q.k) S.weapon = q.k;
}
// swap: die Waffe, die man dafür liegen lässt. Mit scrap wird sie zerlegt, und was nicht mehr hineinpasst, fällt auf den Boden
export function take(S, i, swap, scrap) {
  const L = S.look, q = L?.items[i]; if (q && swap && S.arms[swap] && swappable(S, q)) { const old = drop1(S, swap); if (scrap) shred(S, scrapOf(old)); else L.items.push(old); }
  if (!q || blocked(S, q)) return false;
  if (q.k in ITEMS) { const n = Math.min(q.n, fit(S, q.k)); for (let k = 0; k < n; k++) { bagOf(S).push(q.k); L.got.push(q.k); } if (!L.again) S.stats.found += n; q.n -= n; }
  else {
    if (q.k === 'verband') { S.kits++; q.n--; }
    else if (q.k === 'munition') { S.ammo += q.n; q.n = 0; }
    else if (q.k === 'muenzen') { S.money += q.n; q.n = 0; }
    else if (KEEPSAKES.includes(q.k)) { L.kept = 1; q.n = 0; }
    else if (q.k === 'tasche') { S.bags++; S.news.push(q.k); q.n = 0; }
    else if (isPart(q.k)) { gain(S, q); q.n = 0; }
    else { stow1(S, q, L); if (!q.used) { S.ammo += ARMS[q.k].with ?? 0; S.news.push(q.k + (q.tier ? '+' + q.tier : '')); } q.n = 0; }
  }
  L.items = L.items.filter(q => q.n > 0); return true;
}
function shred(S, parts) {
  for (const k in parts) {
    const n = Math.min(parts[k], fit(S, k)), rest = parts[k] - n; for (let j = 0; j < n; j++) bagOf(S).push(k); if (!rest) continue;
    if (S.look) S.look.items.push({ k, n: rest, used: 1 }); else if (S.in) (floorOf(S).drops ??= []).push({ k, n: rest, used: 1, x: S.in.x, y: S.in.y, t: 99, hold: 1, left: 1 });
  }
}
// Waffe aus dem Rucksack gleich zerlegen. Im Haus fällt der Rest auf den Boden, auf dem Wasser muss alles Platz haben
export function scrapSpare(S, i) {
  const q = S.spare[i]; if (!q) return false; const parts = scrapOf(q);
  if (!S.in) { const c = [...S.cargo]; for (const k in parts) { if (fits(c, maxCargo(S), k) < parts[k]) return false; c.push(...Array(parts[k]).fill(k)); } }
  S.spare.splice(i, 1); shred(S, parts); return true;
}
export function dropSpare(S, i) { // im Haus auf den Boden
  const q = S.spare[i]; if (!q || !S.in) return false; S.spare.splice(i, 1); (floorOf(S).drops ??= []).push({ k: q.k, tier: q.tier, n: 1, used: 1, x: S.in.x, y: S.in.y, t: 99, hold: 1, left: 1 }); return true;
}
export function takeAll(S) { let any = false; S.look.items.sort((a, b) => (a.k in ITEMS) - (b.k in ITEMS)).reverse(); /* zuletzt steht, was zuerst drankommt: Waffen vor Material */ for (let i = S.look.items.length - 1; i >= 0; i--) while (take(S, i)) { any = true; if (!S.look.items[i]) break; } S.look.items.reverse(); return any; }
// Fenster zu. Material bleibt in der Kiste, alles andere landet neben dir auf dem Boden
export function closeLook(S, ev) {
  const L = S.look; if (!L) return; S.look = null;
  if (L.kept || L.items.some(q => KEEPSAKES.includes(q.k))) { L.items = L.items.filter(q => !KEEPSAKES.includes(q.k)); found(S, ev); }
  if (L.from === 'spot') { const s = S.spots[L.id]; if (s) { s.loot = L.items.flatMap(q => q.k in ITEMS ? Array(q.n).fill(q.k) : q); } }
  else if (L.from === 'beutel') { const q = S.beutel[L.id]; q.loot = L.items.flatMap(q => q.k in ITEMS ? Array(q.n).fill(q.k) : q); if (q.loot.length) q.hold = 1; else S.beutel.splice(L.id, 1); }
  else if (S.in) {
    const done = floorOf(S), keep = L.from === 'box' ? L.items.filter(q => q.k in ITEMS && !q.used) : [];
    for (const q of L.items) if (!keep.includes(q)) (done.drops ??= []).push({ x: S.in.x, y: S.in.y, ...q, t: 99, hold: 1, left: 1 });
    if (L.from === 'box') { S.in.skip = L.id; done.rest ??= {}; if (keep.length) done.rest[L.id] = keep; else { delete done.rest[L.id]; done.open.push(L.id); } }
  }
  if (L.got.length) ev.push({ k: 'loot', x: L.x, y: L.y, got: L.got });
}
// Waffe ablegen: Sie kommt in den Rucksack, auf den Boden wirft man sie erst von dort
export const layDown = (S, k) => carry(S) && putAway(S, k);
// Ist der Rucksack voll, wirft man sie nach einer Warnung weg: im Haus auf den Boden, auf dem Wasser über Bord
export function throwArm(S, k) {
  if (!S.arms[k]) return false; const q = drop1(S, k); if (S.in) (floorOf(S).drops ??= []).push({ ...q, x: S.in.x, y: S.in.y, t: 99, hold: 1, left: 1 }); return true;
}
// Erste-Hilfe-Paket benutzen
export const LOW = 0.3; // unter diesem Anteil Leben leuchtet der Knopf
export const weak = S => S.life < maxLife(S) * LOW;
export function useKit(S, ev) {
  if (S.mode !== 'play' || !S.kits || S.life >= maxLife(S)) return false;
  const n = Math.round(Math.min(maxLife(S) - S.life, maxLife(S) * KIT)); S.kits--; S.life = Math.min(maxLife(S), S.life + maxLife(S) * KIT); ev.push({ k: 'heal', n, x: S.in?.x ?? S.boat.x, y: S.in?.y ?? S.boat.y }); return true;
}
function harm(S, ev, n, why) { S.boat.hp -= n * (level(S).boat ?? 1); S.why = why; S.hit = 0.25; }
