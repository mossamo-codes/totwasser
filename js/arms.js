// Waffen und was Gegner fallen lassen
export const ARMS = {
  brechstange: { name: 'Brechstange', reach: 50, arc: 1, wait: 0.5, dmg: 30 },
  messer: { name: 'Messer', reach: 46, arc: 0.9, wait: 0.27, dmg: 24 },
  axt: { name: 'Axt', reach: 54, arc: 1.2, wait: 0.48, dmg: 42 },
  pistole: { name: 'Pistole', gun: true, range: 240, wait: 0.5, dmg: 34, with: 10 },
  gewehr: { name: 'Sturmgewehr', gun: true, range: 280, wait: 0.12, dmg: 18, with: 24 },
};
export const SHARP = [1, 1.35, 1.75, 2.3]; // Nahkampf-Stufen aus dem Hafen
export const MAX_BAGS = 3;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];

// Blaue Waffen gibt es nur bei den Knäueln in den großen Häusern
export const isBlue = (S, k = S.weapon) => !!S.rare?.[k];
export const equipped = S => { const w = ARMS[S.weapon]; return isBlue(S) ? { ...w, dmg: w.dmg * 1.5, wait: w.wait * 0.85 } : w; };
// Nächste Waffe, die man besitzt. Schusswaffen ohne Munition werden übersprungen.
export function nextWeapon(S) {
  const all = Object.keys(ARMS).filter(k => S.arms[k] && (!ARMS[k].gun || S.ammo > 0)), i = all.indexOf(S.weapon);
  S.weapon = all[(i + 1) % all.length] ?? 'brechstange';
}
export function bestMelee(S) { const l = ['axt', 'messer', 'brechstange']; return l.find(k => isBlue(S, k)) ?? l.find(k => S.arms[k]); }

// Jeder Zombie lässt etwas fallen. Waffen und Taschen gibt es vor allem in den Endräumen.
export function drop(S) {
  S.dry++;
  const chances = [['messer', 4], ['axt', 4], ['pistole', 3], ['gewehr', S.day > 1 ? 2 : 0.4]].filter(([k]) => !S.arms[k]);
  if (S.bags < MAX_BAGS) chances.push(['tasche', 0.8]);
  if (chances.length && (S.stats.kills === 1 || S.dry >= 14 || rnd() < 0.06)) {
    S.dry = 0;
    let r = rnd() * chances.reduce((n, c) => n + c[1], 0);
    for (const [k, w] of chances) if ((r -= w) <= 0) return { k, n: 1 };
  }
  const r = rnd();
  if (r < 0.36) return { k: 'munition', n: 5 + Math.floor(rnd() * 6) };
  if (r < 0.5) return { k: 'verband', n: 1 };
  return { k: pick(['holz', 'holz', 'schrott', 'schrott', 'schrott', 'technik', 'kanister']), n: 1 };
}
// Truhe im Endraum: immer Munition und Material, ab und zu eine Tasche oder eine Waffe, die noch fehlt.
// Die erste Truhe hat sicher eine, danach spätestens jede dritte.
export function treasure(S, big) {
  if (big) { // bewacht vom Knäuel: immer eine blaue Waffe, solange noch eine fehlt
    const l = ['axt', 'gewehr', 'pistole', 'messer'].filter(k => !isBlue(S, k)), mats = ['technik', 'technik', 'schrott', 'holz'].map(k => ({ k, n: 1 }));
    return [{ k: 'munition', n: 18 + Math.floor(rnd() * 10) }, { k: 'verband', n: 1 }, ...mats, l.length ? { k: pick(l), n: 1, blue: 1 } : { k: 'technik', n: 1 }];
  }
  const out = [{ k: 'munition', n: 8 + Math.floor(rnd() * 7) }, { k: 'technik', n: 1 }, { k: pick(['holz', 'schrott', 'kanister']), n: 1 }];
  const gear = [['pistole', 3], ['gewehr', S.day > 1 ? 3 : 1], ['axt', 2], ['messer', 1]].filter(([k]) => !S.arms[k]);
  if (S.bags < MAX_BAGS) gear.push(['tasche', 3.5]);
  if (gear.length && (++S.luck >= 3 || rnd() < 0.35)) {
    S.luck = 0; let r = rnd() * gear.reduce((n, c) => n + c[1], 0);
    for (const [k, w] of gear) if ((r -= w) <= 0) return [...out, { k, n: 1 }];
  }
  return [...out, { k: 'verband', n: 1 }];
}
