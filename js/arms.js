// Waffen und was Gegner fallen lassen
export const ARMS = {
  brechstange: { name: 'Brechstange', reach: 50, arc: 1, wait: 0.5, dmg: 30 },
  messer: { name: 'Messer', reach: 46, arc: 0.9, wait: 0.27, dmg: 24 },
  axt: { name: 'Axt', reach: 54, arc: 1.2, wait: 0.48, dmg: 42 },
  pistole: { name: 'Pistole', gun: true, range: 240, wait: 0.5, dmg: 34, with: 10 },
  gewehr: { name: 'Sturmgewehr', gun: true, range: 280, wait: 0.12, dmg: 18, with: 24 },
};
export const FISTS = { name: 'Fäuste', reach: 42, arc: 0.9, wait: 0.42, dmg: 11 }; // wenn sonst nichts geht
export const MAX_ARMS = 3; // mehr Waffen trägt man nie
export const SHARP = [1, 1.35, 1.75, 2.3]; // Nahkampf-Stufen aus dem Hafen
export const MAX_BAGS = 3;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];

// Farbstufen der Waffen, von Weiß bis Platin. dmg und wait multiplizieren die Grundwerte
export const TIERS = [
  { name: 'Weiß', dmg: 1, wait: 1 }, { name: 'Grün', dmg: 1.2, wait: 0.94 }, { name: 'Blau', dmg: 1.5, wait: 0.85 },
  { name: 'Lila', dmg: 1.8, wait: 0.8 }, { name: 'Orange', dmg: 2.15, wait: 0.74 }, { name: 'Platin', dmg: 2.6, wait: 0.67 },
];
// Wie oft welche Farbe kommt: bei Zombies, in der Truhe im Endraum, beim Knäuel
const ODDS = { zombie: [60, 32, 8, 0, 0, 0], truhe: [22, 44, 26, 7, 1, 0], boss: [0, 0, 50, 32, 14, 4] };
export const tierOf = (S, k = S.weapon) => S.tier?.[k] | 0;
export const itemTier = q => q.tier ?? (q.blue ? 2 : 0);
export const damage = (k, t) => Math.round(ARMS[k].dmg * TIERS[t].dmg);
export const equipped = S => { const w = ARMS[S.weapon] ?? FISTS, t = TIERS[tierOf(S)]; return { ...w, dmg: w.dmg * t.dmg, wait: w.wait * t.wait }; };
// Drei Waffen am Mann, der Rest liegt im Waffenschrank am Hafen. S.rack: [{ k, tier }]
export const carried = S => Object.keys(ARMS).filter(k => S.arms[k]);
export const full = (S, k) => !S.arms[k] && carried(S).length >= MAX_ARMS;
const owned = (S, k) => Math.max(S.arms[k] ? tierOf(S, k) : -1, ...S.rack.filter(q => q.k === k).map(q => q.tier));
export function drop1(S, k) { const q = { k, n: 1, tier: tierOf(S, k), used: 1 }; delete S.arms[k]; delete S.tier[k]; if (S.weapon === k) { S.weapon = bestMelee(S); if (S.weapon === 'faust') nextWeapon(S); } return q; }
export function stash(S, k) { if (!S.arms[k]) return false; const q = drop1(S, k); S.rack.push({ k, tier: q.tier }); return true; }
export function fetchArm(S, i) { const q = S.rack[i]; if (!q || full(S, q.k)) return false; S.rack.splice(i, 1); if (S.arms[q.k]) stash(S, q.k); S.arms[q.k] = 1; S.tier[q.k] = q.tier; S.weapon = q.k; return true; }
// Zerlegen: Grundteile je Waffe, jede Farbstufe bringt einen Schrott mehr, jede zweite dazu ein Stück Technik. Die Teile gehen direkt ins Lager
const SCRAP = { brechstange: { schrott: 1 }, messer: { schrott: 1 }, axt: { holz: 1, schrott: 1 }, pistole: { schrott: 1, technik: 1 }, gewehr: { schrott: 2, technik: 1 } };
export const scrapOf = q => { const c = SCRAP[q.k], t = q.tier | 0, tech = (c.technik | 0) + Math.floor(t / 2); return { ...c, schrott: c.schrott + t, ...(tech ? { technik: tech } : {}) }; };
export function scrapArm(S, i) { const q = S.rack[i]; if (!q) return null; const got = scrapOf(q); S.rack.splice(i, 1); for (const k in got) S.store[k] += got[k]; return got; }
const weigh = (list, r = rnd() * list.reduce((n, c) => n + c[1], 0)) => { for (const [k, w] of list) if ((r -= w) < 0) return k; return list.at(-1)[0]; };
// Eine Waffe, die besser ist als das, was man hat, sonst nichts
function find(S, from, list, tries = 1) {
  while (tries--) { const k = weigh(list), t = weigh(ODDS[from].map((w, i) => [i, w])); if (t > owned(S, k)) return { k, n: 1, tier: t }; }
  return null;
}
// Nächste Waffe, die man besitzt. Schusswaffen ohne Munition werden übersprungen.
export function nextWeapon(S) {
  const all = Object.keys(ARMS).filter(k => S.arms[k] && (!ARMS[k].gun || S.ammo > 0)), i = all.indexOf(S.weapon);
  S.weapon = all[(i + 1) % all.length] ?? 'faust';
}
export function bestMelee(S) { return ['axt', 'messer', 'brechstange'].filter(k => S.arms[k]).sort((a, b) => tierOf(S, b) - tierOf(S, a))[0] ?? 'faust'; }

// Jeder Zombie lässt etwas fallen. Waffen und Taschen gibt es vor allem in den Endräumen.
export function drop(S) {
  S.dry++;
  if (S.stats.kills === 1 || S.dry >= 14 || rnd() < 0.07) {
    const list = [['messer', 4], ['axt', 4], ['pistole', 3], ['gewehr', S.day > 1 ? 2 : 0.4], ['brechstange', 1]], own = list.filter(([k]) => owned(S, k) < 0);
    const got = S.bags < MAX_BAGS && rnd() < 0.07 ? { k: 'tasche', n: 1 } : find(S, 'zombie', own.length && rnd() < 0.6 ? own : list, 3);
    if (got) { S.dry = 0; return got; }
  }
  const r = rnd();
  if (r < 0.36) return { k: 'munition', n: 5 + Math.floor(rnd() * 6) };
  if (r < 0.5) return { k: 'verband', n: 1 };
  if (r < 0.62) return { k: 'muenzen', n: 1 + Math.floor(rnd() * 4) };
  return { k: pick(['holz', 'holz', 'schrott', 'schrott', 'schrott', 'technik', 'kanister']), n: 1 };
}
// Truhe im Endraum: immer Munition und Material, oft eine Waffe, ab und zu eine Tasche.
// Die erste Truhe hat sicher etwas davon, danach spätestens jede zweite. Beim Knäuel ist es immer eine Waffe ab Blau.
export function treasure(S, big) {
  const list = [['axt', 3], ['gewehr', big || S.day > 1 ? 3 : 1], ['pistole', 3], ['messer', 2]];
  if (big) return [find(S, 'boss', list, 40) ?? { k: 'technik', n: 4 }, { k: 'munition', n: 18 + Math.floor(rnd() * 10) }, { k: 'verband', n: 1 }, { k: 'technik', n: 2 }, { k: 'schrott', n: 1 }, { k: 'holz', n: 1 }];
  const out = [{ k: 'munition', n: 8 + Math.floor(rnd() * 7) }, { k: 'technik', n: 1 }, { k: pick(['holz', 'schrott', 'kanister']), n: 1 }];
  if (++S.luck >= 2 || rnd() < 0.45) {
    const own = list.filter(([k]) => owned(S, k) < 0), got = S.bags < MAX_BAGS && rnd() < 0.28 ? { k: 'tasche', n: 1 } : find(S, 'truhe', own.length && rnd() < 0.6 ? own : list, 12);
    if (got) { S.luck = 0; return [got, ...out]; }
  }
  return [...out, { k: 'verband', n: 1 }];
}
