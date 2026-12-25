// Porträts für Gespräche: kantig gespachtelte Brustbilder, alles aus Flächen
import { blob, poly } from './paint.js';
import { rng } from './world.js';

const LOOK = {
  nele: { bg: ['#2c4a48', '#48706a'], coat: ['#7a3d34', '#a8604f', '#4a201b'], skin: ['#c98f66', '#e6b58c', '#8a5638'], hair: ['#a9aca4', '#d8dad0'], style: 'dutt', extra: 'schal' },
  bosse: { bg: ['#4a3a24', '#7a5f34'], coat: ['#4f5a3c', '#76835a', '#2d3422'], skin: ['#d6a07a', '#f0c6a0', '#94603f'], hair: ['#8a4a24', '#c0743c'], style: 'muetze', extra: 'bart' },
  yusuf: { bg: ['#5a3020', '#93573a'], coat: ['#d8cfb4', '#f4eed8', '#9a9076'], skin: ['#9a6440', '#c48a5e', '#5f3820'], hair: ['#1f1a18', '#3d3430'], style: 'tuch', extra: 'schnauz' },
  ada: { bg: ['#1f3440', '#3c6272'], coat: ['#c8932b', '#f0cb62', '#7a5418'], skin: ['#6b4630', '#93664a', '#40281a'], hair: ['#17130f', '#3a2f28'], style: 'locken', extra: 'hoerer' },
  oda: { bg: ['#2f3a4a', '#54667f'], coat: ['#4d5d73', '#7b8fa8', '#2b3645'], skin: ['#d6a98a', '#f2cfb4', '#94684c'], hair: ['#e2e0d4', '#ffffff'], style: 'kapuze', extra: 'schal' },
  hinnerk: { bg: ['#1f3c44', '#3f6f78'], coat: ['#b98c2b', '#e3bd55', '#6d5016'], skin: ['#c0805c', '#e2a988', '#7d4c33'], hair: ['#b9b7ac', '#e4e2d8'], style: 'muetze', extra: 'bart' },
  levke: { bg: ['#3a2f45', '#695a7c'], coat: ['#6f3f58', '#a06a86', '#3f2030'], skin: ['#e0b090', '#f6d3b8', '#9c6a4c'], hair: ['#a8482a', '#d8734a'], style: 'lang' },
  ruest: { bg: ['#3a2c22', '#6e5138'], coat: ['#5a3d2a', '#8a6242', '#35221a'], skin: ['#c98f66', '#e6b58c', '#8a5638'], hair: ['#8b8a82', '#c4c3b8'], style: 'kurz', extra: 'bart' },
  kran: { bg: ['#2a3f45', '#4f727a'], coat: ['#b0532f', '#dd7f52', '#6d2f18'], skin: ['#b57b55', '#dca57c', '#7a4a30'], hair: ['#a8854a', '#d6b46e'], style: 'muetze' },
  werkstatt: { bg: ['#233a40', '#3f6a72'], coat: ['#2f6a74', '#559aa4', '#1b3f46'], skin: ['#d6a07a', '#f0c6a0', '#94603f'], hair: ['#8f2d20', '#c9502f'], style: 'tuch' },
  turm: { bg: ['#29362f', '#4b6152'], coat: ['#3d4a38', '#647a58', '#232c20'], skin: ['#8a5638', '#b87f57', '#54331f'], hair: ['#1c1816', '#4a3f38'], style: 'dutt', extra: 'schal' },
  trupp: { bg: ['#17333c', '#2f6472'], coat: ['#24505a', '#43808c', '#143038'], skin: ['#5f3f2b', '#8a6044', '#38241a'], hair: ['#17130f', '#3a2f28'], style: 'kurz', extra: 'schnauz' },
  destille: { bg: ['#4a2f1c', '#8a5a34'], coat: ['#8a5a3c', '#ba8459', '#553422'], skin: ['#e0b090', '#f6d3b8', '#9c6a4c'], hair: ['#d8b25a', '#f2dc98'], style: 'lang' },
  garten: { bg: ['#2b3f28', '#55753f'], coat: ['#5b7a44', '#88aa66', '#384c2a'], skin: ['#c98f66', '#e6b58c', '#8a5638'], hair: ['#5a3a22', '#8a5f3a'], style: 'locken', extra: 'bart' },
  presse: { bg: ['#30333c', '#575d6b'], coat: ['#4a4f5a', '#747b8a', '#2b2f37'], skin: ['#b57b55', '#dca57c', '#7a4a30'], hair: ['#3a281c', '#64452e'], style: 'kurz', extra: 'schnauz' },
  palisade: { bg: ['#3f3222', '#77603f'], coat: ['#93693f', '#c4966a', '#5c4026'], skin: ['#8a5638', '#b87f57', '#54331f'], hair: ['#a8854a', '#d6b46e'], style: 'dutt' },
};
const GUEST = n => { const s = [['#c98f66', '#e6b58c', '#8a5638'], ['#8a5a3c', '#b47e58', '#54331f'], ['#e0b090', '#f6d3b8', '#9c6a4c'], ['#6b4630', '#93664a', '#40281a']][n % 4], c = [['#4c6a72', '#7597a0', '#2a3f45'], ['#6e5a3a', '#9c8358', '#40331f'], ['#5a4a66', '#84708f', '#352b3e'], ['#4f6a48', '#7a9870', '#2c3e28'], ['#8a4a3c', '#b87260', '#542a20']][n % 5], h = [['#3a281c', '#64452e'], ['#1c1816', '#3c342e'], ['#a8854a', '#d6b46e'], ['#8b8a82', '#b9b8ae']][(n * 3 + 1) % 4]; return { bg: ['#2a4044', '#46656a'], coat: c, skin: s, hair: h, style: ['kurz', 'lang', 'kapuze', 'dutt'][(n * 7 + 2) % 4], extra: n % 3 ? '' : 'bart' }; };

export function portrait(cv, who, n = 0) {
  const L = LOOK[who] ?? GUEST(n), r = rng(who.length * 97 + n * 31 + 5), g = cv.getContext('2d'); cv.width = cv.height = 360; g.scale(3, 3);
  const f = (c, ...p) => { g.fillStyle = c; poly(g, p); g.fill(); }, [s, sh, sl] = L.skin, [h, hh] = L.hair;
  g.fillStyle = L.bg[0]; g.fillRect(0, 0, 120, 120);
  for (let k = 0; k < 26; k++) { g.globalAlpha = 0.12 + r() * 0.2; g.fillStyle = r() < 0.6 ? L.bg[1] : '#0e1c20'; blob(g, r() * 120, r() * 120, 10 + r() * 26, 5 + r() * 12, 6, r, 0.4, r() * 3); g.fill(); } g.globalAlpha = 1;
  const glow = g.createRadialGradient(18, 14, 2, 18, 14, 84); glow.addColorStop(0, 'rgba(255,214,130,.45)'); glow.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = glow; g.fillRect(0, 0, 120, 120);
  if (L.style === 'lang') { f(h, [34, 34], [44, 16], [74, 16], [88, 36], [92, 88], [78, 98], [40, 98], [28, 84]); f(hh, [34, 34], [44, 16], [58, 16], [40, 60], [30, 84]); }
  if (L.style === 'locken') for (let k = 0; k < 34; k++) { const a = Math.PI * (0.92 + r() * 1.16), d = 27 + r() * 13; g.fillStyle = k % 3 ? h : hh; blob(g, 60 + Math.cos(a) * d, 46 + Math.sin(a) * d * 0.95, 9, 8, 8, r, 0.3); g.fill(); }
  // Schultern und Jacke
  f(L.coat[2], [4, 120], [10, 98], [38, 84], [82, 84], [110, 98], [117, 120]); f(L.coat[0], [4, 120], [10, 98], [38, 84], [66, 86], [76, 120]); f(L.coat[1], [6, 114], [12, 98], [38, 85], [46, 88], [22, 104], [16, 120]);
  f(sl, [46, 70], [74, 70], [77, 90], [60, 101], [43, 90]); f(s, [46, 70], [62, 70], [60, 98], [43, 90]); // Hals
  f(L.coat[2], [38, 84], [46, 82], [60, 102], [56, 116]); f(L.coat[1], [82, 84], [74, 82], [60, 102], [63, 116]);
  // Gesicht: Licht von links oben
  f(sl, [39, 34], [50, 22], [70, 22], [82, 35], [82, 56], [75, 72], [64, 81], [55, 81], [45, 71], [38, 56]); f(s, [39, 34], [50, 22], [68, 22], [70, 50], [66, 78], [55, 81], [45, 71], [38, 56]); f(sh, [41, 36], [51, 25], [61, 25], [56, 42], [47, 47], [40, 50]);
  f(sh, [43, 55], [51, 53], [53, 62], [47, 67]); f(sl, [35, 46], [40, 45], [41, 58], [37, 56]); f(sl, [80, 45], [86, 45], [84, 58], [80, 58]);
  f(sl, [60, 44], [66, 60], [61, 64], [55, 61]); f(sh, [59, 43], [61, 59], [56, 60]); // Nase
  for (const x of [50, 70]) { f('rgba(20,14,12,.35)', [x - 7, 43], [x + 7, 43], [x + 6, 52], [x - 6, 52]); f('#ece5cf', [x - 5, 48], [x, 45.5], [x + 5, 48], [x, 50.5]); g.fillStyle = '#241a16'; g.beginPath(); g.arc(x + 0.6, 48, 2.3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 0.6, 46.6, 1.2, 1.2); f(who === 'nele' ? '#7d7e78' : h, [x - 7, 42], [x + 5, 39.5], [x + 7, 42], [x - 6, 43.8]); }
  f('#6b2f28', [51, 69], [60, 67.4], [69, 69], [61, 72.6]); f('rgba(255,220,190,.35)', [53, 72.6], [67, 72.6], [61, 74.6]);
  for (let k = 0; k < 40; k++) { g.globalAlpha = 0.08; g.fillStyle = r() < 0.5 ? '#2a1610' : '#ffe6c8'; blob(g, 40 + r() * 42, 26 + r() * 52, 2 + r() * 5, 1 + r() * 2, 5, r, 0.4, r() * 3); g.fill(); } g.globalAlpha = 1;
  if (L.extra === 'bart') { f(h, [40, 56], [48, 65], [60, 64.5], [73, 65], [81, 55], [78, 76], [66, 91], [54, 91], [43, 77]); f(hh, [41, 58], [48, 66], [56, 66], [52, 86], [44, 76]); f('#6b2f28', [53, 70], [61, 68.6], [68, 70], [61, 73]); for (let k = 0; k < 16; k++) { g.strokeStyle = k % 2 ? hh : 'rgba(30,14,6,.5)'; g.lineWidth = 0.9; const x = 45 + k * 2.1; g.beginPath(); g.moveTo(x, 73 + r() * 4); g.lineTo(x + 1 - r() * 2, 84 + r() * 5); g.stroke(); } }
  if (L.extra === 'schnauz') { f(h, [47, 68], [59, 63], [61, 63], [74, 68], [66, 69.5], [60, 67.6], [54, 69.5]); f(hh, [47, 68], [59, 63], [58, 66]); }
  if (L.style === 'kurz') { f(h, [37, 44], [38, 26], [50, 13], [70, 13], [84, 27], [83, 45], [78, 33], [64, 28], [48, 32]); f(hh, [38, 40], [39, 26], [50, 14], [62, 14], [47, 28]); }
  if (L.style === 'lang') { f(h, [37, 50], [40, 24], [58, 15], [80, 24], [84, 50], [76, 34], [60, 24], [46, 36]); f(hh, [38, 46], [41, 25], [57, 16], [48, 32]); }
  if (L.style === 'dutt') { f(h, [66, 10], [80, 5], [90, 13], [86, 24], [74, 24]); f(hh, [67, 10], [79, 6], [76, 16]); f(h, [36, 46], [40, 24], [56, 14], [76, 17], [85, 32], [83, 46], [77, 32], [58, 24], [45, 34]); f(hh, [37, 42], [41, 24], [56, 15], [64, 16], [46, 31]); }
  if (L.style === 'tuch') { f('#8f2d20', [36, 38], [40, 21], [54, 12], [72, 13], [84, 25], [84, 38], [60, 31]); f('#c9502f', [36, 38], [40, 21], [54, 12], [62, 12], [50, 32]); f('#8f2d20', [82, 30], [96, 27], [100, 36], [84, 37]); f('#6b1f16', [84, 34], [95, 42], [88, 50]); for (const [x, y] of [[50, 20], [62, 18], [72, 24], [58, 27]]) { g.fillStyle = '#ecd9b4'; g.fillRect(x, y, 2.4, 2.4); } }
  if (L.style === 'muetze') { f('#2f3f48', [35, 38], [38, 19], [54, 8], [72, 9], [86, 22], [86, 38], [60, 32]); f('#4e6673', [35, 38], [38, 19], [54, 8], [62, 8], [48, 33]); f('#22303a', [33, 40], [35, 31], [60, 25], [87, 31], [88, 40], [60, 34]); f('#3c505c', [33, 40], [35, 31], [60, 25], [58, 34]); }
  if (L.style === 'kapuze') { f(L.coat[2], [30, 74], [30, 32], [46, 10], [74, 9], [92, 32], [91, 74], [83, 60], [81, 36], [70, 23], [50, 23], [39, 36], [38, 62]); f(L.coat[1], [30, 74], [30, 32], [46, 10], [60, 10], [44, 28], [37, 40]); }
  if (L.style === 'locken') for (let k = 0; k < 15; k++) { const a = Math.PI * (1.08 + k / 15 * 0.86); g.fillStyle = k % 3 ? h : hh; blob(g, 60 + Math.cos(a) * 24, 40 + Math.sin(a) * 20, 6.5, 5.5, 8, r, 0.3); g.fill(); }
  if (L.extra === 'hoerer') { g.strokeStyle = '#22333a'; g.lineWidth = 5; g.beginPath(); g.arc(60, 46, 32, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); g.strokeStyle = '#8fa9b4'; g.lineWidth = 1.4; g.beginPath(); g.arc(60, 45, 33, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); for (const x of [25, 83]) { f('#22333a', [x, 40], [x + 11, 38], [x + 12, 60], [x + 1, 61]); f('#5d7a86', [x + 1, 41], [x + 8, 40], [x + 3, 57]); } g.strokeStyle = '#22333a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(30, 60); g.quadraticCurveTo(36, 78, 50, 76); g.stroke(); f('#d9653f', [48, 73], [55, 73], [55, 79], [48, 79]); }
  if (L.extra === 'schal') { f('#3f6b66', [38, 84], [48, 77], [60, 86], [74, 77], [84, 85], [76, 98], [60, 104], [44, 98]); f('#6fa097', [38, 84], [48, 77], [60, 86], [52, 100], [44, 97]); f('#2a4a47', [58, 96], [70, 94], [72, 119], [62, 120]); }
  const v = g.createRadialGradient(56, 50, 40, 60, 60, 88); v.addColorStop(0, 'rgba(6,12,14,0)'); v.addColorStop(1, 'rgba(6,12,14,.6)'); g.fillStyle = v; g.fillRect(0, 0, 120, 120);
}
