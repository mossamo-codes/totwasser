// Wetter: Jeder Tag ist sonnig, bewölkt oder bringt Regen. Etwa alle sieben Tage zieht Nebel auf, am Tag oder in der Nacht.
// S.sky: Wetter des Tages, from und to sind der Schauer in Sekunden. S.fog: der nächste Nebel, at und len stehen erst am Tag selbst fest
const rnd = Math.random, clamp = v => Math.max(0, Math.min(1, v)), span = (t, a, b, rise) => clamp(Math.min((t - a) / rise, (b - t) / rise));
export const RHYTHM = 7;
export function newSky(S, day, night) {
  const q = rnd(), kind = S.day === 1 || q < 0.4 ? 'sonne' : q < 0.6 ? 'wolken' : 'regen', from = 10 + rnd() * 110;
  S.sky = { kind, from, to: from + 100 + rnd() * 90, wet: rnd() < 0.6 ? 1 : 0 };
  S.fog ??= { day: 4 + Math.floor(rnd() * 3) };
  if (S.fog.day < S.day) S.fog = { day: S.fog.day + RHYTHM - 1 + Math.floor(rnd() * 3) };
  if (S.fog.day < S.day) S.fog = { day: S.day };
  if (S.fog.day === S.day && S.fog.at === undefined) { const dark = rnd() < 0.4; Object.assign(S.fog, { at: dark ? day + 10 + rnd() * 20 : 55 + rnd() * 60, len: dark ? Math.min(125, night - 40) : 105 + rnd() * 30 }); }
}
// Alles von 0 bis 1
export const fogAt = S => S.fog?.day === S.day && S.fog.at !== undefined ? span(S.t, S.fog.at, S.fog.at + S.fog.len, 12) : 0;
export const rainAt = (S, dark = 0) => S.sky ? Math.max(S.sky.kind === 'regen' ? span(S.t, S.sky.from, S.sky.to, 14) * (1 - dark) : 0, S.sky.wet * dark) : dark;
export const sunAt = (S, dark = 0) => (1 - dark) * (S.sky?.kind === 'sonne' ? 1 : S.sky?.kind === 'regen' ? 0.35 * (1 - rainAt(S)) : 0.12) * (1 - fogAt(S));
export const foggy = S => fogAt(S) > 0.5;
