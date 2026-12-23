// Musik entsteht live: ruhige Akkorde und einzelne Töne, nachts tiefer und mit Puls, im Haus fast nur ein Dröhnen
const hz = n => 440 * 2 ** ((n - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
const MOODS = {
  tag: { bar: 7, chords: [[50, 57, 65, 69], [46, 53, 62, 65], [53, 57, 60, 69], [48, 55, 64, 67]], notes: [69, 72, 74, 77, 79, 81], plucks: 3, pad: 0.05, cut: 900 },
  nacht: { bar: 6, chords: [[38, 50, 53, 57], [38, 50, 56, 59], [36, 48, 51, 55], [37, 49, 52, 56]], notes: [62, 65, 68, 69, 74], plucks: 1, pad: 0.065, cut: 480, pulse: 4 },
  haus: { bar: 8, chords: [[33, 45, 46], [32, 44, 47], [33, 45, 51]], notes: [81, 82, 87, 88], plucks: 1, pad: 0.075, cut: 340, pulse: 5 },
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
export function tick(mood) { // plant immer nur den nächsten Takt
  if (!ac || ac.state !== 'running' || ac.currentTime < next - 0.25) return;
  const m = MOODS[mood], t = Math.max(next, ac.currentTime + 0.05), chord = m.chords[step++ % m.chords.length];
  next = t + m.bar;
  for (const n of chord) { voice(hz(n), t, m.bar * 1.25, m.pad, 'sawtooth', m.bar * 0.35, m.cut); voice(hz(n), t, m.bar * 1.25, m.pad, 'triangle', m.bar * 0.3, m.cut * 2); }
  for (let i = 0; i < m.plucks; i++) if (Math.random() < 0.8) voice(hz(pick(m.notes)), t + 0.4 + Math.floor(Math.random() * 8) / 8 * (m.bar - 1), 1.8, 0.07, 'triangle', 0.02, 2400, true);
  for (let i = 0; i < (m.pulse || 0); i++) { const at = t + i * m.bar / m.pulse; voice(hz(33), at, 0.5, 0.3, 'sine', 0.02, 200); voice(hz(33), at + 0.24, 0.4, 0.18, 'sine', 0.02, 200); }
}
