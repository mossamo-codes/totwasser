// Fachleute: Ab der zweiten Stufe braucht jedes Gebäude am Hafen jemanden, der sich damit auskennt. Der Ausrüstungsmeister kommt schon vor der ersten.
// Sie sitzen in zufälligen Häusern fest. S.guests: wer gerade wo wartet, S.pals: wer an Bord ist, S.pros: wer am Hafen lebt
import { buildings, HARBOR } from './world.js';
import { TWO } from './dungeon.js';

export const PROS = {
  ruest: { name: 'Anselm', job: 'Ausrüstungsmeister' }, kran: { name: 'Piet', job: 'Kranführer' }, werkstatt: { name: 'Greta', job: 'Bootsbauerin' },
  turm: { name: 'Runa', job: 'Schützin' }, trupp: { name: 'Malte', job: 'Taucher' }, destille: { name: 'Smilla', job: 'Brennerin' },
  garten: { name: 'Oskar', job: 'Gärtner' }, presse: { name: 'Janko', job: 'Büchsenmacher' }, palisade: { name: 'Birte', job: 'Zimmerin' },
};
export const WAIT = 2; // so viele warten höchstens gleichzeitig
const rnd = Math.random;
export const needsPro = (S, k) => k in PROS && !S.pros[k] && (k === 'ruest' || S.hafen[k] > 0);
export const guestAt = (S, i) => S.guests?.find(q => q.i === i)?.k;
export const guestsOn = (S, i, f) => (S.guests ?? []).filter(q => q.i === i && (q.f | 0) === f); // f: Etage, nur in den ganz großen Häusern

// Jeden Morgen meldet sich vielleicht jemand. Zuerst der Ausrüstungsmeister, danach am ehesten, wer am Hafen gerade fehlt
// In jedem Haus wartet höchstens ein Mensch. Nur in den ganz großen dürfen es zwei sein, dann auf verschiedenen Etagen.
// busy(i): wie viele andere Überlebende dort schon warten
export function callPros(S, free, busy = () => 0) {
  S.guests = S.guests.filter(q => free(q.i)); // das Haus steht nicht mehr
  const open = Object.keys(PROS).filter(k => !S.pros[k] && !S.pals.includes(k) && !S.guests.some(q => q.k === k));
  if (S.day < 2 || !open.length || S.guests.length >= WAIT || (S.guests.length && rnd() < 0.4)) return null;
  const list = open.flatMap(k => Array(S.hafen[k] === 1 ? 6 : 1).fill(k)), k = open.includes('ruest') ? 'ruest' : list[Math.floor(rnd() * list.length)], load = i => busy(i) + S.guests.filter(q => q.i === i).length;
  const far = b => Math.hypot(b.door.x - HARBOR.x, b.door.y - HARBOR.y);
  const l = buildings.map((b, i) => i).filter(i => buildings[i].door && free(i) && load(i) < 1).sort((a, b) => far(buildings[a]) - far(buildings[b])).slice(0, k === 'ruest' ? 6 : 16);
  const huge = buildings.map((b, i) => i).filter(i => TWO(buildings[i]) > 1 && buildings[i].door && free(i) && load(i) < 2);
  if (k !== 'ruest' && S.day >= 4 && huge.length && rnd() < 0.3) { // im Dungeon: manchmal sitzen dort gleich zwei fest
    const i = huge[Math.floor(rnd() * huge.length)], n = buildings[i].floors - 1, used = S.guests.filter(q => q.i === i).map(q => q.f), fl = Array.from({ length: n }, (_, f) => f).filter(f => !used.includes(f)).sort(() => rnd() - 0.5), more = open.filter(q => q !== k);
    S.guests.push({ i, k, f: fl[0] }); if (load(i) < 2 && S.guests.length < WAIT && more.length && rnd() < 0.6) { const k2 = more[Math.floor(rnd() * more.length)]; S.guests.push({ i, k: k2, f: fl[1] }); return { k, i, k2 }; }
    return { k, i };
  }
  if (!l.length) { S.pros[k] = 1; return { k, self: 1 }; } // kein Haus mehr übrig: kommt im Ruderboot von allein
  const i = l[Math.floor(rnd() * l.length)]; S.guests.push({ i, k }); return { k, i };
}
export function freed(S, i, k) { const n = S.guests.findIndex(q => q.i === i && q.k === k); return n >= 0 && !!S.guests.splice(n, 1); }
export function arrivePros(S, ev) { for (const k of S.pals.splice(0)) { S.pros[k] = 1; ev.push({ k: 'pro', who: k }); } }
// Himmelsrichtung vom Hafen aus, für den Funkspruch
export const bearing = i => bearingTo(buildings[i].door);
export function bearingTo(p) {
  const a = Math.atan2(p.y - HARBOR.y, p.x - HARBOR.x);
  return ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][(Math.round(a / (Math.PI / 4)) + 8) % 8];
}
// Ältere Spielstände: Wer schon über Stufe 1 hinaus ist, hat die Leute dafür
export function oldPros(S) {
  S.guests ??= []; S.pals ??= [];
  if (!S.pros) { S.pros = {}; for (const k in PROS) if (S.hafen[k] > 1) S.pros[k] = 1; }
}
