// Der Hafen als eigene Plattform: Bauplätze, Pontons auf dem Wasser, Stockwerke in die Höhe und die Gebäude darauf.
import { tr } from './lang.js';
import { PUNCH } from './ship.js';
import { oldPros } from './crew.js';
import { world, terrain, flow, reaches, HARBOR, buildings, pier, W, H } from './world.js';

const c = (holz, schrott, technik = 0, kanister = 0) => Object.fromEntries(Object.entries({ holz, schrott, technik, kanister }).filter(e => e[1]));
export const SAVE = [0, 15, 30, 45], PRICE = SAVE.map(n => 1.3 * (1 - n / 100)), CAP = [1, 2, 3, 3]; // Werkstatt: Rabatt in Prozent, Preisfaktor und höchste Stufe für Boot und Ausrüstung
export const MEND = [0, 25, 40, 60], GREENS = [0, 15, 30, 45], PRESS = [0, 15, 28, 45], GUARD = [1, 1.5, 2.1, 3];
export const TANK = [50, 50, 75, 100], PURSE = [0, 0, 3, 6], CREW = [0, 3, 5, 8], SPIKES = [0, 0, 5, 11]; // ein Kanister füllt so viel Tank, Münzen und Teile des Bergungstrupps, Schaden der Palisade je Sekunde
export const MAG = 60, CLIP = 20, MEN = 2; // Geschützturm am Hafen: Magazin, Schuss je Nachladen, nötige Besatzung

// Jedes Gebäude braucht einen Bauplatz
// stages: so heißt es in jeder Stufe. info(l) beschreibt, was die nächste Stufe bringt, bei l = 3 die erreichte
export const BUILD = {
  kran: { name: 'Kran', stages: ['Handkran', 'Stahlkran', 'Hafenkran'], info: l => [tr('Repariert dein Boot und hebt Geschütze an Bord'), tr('Für Geschütze der Stufe 2, flickt mehr je Holz, räumt Ruinen weg'), tr('Für Geschütze der Stufe 3, repariert nachts von allein'), tr('Hebt jedes Geschütz, repariert nachts von allein')][l], cost: [c(5, 4), c(9, 9, 2), c(12, 14, 5)] },
  werkstatt: { name: 'Werkstatt', stages: ['Werkstatt', 'Bootswerkstatt', 'Werft'], info: l => [tr('Baut dein Boot zum Kutter um'), tr('Baut dein Boot zum Patrouillenboot um'), tr('Baut dein Boot zum Kanonenboot um'), tr('Baut alles')][l] + tr`, das Boot kostet ${SAVE[Math.min(3, l + 1)]} % weniger`, cost: [c(7, 6), c(11, 11, 3), c(14, 16, 7)] },
  turm: { name: 'Wachturm', stages: ['Bogenturm', 'Harpunenturm', 'Geschützturm'], info: l => [tr('Schießt mit Pfeilen auf Piraten und Seemonster'), tr('Schwere Harpune: trifft härter und weiter'), tr('Schießt schnell und sehr weit, braucht Munition und zwei Leute'), tr('Schießt schnell und sehr weit, braucht Munition und zwei Leute')][l], cost: [c(6, 4), c(9, 7, 2), c(12, 16, 7)] },
  trupp: { name: 'Bergungstrupp', stages: ['Ruderboot', 'Zwei Boote', 'Bergungskahn'], info: l => tr`${CREW[Math.min(3, l + 1)]} Teile jeden Morgen` + (l ? tr`, dazu ${PURSE[Math.min(3, l + 1)]} Münzen` : ''), cost: [c(5, 0, 0, 1), c(8, 3, 0, 2), c(12, 6, 0, 3)] },
  destille: { name: 'Destille', stages: ['Kupferkessel', 'Doppelkessel', 'Tanklager'], info: l => [tr('Brennt jeden Morgen einen Kanister'), tr('2 Kanister jeden Morgen, jeder füllt drei Viertel vom Tank'), tr('3 Kanister jeden Morgen, dein Boot startet immer vollgetankt'), tr('3 Kanister jeden Morgen, dein Boot startet immer vollgetankt')][l], cost: [c(4, 8, 1), c(6, 11, 3), c(8, 15, 6)] },
  garten: { name: 'Dachgarten', stages: ['Hochbeete', 'Gewächshaus', 'Obstgarten'], info: l => tr`+${GREENS[Math.min(3, l + 1)]} Leben für dich` + ['', tr(', morgens bist du wieder ganz gesund'), tr(', und in Häusern heilst du langsam'), tr(', und in Häusern heilst du langsam')][l], cost: [c(8, 2), c(12, 4, 1), c(16, 7, 3)] },
  presse: { name: 'Munitionsfabrik', stages: ['Werkbank', 'Presse', 'Munitionsfabrik'], info: l => tr`${PRESS[Math.min(3, l + 1)]} Schuss jeden Morgen, Kugeln treffen ${Math.round(PUNCH[Math.min(3, l + 1)] * 100 - 100)} % härter` + (l ? tr(', füllt den Geschützturm nach') : ''), cost: [c(2, 9, 2), c(3, 13, 4), c(5, 17, 7)] },
  ruest: { name: 'Rüstkammer', stages: ['Nähstube', 'Rüstkammer', 'Waffenschmiede'], info: l => [tr('Baut die ganze Treibgutrüstung bis Grün, wertet Waffen bis Grün auf'), tr('Treibgutrüstung und Waffen bis Blau'), tr('Treibgutrüstung und Waffen bis Lila'), tr('Baut die beste Ausrüstung, wertet Waffen bis Lila auf')][l] + tr`, Ausrüstung kostet ${SAVE[Math.min(3, l + 1)]} % weniger`, cost: [c(6, 5, 1), c(10, 10, 4), c(13, 15, 8)] },
  palisade: { name: 'Palisade', stages: ['Holzpfähle', 'Stacheldraht', 'Stahlwand'], info: l => l ? tr('Hält Piraten noch länger auf und reißt ihre Boote auf') : tr('Bei Überfällen brauchen Piraten länger zum Plündern. Die kommen erst ab Kapitel 2'), cost: [c(10, 2), c(15, 5), c(20, 10, 2)] },
};
// Das Lager steht schon da und braucht keinen Bauplatz. Es ist zu Anfang nur eine Hütte. HOLD: so viele Teile passen je Stufe hinein
export const HOLD = [50, 50, 100, 150];
export const HALL = { name: 'Lager', stages: ['Lagerhütte', 'Lagerhaus', 'Lagerhalle'], info: l => l < 3 ? tr`Platz für ${HOLD[l + 1]} Teile statt ${HOLD[l]}` : tr`Platz für ${HOLD[3]} Teile`, cost: [null, c(14, 10), c(22, 20, 4)] };
export const stageName = (k, l) => tr((k === 'lager' ? HALL : BUILD[k])?.stages[l - 1] ?? ['Laterne', 'Doppellicht', 'Flutlicht'][l - 1] ?? '');
export const RAFT = [c(8, 5), c(11, 8, 1), c(14, 11, 2), c(17, 14, 3)], STORY = [c(12, 10, 1), c(18, 16, 4)], CLEAR = c(4, 0, 0, 2);

/* ---------- Bauplätze ---------- */
// Vier Pontons rund um den Kai. Zwei liegen auf offenem Wasser, auf den beiden anderen steht zuerst oft noch ein Haus
const RAFTS = { west: ['im Westen', -150, 14, 150, 170], ost: ['im Osten', 320, 14, 150, 170], sw: ['im Südwesten', 0, 200, 160, 186], so: ['im Südosten', 160, 200, 160, 186] };
export const raftRect = k => { const [, x, y, w, h] = RAFTS[k]; return { x: pier.x + x, y: pier.y + y, w, h, kind: 'ponton', key: k }; };
const lands = S => [Object.keys(S.gone ?? {}).map(Number), (S.decks ?? []).map(raftRect)];
const hits = (a, b, pad) => a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad;
// Karte an den Spielstand anpassen. Liefert true, wenn sich etwas geändert hat
export function settle(S) {
  const key = JSON.stringify([S.gone ?? {}, S.decks ?? []]); if (world.land === key) return false;
  terrain(...lands(S)); world.land = key; return true;
}
const memo = new Map();
// frei, haus (steht noch), ruine (Kran kann sie wegräumen), gebaut oder zu
export function raftState(S, k) {
  if ((S.decks ?? []).includes(k)) return 'gebaut';
  const q = raftRect(k), on = buildings.map((b, i) => i).filter(i => !S.gone?.[i] && hits(q, buildings[i], 6));
  if (q.x < 20 || q.y < 20 || q.x + q.w > W - 20 || q.y + q.h > H - 40) return 'zu';
  if (on.length) return on.every(i => S.clean[i]) ? 'ruine' : 'haus';
  const key = [world.key, k, world.land, Object.keys(S.clean)].join('/'); // kein Einstieg darf dahinter verschwinden
  if (!memo.has(key)) {
    if (memo.size > 60) memo.clear();
    const [gone, decks] = lands(S); terrain(gone, [...decks, q]); const f = flow(HARBOR.x, HARBOR.y);
    memo.set(key, buildings.every((b, i) => S.clean[i] || reaches(f, b.door)) && world.exits.every(([x, y]) => reaches(f, { x, y })) ? 'frei' : 'zu'); terrain(gone, decks);
  }
  return memo.get(key);
}
export const ruinsOn = (S, k) => { const q = raftRect(k); return buildings.map((b, i) => i).filter(i => !S.gone?.[i] && S.clean[i] && hits(q, buildings[i], 6)); };
export const rafts = S => Object.keys(RAFTS).map(k => ({ k, name: 'Ponton ' + RAFTS[k][0], state: raftState(S, k) }));

// Alle Bauplätze in der Reihenfolge, in der sie belegt werden. h: wie hoch über dem Wasser
export function sites(S) {
  const at = (id, x, y, h = 0) => ({ id, x: pier.x + x, y: pier.y + y, h }), out = [at('a', 268, 62), at('b', 268, 148)]; if ((S.extra | 0) < 2) out.push(at('c', 172, 206, 50)); // Terrasse über der Südkante
  for (const k of S.decks ?? []) { const q = raftRect(k); out.push({ id: k, x: q.x + q.w / 2, y: q.y + q.h / 2 + (k[0] === 's' ? 6 : 0), h: 0 }); }
  if (S.hafen.stock > 0) out.push(at('1', 72, 84, 70)); if (S.hafen.stock > 1) out.push(at('2', 172, 104, 150));
  for (let k = 0; k < (S.extra | 0); k++) out.push(at('x' + k, 164, 84 + k * 80)); // ältere Stände hatten mehr gebaut, als am Kai Platz ist
  return out;
}
export const siteOf = (S, k) => { const l = sites(S); return l.find(q => q.id === S.place?.[k]) ?? l[0]; };
export const taken = S => Object.keys(BUILD).filter(k => S.hafen[k] > 0).length;
export const room = S => sites(S).length - taken(S);
export function assign(S, k) { const used = Object.values(S.place ??= {}); S.place[k] = sites(S).find(q => !used.includes(q.id))?.id; }
// Ältere Spielstände: Kran und Werkstatt sind schon da, damit nichts wegfällt
export function upgradeOld(S) {
  const h = S.hafen; if (h.kran === undefined) { h.kran = 1; h.werkstatt = Math.max(1, ...Object.values(S.up), ...Object.values(S.gear)); }
  for (const k of [...Object.keys(BUILD), 'stock']) h[k] ??= 0;
  S.decks ??= []; S.gone ??= {}; S.extra ??= Math.max(0, taken(S) - 2);
  S.mag ??= 0; S.men ??= 0;
  oldPros(S);
  if (!S.place) { S.place = {}; for (const k in BUILD) if (h[k]) assign(S, k); }
}
