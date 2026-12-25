// Das Boot in Stufen: Maße, Geschützplätze und was ein Geschützturm kann. Nur Regeln, gemalt wird in boat-art.js
const c = (holz, schrott, technik = 0, kanister = 0) => Object.fromEntries(Object.entries({ holz, schrott, technik, kanister }).filter(e => e[1]));

export const BOATS = ['Fischerkahn', 'Kutter', 'Patrouillenboot', 'Kanonenboot'];
export const BOAT_COST = [c(8, 6, 3, 2), c(17, 14, 7, 5), c(30, 26, 15, 9)]; // vor dem Rabatt der Werkstatt
// Heck, Bug, halbe Breite und Maßstab beim Zeichnen
export const SHAPE = [{ e: -25, n: 29, w: 13, s: 1 }, { e: -27, n: 32, w: 13.5, s: 1.07 }, { e: -34, n: 35, w: 14.5, s: 1.12 }, { e: -41, n: 40, w: 15.5, s: 1.17 }];
// Wo die Geschützplätze liegen. Die Reihenfolge bleibt gleich, damit ein Turm beim Ausbau auf dem Boot bleibt
export const SLOTS = [[], [['Bug', 20, 0]], [['Bug', 22, 0], ['Heck', -28, 0]], [['Bug', 26, 0], ['Heck links', -33, -7.5], ['Heck rechts', -33, 7.5]]];

export const TURRETS = [null, { range: 250, wait: 1.6, dmg: 40 }, { range: 280, wait: 1.25, dmg: 52 }, { range: 310, wait: 1, dmg: 66 }];
export const TURRET_COST = [c(2, 8, 4, 1), c(3, 13, 7, 2), c(5, 19, 11, 3)];
export const PUNCH = [1, 1.15, 1.3, 1.5]; // bessere Kugeln aus der Munitionsfabrik
export const SPARE = 10; // so viel Schuss lassen die Geschütze immer für dich übrig

// Anstriche aus der Werkstatt: dunkle Seite, helle Seite, Lichtkante. Ohne Eintrag bleibt die Farbe der Bauart
export const PAINTS = {
  natur: { name: 'Original' }, blau: { name: 'Blau', c: ['#173a63', '#2a66a3', '#a9cdec'] }, schwarz: { name: 'Schwarz', c: ['#0b0f12', '#20272c', '#7f8d95'] },
  rot: { name: 'Rot', c: ['#5f1712', '#a32a20', '#eba690'] }, gruen: { name: 'Grün', c: ['#1d3f2a', '#357049', '#b0d6ae'] }, gelb: { name: 'Gelb', c: ['#8a5a14', '#d9a02c', '#ffe9ae'] },
  weiss: { name: 'Weiß', c: ['#8f9a98', '#dfe3da', '#ffffff'] }, lila: { name: 'Lila', c: ['#35204f', '#5f3f8a', '#cdb4ec'] },
};
export const stage = S => S.up.laderaum;
export const slots = S => SLOTS[stage(S)].map(([name, x, y], i) => ({ i, name, x, y, lv: S.guns[i] | 0 }));
// Platz an Bord in Weltkoordinaten
export function slotAt(S, q) {
  const b = S.boat, s = SHAPE[stage(S)].s, k = Math.cos(b.a), l = Math.sin(b.a);
  return [b.x + (q.x * k - q.y * l) * s, b.y + (q.x * l + q.y * k) * s];
}
