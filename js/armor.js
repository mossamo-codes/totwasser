// Drei Rüstungen aus je vier Teilen. Jedes Teil hat eine Farbe von Weiß bis Platin, wie die Waffen.
// Kampf- und Plattenrüstung findet man nur, die Treibgutrüstung baut nur die Rüstkammer, und sie geht höchstens bis Lila
export const SLOTS4 = ['helm', 'weste', 'handschuhe', 'schuhe'];
export const SETS = {
  leicht: { name: 'Kampfrüstung', short: 'l', info: 'Leicht, schnell und leise. Gut für die Nacht.', parts: { helm: 'Kampfhelm', weste: 'Kampfweste', handschuhe: 'Kampfhandschuhe', schuhe: 'Kampfstiefel' } },
  mittel: { name: 'Treibgutrüstung', short: 'm', info: 'Von allem etwas. Du baust sie in der Rüstkammer selbst.', parts: { helm: 'Treibguthelm', weste: 'Treibgutweste', handschuhe: 'Treibguthandschuhe', schuhe: 'Treibgutstiefel' } },
  schwer: { name: 'Plattenrüstung', short: 's', info: 'Am meisten Leben und Abwehr, aber langsamer und lauter.', parts: { helm: 'Plattenhelm', weste: 'Brustplatte', handschuhe: 'Plattenhandschuhe', schuhe: 'Plattenstiefel' } },
};
export const MADE = 4; // so viele Farben schafft die Rüstkammer
// life: Leben dazu, def: Prozent weniger Schaden, speed/tire/load: Faktoren für Tempo, Ausdauer je Schlag und Nachladen, loud: Hörweite des Horchers dazu
const PIECES = {
  leicht: {
    helm: { life: [12, 15, 19, 24, 29, 34] },
    weste: { life: [34, 56, 86, 120, 142, 164] },
    handschuhe: { tire: [0.92, 0.89, 0.86, 0.82, 0.78, 0.74], load: [0.9, 0.86, 0.82, 0.76, 0.72, 0.68] },
    schuhe: { speed: [1.05, 1.07, 1.09, 1.12, 1.14, 1.16] },
  },
  mittel: {
    helm: { life: [12, 16, 20, 26], loud: [20, 15, 15, 10] },
    weste: { life: [40, 64, 96, 130], def: [1, 1, 2, 2], loud: [70, 60, 50, 40] },
    handschuhe: { tire: [0.95, 0.92, 0.89, 0.85], load: [0.93, 0.89, 0.85, 0.79] },
    schuhe: { speed: [1.03, 1.045, 1.06, 1.09], loud: [60, 50, 40, 30] },
  },
  schwer: {
    helm: { life: [16, 20, 25, 30, 36, 42], def: [1, 1, 2, 2, 3, 3], loud: [50, 40, 30, 20, 15, 10] },
    weste: { life: [55, 80, 112, 148, 172, 196], def: [2, 3, 3, 4, 4, 5], speed: [0.94, 0.95, 0.955, 0.965, 0.975, 0.985], tire: [1.15, 1.13, 1.11, 1.09, 1.07, 1.05], loud: [450, 360, 280, 220, 170, 110] },
    handschuhe: { def: [1, 1, 1, 1, 2, 2], tire: [0.97, 0.95, 0.93, 0.9, 0.87, 0.84], load: [0.96, 0.92, 0.88, 0.83, 0.8, 0.77], loud: [50, 40, 30, 20, 15, 10] },
    schuhe: { def: [1, 1, 1, 1, 2, 2], speed: [0.98, 0.985, 0.99, 1, 1.01, 1.02], loud: [200, 160, 130, 100, 70, 40] },
  },
};
// Schlüssel für Beute und Bilder: 'l-helm', 's-weste'
const BY = Object.fromEntries(Object.entries(SETS).map(([k, s]) => [s.short, k]));
export const keyOf = (set, slot) => SETS[set].short + '-' + slot;
export const PARTS = Object.fromEntries(Object.entries(SETS).flatMap(([set, s]) => SLOTS4.map(slot => [keyOf(set, slot), { set, slot, name: s.parts[slot] }])));
export const FOUND = Object.keys(PARTS).filter(k => k[0] !== 'm');
export const isPart = k => k in PARTS;
// Welche Farbe man von einem Teil hat, -1 heißt gar nicht
// S.worn[slot] ist leer, wenn man das Teil abgelegt hat. Es bleibt im Inventar
export const partTier = (S, set, slot) => set === 'mittel' ? S.gear[slot] - 1 : S.fund[set]?.[slot] ?? -1;
export const piece = (S, slot) => { const set = S.worn[slot], tier = partTier(S, set, slot); return tier < 0 ? null : { set, tier, k: keyOf(set, slot) }; };
export const partStats = (set, slot, t) => Object.fromEntries(Object.entries(PIECES[set][slot]).map(([k, v]) => [k, v[Math.min(t, v.length - 1)]]));
export function stats(S) {
  const r = { life: 100, def: 0, speed: 1, tire: 1, load: 1, hear: 250 };
  for (const slot of SLOTS4) { const p = piece(S, slot); if (!p) continue; const q = partStats(p.set, slot, p.tier); r.life += q.life ?? 0; r.def += q.def ?? 0; r.hear += q.loud ?? 0; r.speed *= q.speed ?? 1; r.tire *= q.tire ?? 1; r.load *= q.load ?? 1; }
  return r;
}
// Voller Satz: vier Teile derselben Rüstung. Die schwächste Farbe zählt
export function setLevel(S) { const l = SLOTS4.map(k => piece(S, k)); return l.every(p => p && p.set === l[0].set) ? Math.min(...l.map(p => p.tier)) + 1 : 0; }
// Ältere Stände: Helm, Weste, Handschuhe und Stiefel waren schon selbst gebaut. Ölzeug und Taucherpanzer gab es nur in der Vorschau der 5.0
export function migrateArmor(S) {
  if (S.fund) return;
  for (const k of SLOTS4) S.gear[k] = [0, 1, 3, 4][S.gear[k]] ?? 4; // aus drei Stufen wurden vier Farben, niemand soll dabei schwächer werden
  S.fund = { leicht: {}, schwer: {} }; S.worn = Object.fromEntries(SLOTS4.map(k => [k, 'mittel'])); const t = S.tier ?? {};
  if (t.oel > 0) { S.fund.leicht.weste = t.oel; if (S.suit !== 'panzer' && t.oel >= S.gear.weste - 1) S.worn.weste = 'leicht'; }
  if (t.panzer > 0 || S.suit === 'panzer') { S.fund.schwer.weste = t.panzer | 0; if (S.suit === 'panzer') S.worn.weste = 'schwer'; }
  delete t.oel; delete t.panzer; delete S.suit;
}
// Ein Teil finden: mit der Farbe wie bei den Waffen, bevorzugt etwas, das noch ganz fehlt. Schlechteres als das eigene kommt nie
export function findPart(S, odds, weigh) {
  const none = FOUND.filter(k => partTier(S, PARTS[k].set, PARTS[k].slot) < 0), list = none.length && Math.random() < 0.75 ? none : FOUND;
  for (let n = 0; n < 6; n++) { const k = list[Math.floor(Math.random() * list.length)], t = weigh(odds.map((w, i) => [i, w])), p = PARTS[k]; if (t > partTier(S, p.set, p.slot)) return { k, n: 1, tier: t }; }
  return null;
}
