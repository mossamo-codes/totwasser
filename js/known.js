// Was man schon erkundet hat. S.known ist ein Raster aus Zeilen mit 0 und 1, so passt es ins Speichern und wächst mit der Karte
import { W, H, HARBOR, buildings } from './world.js';
export const GRID = 80;
export const size = () => [Math.ceil(W / GRID), Math.ceil(H / GRID)];
export function reveal(S, x, y, r) {
  const [w, h] = size(), l = S.known ??= []; let n = 0;
  for (let j = Math.max(0, Math.floor((y - r) / GRID)); j <= Math.min(h - 1, Math.floor((y + r) / GRID)); j++) {
    const row = (l[j] ?? '').padEnd(w, '0').split('');
    for (let i = Math.max(0, Math.floor((x - r) / GRID)); i <= Math.min(w - 1, Math.floor((x + r) / GRID)); i++) if (row[i] === '0' && Math.hypot((i + 0.5) * GRID - x, (j + 0.5) * GRID - y) < r) { row[i] = '1'; n++; }
    l[j] = row.join('');
  }
  for (let j = 0; j < h; j++) l[j] ??= '';
  S.mapped = (S.mapped | 0) + n; return n;
}
export const known = (S, x, y) => S.known?.[Math.floor(y / GRID)]?.[Math.floor(x / GRID)] === '1';
export const SIGHT = 330;
// Am Anfang kennt man nur den eigenen Hafen. Ältere Stände kennen dazu jedes Haus, in dem sie schon waren
export function startMap(S) {
  reveal(S, HARBOR.lampX, HARBOR.lampY, 470); reveal(S, S.boat.x, S.boat.y, SIGHT);
  for (const i of new Set([...Object.keys(S.clean ?? {}), ...Object.keys(S.gone ?? {}), ...Object.keys(S.houses ?? {}), ...Object.keys(S.over ?? {})])) { const b = buildings[i]; if (b?.door) reveal(S, b.door.x, b.door.y, SIGHT); }
}
let at = '';
export function explore(S) { const b = S.boat, k = Math.floor(b.x / 40) + ',' + Math.floor(b.y / 40) + S.map + W; if (k === at && S.known) return; at = k; reveal(S, b.x, b.y, SIGHT); }
