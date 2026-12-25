// Alle Töne entstehen im Browser, keine Dateien nötig.
import * as Music from './music.js';
let ac, out, music, motor, motorGain, rain, on = true;
const vol = { musik: 60, klang: 80 }, gain = k => (on ? (vol[k] / 100) ** 1.6 * 0.8 : 0); // leise Stufen feiner als laute
export function start() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ac = new AC(); out = ac.createGain(); out.gain.value = gain('klang'); out.connect(ac.destination);
    music = ac.createGain(); music.gain.value = gain('musik'); music.connect(ac.destination); Music.connect(ac, music);
    motor = ac.createOscillator(); motor.type = 'sawtooth'; motor.frequency.value = 38;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170;
    motorGain = ac.createGain(); motorGain.gain.value = 0; motor.connect(lp).connect(motorGain).connect(out); motor.start();
    const src = ac.createBufferSource(); src.buffer = noiseBuf(2); src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 520;
    rain = ac.createGain(); rain.gain.value = 0.05; src.connect(bp).connect(rain).connect(out); src.start();
  } catch { ac = null; }
}
let nb;
function noiseBuf(s) {
  if (nb) return nb;
  nb = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate);
  const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return nb;
}
const apply = () => { if (ac) { out.gain.setTargetAtTime(gain('klang'), ac.currentTime, 0.03); music.gain.setTargetAtTime(gain('musik'), ac.currentTime, 0.03); } };
export function mute(v) { on = !v; apply(); }
export function volume(k, v) { vol[k] = v; apply(); }
export function pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
export function engine(k, wet, mood = 'tag') {
  if (!ac) return;
  Music.tick(mood);
  motorGain.gain.setTargetAtTime(k > 0.04 ? 0.05 + k * 0.09 : 0, ac.currentTime, 0.12);
  motor.frequency.setTargetAtTime(34 + k * 34, ac.currentTime, 0.12);
  rain.gain.setTargetAtTime(0.02 + wet * 0.17, ac.currentTime, 0.5);
}
// Woher ein Ton kommt: Lautstärke und links oder rechts, gilt für alles, was SOUND[k] gerade erzeugt
let loud = 1, dest = null;
function tone(f, f2, dur, vol, type = 'triangle', delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * loud), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest ?? out); o.start(t); o.stop(t + dur + 0.05);
}
// Stimme eines Untoten: rauer Kehlton, durch zwei Formanten gefiltert, mit Zittern und Luft darin
function voice(f, dur, vol, { to = 0.7, open = 1, rasp = 0.5, shake = 7, delay = 0 } = {}) {
  const t = ac.currentTime + delay, end = t + dur, g = ac.createGain(), sum = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * loud, t + dur * 0.22); g.gain.linearRampToValueAtTime(vol * loud * 0.6, t + dur * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, end);
  const lfo = ac.createOscillator(), depth = ac.createGain(), trem = ac.createGain(); lfo.type = 'triangle'; lfo.frequency.setValueAtTime(shake * 1.3, t); lfo.frequency.linearRampToValueAtTime(shake * 0.7, end);
  depth.gain.value = f * 0.09; lfo.connect(depth); const flutter = ac.createGain(); flutter.gain.value = 0.35; lfo.connect(flutter).connect(trem.gain); trem.gain.value = 0.7;
  for (const [k, type, v] of [[1, 'sawtooth', 0.8], [1.012, 'sawtooth', 0.6], [0.5, 'square', 0.35]]) {
    const o = ac.createOscillator(), q = ac.createGain(); o.type = type; q.gain.value = v; o.frequency.setValueAtTime(f * k * 0.85, t); o.frequency.linearRampToValueAtTime(f * k * 1.12, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(f * k * to, end);
    depth.connect(o.frequency); o.connect(q).connect(sum); o.start(t); o.stop(end);
  }
  const n = ac.createBufferSource(), nv = ac.createGain(); n.buffer = noiseBuf(2); n.loop = true; nv.gain.value = rasp; n.connect(nv).connect(sum); n.start(t, Math.random()); n.stop(end); lfo.start(t); lfo.stop(end);
  for (const [a, b, q, v] of [[380, 620, 5, 1.5], [900, 1250, 7, 0.9], [2300, 2500, 6, 0.3]]) { // Mund geht auf und wieder zu
    const p = ac.createBiquadFilter(), w = ac.createGain(); p.type = 'bandpass'; p.Q.value = q; w.gain.value = v; p.frequency.setValueAtTime(a * open, t); p.frequency.linearRampToValueAtTime(b * open, t + dur * 0.4); p.frequency.linearRampToValueAtTime(a * open * 0.8, end); sum.connect(p).connect(w).connect(trem);
  }
  trem.connect(g).connect(dest ?? out);
}
// Nasses Blubbern und Schmatzen
function gurgle(n, vol, f = 260) { for (let i = 0; i < n; i++) { const q = f * (0.6 + Math.random()); tone(q, q * 1.9, 0.06 + Math.random() * 0.05, vol, 'sine', i * 0.07 + Math.random() * 0.04); } }
function hiss(dur, vol, freq) {
  vol *= loud; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf(2); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.3, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dest ?? out); s.start(t, Math.random()); s.stop(t + dur);
}
const last = {}, R = Math.random, pick = a => a[Math.floor(R() * a.length)];
// Jede Gegnerart hat ihre eigene Stimme: im Vorbeigehen, beim Entdecken, beim Ausholen, beim Sterben
const clicks = (n, vol, f, gap) => { for (let i = 0; i < n; i++) { const t = i * gap * (0.8 + R() * 0.5); tone(f * (1 - i * 0.03), f * 0.5, 0.045, vol, 'square', t); tone(f * 2.7, f * 1.6, 0.025, vol * 0.45, 'triangle', t); } };
const VOICES = {
  jaeger: { moan: () => { clicks(5 + R() * 5, 0.34, 420, 0.075); voice(92, 0.9, 0.22, { to: 1.5, open: 1.5, rasp: 1.4, shake: 30 }); }, windup: () => { clicks(8, 0.4, 620, 0.04); voice(180, 0.55, 0.9, { to: 1.9, open: 1.6, rasp: 1.2, shake: 26 }); }, slain: () => { voice(260, 1.9, 1.1, { to: 0.25, open: 1.6, rasp: 1.4, shake: 24 }); tone(70, 28, 1.4, 0.5, 'sine'); } },
  laeufer: { moan: () => voice(82 + R() * 45, 1.1 + R() * 0.9, 0.5, { to: 0.62, shake: 5 + R() * 4 }), groan: () => { voice(130 + R() * 40, 0.8, 0.85, { to: 0.8, open: 1.25, rasp: 0.9, shake: 13 }); }, windup: () => voice(150, 0.35, 0.6, { to: 1.3, open: 1.3, rasp: 1, shake: 18 }), slain: () => { voice(140, 0.8, 0.7, { to: 0.35, rasp: 1 }); hiss(0.4, 0.35, 350); } },
  spucker: { moan: () => { gurgle(6 + R() * 5, 0.16); voice(110 + R() * 30, 0.9, 0.3, { to: 0.8, open: 0.8, rasp: 1.4, shake: 22 }); }, groan: () => { gurgle(9, 0.25, 340); voice(190, 0.7, 0.6, { to: 1.2, open: 1.1, rasp: 1.5, shake: 26 }); }, windup: () => { gurgle(7, 0.25, 200); voice(100, 0.55, 0.5, { to: 1.8, open: 0.8, rasp: 1.6, shake: 30 }); }, slain: () => { gurgle(14, 0.25, 300); hiss(0.5, 0.5, 900); } },
  brocken: { moan: () => { voice(48 + R() * 12, 1.8, 0.8, { to: 0.7, open: 0.7, rasp: 0.7, shake: 4 }); tone(55, 40, 1.4, 0.2, 'sine'); }, groan: () => { voice(62, 1.4, 1.2, { to: 0.7, open: 0.85, rasp: 1.1, shake: 9 }); tone(70, 38, 1.2, 0.35, 'sine'); }, windup: () => voice(70, 0.6, 1, { to: 1.6, open: 0.8, rasp: 1, shake: 11 }), slain: () => { voice(66, 1.5, 1, { to: 0.4, open: 0.8 }); tone(70, 30, 0.6, 0.5, 'sine', 0.5); } },
  knaeuel: { moan: () => { voice(55, 2, 0.8, { to: 0.8, open: 0.75, shake: 5 }); voice(103, 1.5, 0.5, { to: 0.6, shake: 8, delay: 0.25 }); voice(171, 1.1, 0.35, { to: 0.5, open: 1.3, shake: 12, delay: 0.6 }); }, groan: () => { voice(58, 2, 1.2, { to: 0.7, open: 0.8, rasp: 1, shake: 9 }); voice(131, 1.7, 0.8, { to: 1.2, open: 1.2, rasp: 1, shake: 14 }); voice(214, 1.4, 0.6, { to: 0.5, open: 1.5, shake: 19, delay: 0.15 }); }, windup: () => { voice(75, 0.8, 1, { to: 2, open: 0.9, rasp: 1.2, shake: 14 }); voice(160, 0.7, 0.6, { to: 1.6, open: 1.3, shake: 21 }); }, slain: () => { for (const [f, d] of [[58, 0], [120, 0.3], [205, 0.7]]) voice(f, 2, 0.9, { to: 0.35, rasp: 1.2, delay: d }); hiss(1.4, 0.7, 300); } },
};
VOICES.banshee = { moan: () => { voice(310 + R() * 60, 2, 0.3, { to: 0.7, open: 1.3, rasp: 0.2, shake: 6 }); tone(620, 470, 1.8, 0.05, 'sine', 0.2); }, groan: () => { voice(520, 1.6, 0.9, { to: 0.5, open: 1.7, rasp: 0.5, shake: 9 }); tone(1040, 520, 1.5, 0.1, 'sine'); }, windup: () => { voice(260, 1.1, 0.7, { to: 2.2, open: 1.6, rasp: 0.4, shake: 12 }); tone(330, 990, 1.1, 0.14, 'sine'); }, slain: () => { voice(560, 2.4, 1.1, { to: 0.2, open: 1.7, rasp: 0.6, shake: 10 }); tone(900, 110, 2.2, 0.16, 'sine'); } };
VOICES.irrlicht = { moan: () => { gurgle(5 + R() * 4, 0.2, 150); tone(392, 390, 1.6, 0.05, 'sine'); }, groan: () => { voice(72, 1.6, 1, { to: 0.7, open: 0.8, rasp: 1.2, shake: 10 }); gurgle(9, 0.24, 180); }, windup: () => { tone(392, 784, 0.7, 0.24, 'sine'); tone(588, 1176, 0.7, 0.12, 'sine'); voice(66, 0.6, 0.8, { to: 1.7, open: 0.8, rasp: 1.1, shake: 12 }); }, slain: () => { voice(80, 1.8, 1.1, { to: 0.4, open: 0.8, rasp: 1.3, shake: 12 }); gurgle(16, 0.26, 200); } };
VOICES.waechter = { ...VOICES.brocken, moan: () => { voice(58, 1.5, 0.7, { to: 0.8, open: 0.6, rasp: 1.3, shake: 6 }); hiss(0.3, 0.2, 1500); } };
VOICES.rektor = { ...VOICES.brocken, moan: () => voice(74, 1.7, 0.7, { to: 1.2, open: 0.9, rasp: 0.8, shake: 7 }) };
VOICES.krabbe = { moan: () => clicks(3 + R() * 4, 0.16, 900, 0.06), groan: () => clicks(9, 0.26, 1100, 0.045), windup: () => clicks(6, 0.3, 1500, 0.035), slain: () => { hiss(0.3, 0.7, 1800); clicks(5, 0.3, 500, 0.05); } };
VOICES.panzer = { moan: () => { clicks(5, 0.3, 320, 0.09); tone(50, 38, 1.2, 0.3, 'sine'); }, groan: () => { clicks(10, 0.4, 380, 0.06); voice(52, 1.6, 0.9, { to: 0.7, open: 0.7, rasp: 1.4, shake: 12 }); }, windup: () => { clicks(9, 0.4, 520, 0.045); tone(60, 95, 0.6, 0.4, 'sawtooth'); }, slain: () => { hiss(1, 0.8, 700); clicks(12, 0.4, 300, 0.07); tone(80, 26, 1.6, 0.5, 'sine'); } };
VOICES.qualle = { moan: () => tone(620, 480, 0.9, 0.06, 'sine'), groan: () => { tone(500, 900, 0.5, 0.12, 'sine'); gurgle(4, 0.12, 700); }, windup: () => { for (let i = 0; i < 6; i++) tone(1400 + R() * 1200, 700, 0.05, 0.12, 'square', i * 0.09); }, slain: () => { gurgle(12, 0.24, 520); tone(700, 120, 0.7, 0.2, 'sine'); } };
VOICES.molch = { moan: () => gurgle(4 + R() * 4, 0.16, 180), groan: () => { voice(230, 0.6, 0.6, { to: 0.6, open: 1.5, rasp: 1.6, shake: 28 }); gurgle(5, 0.2); }, windup: () => { hiss(0.35, 0.5, 2400); }, slain: () => { voice(260, 0.7, 0.7, { to: 0.4, open: 1.4, rasp: 1.4, shake: 24 }); gurgle(6, 0.2); } };
// Rauschen im Funk, durch einen schmalen Lautsprecher. words: dahinter spricht jemand, zu leise zum Verstehen
function radio(dur, vol, words = 0) {
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf(2); s.loop = true; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8; vol *= loud;
  g.gain.setValueAtTime(0.0001, t); for (let q = 0.05; q < dur - 0.4; q += 0.18) g.gain.linearRampToValueAtTime(vol * (0.45 + Math.random() * 0.55), t + q); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur);
  if (!words) return; const band = ac.createBiquadFilter(), v = ac.createGain(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.7; v.gain.value = 0.5 * loud; band.connect(v).connect(out);
  for (let w = 0, at = t + 1.5; w < words; w++, at = t + 1.5 + w * 2.3) for (let k = 0, q = at; k < 5 + w % 2; k++) { // helle Silben, der Ton fällt zum Satzende
    const l = 0.13 + Math.random() * 0.09, o = ac.createOscillator(), e = ac.createGain(), p = ac.createBiquadFilter(), h = 330 - k * 9 + Math.random() * 26; o.type = 'sawtooth'; o.frequency.setValueAtTime(h * 0.96, q); o.frequency.linearRampToValueAtTime(h * 1.06, q + l * 0.4); o.frequency.linearRampToValueAtTime(h * 0.94, q + l);
    p.type = 'bandpass'; p.Q.value = 4; p.frequency.setValueAtTime(700 + Math.random() * 500, q); p.frequency.linearRampToValueAtTime(1100 + Math.random() * 1200, q + l); e.gain.setValueAtTime(0.0001, q); e.gain.linearRampToValueAtTime(0.5, q + 0.03); e.gain.linearRampToValueAtTime(0.0001, q + l); o.connect(p).connect(e).connect(band); o.start(q); o.stop(q + l + 0.02); q += l + 0.03 + Math.random() * 0.05;
  }
}
const SOUND = {
  scream: () => { const f = pick([150, 185, 230, 270]), l = 1.5 + R() * 1.1; voice(f, l, 1.5, { to: pick([0.45, 0.6, 1.25]), open: 1.35 + R() * 0.4, rasp: 1.2, shake: 15 + R() * 12 }); if (R() < 0.45) voice(f * 0.62, 1.6, 0.9, { to: 0.6, open: 1.1, rasp: 1, shake: 11, delay: 0.9 + R() * 0.8 }); voice(f * 0.98, l, 0.4, { to: 0.55, open: 1.2, rasp: 0.8, shake: 14, delay: 0.42 }); }, // der letzte ist das Echo zwischen den Häusern
  rauschen: () => radio(4, 0.16), funk: () => { radio(8.6, 0.2, 3); for (const d of [3, 6.2]) { tone(523, 519, 1.8, 0.05, 'sine', d); tone(1318, 1310, 1, 0.018, 'sine', d); } }, kurz: () => { hiss(0.5, 0.7, 2600); for (const d of [0, 0.12, 0.3]) tone(900 - d * 900, 120, 0.09, 0.3, 'square', d); tone(82, 62, 3.4, 0.4, 'sine', 1.9); },
  flut: () => { hiss(4.5, 0.5, 420); tone(52, 40, 4.5, 0.4, 'sine'); tone(110, 104, 3.6, 0.14, 'triangle', 0.8); }, welle: () => { hiss(2.6, 0.35, 520); for (const [f, d] of [[294, 0.6], [349, 1.7], [440, 2.8], [392, 4.1]]) tone(f, f, 1.9, 0.13, 'triangle', d); },
  spit: () => { hiss(0.22, 0.6, 1100); tone(420, 120, 0.18, 0.25, 'triangle'); }, splat: () => { hiss(0.16, 0.5, 600); gurgle(3, 0.2, 420); }, snap: () => hiss(0.12, 0.35, 1400),
  mutate: () => { voice(74, 1.35, 1, { to: 2.4, open: 0.8, rasp: 1.5, shake: 28 }); [0.1, 0.32, 0.5, 0.72, 0.95].forEach(t => tone(700 + R() * 500, 160, 0.05, 0.3, 'square', t)); gurgle(6, 0.18, 200); }, mutated: () => { voice(210, 1.1, 1.2, { to: 0.55, open: 1.5, rasp: 1.4, shake: 21 }); voice(96, 1.3, 0.9, { to: 0.8, open: 0.9, rasp: 1 }); hiss(0.4, 0.5, 800); },
  lurk: () => { tone(48, 44, 4, 0.5, 'sine'); tone(51, 45, 4, 0.35, 'sine', 0.2); for (const t of [1.2, 2.5]) for (let i = 0; i < 5; i++) tone(430, 210, 0.04, 0.12, 'square', t + i * 0.08); }, hunter: () => { voice(240, 2.2, 1.1, { to: 0.5, open: 1.7, rasp: 1.3, shake: 27 }); voice(61, 2.4, 1, { to: 0.7, open: 0.7, rasp: 0.8 }); hiss(1.4, 0.5, 500); tone(41, 36, 3, 0.6, 'sine'); },
  losttrack: () => clicks(4, 0.2, 360, 0.16), hunterdead: () => { tone(60, 26, 2, 0.6, 'sine'); [220, 277, 330, 440].forEach((f, i) => tone(f, f, 1, 0.15, 'triangle', 0.9 + i * 0.14)); },
  flare: () => { hiss(0.2, 0.7, 1200); tone(300, 1500, 0.35, 0.22, 'triangle'); hiss(1.5, 0.3, 3000); }, blast: () => { hiss(0.32, 1, 700); tone(120, 32, 0.32, 0.7, 'square'); hiss(0.1, 0.8, 2200); },
  calm: () => { tone(120, 44, 0.9, 0.2, 'triangle'); hiss(1.4, 0.12, 300); }, overboard: () => { hiss(0.5, 0.7, 500); tone(180, 60, 0.3, 0.35, 'triangle'); gurgle(5, 0.16, 220); },
  zap: () => { for (let i = 0; i < 9; i++) tone(900 + R() * 2200, 300, 0.04, 0.22, 'square', i * 0.035); hiss(0.3, 0.5, 3200); }, block: () => { tone(1240, 900, 0.18, 0.2, 'triangle'); tone(1870, 1500, 0.12, 0.1, 'square'); },
  key: () => [1320, 1760, 2090].forEach((f, i) => tone(f, f, 0.16, 0.14, 'triangle', i * 0.07)), vault: () => { tone(120, 60, 0.5, 0.5, 'square'); hiss(1.2, 0.5, 500); tone(70, 44, 1.3, 0.4, 'sawtooth', 0.35); },
  bell: () => { for (let i = 0; i < 4; i++) { tone(1180, 1170, 0.5, 0.22, 'triangle', i * 0.3); tone(2830, 2800, 0.3, 0.07, 'sine', i * 0.3); } },
  sirene: () => { for (let i = 0; i < 5; i++) { tone(430, 860, 0.55, 0.26, 'sawtooth', i * 1.1); tone(860, 430, 0.55, 0.26, 'sawtooth', i * 1.1 + 0.55); } }, glocke: () => { for (let i = 0; i < 26; i++) { tone(1320, 1300, 0.11, 0.2, 'square', i * 0.1); tone(2640, 2600, 0.08, 0.08, 'triangle', i * 0.1); } },
  strom: () => { tone(220, 28, 1.6, 0.5, 'sawtooth'); hiss(0.5, 0.6, 2600); tone(60, 58, 2.6, 0.2, 'square', 0.2); }, glas: () => { hiss(0.9, 1, 4200); for (let i = 0; i < 22; i++) tone(2400 + R() * 3600, 1800, 0.09, 0.13, 'triangle', R() * 0.8); hiss(2.4, 0.8, 480); },
  thud: () => { hiss(0.3, 0.9, 200); tone(80, 30, 0.45, 0.7, 'sine'); }, tear: () => { hiss(0.7, 0.9, 900); gurgle(8, 0.3, 200); voice(170, 1.2, 0.9, { to: 0.6, open: 1.4, rasp: 1.2, shake: 20 }); },
  stairs: () => { for (let i = 0; i < 5; i++) tone(120 + i * 9, 60, 0.09, 0.35, 'triangle', i * 0.16); hiss(0.7, 0.12, 380); }, floor: () => [330, 415, 494].forEach((f, i) => tone(f, f, 0.45, 0.16, 'triangle', i * 0.1)),
  bossdead: () => { tone(60, 26, 2.2, 0.6, 'sine'); [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 1.1, 0.15, 'triangle', 0.9 + i * 0.13)); }, blue: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, f, 0.8, 0.16, 'triangle', i * 0.09); tone(f * 2, f * 2, 0.5, 0.05, 'sine', i * 0.09); }),
  reel: () => { hiss(0.05, 0.22, 1300); tone(150, 120, 0.06, 0.12, 'square'); }, slip: () => { hiss(0.45, 0.6, 1500); tone(320, 70, 0.4, 0.3, 'sawtooth'); }, switch: () => tone(260, 330, 0.06, 0.16, 'triangle'), click: () => { hiss(0.03, 0.7, 3200); tone(900, 700, 0.03, 0.22, 'square'); },
  part: () => { hiss(0.3, 0.4, 500); [330, 440, 554].forEach((f, i) => tone(f, f, 0.35, 0.16, 'triangle', i * 0.09)); }, jam: () => { hiss(0.3, 0.8, 900); tone(130, 60, 0.4, 0.4, 'square'); }, jammed: () => tone(130, 90, 0.2, 0.25, 'square'),
  wreck: () => { hiss(1.4, 0.8, 300); gurgle(12, 0.25, 220); tone(70, 38, 0.9, 0.45, 'sine'); [262, 330, 392, 523].forEach((f, i) => tone(f, f, 0.8, 0.14, 'triangle', 0.5 + i * 0.1)); }, crash: () => { hiss(1.8, 0.4, 260); tone(90, 34, 1.6, 0.35, 'sawtooth'); }, woken: () => { tone(48, 40, 2.4, 0.5, 'sine'); hiss(0.9, 0.3, 400); },
  good: () => { tone(520, 540, 0.14, 0.2); tone(780, 800, 0.2, 0.16, 'triangle', 0.06); },
  miss: () => tone(170, 90, 0.25, 0.22, 'square'),
  start: () => hiss(0.3, 0.2, 700),
  loot: () => [392, 494, 587].forEach((f, i) => tone(f, f, 0.28, 0.17, 'triangle', i * 0.08)),
  build: () => { hiss(0.12, 0.4, 1800); [294, 370, 440, 587].forEach((f, i) => tone(f, f, 0.35, 0.16, 'triangle', 0.1 + i * 0.09)); },
  tap: () => tone(330, 300, 0.07, 0.12),
  bump: () => { hiss(0.25, 0.5, 260); tone(90, 45, 0.25, 0.4); },
  rise: () => { hiss(0.7, 0.12, 300); if (Math.random() < 0.6) { const f = 70 + Math.random() * 40; tone(f, f * 0.7, 1.1, 0.09, 'sawtooth'); } },
  grab: () => { tone(120, 60, 0.4, 0.3, 'sawtooth'); hiss(0.2, 0.4, 500); },
  ram: () => { hiss(0.25, 0.6, 400); tone(110, 40, 0.2, 0.4); },
  burn: () => hiss(0.5, 0.25, 2400),
  dawn: () => [262, 330, 392, 523].forEach((f, i) => tone(f, f, 1.3, 0.12, 'triangle', i * 0.2)),
  dead: () => { tone(160, 38, 1.8, 0.4, 'sawtooth'); hiss(1.6, 0.4, 300); },
  raid: () => [0, 0.45, 0.9].forEach(d => { tone(233, 220, 0.4, 0.22, 'sawtooth', d); tone(155, 147, 0.4, 0.2, 'square', d); }),
  shot: () => { hiss(0.12, 0.45, 1500); tone(180, 60, 0.12, 0.25, 'square'); }, hit: () => { hiss(0.18, 0.5, 600); tone(130, 60, 0.18, 0.3); },
  salve: () => { hiss(0.16, 0.5, 900); tone(150, 48, 0.17, 0.3, 'square'); },
  bolt: () => { tone(620, 210, 0.13, 0.13, 'sawtooth'); hiss(0.08, 0.2, 2600); }, steal: () => tone(260, 170, 0.22, 0.18, 'square'),
  sunk: () => { hiss(0.9, 0.7, 500); tone(140, 35, 0.8, 0.4, 'sawtooth'); }, raidend: () => [330, 440, 554].forEach((f, i) => tone(f, f, 0.4, 0.14, 'triangle', i * 0.12)),
  ahoi: () => { tone(150, 120, 0.22, 0.12, 'triangle'); hiss(0.3, 0.12, 500); }, leine: () => { tone(120, 62, 0.22, 0.4); hiss(0.3, 0.28, 700); tone(210, 260, 0.3, 0.06, 'sawtooth', 0.12); tone(330, 90, 0.07, 0.22, 'triangle', 0.24); tone(300, 85, 0.07, 0.2, 'triangle', 0.36); },
  door: () => { hiss(0.25, 0.4, 420); tone(95, 60, 0.3, 0.25); }, swing: () => hiss(0.13, 0.3, 1900),
  whack: () => { hiss(0.12, 0.6, 700); tone(150, 55, 0.14, 0.4); gurgle(2, 0.12, 300); },
  bite: () => { hiss(0.2, 0.6, 500); tone(210, 70, 0.25, 0.3, 'sawtooth'); },
  snake: () => { tone(62, 48, 2.2, 0.25, 'sine'); voice(44, 2.2, 0.4, { to: 0.7, open: 0.6, rasp: 0.9, shake: 4 }); },
  retch: () => { gurgle(9, 0.25, 180); voice(70, 0.9, 0.7, { to: 1.7, open: 0.7, rasp: 1.6, shake: 24 }); }, spew: () => { hiss(0.4, 0.8, 1000); tone(320, 90, 0.35, 0.3); gurgle(4, 0.2, 240); }, slimed: () => { hiss(0.3, 0.7, 500); gurgle(8, 0.3, 300); }, plop: () => gurgle(3, 0.12, 300),
  sink: () => { hiss(3, 0.6, 220); tone(60, 24, 3, 0.45, 'sine'); gurgle(22, 0.16, 180); }, haul: () => { hiss(1.2, 0.7, 260); for (const t of [0, 0.4, 0.8]) tone(110, 60, 0.3, 0.3, 'triangle', t); }, hiss: () => hiss(0.8, 0.3, 3200), lunge: () => { hiss(0.6, 0.5, 900); tone(70, 160, 0.5, 0.25, 'sawtooth'); },
  chomp: () => { hiss(0.35, 0.8, 350); tone(100, 35, 0.4, 0.45); }, deep: () => { tone(44, 58, 1.5, 0.45, 'sine'); tone(88, 110, 1.4, 0.12, 'triangle'); }, erupt: () => { hiss(1, 0.8, 600); tone(80, 32, 0.8, 0.45, 'sawtooth'); },
  fin: () => { hiss(0.5, 0.35, 700); tone(70, 52, 0.7, 0.35, 'sine'); }, grow: () => { [147, 196, 233].forEach((f, i) => tone(f, f, 1.6, 0.14, 'triangle', i * 0.22)); hiss(2.4, 0.2, 380); }, scrape: () => hiss(0.1, 0.14, 2200),
  slayn: () => { tone(300, 40, 1.6, 0.3, 'sawtooth'); hiss(1.2, 0.5, 700); },
  magnum: () => { hiss(0.26, 1, 900); tone(130, 30, 0.34, 0.8, 'square'); tone(1900, 500, 0.06, 0.2, 'square'); hiss(0.7, 0.2, 300); }, spin: () => { tone(60, 260, 0.45, 0.22, 'sawtooth'); clicks(9, 0.12, 900, 0.045); }, flame: () => { hiss(0.34, 0.5, 520); hiss(0.2, 0.25, 1500); },
  shriek: () => { voice(640, 1.3, 1.3, { to: 0.8, open: 1.8, rasp: 0.8, shake: 14 }); tone(1250, 900, 1.1, 0.16, 'sawtooth'); hiss(0.9, 0.4, 2600); }, hex: () => { [523, 494, 466].forEach((f, i) => tone(f, f * 1.5, 0.5, 0.12, 'sine', i * 0.08)); hiss(0.5, 0.2, 2200); }, vanish: () => { tone(700, 180, 0.55, 0.16, 'sine'); hiss(0.6, 0.3, 1200); }, appear: () => { tone(180, 520, 0.4, 0.14, 'sine'); hiss(0.4, 0.25, 900); }, pop: () => { tone(880, 220, 0.2, 0.18, 'triangle'); hiss(0.15, 0.3, 2400); }, found: () => { tone(392, 196, 0.5, 0.2, 'triangle'); gurgle(4, 0.2, 220); },
  gun: () => { hiss(0.09, 0.8, 1500); tone(190, 50, 0.1, 0.45, 'square'); }, empty: () => tone(900, 700, 0.05, 0.2, 'square'), reload: () => { hiss(0.05, 0.4, 2600); tone(420, 300, 0.05, 0.2, 'square', 0.02); }, loaded: () => { hiss(0.05, 0.5, 2000); tone(300, 560, 0.06, 0.24, 'square'); tone(620, 420, 0.05, 0.2, 'square', 0.09); }, puff: () => { hiss(0.34, 0.3, 900); setTimeout(() => hiss(0.4, 0.22, 600), 380); }, pro: () => [262, 330, 392].forEach((f, i) => tone(f, f, 0.6, 0.14, 'triangle', i * 0.14)), pick: () => { tone(520, 780, 0.1, 0.22); tone(780, 1040, 0.12, 0.18, 'triangle', 0.08); },
  sighted: () => { for (const t of [0, 0.9]) { tone(146, 140, 0.8, 0.35, 'sawtooth', t); tone(220, 210, 0.8, 0.2, 'sawtooth', t); } },
  evening: () => { for (const t of [0, 1.1]) { tone(392, 388, 1.6, 0.3, 'sine', t); tone(784, 780, 1, 0.1, 'sine', t); } },
  night: () => { for (const t of [0, 1.2, 2.4]) { tone(131, 128, 2, 0.45, 'sine', t); tone(262, 258, 1.4, 0.16, 'triangle', t); } },
  dawning: () => [330, 392, 494].forEach((f, i) => tone(f, f, 1.2, 0.22, 'sine', i * 0.28)),
  secured: () => { for (const t of [0.15, 0.32]) { tone(82, 40, 0.5, 0.6, 'sine', t); } hiss(0.35, 0.4, 900); [[196, 0.6], [247, 0.72], [294, 0.84], [392, 0.96]].forEach(([f, t]) => tone(f, f, 0.5, 0.15, 'triangle', t)); [196, 294, 392, 494, 587].forEach(f => tone(f, f, 2.2, 0.12, 'triangle', 1.3)); tone(1175, 1175, 1.6, 0.05, 'sine', 1.75); },
  overgrow: () => { hiss(2.6, 0.5, 260); [0.1, 0.5, 0.8, 1.3, 1.6, 2].forEach((t, i) => tone(110 + i * 14, 58, 0.34, 0.24, 'sawtooth', t)); tone(55, 49, 3, 0.35, 'sine'); },
  floored: () => { tone(82, 46, 0.4, 0.4, 'sine'); [[294, 0.2], [392, 0.34], [494, 0.48]].forEach(([f, t]) => tone(f, f, 0.8, 0.14, 'triangle', t)); },
  scrap: () => { [0, 0.13, 0.3].forEach((t, i) => { hiss(0.09, 0.4, 2600 - i * 500); tone(520 - i * 90, 210, 0.14, 0.2, 'square', t); }); tone(147, 90, 0.4, 0.25, 'triangle', 0.34); },
  clean: () => { hiss(1.1, 0.5, 420); tone(90, 40, 0.8, 0.3, 'sawtooth'); [294, 370, 440].forEach((f, i) => tone(f, f, 0.9, 0.16, 'triangle', 0.5 + i * 0.16)); },
  treasure: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.5, 0.2, 'triangle', i * 0.1)),
  rumble: () => { hiss(1.8, 0.5, 160); tone(48, 34, 1.8, 0.5, 'sine'); },
  collapse: () => { for (const t of [0, 0.6, 1.1, 1.6]) tone(75, 30, 0.7, 0.5, 'triangle', t); hiss(2.8, 0.9, 320); tone(42, 28, 2.6, 0.5, 'sine'); },
  stow: () => { tone(240 + Math.random() * 60, 120, 0.09, 0.25, 'triangle'); hiss(0.05, 0.25, 900); }, unloaded: () => [392, 494, 587].forEach((f, i) => tone(f, f, 0.28, 0.17, 'triangle', i * 0.08)), aboard: () => hiss(0.16, 0.25, 700),
  knock: () => { for (const t of [0, 0.28, 0.5]) tone(85, 40, 0.16, 0.5, 'triangle', t); },
  dry: () => tone(140, 50, 0.7, 0.25, 'square'), genout: () => tone(300, 45, 1.2, 0.25, 'sawtooth'),
};
// kind: Stimme der Gegnerart. v und pan: wie nah und auf welcher Seite
export function play(k, { kind, v = 1, pan = 0 } = {}) {
  const f = (VOICES[kind] ?? VOICES.laeufer)[k] ?? SOUND[k]; if (!ac || ac.state !== 'running' || !f || v < 0.03) return;
  if (ac.currentTime - (last[k] ?? -9) < 0.07) return;
  last[k] = ac.currentTime; loud = v; dest = null;
  if (pan && ac.createStereoPanner) { dest = ac.createStereoPanner(); dest.pan.value = Math.max(-0.8, Math.min(0.8, pan)); dest.connect(out); const d = dest; setTimeout(() => d.disconnect(), 5000); }
  try { f(); } finally { loud = 1; dest = null; }
}
