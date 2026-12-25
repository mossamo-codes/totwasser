// Waffen und was Gegner fallen lassen
import { isPart, stats, setLevel, findPart } from './armor.js';
export { setLevel };
export const ARMS = {
  brechstange: { name: 'Brechstange', reach: 50, arc: 1, wait: 0.5, dmg: 30, tire: 11 },
  messer: { name: 'Messer', reach: 46, arc: 0.9, wait: 0.27, dmg: 24, tire: 8 },
  schlaeger: { name: 'Baseballschläger', reach: 52, arc: 1.1, wait: 0.45, dmg: 32, tire: 11, kick: 300 },
  katana: { name: 'Katana', reach: 58, arc: 1.2, wait: 0.36, dmg: 40, tire: 14 },
  axt: { name: 'Axt', reach: 54, arc: 1.2, wait: 0.48, dmg: 42, tire: 16 },
  doppelaxt: { name: 'Doppelaxt', reach: 60, arc: 1.7, wait: 0.75, dmg: 72, tire: 24, kick: 190 },
  hammer: { name: 'Vorschlaghammer', reach: 60, arc: 1, wait: 1, dmg: 110, tire: 32, kick: 260, stun: 0.35 },
  haken: { name: 'Bootshaken', reach: 84, arc: 0.5, wait: 0.6, dmg: 28, tire: 12, pull: 430, stun: 0.55 }, // zieht heran statt wegzustoßen
  pistole: { name: 'Pistole', gun: true, range: 240, wait: 0.5, dmg: 34, wake: 120, kick: 160, with: 10, clip: 8, load: 1.6 },
  gewehr: { name: 'Sturmgewehr', gun: true, range: 280, wait: 0.12, dmg: 18, with: 24, clip: 24, load: 2.6 },
  flinte: { name: 'Schrotflinte', gun: true, range: 135, cone: 0.6, wait: 0.9, dmg: 60, with: 12, clip: 4, load: 2.6, use: 2, kick: 330 }, // trifft alle im Kegel
  handharpune: { name: 'Handharpune', gun: true, range: 260, wait: 0.4, dmg: 90, with: 8, clip: 1, load: 2.2, quiet: 1, pin: 1.5 }, // leise, nagelt fest, der Bolzen lässt sich aufheben
  // Die drei legendären: nur Orange oder Platin, nur aus den großen Truhen
  magnum: { name: 'Magnum', gun: true, legend: 1, range: 300, wait: 0.75, dmg: 74, wake: 430, kick: 420, with: 12, clip: 6, load: 2.4, use: 2, pierce: 1 }, // der Schuss geht durch alle, die hintereinanderstehen
  minigun: { name: 'Minigun', gun: true, legend: 1, range: 280, wait: 0.09, dmg: 15, wake: 480, kick: 60, with: 60, clip: 90, load: 4.4, spin: 0.45, heavy: 0.55 }, // läuft an, frisst Munition und bremst beim Schießen
  flammen: { name: 'Flammenwerfer', gun: true, legend: 1, range: 130, cone: 0.42, wait: 0.12, dmg: 8, wake: 230, with: 50, clip: 60, load: 3.4, fire: 3 }, // setzt alle im Kegel in Brand
  signal: { name: 'Signalpistole', gun: true, range: 260, wait: 0.5, dmg: 12, with: 9, clip: 1, load: 2.5, use: 3, blind: 3 }, // blendet alle in Sicht, lockt aber neue an
};
export const FISTS = { name: 'Fäuste', reach: 42, arc: 0.9, wait: 0.42, dmg: 11, tire: 5 }; // wenn sonst nichts geht
export const MAX_ARMS = 4; // so viele hat man griffbereit, weitere passen in den Rucksack (S.spare)
export const SHARP = [1, 1.35, 1.75, 2.3]; // Nahkampf-Stufen aus dem Hafen
export const MAX_BAGS = 3;
// Ausdauer: Jeder Schlag kostet etwas, nach einer kurzen Pause füllt sie sich wieder
export const SETBONUS = 6; // Prozent je Farbe für vier Teile derselben Rüstung
export const KITS = 5, KIT = 0.4; // Erste-Hilfe-Pakete: so viele trägt man, und diesen Anteil Leben bringt eins zurück
export const BREATH = 100, PAUSE = 0.6, REFILL = 42;
const GRIP = [1, 0.9, 0.8, 0.7], MAGS = [1, 1.25, 1.5, 1.8], FAST = [1, 0.9, 0.8, 0.7];
export const isGear = k => k in ARMS || isPart(k);
export const tire = (S, w = equipped(S)) => stats(S).tire * w.tire * GRIP[S.gear.griff];
export const refill = S => REFILL * (1 + setLevel(S) * SETBONUS / 100);
// Magazine: S.ammo ist alles, was man hat, S.clip davon das, was geladen ist. Neue Waffen kommen geladen
export const clipMax = (S, k = S.weapon) => Math.round(ARMS[k].clip * MAGS[S.gear.magazin]);
export const loaded = (S, k = S.weapon) => Math.min(S.clip[k] ?? clipMax(S, k), Math.floor(S.ammo / uses(k)));
export const uses = k => ARMS[k]?.use ?? 1; // Munition je Schuss
export const loadTime = (S, k = S.weapon) => ARMS[k].load * FAST[S.gear.magazin] * stats(S).load;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];

// Farbstufen der Waffen, von Weiß bis Platin. dmg und wait multiplizieren die Grundwerte
export const TIERS = [
  { name: 'Weiß', dmg: 1, wait: 1 }, { name: 'Grün', dmg: 1.2, wait: 0.94 }, { name: 'Blau', dmg: 1.5, wait: 0.85 },
  { name: 'Lila', dmg: 1.8, wait: 0.8 }, { name: 'Orange', dmg: 2.15, wait: 0.74 }, { name: 'Platin', dmg: 2.6, wait: 0.67 },
];
// Wie oft welche Farbe kommt: bei Zombies, in der Truhe im Endraum, beim Knäuel
const ODDS = { zombie: [60, 32, 8, 0, 0, 0], truhe: [22, 44, 26, 7, 1, 0], nacht: [6, 36, 36, 17, 5, 0], boss: [0, 0, 50, 32, 14, 4] };
export const tierOf = (S, k = S.weapon) => S.tier?.[k] | 0;
export const itemTier = q => q.tier ?? (q.blue ? 2 : 0);
export const damage = (k, t) => Math.round(ARMS[k].dmg * TIERS[t].dmg);
export const equipped = S => { const w = ARMS[S.weapon] ?? FISTS, t = TIERS[tierOf(S)]; return { ...w, dmg: w.dmg * t.dmg, wait: w.wait * t.wait }; };
// Vier Waffen am Mann, weitere im Rucksack (S.spare), der Rest liegt im Waffenschrank am Hafen (S.rack). Beides Listen aus { k, tier }
export const carried = S => Object.keys(ARMS).filter(k => S.arms[k]);
export const full = (S, k) => !S.arms[k] && carried(S).length >= MAX_ARMS;
const owned = (S, k) => Math.max(S.arms[k] ? tierOf(S, k) : -1, ...[...S.rack, ...S.spare].filter(q => q.k === k).map(q => q.tier));
export function drop1(S, k) { const q = { k, n: 1, tier: tierOf(S, k), used: 1 }; delete S.arms[k]; delete S.tier[k]; if (S.weapon === k) { S.weapon = bestMelee(S); if (S.weapon === 'faust') nextWeapon(S); } return q; }
export function stash(S, k) { if (!S.arms[k]) return false; const q = drop1(S, k); S.rack.push({ k, tier: q.tier }); return true; }
// Aus dem Schrank auf einen freien Platz. In der Hand bleibt, was man hält
export function fetchArm(S, i) { const q = S.rack[i]; if (!q || full(S, q.k)) return false; const held = S.weapon; S.rack.splice(i, 1); if (S.arms[q.k]) stash(S, q.k); S.arms[q.k] = 1; S.tier[q.k] = q.tier; if (held === q.k || !S.arms[held]) S.weapon = q.k; return true; }
// Aus dem Rucksack in die Hand. Sind alle Plätze belegt, wandert dafür die Waffe in den Rucksack, die man gerade hält
export function drawSpare(S, i) {
  const q = S.spare[i]; if (!q) return false; const out = S.arms[q.k] ? q.k : full(S, q.k) ? (S.arms[S.weapon] ? S.weapon : carried(S)[0]) : null;
  S.spare.splice(i, 1); if (out) { const o = drop1(S, out); S.spare.push({ k: o.k, tier: o.tier }); }
  S.arms[q.k] = 1; S.tier[q.k] = q.tier; S.weapon = q.k; return true;
}
// Ablegen unterwegs: die Waffe kommt in den Rucksack
export function putAway(S, k) { if (!S.arms[k]) return false; const q = drop1(S, k); S.spare.push({ k, tier: q.tier }); return true; }
export function rackSpares(S) { const n = S.spare.length; S.rack.push(...S.spare.splice(0)); return n; } // am Hafen kommen sie in den Schrank
// Zerlegen: Grundteile je Waffe, jede Farbstufe bringt einen Schrott mehr, jede zweite dazu ein Stück Technik. Die Teile gehen direkt ins Lager
const SCRAP = { brechstange: { schrott: 1 }, messer: { schrott: 1 }, schlaeger: { holz: 2 }, katana: { schrott: 2 }, axt: { holz: 1, schrott: 1 }, doppelaxt: { holz: 1, schrott: 2 }, hammer: { holz: 1, schrott: 2 }, haken: { holz: 1, schrott: 1 }, handharpune: { holz: 1, schrott: 2 }, signal: { schrott: 1, technik: 1 }, flinte: { holz: 1, schrott: 2 }, pistole: { schrott: 1, technik: 1 }, gewehr: { schrott: 2, technik: 1 }, magnum: { schrott: 4, technik: 4 }, minigun: { schrott: 8, technik: 6 }, flammen: { schrott: 6, technik: 5 } };
export const scrapOf = q => { const c = SCRAP[q.k], t = q.tier | 0, tech = (c.technik | 0) + Math.floor(t / 2); return { ...c, ...(c.schrott || t ? { schrott: (c.schrott | 0) + t } : {}), ...(tech ? { technik: tech } : {}) }; };
export function scrapArm(S, i) { const q = S.rack[i]; if (!q) return null; const got = scrapOf(q); S.rack.splice(i, 1); for (const k in got) S.store[k] += got[k]; return got; }
const weigh = (list, r = rnd() * list.reduce((n, c) => n + c[1], 0)) => { for (const [k, w] of list) if ((r -= w) < 0) return k; return list.at(-1)[0]; };
// Eine Waffe, die besser ist als das, was man hat, sonst nichts
function find(S, from, list, tries = 1) {
  while (tries--) { const k = weigh(list), t = weigh(ODDS[from].map((w, i) => [i, w])); if (t > owned(S, k)) return { k, n: 1, tier: t }; }
  return null;
}
// Nächste Waffe, die man besitzt. Schusswaffen ohne Munition werden übersprungen.
export function nextWeapon(S) {
  const all = Object.keys(ARMS).filter(k => S.arms[k] && (!ARMS[k].gun || S.ammo >= uses(k))), i = all.indexOf(S.weapon);
  S.weapon = all[(i + 1) % all.length] ?? 'faust';
}
export function bestMelee(S) { return ['katana', 'axt', 'doppelaxt', 'hammer', 'messer', 'schlaeger', 'haken', 'brechstange'].filter(k => S.arms[k]).sort((a, b) => tierOf(S, b) - tierOf(S, a))[0] ?? 'faust'; }
// Aufwerten in der Rüstkammer: eine Farbe besser, höchstens bis zur Stufe des Gebäudes
const BETTER = [{ schrott: 10, technik: 2 }, { schrott: 18, technik: 7 }, { schrott: 27, technik: 15 }];
const PLATIN = { schrott: 85, technik: 55 }; // legendäre Waffen lassen sich genau einmal aufwerten, von Orange auf Platin
// why: leer oder die Stufe der Rüstkammer, die noch fehlt
export function betterOffer(S, k) { const t = tierOf(S, k), gold = ARMS[k]?.legend, cost = (gold ? t === 4 && PLATIN : BETTER[t]) || null, need = gold ? 3 : t + 1; return { cost, why: !cost || S.hafen.ruest >= need ? '' : need }; }

// Jeder Zombie lässt etwas fallen. Waffen und Taschen gibt es vor allem in den Endräumen.
export function drop(S) {
  S.dry++;
  if (S.stats.kills === 1 || S.dry >= 14 || rnd() < 0.07) {
    const list = [['messer', 4], ['schlaeger', 4], ['axt', 3], ['pistole', 3], ['gewehr', S.day > 1 ? 2 : 0.4], ['hammer', S.day > 1 ? 1.5 : 0], ['katana', S.day > 2 ? 1 : 0], ['doppelaxt', S.day > 2 ? 1 : 0], ['haken', 2.5], ['handharpune', S.day > 1 ? 1.2 : 0], ['signal', S.day > 1 ? 1.2 : 0], ['flinte', S.day > 2 ? 1 : 0], ['brechstange', 1]], own = list.filter(([k]) => owned(S, k) < 0);
    const got = S.bags < MAX_BAGS && rnd() < 0.07 ? { k: 'tasche', n: 1 } : find(S, 'zombie', own.length && rnd() < 0.6 ? own : list, 3);
    if (got) { S.dry = 0; return got; }
  }
  const part = gearFind(S, 'zombie', 0.01); if (part) return part;
  const r = rnd();
  if (r < 0.28) return { k: 'munition', n: 4 + Math.floor(rnd() * 5) };
  if (r < 0.4) return { k: 'verband', n: 1 };
  if (r < 0.52) return { k: 'muenzen', n: 1 + Math.floor(rnd() * 4) };
  return { k: pick(['holz', 'holz', 'holz', 'holz', 'schrott', 'schrott', 'schrott', 'technik', 'kanister']), n: 1 };
}
// Rüstungsteile liegen zusätzlich dabei, sie verdrängen keine Waffe
export const gearFind = (S, from, chance) => rnd() < chance ? findPart(S, ODDS[from], weigh) : null;
// Eine legendäre Waffe, die man noch nicht hat. Ausgeschaltet: Magnum, Minigun und Flammenwerfer waren zu stark und kommen überarbeitet in Alpha 6
const LEGENDS = false;
export function legend(S, chance) {
  if (!LEGENDS || rnd() >= chance) return null; const l = Object.keys(ARMS).filter(k => ARMS[k].legend && owned(S, k) < 0); return l.length ? { k: pick(l), n: 1, tier: 4 } : null;
}
export function lucky(S) { return find(S, 'truhe', [['axt', 2], ['katana', 2], ['doppelaxt', 2], ['hammer', 2], ['gewehr', 2.5], ['pistole', 3], ['handharpune', 2.5], ['signal', 1.5], ['flinte', 2]], 12); }
// Truhe im Endraum: immer Munition und Material, oft eine Waffe, ab und zu eine Tasche.
// Die erste Truhe hat sicher etwas davon, danach spätestens jede zweite. Beim Knäuel ist es immer eine Waffe ab Blau.
export function treasure(S, big, night) { // nachts liegt öfter etwas Gutes in der Truhe
  const list = [['axt', 2], ['katana', 2.5], ['doppelaxt', 2], ['hammer', 2], ['gewehr', big || S.day > 1 ? 3 : 1], ['pistole', 3], ['messer', 1], ['schlaeger', 1], ['haken', 1.5], ['handharpune', 2.5], ['signal', S.day > 1 ? 1.5 : 0.5], ['flinte', big || S.day > 1 ? 2.5 : 0.5]];
  const part = gearFind(S, big ? 'boss' : night ? 'nacht' : 'truhe', big ? 0.7 : night ? 0.45 : 0.32), extra = part ? [part] : [];
  if (big) return [find(S, 'boss', list, 40) ?? { k: 'technik', n: 4 }, ...extra, { k: 'munition', n: 12 + Math.floor(rnd() * 7) }, { k: 'verband', n: 1 }, { k: 'technik', n: 2 }, { k: 'schrott', n: 1 }, { k: 'holz', n: 3 }];
  const out = [...extra, { k: 'munition', n: 5 + Math.floor(rnd() * 5) }, { k: 'technik', n: 1 }, rnd() < 0.55 ? { k: 'holz', n: 2 } : { k: pick(['schrott', 'kanister']), n: 1 }];
  if (++S.luck >= 2 || rnd() < (night ? 0.8 : 0.45)) {
    const own = list.filter(([k]) => owned(S, k) < 0), got = S.bags < MAX_BAGS && rnd() < 0.28 ? { k: 'tasche', n: 1 } : find(S, night ? 'nacht' : 'truhe', own.length && rnd() < 0.6 ? own : list, 12);
    if (got) { S.luck = 0; return [got, ...out]; }
  }
  return [...out, { k: 'verband', n: 1 }];
}
