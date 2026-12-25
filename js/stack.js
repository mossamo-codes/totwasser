// Stapeln: Bis zu fünf gleiche Teile teilen sich einen Platz. Die Listen bleiben einfach, ein Eintrag je Teil
export const STACK = 5;
const count = (l, k) => { let n = 0; for (const q of l) if (q === k) n++; return n; };
export const filled = l => { let n = 0; for (const k of new Set(l)) n += Math.ceil(count(l, k) / STACK); return n; };
// Wie viele Teile von k noch hineingehen: der angefangene Stapel und die freien Plätze
export const fits = (l, room, k) => Math.max(0, room - filled(l)) * STACK + (STACK - count(l, k) % STACK) % STACK;
// Ein Eintrag je belegtem Platz, fürs Bild vom Boot
export const piles = l => [...new Set(l)].flatMap(k => Array(Math.ceil(count(l, k) / STACK)).fill(k));
