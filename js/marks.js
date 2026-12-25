// Orientierung draußen: Signalbojen an den Straßenkreuzungen zeigen zum Hafen, Rauch steigt von Orten auf, die zählen
import { MALL, ISLE, world, W, H, HARBOR, buildings, solids, X0, Y0, CW, CH } from './world.js';
import { findOf } from './game.js';
// Die Farbe der Boje sagt, in welchem Teil der Stadt man ist, vom Hafen aus gesehen
export const QUARTERS = [['Osten', '#e3bd55'], ['Süden', '#7fc48a'], ['Westen', '#e0694a'], ['Norden', '#8fc4e8']];
export const quarter = (x, y) => (Math.round(Math.atan2(y - HARBOR.lampY, x - HARBOR.lampX) / (Math.PI / 2)) + 4) % 4;
let list = [], key = '';
export function signals() {
  if (key === world.key) return list; key = world.key; list = [];
  const put = (x, y) => { const far = Math.hypot(x - HARBOR.lampX, y - HARBOR.lampY); if (far > 560 && x > 60 && y > 60 && x < W - 60 && y < H - 60 && !solids.some(b => x > b.x - 24 && x < b.x + b.w + 24 && y > b.y - 24 && y < b.y + b.h + 24)) list.push({ x, y, q: quarter(x, y), a: Math.atan2(HARBOR.y - y, HARBOR.x - x) }); };
  for (let i = 0; i <= world.cols; i++) for (let j = 0; j <= world.rows; j++) if ((i + j) % 2 === 0) put(X0 + i * CW + 30, Y0 + j * CH + 30);
  if (world.wide) for (let x = world.city + 420; x < W; x += 860) for (let y = 380; y < H; y += 820) put(x + (y % 3) * 60, y);
  return list;
}
// Rauchzeichen: weiß Hafen, orange Kaufhaus, blau Kehrwieder, rot Fachleute, schwarz ein Absturz
export function smokes(S) {
  const l = [{ x: HARBOR.lampX, y: HARBOR.lampY - 6, c: 'weiss' }], m = buildings[MALL], k = buildings[ISLE];
  if (m) l.push({ x: m.x + m.w / 2, y: m.y + m.h / 2, c: 'orange' });
  if (k) l.push({ x: k.x + k.w / 2, y: k.y + k.h / 2, c: 'blau' });
  for (const e of S.guests ?? []) { const d = buildings[e.i]?.door; if (d) l.push({ x: d.x, y: d.y, c: 'rot' }); }
  for (const s of S.spots) if (s.loot.length && findOf(s).big > 1) l.push({ x: s.x, y: s.y, c: 'schwarz' });
  return l;
}
