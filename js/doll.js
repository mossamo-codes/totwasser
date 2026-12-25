// Die eigene Figur von vorn, fürs Inventar: Jedes Rüstungsteil, Rucksack und Waffe sieht man an ihr.
// Gemalt wie die Porträts, aus kantigen Flächen mit Licht von links oben
import { blob, poly } from './paint.js';
import { rng } from './world.js';
import { weaponArt, HOLD, HUES } from './figures.js';
import { piece } from './armor.js';

const W = 150, H = 212;
export function doll(cv, S, tier = 0) {
  const g = cv.getContext('2d'), r = rng(77), { gear } = S, on = Object.fromEntries(['helm', 'weste', 'handschuhe', 'schuhe'].map(k => [k, piece(S, k)])), is = (k, set) => on[k]?.set === set, z = 3; cv.width = W * z; cv.height = H * z; g.scale(z, z); g.translate(W / 2, 0);
  const f = (c, ...p) => { g.fillStyle = c; poly(g, p); g.fill(); };
  const hueOf = k => HUES[on[k]?.tier | 0];
  const bolt = (x, y) => { g.fillStyle = 'rgba(12,18,20,.7)'; g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6); g.fillStyle = 'rgba(235,240,225,.7)'; g.fillRect(x - 0.8, y - 0.8, 0.8, 0.8); };
  // Hintergrund: ein Lichtfleck auf dunklem Wasser
  g.fillStyle = '#17343b'; g.fillRect(-W / 2, 0, W, H); for (let k = 0; k < 34; k++) { g.globalAlpha = 0.1 + r() * 0.16; g.fillStyle = r() < 0.55 ? '#2c5a60' : '#0d2126'; blob(g, (r() - 0.5) * W, r() * H, 12 + r() * 26, 5 + r() * 12, 6, r, 0.4, r() * 3); g.fill(); } g.globalAlpha = 1;
  const q = g.createRadialGradient(-26, 40, 4, -10, 80, 120); q.addColorStop(0, 'rgba(255,214,130,.36)'); q.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = q; g.fillRect(-W / 2, 0, W, H);
  g.fillStyle = 'rgba(6,14,16,.55)'; g.beginPath(); g.ellipse(4, 198, 42, 8, 0, 0, 7); g.fill();
  { // Rucksack schaut hinter den Schultern hervor
    const n = gear.rucksack, w = 25 + n * 3.5, top = 50 - n * 4, [a, b] = [['#5a4430', '#7d6145'], ['#4f4a30', '#77704a'], ['#3d4a38', '#5f7156'], ['#2f3d40', '#52676b']][n];
    f(a, [-w, 112], [-w, top + 6], [-w + 7, top], [w - 7, top], [w, top + 6], [w, 112]); f(b, [-w, 112], [-w, top + 6], [-w + 7, top], [-4, top], [-14, 112]);
    f('#6d745c', [-w + 2, top - 7], [w - 2, top - 7], [w, top], [w - 2, top + 5], [-w + 2, top + 5], [-w, top]); f('#949c7c', [-w + 2, top - 7], [w - 2, top - 7], [w - 4, top - 3], [-w + 4, top - 3]); for (const x of [-w * 0.55, w * 0.55]) { g.fillStyle = '#2f2418'; g.fillRect(x - 1.5, top - 7, 3, 13); }
  }
  /* ---------- Werkzeug ---------- */
  const mix = (c, k) => { const n = parseInt(c.slice(1), 16), v = k < 0 ? 0 : 255, a = Math.abs(k); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(q => Math.round(q + (v - q) * a)).join()})`; };
  const trace = p => poly(g, p), flip = p => p.map(([x, y]) => [-x, y]);
  // Eine gewölbte Fläche: Licht von links oben, dunkle Kante, heller Grat
  const plate = (c, p, { hi = 0.42, lo = -0.5, edge = true } = {}) => {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), q = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.9 + 1, y0 + (y1 - y0) * 0.8 + 1);
    q.addColorStop(0, mix(c, hi)); q.addColorStop(0.34, mix(c, hi * 0.25)); q.addColorStop(0.62, c); q.addColorStop(1, mix(c, lo)); trace(p); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(5,9,11,.85)'; g.lineWidth = 0.9; g.lineJoin = 'round'; g.stroke();
    if (edge) { g.strokeStyle = 'rgba(255,255,248,.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(p[0][0] + 0.7, p[0][1] + 0.8); g.lineTo(p[1][0] + 0.2, p[1][1] + 0.9); g.stroke(); }
  };
  const both = (c, p, o) => { plate(c, p, o); plate(mix16(c, -0.16), flip(p), o); }, mix16 = (c, k) => '#' + mix(c, k).match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join('');
  const seam = (...p) => { g.strokeStyle = 'rgba(5,9,11,.7)'; g.lineWidth = 0.8; g.beginPath(); for (const q of p) g.lineTo(...q); g.stroke(); };
  const glow = (x, y, a, c, core = '#ffffff') => { const q = g.createRadialGradient(x, y, 0, x, y, a * 3.2); q.addColorStop(0, c + 'cc'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - a * 4, y - a * 4, a * 8, a * 8); g.fillStyle = c; g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); g.fillStyle = core; g.beginPath(); g.arc(x, y, a * 0.6, 0, 7); g.fill(); };
  const CAMO = ['#66704d', '#3b4531', '#928b67', '#272d22'];
  // Stoff mit Falten, auf Wunsch mit Tarnmuster
  const cloth = (c, p, camo) => {
    g.save(); trace(p); g.fillStyle = camo ? CAMO[0] : c; g.fill(); g.clip(); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    if (camo) for (let k = 0; k < w * h / 26; k++) { g.fillStyle = CAMO[1 + k % 3]; blob(g, x0 + r() * w, y0 + r() * h, 2.4 + r() * 4.2, 1.4 + r() * 2.4, 7, r, 0.55, r() * 3); g.fill(); }
    for (let k = 0; k < h / 13; k++) { const y = y0 + (k + r()) * 13; g.strokeStyle = 'rgba(6,10,10,.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + w / 2, y + 4 - r() * 8, x0 + w, y + 2); g.stroke(); g.strokeStyle = 'rgba(255,250,225,.1)'; g.beginPath(); g.moveTo(x0, y + 1.4); g.quadraticCurveTo(x0 + w / 2, y + 5 - r() * 8, x0 + w, y + 3); g.stroke(); }
    const q = g.createLinearGradient(x0, 0, x0 + w, 0); q.addColorStop(0, 'rgba(255,245,215,.2)'); q.addColorStop(0.4, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(4,8,10,.5)'); g.fillStyle = q; g.fillRect(x0, y0, w, h); g.restore(); trace(p); g.strokeStyle = 'rgba(5,9,11,.7)'; g.lineWidth = 0.8; g.stroke();
  };
  const set = k => on[k]?.set, camo = is('weste', 'leicht'), suit = is('weste', 'schwer'), PANTS = '#434d52', COAT = suit ? '#262e33' : '#44697c';
  const paintOf = (k, plain) => hueOf(k)?.[0] ?? plain, light = k => hueOf(k)?.[0] ?? '#ffd58a'; // zweite Farbe der Platten, und was an ihnen leuchtet
  const tag = (k, x, y, w, h) => { const c = hueOf(k); if (!c) return; g.fillStyle = 'rgba(5,9,11,.8)'; g.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6); g.fillStyle = c[0]; g.fillRect(x, y, w, h); g.fillStyle = c[1]; g.fillRect(x, y, w, 1); }; // farbiger Aufnäher

  g.save(); g.translate(0, 11); g.scale(0.945, 0.945); // etwas Luft über dem Helm
  /* ---------- Beine und Stiefel ---------- */
  for (const p of [[[-20, 116], [-1, 116], [-3, 132], [-5, 186], [-20, 186], [-22, 150]], [[1, 116], [20, 116], [22, 150], [20, 186], [5, 186], [3, 132]]]) cloth(suit ? '#262e33' : PANTS, p, camo);
  if (camo) { both('#4d553a', [[-24, 128], [-15, 128], [-15, 145], [-24, 145]]); for (const x of [-24, 15]) { g.fillStyle = 'rgba(8,12,8,.5)'; g.fillRect(x, 131.5, 9, 1); } both('#2b322b', [[-20, 146], [-6, 146], [-5, 153], [-9, 160], [-17, 160], [-21, 153]]); }
  if (suit) { both('#59666d', [[-24, 118], [-6, 120], [-4, 132], [-8, 146], [-20, 146], [-25, 132]]); both(paintOf('weste', '#77858b'), [[-24, 120], [-17, 121], [-16, 142], [-20, 144], [-24.5, 132]]); }
  { // Stiefel
    const kind = set('schuhe'), high = on.schuhe?.tier > 1, c = { leicht: '#2b2e28', mittel: high ? '#6b4a30' : '#4c5a37', schwer: '#59666d' }[kind] ?? '#4a3d32', top = kind ? kind === 'schwer' ? 150 : 160 : 174;
    both(c, [[-22, top], [-4, top], [-4, 189], [-2.5, 199], [-30, 199], [-30, 193], [-21, 186]]); g.fillStyle = '#101314'; g.fillRect(-31, 197.500, 29, 4); g.fillRect(2, 197.500, 29, 4); if (kind !== 'schwer') for (let k = 0; k < 6; k++) for (const x of [-29, 4]) { g.fillStyle = '#2a2f30'; g.fillRect(x + k * 4.4, 199.5, 2, 2); }
    if (kind === 'leicht' || !kind) for (const x of [-15, 7]) for (let k = 0; k < (kind ? 6 : 3); k++) { g.fillStyle = 'rgba(214,206,170,.75)'; g.fillRect(x, top + 5 + k * 4.4, 8, 1.1); }
    if (kind === 'leicht') tag('schuhe', -21, 162, 5, 5), tag('schuhe', 16, 162, 5, 5);
    if (kind === 'mittel') { // Reifengummi, Blech und Klebeband
      both('#7d5238', [[-20, 163], [-7, 162], [-8, 182], [-18, 183]]); for (const [x, y] of [[-18, 166], [-9.5, 165.5], [-17, 179.500], [-10, 179]]) { bolt(x, y); bolt(-x, y); } const t = paintOf('schuhe', '#a9a28c'); for (const y of [169.5, 176]) { both(t, [[-22.500, y], [-4, y + 1], [-4, y + 4], [-22.500, y + 3]], { edge: false }); }
    }
    if (kind === 'schwer') { // Panzerstiefel mit leuchtender Fuge
      const p = paintOf('schuhe', '#77858b'); both('#39434a', [[-25, 143], [-3, 143], [-1.5, 150], [-6, 158], [-20, 158], [-26, 150]]); both(p, [[-21, 145], [-8, 145], [-7, 150], [-10, 155], [-18, 155], [-22, 150]]); both('#7f8d93', [[-20, 160], [-8, 160], [-8, 183], [-13, 187], [-18, 183]]); both(p, [[-27, 188], [-12, 186], [-6, 189], [-4, 196], [-30, 196]]);
      for (const x of [-14, 14]) { glow(x, 171, 1.5, light('schuhe')); g.fillStyle = light('schuhe'); g.fillRect(x - 0.7, 163, 1.4, 17); } seam([-30, 193], [-4, 193]); seam([4, 193], [30, 193]);
    }
  }

  /* ---------- Rumpf ---------- */
  cloth(COAT, [[-25, 56], [-10, 49], [10, 49], [25, 56], [26, 90], [25, 126], [-25, 126], [-26, 90]], camo);
  if (!on.weste || is('weste', 'mittel')) { // abgetragene Arbeitsjacke, offen über dem Pullover
    f('#2c3539', [-7, 50], [7, 50], [5, 125], [-5, 125]); f('#7a3b2e', [-6, 50], [6, 50], [4.5, 122], [-4.5, 122]); for (let y = 58; y < 122; y += 5) { g.fillStyle = 'rgba(20,6,4,.35)'; g.fillRect(-5, y, 10, 1.3); } both('#5b8194', [[-13, 49], [-6, 50], [-5, 70], [-11, 76], [-15, 62]]); both('#395a6b', [[-23, 100], [-10, 100], [-10, 115], [-22, 115]]); g.fillStyle = 'rgba(5,9,11,.55)'; g.fillRect(-23, 104, 13, 1); g.fillRect(10, 104, 13, 1); f('#2a2018', [-25, 119], [25, 119], [25, 124], [-25, 124]); plate('#b99a55', [[-4, 118], [4, 118], [4, 125], [-4, 125]]);
  }
  const armL = [[-25, 56], [-34, 62], [-40, 90], [-44, 114], [-33, 117], [-28, 94], [-22, 76]], armR = [[25, 56], [34, 62], [41, 88], [44, 109], [34, 113], [28, 94], [22, 76]]; cloth(COAT, armL, camo); cloth(COAT, armR, camo);

  /* ---------- Hände und Waffe ---------- */
  {
    const hand = set('handschuhe'), k = S.weapon, gun = !!HOLD[k], c = { leicht: '#343a34', mittel: '#6f4a30', schwer: '#59666d' }[hand] ?? '#c98f66';
    if (k !== 'faust') { const p = weaponArt(k, gear.axt, tier), s = 1.75; g.save(); g.translate(41, 117); g.rotate(gun ? 1.2 : -1.35); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 5; g.shadowOffsetY = 7; if (HOLD[k] === 2) g.translate(-8, 0); g.drawImage(p.c, -p.w / 2 * s, -p.h / 2 * s, p.w * s, p.h * s); g.restore(); }
    for (const [x, y, s] of [[-39, 119, -1], [40, 115, 1]]) {
      plate(c, [[x - 6, y - 5], [x + 5, y - 6], [x + 6, y + 5], [x + 2, y + 10], [x - 5, y + 9]]); for (let q = 0; q < 3; q++) { g.fillStyle = 'rgba(5,9,11,.5)'; g.fillRect(x - 5, y + 1 + q * 2.8, 10, 0.8); }
      if (hand === 'leicht') { plate('#23282a', [[x - 7, y - 13], [x + 6, y - 14], [x + 6, y - 5], [x - 7, y - 4]]); plate('#565f58', [[x - 5, y - 3], [x + 4, y - 4], [x + 4, y], [x - 5, y + 1]]); tag('handschuhe', x - 3, y - 11, 5, 4); }
      if (hand === 'mittel') { plate('#84563a', [[x - 7, y - 15], [x + 6, y - 16], [x + 6, y - 5], [x - 7, y - 4]]); plate(paintOf('handschuhe', '#a9a28c'), [[x - 7.5, y - 12], [x + 6.5, y - 13], [x + 6.5, y - 9], [x - 7.5, y - 8]], { edge: false }); }
      if (hand === 'schwer') { // Panzerhandschuh, reicht bis zum Ellbogen
        plate('#7f8d93', [[x - 8 - (s > 0 ? 3 : 0), y - 27], [x + 6 + (s < 0 ? 3 : 0), y - 28], [x + 7, y - 7], [x - 7, y - 6]]); plate(paintOf('handschuhe', '#4a565c'), [[x - 4, y - 25], [x + 4, y - 25.500], [x + 3, y - 10], [x - 3, y - 9.5]]); glow(x, y + 2, 1.7, light('handschuhe')); g.fillStyle = light('handschuhe'); g.fillRect(x - 6, y - 7, 11, 1.2);
      }
    }
  }

  /* ---------- Schutz auf der Brust ---------- */
  if (is('weste', 'mittel')) { // Treibgut: Wellblech, ein altes Schild, Reifengummi auf den Schultern, alles mit Seil verzurrt
    const n = on.weste.tier, p = paintOf('weste', '#a9a28c'); plate('#39362f', [[-22, 57], [-12, 51], [-8, 61], [8, 61], [12, 51], [22, 57], [23, 108], [-23, 108]]);
    plate('#8b9088', [[-19, 63], [18, 61], [19, 90], [-18, 92]]); for (let x = -15; x < 18; x += 5) { g.fillStyle = 'rgba(5,9,11,.4)'; g.fillRect(x, 63, 1.4, 27); g.fillStyle = 'rgba(255,255,245,.3)'; g.fillRect(x + 1.6, 63, 1, 27); } for (const [x, y] of [[-12, 86], [6, 84], [14, 66]]) { g.fillStyle = 'rgba(150,74,34,.55)'; blob(g, x, y, 5, 3, 7, r, 0.5); g.fill(); }
    g.save(); g.translate(8, 74); g.rotate(0.16); plate('#c1452f', [[-4, -10], [4, -10], [10, -4], [10, 4], [4, 10], [-4, 10], [-10, 4], [-10, -4]]); g.fillStyle = '#f0e6cf'; g.fillRect(-7.5, -1.8, 15, 3.6); bolt(-5, -7); bolt(5, 7); g.restore(); // Stück Verkehrsschild
    both('#2a2c2b', [[-19, 51], [-31, 56], [-39, 68], [-38, 80], [-28, 80], [-22, 67]]); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) seam([s * (22 + k * 3.4), 56 + k * 2.4], [s * (25 + k * 3.8), 68 + k * 3.4]); // Reifenprofil
    if (n > 0) { both('#7f857e', [[-22, 94], [-13, 94], [-13, 116], [-22, 114]]); bolt(-17, 98); bolt(17, 98); } if (n > 2) both('#8b9088', [[-33, 59], [-24, 55], [-22, 61], [-34, 69]]);
    for (const y of [94, 100]) { g.strokeStyle = '#3a2a1a'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-23, y); g.quadraticCurveTo(0, y + 4, 23, y - 1); g.stroke(); g.strokeStyle = '#c9ad78'; g.lineWidth = 2.2; g.stroke(); } plate('#c9ad78', [[-7, 94], [0, 92], [3, 101], [-4, 104]]);
    plate(p, [[-16, 57], [-11, 54], [16, 92], [11, 95]], { edge: false }); if (hueOf('weste')) both(p, [[-37, 72], [-28, 69], [-27, 73], [-38, 77]], { edge: false });
  } else if (camo) { // Kampfweste: Plattenträger mit Magazintaschen, Funkgerät und Aufnäher
    for (const s of [-1, 1]) { const q = p => s < 0 ? p : flip(p); cloth('', q([[-24, 55], [-33, 60], [-37, 74], [-27, 77], [-22, 66]]), true); } both('#3a4132', [[-17, 51], [-9, 50], [-8, 66], [-17, 66]]);
    plate('#4a5239', [[-21, 61], [-12, 58], [12, 58], [21, 61], [22, 106], [18, 111], [-18, 111], [-22, 106]]); for (let y = 66; y < 88; y += 4.6) { g.fillStyle = 'rgba(12,16,10,.55)'; g.fillRect(-19, y, 38, 1.5); g.fillStyle = 'rgba(235,235,200,.16)'; g.fillRect(-19, y + 1.6, 38, 0.8); }
    for (const x of [-19, -6, 7]) { plate('#5b6446', [[x, 84], [x + 12, 84], [x + 12, 106], [x, 106]]); plate('#434a33', [[x, 84], [x + 12, 84], [x + 11.5, 92], [x + 0.5, 92]]); g.fillStyle = '#1d211a'; g.fillRect(x + 4.5, 90, 3, 4); }
    plate('#1e2322', [[12, 62], [19, 62], [19, 80], [12, 80]]); g.fillStyle = '#0c0f0f'; g.fillRect(17, 46, 1.6, 17); g.fillStyle = '#8fe0bd'; g.fillRect(13.6, 65, 3.6, 2); plate('#2b302c', [[-14, 67], [-5, 66], [-5, 73], [-14, 74]]); tag('weste', -13, 68, 7, 4.5);
    f('#23271f', [-25, 113], [25, 113], [25, 120], [-25, 120]); plate('#7f867a', [[-5, 112], [5, 112], [5, 121], [-5, 121]]); both('#4d553a', [[-26, 112], [-15, 112], [-15, 126], [-25, 126]]); for (const x of [-37, 28]) tag('weste', x + (x < 0 ? 2.5 : 1), 68, 6, 6);
  } else if (suit) { // Panzeranzug: glatte Platten über dunklem Unterzeug, in der Mitte ein leuchtender Kern
    const p = paintOf('weste', '#77858b'), l = light('weste'); for (let y = 88; y < 112; y += 4) seam([-20, y], [0, y + 2], [20, y]);
    both('#59666d', [[-23, 90], [-10, 94], [-8, 112], [-16, 118], [-24, 112]]); plate('#39434a', [[-9, 92], [9, 92], [7, 114], [0, 119], [-7, 114]]); seam([-8, 99], [8, 99]); seam([-7.5, 106], [7.5, 106]);
    both('#7f8d93', [[-26, 57], [-11, 49], [-1, 55], [-1, 90], [-12, 93], [-25, 86]]); both(p, [[-25, 58], [-12, 51], [-9, 62], [-14, 76], [-25, 74]]); both('#6b7980', [[-24, 78], [-13, 79], [-5, 88], [-12, 92], [-24, 86]]);
    plate('#2c353a', [[-9, 60], [9, 60], [12, 68], [7, 79], [0, 83], [-7, 79], [-12, 68]]); glow(0, 69, 5.4, l); g.strokeStyle = '#dfe9ea'; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 69, 6.6, 0, 7); g.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047; g.fillStyle = '#2c353a'; g.fillRect(Math.cos(a) * 6.6 - 0.8, 69 + Math.sin(a) * 6.6 - 0.8, 1.6, 1.6); }
    both('#6b7980', [[-33, 80], [-27, 79], [-27, 92], [-38, 93]]); both('#8a989e', [[-20, 49], [-33, 50], [-43, 60], [-45, 74], [-38, 82], [-28, 79], [-21, 64]]); both(p, [[-23, 51], [-33, 52.500], [-41, 61], [-42, 70], [-32, 64], [-24, 62]]); for (const s of [-1, 1]) { g.strokeStyle = l; g.lineWidth = 1.3; g.beginPath(); g.moveTo(s * 43, 73); g.lineTo(s * 33, 69); g.lineTo(s * 25, 68); g.stroke(); }
    both(p, [[-24, 113], [-12, 119], [-13, 127], [-23, 123]]);
  } else for (const s of [-1, 1]) f('#33291f', [s * 18, 53], [s * 13, 51], [s * 15, 100], [s * 20, 100]); // Rucksackriemen

  /* ---------- Kopf ---------- */
  f('#8a5638', [-7, 42], [8, 42], [9, 54], [-8, 54]); plate('#d09a70', [[-13, 20], [13, 20], [13, 36], [8, 46], [-8, 46], [-13, 36]], { edge: false, hi: 0.25 });
  for (const x of [-6, 6]) { f('rgba(30,16,10,.4)', [x - 5, 25], [x + 5, 25], [x + 4, 32], [x - 4, 32]); f('#ece5cf', [x - 3.4, 28.6], [x, 27], [x + 3.4, 28.6], [x, 30.4]); g.fillStyle = '#241a16'; g.beginPath(); g.arc(x + 0.4, 28.7, 1.5, 0, 7); g.fill(); }
  if (!is('helm', 'schwer')) { const c = is('helm', 'leicht') ? '#3f4735' : '#4f7a75'; plate(c, [[-14, 35], [0, 32], [14, 35], [14, 46], [17, 53], [4, 60], [-13, 57], [-17, 50]], { edge: false }); f('rgba(12,24,24,.45)', [-13, 42], [13, 41], [13, 43], [-13, 45]); f('rgba(12,24,24,.45)', [-15, 50], [15, 48], [15, 50], [-14, 53]); }
  if (!on.helm) { // Strickmütze
    plate('#a2977f', [[-15, 21], [-15, 12], [-9, 3], [0, 0], [9, 3], [15, 12], [15, 21]]); for (let x = -12; x < 14; x += 4) seam([x * 0.8, 4], [x, 18]); plate('#c4baa2', [[-16, 16], [16, 16], [16, 24], [-16, 24]]); for (let x = -14; x < 16; x += 3) { g.fillStyle = 'rgba(10,6,4,.35)'; g.fillRect(x, 16.5, 1, 7); }
  }
  if (is('helm', 'mittel')) { // verbeulter Bauhelm mit Schweißerbrille
    plate('#c9682f', [[-17, 21], [-15, 9], [-7, 0], [8, 0], [16, 9], [18, 21]], { hi: 0.5 }); plate('#e08447', [[-3, -1], [4, -1], [4, 20], [-3, 20]]); f('rgba(60,26,10,.5)', [8, 6], [13, 9], [12, 14], [9, 11]); g.fillStyle = 'rgba(70,36,18,.6)'; blob(g, -9, 13, 4, 2, 7, r, 0.5); g.fill(); plate('#8a431c', [[-21, 24], [-16, 19], [17, 19], [22, 24], [0, 22]]);
    f('#2a2622', [-17, 12], [17, 12], [17, 16], [-17, 16]); for (const x of [-7, 7]) { g.fillStyle = '#6b5a3c'; g.beginPath(); g.arc(x, 13.500, 6.2, 0, 7); g.fill(); g.strokeStyle = 'rgba(5,9,11,.85)'; g.lineWidth = 0.9; g.stroke(); const q = g.createLinearGradient(x - 4, 9, x + 4, 18); q.addColorStop(0, '#d9f5e6'); q.addColorStop(0.4, '#4d8577'); q.addColorStop(1, '#12302b'); g.fillStyle = q; g.beginPath(); g.arc(x, 13.500, 4.4, 0, 7); g.fill(); }
    if (on.helm.tier > 1) both('#7f857e', [[-19, 22], [-13, 22], [-13, 38], [-18, 34]]); if (hueOf('helm')) { plate(hueOf('helm')[0], [[-16, 3.5], [-10, 1], [-13, 10], [-16, 10]], { edge: false }); plate(hueOf('helm')[0], [[10, 1], [15, 5], [17, 11], [13, 9]], { edge: false }); }
  }
  if (is('helm', 'leicht')) { // Gefechtshelm mit Schienen, Nachtsicht-Halter und Kopfhörern
    cloth('', [[-18, 22], [-18, 12], [-11, 2], [0, -1], [11, 2], [18, 12], [18, 22], [13, 20], [-13, 20]], true); both('#23281f', [[-19, 15], [-12, 17], [-12, 21], [-19, 21]]); both('#353b2f', [[-20, 21], [-13, 21], [-12, 36], [-17, 38], [-21, 33]]); both('#1b1f1a', [[-19, 24], [-15, 24], [-14.500, 33], [-18.500, 33]], { edge: false });
    plate('#1d2120', [[-5, 4], [5, 4], [6, 14], [-6, 14]]); plate('#3b4240', [[-3, 6], [3, 6], [3, 11], [-3, 11]]); f('#15180f', [-14, 19], [14, 19], [14, 22], [-14, 22]); g.strokeStyle = '#15180f'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-17, 35); g.quadraticCurveTo(-14, 47, -4, 46); g.stroke(); g.fillStyle = '#15180f'; g.fillRect(-5, 44, 5, 3); // Mikrofon
    tag('helm', -15.5, 8.5, 6, 4.5); tag('helm', 9.5, 8.5, 6, 4.5);
  }
  if (is('helm', 'schwer')) { // geschlossener Helm mit leuchtendem Sehschlitz
    const p = paintOf('helm', '#77858b'), l = light('helm'); plate('#2c353a', [[-13, 40], [13, 40], [15, 55], [0, 60], [-15, 55]]); plate('#59666d', [[-18, 14], [-10, 1], [0, -2], [10, 1], [18, 14], [18, 36], [10, 51], [-10, 51], [-18, 36]]);
    both(p, [[-14, 13], [-6, 9], [-1, 14], [-1, 23], [-14, 21]]); both('#8a989e', [[-15, 32], [-3, 34], [-2, 48], [-9, 49], [-15, 38]]); plate(p, [[-3, -2], [3, -2], [4, 13], [0, 18], [-4, 13]]); plate('#39434a', [[-3.500, 35], [3.500, 35], [5, 49], [-5, 49]]); for (const y of [39, 42.500, 46]) seam([-3.5, y], [3.5, y]); both('#6b7980', [[-20, 18], [-15, 17], [-15, 34], [-20, 31]]);
    f('#0b1013', [-15, 22], [-2, 25], [2, 25], [15, 22], [14, 31], [3, 31], [-3, 31], [-14, 31]); for (const s of [-1, 1]) { const q = g.createRadialGradient(s * 8, 27, 0, s * 8, 27, 15); q.addColorStop(0, l + 'aa'); q.addColorStop(1, l + '00'); g.fillStyle = q; g.fillRect(s * 8 - 15, 12, 30, 30); f(l, [s * 13, 24.500], [s * 3.5, 27], [s * 4.5, 29.500], [s * 12.5, 28.8]); f('#ffffff', [s * 12, 25.700], [s * 5, 27.500], [s * 11.5, 27.8]); }
  }
  g.restore();
  for (let k = 0; k < 70; k++) { g.globalAlpha = 0.07; g.fillStyle = r() < 0.5 ? '#1c120a' : '#fff0d0'; blob(g, (r() - 0.5) * 60, 4 + r() * 190, 2 + r() * 6, 1 + r() * 2.5, 5, r, 0.4, r() * 3); g.fill(); } g.globalAlpha = 1;
  const v = g.createRadialGradient(0, 95, 60, 0, 100, 135); v.addColorStop(0, 'rgba(6,12,14,0)'); v.addColorStop(1, 'rgba(6,12,14,.62)'); g.fillStyle = v; g.fillRect(-W / 2, 0, W, H);
}
