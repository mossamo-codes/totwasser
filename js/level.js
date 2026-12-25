import { reached } from './quests.js';
// Schwierigkeit. many: wie viele Gegner, life: wie viel sie in Häusern aushalten, sea: dasselbe auf dem Wasser, hit: wie hart sie treffen.
// ruhe: wie viel länger sie zum Ausholen und Verschnaufen brauchen, boat: wie viel Schaden das Boot nimmt, beides ohne Angabe 1.
// bag: Anteil der Sachen, der nach dem Sterben im Beutel liegt. 0 heißt kein Beutel, dann geht es am Morgen weiter.
// over: Wer stirbt, fängt ganz von vorn an, und eine Karte gibt es auch nicht
export const LEVELS = {
  leicht: { name: 'Leicht', many: 0.7, life: 0.95, sea: 0.7, hit: 0.6, ruhe: 1.3, boat: 0.7, bag: 1, info: 'Weniger Gegner. Sie holen langsamer aus und treffen viel schwächer. Stirbst du, liegt alles, was du dabeihattest, in einem Beutel an der Stelle.' },
  mittel: { name: 'Mittel', many: 1, life: 1.3, sea: 1, hit: 1, bag: 0.5, info: 'So ist das Spiel gedacht. Stirbst du, liegt nur eine zufällige Hälfte deiner Sachen im Beutel. Der Rest ist weg.' },
  schwer: { name: 'Schwer', many: 1.5, life: 1.7, sea: 1.4, hit: 1.15, bag: 0, info: 'Deutlich mehr Gegner, und sie halten mehr aus. Stirbst du, gibt es keinen Beutel, und du fängst wieder am Morgen an.' },
  hardcore: { name: 'Hardcore', many: 1.7, life: 1.9, sea: 1.6, hit: 1.3, bag: 0, over: 1, info: 'Ein Leben, keine Karte und die stärksten Gegner. Stirbst du, ist der Spielstand weg und du fängst ganz von vorn an.' },
};
// Wer die Insel erreicht hat, bekommt es überall mit stärkeren Gegnern zu tun
const FAR = { leicht: { many: 1, life: 1.2, sea: 1.2, hit: 1.1 }, sonst: { many: 1.15, life: 1.3, sea: 1.3, hit: 1.15 } };
const HARDER = Object.fromEntries(Object.entries(LEVELS).map(([k, q]) => [k, { ...q, ...Object.fromEntries(Object.entries(FAR[k] ?? FAR.sonst).map(([n, f]) => [n, q[n] * f])) }]));
export const level = S => { const l = S.town && reached(S, 'oda') ? HARDER : LEVELS; return l[S.level] ?? l.mittel; };
// Mit jedem Tag werden die Toten etwas zäher, damit bessere Waffen nicht alles auf einen Schlag erledigen
export const age = S => Math.min(1.7, 0.85 + S.day * 0.05);
