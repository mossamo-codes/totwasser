// Aufträge im Kaufhaus und auf Kehrwieder: Vorquests, die Story-Quests, Nebenaufträge, Münzen und die Läden.
// Der Stand liegt in S.town, S.money und S.aboard und ist reines JSON.
import { MALL, ISLE, buildings } from './world.js';
import { ARMS } from './arms.js';
import { dormant, bossy } from './house.js';
import { TWO } from './dungeon.js';

export const PATH = ['hin', 'nele', 'licht', 'retten', 'dunkel', 'ada', 'glocke', 'jacke',
  'ende', 'oda', 'keller', 'bild', 'haie', 'yusuf', 'messer', 'suppe', 'frei']; // ab 'ende' geht es zur Insel, bei 'frei' ist die Geschichte bisher zu Ende
export const PAUSE = 3, CREW = 5; // Tage bis ein Nebenauftrag wiederkommt, Menschen je Rettung
export const LIGHT = { kanister: 3, holz: 4 };
export const PAY = { licht: 20, retten: 40, dunkel: 30, jacke: 60, rettung: 40, kueche: 22, jagd: 25, keller: 45, ring: 50, messer: 70, fang: 35 };
export const SHARKS = 2, COOK = 25; // Haie für Hinnerk, Leben durch Yusufs Küche am Hafen
export const SOUP = 4;
const rnd = Math.random, pick = l => l[Math.floor(rnd() * l.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
export const newTown = () => ({ step: 'hin', jobs: {}, stock: null, target: null, lost: [], saved: 0 });
export const townAt = S => PATH.indexOf(S.town.step);
export const reached = (S, k) => townAt(S) >= PATH.indexOf(k);
const next = (S, k, ev) => { S.town.step = k; ev?.push({ k: 'town', step: k }); };
const earn = (S, n) => { S.money += n; };

/* ---------- Material abgeben: aus Rucksack, Schiff und Lager ---------- */
export const have = (S, k) => S.store[k] + [...S.cargo, ...S.pack].filter(q => q === k).length;
export const covers = (S, c) => Object.entries(c).every(([k, n]) => have(S, k) >= n);
function give(S, c) {
  for (const [k, n] of Object.entries(c)) for (let i = 0; i < n; i++) { const l = [S.pack, S.cargo].find(l => l.includes(k)); if (l) l.splice(l.lastIndexOf(k), 1); else S.store[k]--; }
}

/* ---------- Überlebende retten ---------- */
// S.town.lost: in welchem Haus noch wie viele warten. S.aboard: wie viele schon auf dem Schiff sind
export const waiting = (S, i) => S.town?.lost.find(q => q.i === i)?.n | 0;
export const missing = S => S.town.lost.reduce((n, q) => n + q.n, 0);
const rescuing = S => S.town.step === 'retten' || S.town.jobs.rettung?.on;
// Auf welcher Etage sie sitzen. fs steht nur bei den ganz großen Häusern, sonst sind alle im Erdgeschoss
export const hidden = (S, i, f) => { const q = S.town?.lost.find(q => q.i === i); return !q?.n ? 0 : q.fs ? q.fs.filter(n => n === f).length : f ? 0 : q.n; };
// Je Haus ein Mensch, nie dort, wo schon ein Fachmann wartet. Nur in einem ganz großen Haus dürfen es zwei sein
function search(S) {
  const at = buildings[MALL], m = buildings.map((b, i) => ({ b, i })).filter(({ b, i }) => b.door && !S.guests?.some(q => q.i === i) && !S.clean[i] && !S.gone?.[i] && !dormant(S, i)), huge = m.filter(q => TWO(q.b) > 1);
  const l = m.filter(q => !bossy(q.b)).sort((p, q) => Math.hypot(p.b.x - at.x, p.b.y - at.y) - Math.hypot(q.b.x - at.x, q.b.y - at.y)).slice(0, 12).sort(() => rnd() - 0.5), dungeon = S.town.step !== 'licht' && huge.length && rnd() < 0.5 ? pick(huge) : null;
  S.town.lost = dungeon ? [{ i: dungeon.i, n: 2, fs: [1, 2 - (dungeon.b.floors < 4)] }] : []; S.aboard = 0;
  for (const { i } of l) if (missing(S) < CREW) S.town.lost.push({ i, n: 1 });
  for (let k = 0; S.town.lost.length && missing(S) < CREW; k++) S.town.lost[k % S.town.lost.length].n++; // die Stadt ist fast leer: dann rücken sie doch zusammen
  return S.town.lost.length;
}
export const fetched = S => rescuing(S) && !missing(S); // alle an Bord
export function rescued(S, i, f = 0) { const q = S.town.lost.find(q => q.i === i); if (!q?.n) return false; q.n--; if (q.fs) q.fs.splice(q.fs.indexOf(f), 1); return true; }
function home(S) { S.town.saved += S.aboard; S.aboard = 0; S.town.lost = []; }

/* ---------- Hauptweg ---------- */
export function arrivePlace(S, i, ev) { if (i === MALL && S.town.step === 'hin') next(S, 'nele', ev); if (i === ISLE && S.town.step === 'ende') next(S, 'oda', ev); }
export function placeClean(S, i, ev) { if (i === MALL && S.town.step === 'dunkel') { earn(S, PAY.dunkel); next(S, 'ada', ev); } }
export const locked = (S, i, f) => f === 1 && ((i === MALL && !reached(S, 'dunkel')) || (i === ISLE && !reached(S, 'keller'))); // Tür zum zweiten Stock und zur Krypta
export const cook = S => !!S.town && reached(S, 'frei'); // Yusuf kocht abends am Hafen
// Wo Milas Jacke liegt: in der Kirche, sonst in einem anderen Haus, das noch steht
function bell(S) {
  const l = buildings.map((b, i) => ({ b, i })).filter(({ b, i }) => b.door && !S.clean[i] && !S.gone?.[i] && !dormant(S, i));
  return (l.find(q => q.b.kind === 'church') ?? l.find(q => q.b.size === 'normal') ?? l[0])?.i ?? -1;
}
function kitchen(S) { // Yusufs Messer: im Krankenhaus, sonst in einem anderen großen Haus
  const l = buildings.map((b, i) => ({ b, i })).filter(({ b, i }) => b.door && !S.clean[i] && !S.gone?.[i] && !dormant(S, i));
  return (l.find(q => q.b.kind === 'hospital') ?? l.find(q => bossy(q.b)) ?? l.find(q => q.b.size === 'normal') ?? l[0])?.i ?? -1;
}
export const sharks = S => Math.min(SHARKS, Math.max(0, (S.stats.sharks | 0) - (S.town.sharks0 | 0)));
export const bellAt = S => S.town.target;
export function step(S, id, ev) { // ein Schritt im Gespräch. Liefert true, wenn er ging
  const t = S.town, j = t.jobs;
  if (id === 'anfang' && t.step === 'nele') next(S, 'licht', ev);
  else if (id === 'licht' && t.step === 'licht' && covers(S, LIGHT)) { give(S, LIGHT); earn(S, PAY.licht); search(S); next(S, 'retten', ev); }
  else if (id === 'gerettet' && t.step === 'retten' && fetched(S)) { home(S); earn(S, PAY.retten); j.rettung = { next: S.day + PAUSE }; next(S, 'dunkel', ev); }
  else if (id === 'glocke' && t.step === 'ada' && S.story.step === 'fertig') { t.target = bell(S); S.wide = 1; ev?.push({ k: 'grow' }); next(S, t.target < 0 ? 'jacke' : 'glocke', ev); } // ab hier gibt es das offene Meer
  else if (id === 'zettel' && t.step === 'jacke') { earn(S, PAY.jacke); t.target = null; next(S, 'ende', ev); }
  else if (id === 'insel' && t.step === 'oda') next(S, 'keller', ev);
  else if (id === 'bild' && t.step === 'bild') { earn(S, PAY.keller); t.sharks0 = S.stats.sharks | 0; next(S, 'haie', ev); }
  else if (id === 'ring' && t.step === 'haie' && sharks(S) >= SHARKS) { earn(S, PAY.ring); next(S, 'yusuf', ev); }
  else if (id === 'messer' && t.step === 'yusuf') { t.target = kitchen(S); next(S, t.target < 0 ? 'suppe' : 'messer', ev); }
  else if (id === 'wahrheit' && t.step === 'suppe') { earn(S, PAY.messer); t.target = null; next(S, 'frei', ev); }
  else return false;
  return true;
}
// Erinnerungsstücke stecken in der großen Truhe. Gibt es keine mehr, liegen sie in der nächsten Kiste
const KEEP = { glocke: ['jacke', 'jacke'], keller: ['malbuch', 'bild'], messer: ['kochmesser', 'suppe'] };
export const KEEPSAKES = Object.values(KEEP).map(q => q[0]);
export const keepsake = (S, i, box, P, open) => { const q = KEEP[S.town?.step]; return q && i === (S.town.step === 'keller' ? ISLE : S.town.target) && (box.big || !P.items.some(q => q.big && !open.includes(q.id))) ? q[0] : null; };
export function found(S, ev) { const q = KEEP[S.town.step]; if (q) next(S, q[1], ev); }

/* ---------- Nebenaufträge, jeder alle drei Tage ---------- */
const WANTS = [{ holz: 5, kanister: 1 }, { schrott: 4, holz: 3 }, { kanister: 3 }, { technik: 1, holz: 4 }];
export const jobReady = (S, k) => !S.town.jobs[k]?.on && (k !== 'rettung' || reached(S, 'dunkel')) && (k !== 'fang' || reached(S, 'yusuf')) && S.day >= (S.town.jobs[k]?.next ?? 0);
export const jobWait = (S, k) => S.town.jobs[k]?.on ? 0 : Math.max(0, (S.town.jobs[k]?.next ?? 0) - S.day);
export const jobOn = (S, k) => !!S.town.jobs[k]?.on;
export function startJob(S, k) {
  if (!jobReady(S, k)) return false;
  const q = { on: 1, day: S.day };
  if (k === 'rettung' && !search(S)) return false;
  if (k === 'kueche') q.want = pick(WANTS);
  if (k === 'jagd') { q.what = rnd() < 0.65 ? 'kills' : 'monsters'; q.n = q.what === 'kills' ? 10 : 2; q.from = S.stats[q.what]; }
  if (k === 'fang') Object.assign(q, { what: 'deep', n: 2, from: S.stats.deep | 0 });
  S.town.jobs[k] = q; return true;
}
export const hunted = (S, k = 'jagd') => { const q = S.town.jobs[k]; return q?.on ? Math.min(q.n, Math.max(0, (S.stats[q.what] | 0) - q.from)) : 0; };
export const jobDone = (S, k) => { const q = S.town.jobs[k]; return !!q?.on && (k === 'rettung' ? fetched(S) : k === 'kueche' ? covers(S, q.want) : hunted(S, k) >= q.n); };
export function endJob(S, k) {
  if (!jobDone(S, k)) return false;
  if (k === 'rettung') home(S); if (k === 'kueche') give(S, S.town.jobs[k].want);
  S.town.jobs[k] = { next: S.day + PAUSE }; earn(S, PAY[k]); return true;
}

/* ---------- Laden: jeden Tag neue Ware, ab und zu eine Waffe, nie besser als Blau ---------- */
const PRICE = { holz: 3, schrott: 4, kanister: 5, technik: 9 }, WEAPON = { brechstange: 18, messer: 24, schlaeger: 26, axt: 34, hammer: 44, doppelaxt: 46, katana: 48, haken: 28, handharpune: 52, signal: 40, flinte: 56, pistole: 46, gewehr: 62 }, FACTOR = [1, 1.7, 2.8];
export const GUN_ODDS = 0.25;
export function wares(S) {
  const t = S.town, at = t.shop === 'levke' ? 'stock2' : 'stock'; if (t[at]?.day === S.day) return t[at].list; // jeder Laden hat eigene Ware
  const list = Object.entries(PRICE).map(([k, p]) => ({ k, n: k === 'technik' ? int(1, 3) : int(3, 7), price: Math.max(2, p + int(-1, 1)) }));
  list.push({ k: 'munition', n: int(1, 3), pack: 10, price: int(8, 10) });
  if (rnd() < GUN_ODDS) { const k = pick(Object.keys(WEAPON)), q = rnd(), tier = q < 0.45 ? 0 : q < 0.8 ? 1 : 2; list.unshift({ k, tier, n: 1, price: Math.round(WEAPON[k] * FACTOR[tier]) }); }
  t[at] = { day: S.day, list }; return list;
}
// Warum man etwas gerade nicht kaufen kann, leer heißt: geht
export const shopBlock = (S, q, room) => !q.n ? 'aus' : S.money < q.price ? 'geld' : q.k in PRICE && room(q.k) < 1 ? 'voll' : '';
// space: Platz im Rucksack für eine Waffe
export function buyWare(S, i, room, space = true) {
  const q = wares(S)[i]; if (!q || shopBlock(S, q, room)) return '';
  S.money -= q.price; q.n--;
  if (q.k in ARMS) { const no = !space; (no ? S.rack : S.spare).push({ k: q.k, tier: q.tier }); if (!S.arms[q.k]) delete S.clip[q.k]; return no ? 'schrank' : 'waffe'; }
  if (q.k === 'munition') S.ammo += q.pack; else S.cargo.push(q.k);
  return 'ware';
}
// Münzen, die in Kisten und Truhen liegen
export const coins = (big, boss) => big ? int(8, 14) + (boss ? 10 : 0) : rnd() < 0.4 ? int(2, 5) : 0;

// Auf der Insel: volltanken und den Rumpf flicken, gegen Münzen
export const FUEL = 6, PATCH = 8;
export function serve(S, what, max) {
  const b = S.boat, price = what === 'tanken' ? FUEL : PATCH;
  if (S.money < price || (what === 'tanken' ? b.fuel > 95 : b.hp >= max)) return false;
  S.money -= price; if (what === 'tanken') b.fuel = 100; else b.hp = max; return true;
}

// Wohin es als Nächstes geht: ein Haus, das Kaufhaus, die Insel oder nirgendwohin
const done = (S, l) => l.some(k => jobDone(S, k));
export function townGoal(S) {
  const t = S.town, at = i => buildings[i] ? { ...buildings[i].door, i } : null, b = S.boat, near = l => l.map(q => at(q.i)).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
  if (missing(S)) return near(t.lost.filter(q => q.n));
  if (S.aboard) return at(MALL);
  if (t.step === 'licht') return covers(S, LIGHT) ? at(MALL) : null;
  if (t.step === 'glocke' || t.step === 'messer') return at(t.target);
  if (t.step === 'haie') return sharks(S) >= SHARKS ? at(ISLE) : null;
  if (['ende', 'oda', 'keller', 'bild'].includes(t.step)) return at(ISLE);
  if (t.step === 'frei') return done(S, ['kueche', 'jagd']) ? at(MALL) : done(S, ['fang']) ? at(ISLE) : null;
  return at(MALL);
}
// Und drinnen: auf welcher Ebene bei wem
export function townSeek(S) {
  const s = S.town.step;
  if (S.in.i === ISLE) return { oda: ['oda', 1], keller: ['', 2], bild: ['hinnerk', 0] }[s] ?? (s === 'haie' && sharks(S) >= SHARKS ? ['hinnerk', 0] : s === 'frei' && !townGoal(S) ? null : 'raus');
  if (S.aboard || s === 'nele' || (s === 'licht' && covers(S, LIGHT))) return S.aboard && missing(S) ? 'raus' : ['nele', 1];
  if (s === 'dunkel') return ['', 2]; if (s === 'ada') return ['ada', 3]; if (['jacke', 'yusuf', 'suppe'].includes(s)) return ['yusuf', 1];
  return s === 'frei' && !missing(S) ? null : 'raus';
}
