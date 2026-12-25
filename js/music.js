// Musik entsteht live: ruhige Akkorde und einzelne Töne, im Haus fast nur ein Dröhnen.
// Nachts wird es unheimlich: reibende Halbtöne, Geigen, die langsam wegrutschen, stöhnendes Metall, Flüstern und ab und zu eine verstimmte Spieluhr
const hz = n => 440 * 2 ** ((n - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
const MOODS = {
  tag: { bar: 7, chords: [[50, 57, 65, 69], [46, 53, 62, 65], [43, 55, 58, 62], [45, 52, 60, 64]], notes: [65, 69, 70, 72, 74, 77], plucks: 2.6, pad: 0.052, cut: 760, low: 38 },
  nacht: { bar: 7, chords: [[38, 45, 50, 51], [38, 44, 50, 56], [37, 44, 49, 50], [36, 42, 48, 54]], notes: [], plucks: 0, pad: 0.06, cut: 360, low: 26, dread: 1 },
  hausnacht: { bar: 8, chords: [[33, 34, 45], [32, 38, 44], [33, 39, 46]], notes: [81, 82, 87, 88], plucks: 1, pad: 0.07, cut: 290, pulse: 5, low: 21, dread: 0.8 },
  haus: { bar: 8, chords: [[33, 45, 46], [32, 44, 47], [33, 45, 51]], notes: [81, 82, 87, 88], plucks: 1, pad: 0.077, cut: 310, pulse: 5 },
};
let ac, bus, echo, next = 0, step = 0;
export function connect(ctx, out) {
  ac = ctx; bus = out; next = ac.currentTime + 0.3;
  echo = ac.createDelay(2); echo.delayTime.value = 0.62;
  const back = ac.createGain(), wet = ac.createGain(); back.gain.value = 0.45; wet.gain.value = 0.5;
  echo.connect(back).connect(echo); echo.connect(wet).connect(bus);
}
function voice(f, t, dur, vol, type, attack, cut, wet) {
  const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
  o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 12 - 6; l.type = 'lowpass'; l.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0.0001, t + Math.max(attack, dur * 0.55), dur * 0.16);
  o.connect(l).connect(g).connect(bus); if (wet) g.connect(echo);
  o.start(t); o.stop(t + dur * 1.5);
}
// Ein Ton, der langsam von f nach f2 rutscht und dabei zittert
function slide(f, f2, t, dur, vol, type, cut, shake = 0, wet = true) {
  const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); l.type = 'bandpass'; l.frequency.value = cut; l.Q.value = 0.8;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.55); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  if (shake) { const v = ac.createOscillator(), d = ac.createGain(); v.frequency.value = 5 + Math.random() * 2.5; d.gain.value = shake; v.connect(d).connect(o.detune); v.start(t); v.stop(t + dur + 0.1); }
  o.connect(l).connect(g).connect(bus); if (wet) g.connect(echo); o.start(t); o.stop(t + dur + 0.1);
}
let air; const noise = () => { if (air) return; air = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = air.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
function whisper(t, vol) { // Rauschen durch wandernde Vokale, klingt wie Stimmen hinter der Wand
  noise();
  const n = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = air; n.loop = true; l.type = 'bandpass'; l.Q.value = 7; g.gain.setValueAtTime(0.0001, t);
  let at = t; for (let i = 0; i < 7; i++) { const d = 0.1 + Math.random() * 0.2; l.frequency.setValueAtTime(pick([700, 1100, 1700, 2300]), at); g.gain.linearRampToValueAtTime(vol, at + d * 0.4); g.gain.linearRampToValueAtTime(0.0001, at + d); at += d + Math.random() * 0.09; }
  n.connect(l).connect(g).connect(bus); g.connect(echo); n.start(t, Math.random()); n.stop(at + 0.1);
}
const TUNE = [74, 81, 77, 76, 74, 73, 74]; // die Spieluhr: verstimmt, und die Feder läuft ab
function box(t) { const off = Math.random() * 40 - 50, n = 4 + Math.floor(Math.random() * 4); let at = t; for (let i = 0; i < n; i++) { const f = hz(TUNE[i] + (i === n - 1 && Math.random() < 0.5 ? 1 : 0) + (off - i * 7) / 100); voice(f, at, 2.2, 0.05, 'sine', 0.008, 5000, true); voice(f * 3.01, at, 0.7, 0.012, 'sine', 0.004, 8000, true); at += 0.42 + i * 0.07; } }
// Ab und zu ruft etwas mitten in der Musik: ein Toter, eine Schlange, ein Hai oder der Krake. Fern und mit viel Hall
function cry(t, k) {
  const q = pick(['tot', 'schlange', 'hai', 'krake']);
  if (q === 'tot') { const f = 190 + Math.random() * 90; for (const [m, v] of [[1, 0.2], [1.51, 0.12], [2.02, 0.09]]) { slide(f * m, f * m * 1.28, t, 0.55, v * k, 'sawtooth', 950, 70); slide(f * m * 1.25, f * m * 0.5, t + 0.45, 1.9, v * k, 'sawtooth', 820, 95); } breath(t + 0.1, 2, 1300, 500, 0.12 * k); }
  if (q === 'schlange') { slide(230, 690, t, 1.5, 0.13 * k, 'sawtooth', 1100, 45); slide(690, 170, t + 1.3, 2.3, 0.14 * k, 'sawtooth', 900, 60); breath(t + 0.4, 2.8, 3600, 1500, 0.07 * k); }
  if (q === 'hai') { for (const d of [0, 0.75]) { slide(105, 52, t + d, 1.3, 0.32 * k, 'sawtooth', 210, 80); breath(t + d, 0.9, 700, 180, 0.18 * k); } slide(1500, 900, t + 1.2, 0.8, 0.03 * k, 'square', 1700, 120); }
  if (q === 'krake') { slide(64, 41, t, 3.6, 0.4 * k, 'sawtooth', 130, 60); slide(96, 58, t + 0.3, 3.2, 0.2 * k, 'square', 240, 90); slide(310, 95, t + 0.8, 2.6, 0.08 * k, 'sawtooth', 420, 130); }
}
function breath(t, dur, f, f2, vol) { // heiseres Rauschen, das den Ruf rau macht
  noise(); const n = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = air; n.loop = true; l.type = 'bandpass'; l.Q.value = 2.2; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur); n.connect(l).connect(g).connect(bus); g.connect(echo); n.start(t, Math.random()); n.stop(t + dur + 0.05);
}
let turn = 0, silent = 2; // Takte, die es mindestens still bleibt
function dread(t, bar, k) {
  const top = pick([74, 75, 77, 80]); for (const d of [0, 1, 1.5]) slide(hz(top + d), hz(top + d - pick([0.6, 1, 2])), t + Math.random() * 0.8, bar * 0.95, 0.034 * k, 'sawtooth', 1500, 26); // Geigen, die aneinander reiben
  slide(hz(31), hz(pick([24, 26])), t + bar * 0.35, bar * 0.7, 0.16 * k, 'triangle', 90, 0, false); // der Boden sackt weg
  voice(hz(28), t, 0.8, 0.34 * k, 'sine', 0.015, 170); voice(hz(27), t + 0.34, 0.7, 0.22 * k, 'sine', 0.015, 170); if (Math.random() < 0.6) { const at = t + bar * (0.4 + Math.random() * 0.3); voice(hz(28), at, 0.8, 0.26 * k, 'sine', 0.015, 170); voice(hz(27), at + 0.3, 0.7, 0.18 * k, 'sine', 0.015, 170); } // Herzschlag, der stolpert
  if (silent-- <= 0 && Math.random() < 0.45) { silent = 2 + Math.floor(Math.random() * 3); cry(t + bar * (0.2 + Math.random() * 0.35), k); }
  const q = turn++ % 4; // reihum, damit nie alles auf einmal kommt
  if (q === 0) box(t + bar * 0.3);
  if (q === 1) { const f = 92 + Math.random() * 50, at = t + bar * 0.25; for (const [m, v] of [[1, 0.06], [2.76, 0.045], [5.4, 0.022]]) slide(f * m, f * m * 0.8, at, 3.2, v * k, 'sawtooth', f * m * 1.6, 14); } // Metall stöhnt unter Wasser
  if (q === 2) for (let i = 0; i < 2; i++) whisper(t + bar * (0.2 + i * 0.4), 0.11 * k);
  if (q === 3) slide(hz(62), hz(81), t + bar * 0.35, bar * 0.62, 0.045 * k, 'sawtooth', 1300, 40); // etwas steigt auf und reißt ab
}
export function tick(mood) { // plant immer nur den nächsten Takt
  if (!ac || ac.state !== 'running' || ac.currentTime < next - 0.25) return;
  const m = MOODS[mood], t = Math.max(next, ac.currentTime + 0.05), chord = m.chords[step++ % m.chords.length];
  next = t + m.bar;
  for (const n of chord) { voice(hz(n), t, m.bar * 1.25, m.pad, 'sawtooth', m.bar * 0.35, m.cut); voice(hz(n), t, m.bar * 1.25, m.pad, 'triangle', m.bar * 0.3, m.cut * 2); }
  if (m.low) voice(hz(m.low), t, m.bar * 1.3, 0.09, 'sine', m.bar * 0.4, 160); // tiefes Dröhnen darunter
  for (let i = 0; i < m.plucks; i++) if (Math.random() < 0.8) voice(hz(pick(m.notes)), t + 0.4 + Math.floor(Math.random() * 8) / 8 * (m.bar - 1), 1.8, 0.07, 'triangle', 0.02, 2400, true);
  for (let i = 0; i < (m.pulse || 0); i++) { const at = t + i * m.bar / m.pulse; voice(hz(33), at, 0.5, 0.3, 'sine', 0.02, 200); voice(hz(33), at + 0.24, 0.4, 0.18, 'sine', 0.02, 200); }
  if (m.dread) dread(t, m.bar, m.dread);
}
