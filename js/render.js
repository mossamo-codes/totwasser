// Zeichnet die Welt auf ein Canvas. Stil: kantige, matte Farbflächen wie mit dem Spachtel gemalt.
import { tr } from './lang.js';
import { piles } from './stack.js';
import { MALL, ISLE, world, W, H, HARBOR, buildings, parks, pier, solids, ray, rng } from './world.js';
import { KRAKEN, krakenOf } from './sea.js';
import { drawRotten } from './deep-render.js';
import { PAD, overgrowth, plug } from './fungus.js';
import { drawIsle, drawReef } from './isle-render.js';
import { dark, lamp, DAY, genOn, speedOf, lightR, zoneR, cleaned, overgrown, dormant, fogAt, rainAt, sunAt } from './game.js';
import { worth } from './house.js';
import { signalBuoys, signalLights, smoke, farSmoke } from './marks-render.js';
import { rain, drops, glitter, sunlight, fogBank, swathes } from './sky-render.js';
import { wornArt, rubble, boards, stageOf } from './wear-render.js';

import { TAU, clamp, lerp, mix, canvas, blob, slab, poly } from './paint.js';
import { drawHouse, item } from './house-render.js';
import { harbour, heights, CARGO_COLORS } from './dock-render.js';
import { drawBoat } from './boat-art.js';
import { guestAt } from './crew.js';
import { mallRoof } from './mall-render.js';
import { person } from './figures.js';
import { SHAPE, TURRETS, stage } from './ship.js';
import { lying, tied } from './moor.js';
import { wreck, wreckLight, special, sack, sackLight } from './berg-render.js';
import { drawSerpent, serpentGlow, globs } from './sea-render.js';

/* ---------- vorgezeichnete Teile ---------- */
const S1 = 2; // Auflösung der Dächer
const ROOFS = [['#8a6f5c', '#a3836a', '#6b5547'], ['#6f7a74', '#87938a', '#555f5b'], ['#9a8a6a', '#b5a37d', '#786a50'], ['#7b5a50', '#96695a', '#5e443d'], ['#5f6d78', '#768591', '#47535c']];
const WALLS = ['#5a473c', '#4a524e', '#665a44', '#523a34', '#3f4850'];

// Die besonderen Häuser erkennt man schon vom Wasser aus am Dach
const LANDMARK = {
  polizei(g, w, h, r, taken) { // Schriftzug, Antennenmast und das Blaulicht einer abgestürzten Streife
    const x = w / 2, y = h / 2; taken.push([x - 104, y - 34, 208, 68]); g.fillStyle = '#26384c'; g.fillRect(x - 104, y - 30, 208, 60); g.strokeStyle = '#d8cfae'; g.lineWidth = 3; g.strokeRect(x - 98, y - 24, 196, 48);
    g.fillStyle = '#e4e0cc'; g.font = '800 40px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLIZEI', x, y + 2); grimeBit(g, x, y, r);
    for (const [a, b] of [[34, 34], [w - 34, 34]]) { taken.push([a - 22, b - 22, 44, 44]); g.fillStyle = 'rgba(20,26,28,.4)'; blob(g, a + 5, b + 6, 20, 20, 12, r, 0.05); g.fill(); g.fillStyle = '#c9c4ae'; blob(g, a, b, 19, 19, 16, r, 0.02); g.fill(); g.fillStyle = '#8d8f84'; blob(g, a + 2, b + 2, 13, 13, 14, r, 0.02); g.fill(); g.strokeStyle = '#3a4448'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 11, b - 13); g.stroke(); }
  },
  schule(g, w, h, r, taken) { // Sportfeld auf dem Dach und ein Uhrenturm mit der Glocke
    const q = w > h, W = q ? Math.min(210, w * 0.46) : w * 0.62, H = q ? h * 0.62 : Math.min(210, h * 0.46), x = q ? 26 : (w - W) / 2, y = q ? (h - H) / 2 : 26; taken.push([x, y, W, H]); g.fillStyle = '#7b4433'; g.fillRect(x, y, W, H); g.fillStyle = '#4c6a4f'; g.fillRect(x + 9, y + 9, W - 18, H - 18);
    g.strokeStyle = '#e2dcc2'; g.lineWidth = 2.4; g.strokeRect(x + 14, y + 14, W - 28, H - 28); g.beginPath(); if (q) { g.moveTo(x + W / 2, y + 14); g.lineTo(x + W / 2, y + H - 14); } else { g.moveTo(x + 14, y + H / 2); g.lineTo(x + W - 14, y + H / 2); } g.stroke(); g.beginPath(); g.arc(x + W / 2, y + H / 2, 17, 0, TAU); g.stroke(); grimeBit(g, x + W / 2, y + H / 2, r);
    const a = q ? w - 62 : w / 2, b = q ? h / 2 : h - 62; taken.push([a - 38, b - 38, 76, 76]); g.fillStyle = 'rgba(20,26,28,.45)'; g.fillRect(a - 26, b - 24, 66, 68); g.fillStyle = '#6b3b2a'; g.fillRect(a - 34, b - 34, 68, 68); g.fillStyle = '#94583c'; poly(g, [[a - 34, b - 34], [a + 34, b - 34], [a, b]]); g.fill(); g.fillStyle = '#4f2a1e'; poly(g, [[a - 34, b + 34], [a + 34, b + 34], [a, b]]); g.fill();
    g.fillStyle = '#efe6c8'; g.beginPath(); g.arc(a, b, 20, 0, TAU); g.fill(); g.strokeStyle = '#2c241c'; g.lineWidth = 3; g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 13); g.moveTo(a, b); g.lineTo(a + 9, b + 5); g.stroke();
  },
  aquarium(g, w, h, r, taken) { // gläserne Kuppel, darunter schimmert das Becken, daneben ein Fisch aus Blech
    const x = w / 2, y = h * 0.42, R = Math.min(w, h) * 0.3; taken.push([x - R - 6, y - R - 6, R * 2 + 12, R * 2 + 12]); g.fillStyle = 'rgba(20,26,28,.45)'; g.beginPath(); g.arc(x + 7, y + 9, R + 4, 0, TAU); g.fill(); g.fillStyle = '#59727a'; g.beginPath(); g.arc(x, y, R + 5, 0, TAU); g.fill();
    const q = g.createRadialGradient(x - R * 0.3, y - R * 0.3, 4, x, y, R); q.addColorStop(0, '#a8ecec'); q.addColorStop(0.45, '#3f9fb0'); q.addColorStop(1, '#144a5c'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(205,226,226,.75)'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.stroke(); } g.beginPath(); g.arc(x, y, R * 0.55, 0, TAU); g.stroke();
    g.fillStyle = '#10242c'; poly(g, [[x + R * 0.2, y + R * 0.1], [x + R * 0.62, y - R * 0.05], [x + R * 0.8, y + R * 0.4], [x + R * 0.36, y + R * 0.6]]); g.fill(); // eingeschlagene Scheibe
    const b = h - 34; if (b - 16 > y + R + 6) { taken.push([x - 52, b - 20, 104, 40]); g.fillStyle = 'rgba(20,26,28,.4)'; g.beginPath(); g.ellipse(x + 4, b + 6, 40, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#d98a3a'; g.beginPath(); g.ellipse(x + 6, b, 36, 15, 0, 0, TAU); g.fill(); poly(g, [[x - 24, b], [x - 48, b - 16], [x - 42, b], [x - 48, b + 16]]); g.fill(); g.fillStyle = '#f2c27a'; g.beginPath(); g.ellipse(x + 8, b - 5, 24, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#f7f2da'; g.beginPath(); g.arc(x + 28, b - 3, 5, 0, TAU); g.fill(); g.fillStyle = '#141a1c'; g.beginPath(); g.arc(x + 29.4, b - 3, 2.3, 0, TAU); g.fill(); }
  },
};
const grimeBit = (g, x, y, r) => { for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(28,38,36,${0.12 + r() * 0.2})`; blob(g, x + (r() - 0.5) * 170, y + (r() - 0.5) * 60, 8 + r() * 22, 4 + r() * 9, 7, r, 0.5); g.fill(); } };
function roof(b) {
  const r = rng(b.seed), c = canvas(b.w * S1, b.h * S1), g = c.getContext('2d');
  g.scale(S1, S1);
  const { w, h } = b, [base, hi, lo] = ROOFS[b.hue];
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 700; i++) { // Spachtelstriche
    g.globalAlpha = 0.1 + r() * 0.16; g.fillStyle = r() < 0.5 ? hi : lo;
    blob(g, r() * w, r() * h, 10 + r() * 38, 4 + r() * 12, 5, r, 0.5, r() < 0.5 ? 0 : 0.5);
    g.fill();
  }
  g.globalAlpha = 1;
  if (b.kind === 'church') { churchRoof(g, w, h, r); grime(g, w, h, r); return c; }
  if (b.size === 'klein' && world.cols > 5) { gable(g, w, h, r, ROOFS[b.hue]); grime(g, w, h, r); return c; }

  g.strokeStyle = lo; g.globalAlpha = 0.5; g.lineWidth = 1.5; // Fugen
  for (let x = 50 + r() * 20; x < w - 20; x += 55 + r() * 20) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + r() * 4, h - 8); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 2 + w / 110; i++) { // Pfützen
    g.fillStyle = 'rgba(38,66,70,.5)';
    blob(g, 20 + r() * (w - 40), 20 + r() * (h - 40), 14 + r() * 24, 8 + r() * 14, 7, r, 0.4); g.fill();
  }
  weather(g, w, h, r, lo, hi);
  const taken = [];
  if (b.size === 'riesig') { mallRoof(g, w, h, r); taken.push([0, 0, w, h]); }
  if (LANDMARK[b.kind] && b.size !== 'riesig' && b.kind !== 'hospital') LANDMARK[b.kind](g, w, h, r, taken);
  if (r() < 0.4 && w > 130 && h > 110 && b.kind === 'block') {
    taken.push([w / 2 - 66, h / 2 - 36, 132, 72]); // Hilferuf, von Überlebenden gemalt
    g.save(); g.translate(w / 2, h / 2); g.rotate((r() - 0.5) * 0.5); g.globalAlpha = 0.75; g.fillStyle = '#e0d5b4';
    g.font = '800 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(['HILFE', 'SOS', 'LEBEN'][Math.floor(r() * 3)], 0, 0); g.restore();
  }
  // Aufbauten ohne Überlappung verteilen
  const place = (pw, ph, fn) => {
    for (let k = 0; k < 14; k++) {
      const x = 14 + r() * (w - pw - 28), y = 14 + r() * (h - ph - 28);
      if (x < 10 || y < 10 || taken.some(t => x < t[0] + t[2] + 8 && x + pw + 8 > t[0] && y < t[1] + t[3] + 8 && y + ph + 8 > t[1])) continue;
      taken.push([x, y, pw, ph]);
      g.fillStyle = 'rgba(20,26,28,.4)'; g.fillRect(x + 6, y + 7, pw, ph);
      fn(x, y); return;
    }
  };
  if (b.kind === 'hospital') {
    place(120, 120, (x, y) => { // Hubschrauber-Landeplatz
      g.fillStyle = '#4c5755'; blob(g, x + 60, y + 60, 62, 62, 14, r, 0.04); g.fill();
      g.strokeStyle = '#d8cfae'; g.lineWidth = 5; g.beginPath(); g.arc(x + 60, y + 60, 48, 0, TAU); g.stroke();
      g.fillStyle = '#d8cfae'; g.fillRect(x + 38, y + 34, 11, 52); g.fillRect(x + 71, y + 34, 11, 52); g.fillRect(x + 40, y + 55, 40, 10);
    });
    place(48, 48, (x, y) => {
      g.fillStyle = '#d6ccb0'; g.fillRect(x, y, 48, 48);
      g.fillStyle = '#a63f31'; g.fillRect(x + 18, y + 7, 12, 34); g.fillRect(x + 7, y + 18, 34, 12);
    });
  }
  if (w > 150 && r() < 0.5) place(96, 50, (x, y) => { // Solarfeld
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = '#1f3c48'; g.fillRect(x + i * 33, y + j * 26, 30, 23);
      g.fillStyle = '#41707c'; poly(g, [[x + i * 33, y + j * 26], [x + i * 33 + 24, y + j * 26], [x + i * 33 + 6, y + j * 26 + 23], [x + i * 33, y + j * 26 + 23]]); g.fill();
      g.fillStyle = 'rgba(220,225,200,.35)'; g.fillRect(x + i * 33 + 14.5, y + j * 26, 1, 23); g.fillRect(x + i * 33, y + j * 26 + 11, 30, 1);
    }
  });
  if (r() < 0.5) place(58, 50, (x, y) => { // Einbruch, darunter das dunkle Stockwerk
    g.fillStyle = lo; blob(g, x + 29, y + 25, 32, 27, 9, r, 0.25); g.fill();
    g.fillStyle = '#1a2224'; blob(g, x + 29, y + 25, 25, 20, 8, r, 0.3); g.fill();
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 6 + i * 13, y + 4 + r() * 6); g.lineTo(x + 12 + i * 11, y + 42 - r() * 8); g.stroke(); }
  });
  if (r() < 0.55) place(70, 34, (x, y) => { // Hochbeete
    for (let i = 0; i < 2; i++) {
      g.fillStyle = '#6b4a2f'; g.fillRect(x, y + i * 18, 70, 14); g.fillStyle = '#3a2b20'; g.fillRect(x + 2, y + i * 18 + 2, 66, 10);
      for (let k = 0; k < 7; k++) { g.fillStyle = k % 3 ? '#6f8a48' : '#a8a64e'; blob(g, x + 8 + k * 9, y + i * 18 + 7, 5, 5, 6, r, 0.4); g.fill(); }
    }
  });
  if (r() < 0.6 && w > 110) place(84, 22, (x, y) => { // Wäscheleine
    g.strokeStyle = '#3a3530'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + 84, y + 3); g.stroke();
    ['#c9603f', '#d9cba0', '#5f8f93', '#e3bd55', '#8f9f88'].forEach((q, i) => { g.fillStyle = q; slab(g, x + 5 + i * 16, y + 3, 11, 13 + r() * 5, r, 3); g.fill(); });
  });
  if (Math.min(w, h) > 105) place(54, 38, (x, y) => { // Treppenhaus
    g.fillStyle = hi; g.fillRect(x, y, 54, 38);
    g.fillStyle = lo; poly(g, [[x, y + 38], [x + 54, y + 38], [x + 54, y], [x + 44, y + 28]]); g.fill();
    g.fillStyle = '#2a2c2b'; g.fillRect(x + 8, y + 22, 13, 16);
  });
  if (r() < 0.7) place(40, 40, (x, y) => { // Wassertank
    g.fillStyle = '#8d5638'; blob(g, x + 20, y + 20, 21, 21, 10, r, 0.03); g.fill();
    g.fillStyle = '#b57649'; poly(g, [[x + 20, y + 20], [x + 2, y + 12], [x + 10, y + 2], [x + 24, y]]); g.fill();
    g.fillStyle = '#6b3f2b'; poly(g, [[x + 20, y + 20], [x + 40, y + 24], [x + 32, y + 37], [x + 18, y + 40]]); g.fill();
  });
  for (let i = 0; i < 2 + r() * 3; i++) place(24, 20, (x, y) => { // Klimageräte
    g.fillStyle = '#a7aba0'; g.fillRect(x, y, 24, 20); g.fillStyle = '#6c736e'; g.fillRect(x + 12, y, 12, 20);
    g.fillStyle = '#33393a'; blob(g, x + 11, y + 10, 7, 7, 8, r, 0.05); g.fill();
  });
  if (r() < 0.5) place(44, 26, (x, y) => { // Oberlicht
    g.fillStyle = '#27393e'; g.fillRect(x, y, 44, 26);
    g.fillStyle = '#5b8085'; poly(g, [[x + 3, y + 3], [x + 20, y + 3], [x + 10, y + 23], [x + 3, y + 23]]); g.fill();
    g.fillStyle = '#d0c9ad'; g.fillRect(x + 21, y, 2, 26);
  });
  if (r() < 0.45 && w > 120) place(80, 46, (x, y) => { // Lager auf dem Dach
    g.fillStyle = '#b0532f'; poly(g, [[x, y + 4], [x + 42, y], [x + 38, y + 44], [x + 3, y + 40]]); g.fill();
    g.fillStyle = '#d07a45'; poly(g, [[x, y + 4], [x + 42, y], [x + 20, y + 22]]); g.fill();
    g.fillStyle = '#d9cba0'; g.fillRect(x + 54, y + 10, 24, 12); g.fillStyle = '#7f9a8d'; g.fillRect(x + 54, y + 26, 24, 12);
  });
  for (let i = 0; i < 5; i++) { // Bewuchs an den Rändern
    const s = r() < 0.5, x = s ? r() * w : (r() < 0.5 ? 2 : w - 2), y = s ? (r() < 0.5 ? 2 : h - 2) : r() * h;
    for (let k = 0; k < 5; k++) {
      g.fillStyle = ['#4f6446', '#6c7f4d', '#3c5140'][k % 3];
      blob(g, x + (r() - 0.5) * 26, y + (r() - 0.5) * 26, 9, 7, 6, r, 0.4); g.fill();
    }
  }
  grime(g, w, h, r); grain(g, w, h);
  for (const [x, y, x2, y2] of [[6, 0, 22, 0], [0, 6, 0, 22], [w - 6, 0, w - 16, 0], [0, h - 6, 0, h - 16]]) { const q = g.createLinearGradient(x, y, x2, y2); q.addColorStop(0, 'rgba(10,16,18,.42)'); q.addColorStop(1, 'rgba(10,16,18,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } // Schatten der Brüstung
  g.fillStyle = hi; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); // Brüstung, Licht von links oben
  g.fillStyle = lo; g.fillRect(0, h - 6, w, 6); g.fillRect(w - 6, 0, 6, h);
  g.fillStyle = 'rgba(12,16,18,.4)'; for (let x = 16; x < w; x += 22 + r() * 6) { g.fillRect(x, 0, 0.8, 6); g.fillRect(x, h - 6, 0.8, 6); } for (let y = 16; y < h; y += 22 + r() * 6) { g.fillRect(0, y, 6, 0.8); g.fillRect(w - 6, y, 6, 0.8); }
  g.fillStyle = 'rgba(255,248,220,.35)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
  return c;
}

// Kleines Wohnhaus: Satteldach mit Ziegeln, Schornstein und einem Loch
function gable(g, w, h, r, [base, hi, lo]) {
  const wide = w >= h, L = wide ? w : h, D = wide ? h : w; g.save(); if (!wide) { g.translate(w, 0); g.rotate(Math.PI / 2); }
  g.fillStyle = hi; g.fillRect(0, 0, L, D / 2); g.fillStyle = base; g.fillRect(0, D / 2, L, D / 2);
  for (let y = 0; y < D; y += 7) { const low = y >= D / 2; g.fillStyle = low ? 'rgba(12,16,18,.3)' : 'rgba(12,16,18,.2)'; g.fillRect(0, y, L, 1.3); for (let x = (y / 7 % 2) * 5; x < L; x += 10) { g.fillRect(x, y, 1, 7); if (r() < 0.22) { g.globalAlpha = 0.45; g.fillStyle = r() < 0.5 ? lo : hi; g.fillRect(x + 1, y + 1, 9, 6); g.globalAlpha = 1; g.fillStyle = low ? 'rgba(12,16,18,.3)' : 'rgba(12,16,18,.2)'; } } }
  g.fillStyle = 'rgba(10,14,16,.35)'; g.fillRect(0, D / 2, L, 4); g.fillStyle = lo; g.fillRect(0, D / 2 - 3, L, 5); g.fillStyle = hi; g.fillRect(0, D / 2 - 3, L, 1.6);
  const x = L * (0.2 + r() * 0.5), y = D * (r() < 0.5 ? 0.16 : 0.6); g.fillStyle = lo; blob(g, x + 12, y + 9, 17, 13, 9, r, 0.35); g.fill(); g.fillStyle = '#12191b'; blob(g, x + 12, y + 9, 13, 9, 8, r, 0.35); g.fill(); g.strokeStyle = '#6b4a2f'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 3 + k * 9, y); g.lineTo(x + 4 + k * 9, y + 18); g.stroke(); }
  const cx = L * (x < L / 2 ? 0.76 : 0.14), cy = D * 0.3; g.fillStyle = 'rgba(8,14,16,.5)'; g.fillRect(cx + 5, cy + 6, 15, 15); g.fillStyle = '#6e4335'; g.fillRect(cx, cy, 15, 15); g.fillStyle = '#935a45'; g.fillRect(cx, cy, 15, 5); g.fillStyle = '#14191a'; g.fillRect(cx + 4, cy + 4, 7, 7);
  g.fillStyle = 'rgba(255,240,205,.2)'; g.fillRect(0, 0, L, 1.6); g.fillStyle = 'rgba(8,14,16,.5)'; g.fillRect(0, D - 3, L, 3); g.restore(); weather(g, w, h, r, lo, hi); grain(g, w, h);
}
// Schmutz, Ruß und Pilzmatten machen die Dächer düster
function grime(g, w, h, r) {
  g.fillStyle = 'rgba(18,24,27,.24)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2 + w * h / 9000; i++) { const x = r() * w, y = r() * h, q = 18 + r() * 40, f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, 'rgba(8,12,13,.42)'); f.addColorStop(1, 'rgba(8,12,13,0)'); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < Math.floor(r() * 2.3); i++) { // Pilzmatte
    const e = r() * 4 | 0, X = e < 2 ? r() * w : e === 2 ? 6 : w - 6, Y = e < 2 ? (e ? 6 : h - 6) : r() * h;
    for (let k = 0; k < 11; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 21, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d, q = 3 + r() * 5; g.fillStyle = '#3d2413'; blob(g, x + 1, y + 1.5, q * 1.15, q, 8, r, 0.25); g.fill(); g.fillStyle = ['#6b3f22', '#8a5a32', '#52301b'][k % 3]; blob(g, x, y, q, q * 0.85, 8, r, 0.25); g.fill(); if (k % 3 === 0) { g.fillStyle = '#b08a58'; blob(g, x - 0.6, y - 0.8, q * 0.4, q * 0.35, 7, r, 0.2); g.fill(); } }
    g.strokeStyle = 'rgba(150,98,50,.5)'; g.lineWidth = 0.9; for (let k = 0; k < 7; k++) { const a = r() * TAU, l = 26 + r() * 26; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * 0.5 + (r() - 0.5) * 14, Y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 14, X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }
  }
}
// Wind und Wetter: Risse, Flicken, Wasserränder, Moos, Laub und Kies auf den Dächern
function weather(g, w, h, r, lo, hi) {
  g.lineCap = 'round';
  for (let i = 0; i < 1 + w * h / 16000; i++) { const x = r() * w, y = r() * h, pw = 18 + r() * 34, ph = 14 + r() * 26; g.globalAlpha = 0.4; g.fillStyle = r() < 0.5 ? lo : hi; slab(g, x, y, pw, ph, r, 3); g.fill(); g.strokeStyle = 'rgba(20,24,24,.7)'; g.lineWidth = 0.8; g.stroke(); }
  for (let i = 0; i < 2 + w * h / 9000; i++) { // Risse
    let x = r() * w, y = r() * h, a = r() * TAU; g.globalAlpha = 0.55; g.strokeStyle = '#23292a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); if (r() < 0.25) { g.lineTo(x + Math.cos(a + 1) * 9, y + Math.sin(a + 1) * 9); g.moveTo(x, y); } } g.stroke();
  }
  for (let i = 0; i < w * h / 5200; i++) { const x = r() * w, y = r() * h, q = 8 + r() * 17; g.globalAlpha = 0.24; g.strokeStyle = r() < 0.5 ? '#2a3436' : '#d8cfae'; g.lineWidth = 1.2; blob(g, x, y, q, q * 0.7, 18, r, 0.18); g.stroke(); } // Ränder alter Pfützen
  for (let i = 0; i < w * h / 1500; i++) { const e = r() < 0.6, x = e ? (r() < 0.5 ? r() * 16 : w - r() * 16) : r() * w, y = r() * h; for (let k = 0; k < 7; k++) { g.globalAlpha = 0.35 + r() * 0.4; g.fillStyle = ['#4f6446', '#6c7f4d', '#3c5140', '#8d9455'][k % 4]; blob(g, x + (r() - 0.5) * 11, y + (r() - 0.5) * 11, 0.6 + r() * 2.2, 0.5 + r() * 1.7, 6, r, 0.3); g.fill(); } } // Moos
  for (let i = 0; i < w * h / 300; i++) { g.globalAlpha = 0.6; g.fillStyle = ['#c9c1a0', '#3d4544', '#8a5a3a', '#a8a064'][Math.floor(r() * 4)]; slab(g, r() * w, r() * h, 0.8 + r() * 1.9, 0.7 + r() * 1.3, r, 0.8); g.fill(); } // Kies und Laub
  g.globalAlpha = 1;
}
let dust = null;
function grain(g, w, h) {
  if (!dust) { dust = canvas(256, 256); const n = dust.getContext('2d'), d = n.createImageData(256, 256), q = rng(77); for (let i = 0; i < d.data.length; i += 4) { const v = q() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = q() * 34; } n.putImageData(d, 0, 0); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(dust, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
}
const tallOf = b => lerp(b.tall, 10, b.sink ?? 0);

// Eingestürztes Haus: das Dach liegt in Schollen im Wasser, darauf wächst frisches Grün
function ruinArt(b) {
  const { w, h } = b, c = canvas(w, h), g = c.getContext('2d'), r = rng(b.seed + 11);
  g.fillStyle = '#26393b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 260; i++) { g.fillStyle = ['#4b5350', '#6d6a5c', '#8d8a78', '#33413f'][i % 4]; slab(g, r() * w - 5, r() * h - 5, 6 + r() * 13, 5 + r() * 10, r, 4); g.fill(); }
  const nx = Math.max(2, Math.round(w / 72)), ny = Math.max(2, Math.round(h / 72));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (r() < 0.82) {
    const m = Math.min(w / nx, h / ny), q = m * (0.32 + r() * 0.36), x = clamp((i + 0.5) * w / nx + (r() - 0.5) * m * 0.7, q * 0.8, w - q * 0.8), y = clamp((j + 0.5) * h / ny + (r() - 0.5) * m * 0.7, q * 0.8, h - q * 0.8);
    g.save(); g.translate(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10); g.rotate((r() - 0.5) * 0.5);
    g.fillStyle = 'rgba(8,18,20,.6)'; blob(g, 5, 6, q, q, 7, r, 0.35); g.fill();
    blob(g, 0, 0, q * 1.1, q * 0.95, 6, r, 0.45); g.clip(); g.drawImage(b.img, -x, -y, w, h); g.fillStyle = `rgba(20,32,34,${0.12 + r() * 0.3})`; g.fillRect(-q, -q, q * 2, q * 2); g.restore();
  }
  for (let i = 0; i < 9 + w * h / 3200; i++) { const x = r() * w, y = r() * h; for (let k = 0; k < 4; k++) { g.fillStyle = ['#4f7046', '#7f9a4d', '#3c5a40', '#a3b45c'][k]; blob(g, x + (r() - 0.5) * 20, y + (r() - 0.5) * 18, 8, 6, 6, r, 0.4); g.fill(); } }
  return c;
}
// Bewuchs am Einstieg, gesäubert ist er grau
function fringe(g, r, clean) {
  for (let k = 0; k < 13; k++) {
    const s = k % 2 ? 1 : -1, x = 6 + r() * 24, y = s * (13 + r() * 9), q = 3.5 + r() * 4.5;
    g.fillStyle = clean ? '#3c3a34' : '#5a3216'; blob(g, x + 1, y + 1.5, q * 1.15, q, 7, r, 0.2); g.fill();
    g.fillStyle = clean ? '#a9a290' : '#f0c987'; blob(g, x, y, q, q * 0.85, 7, r, 0.2); g.fill();
    g.fillStyle = clean ? '#77705f' : '#c96f2c'; blob(g, x, y, q * 0.7, q * 0.55, 6, r, 0.2); g.fill();
  }
}

function churchRoof(g, w, h, r) {
  g.fillStyle = '#4c5f63'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#6d8483'; g.fillRect(w / 2, 0, w / 2, h);
  g.globalAlpha = 0.35;
  for (let y = 4; y < h; y += 11) for (let x = 0; x < w; x += 15)
    if (r() < 0.45) { g.fillStyle = r() < 0.5 ? '#2f4145' : '#8ba09a'; slab(g, x, y, 13, 8, r, 3); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = '#2b3a3e'; g.fillRect(w / 2 - 2, 0, 4, h);
  g.fillStyle = '#22292a'; blob(g, w * 0.72, h * 0.36, 26, 32, 8, r, 0.4); g.fill(); // Loch im Dach
  const t = Math.min(w, 86), x = (w - t) / 2, y = h - t - 6, m = [w / 2, y + t / 2]; // Turm
  g.fillStyle = 'rgba(15,22,24,.45)'; g.fillRect(x + 8, y + 8, t, t);
  for (const [f, p, q] of [['#8fa39b', [x, y], [x + t, y]], ['#4a5e60', [x + t, y], [x + t, y + t]], ['#37484b', [x + t, y + t], [x, y + t]], ['#6f8682', [x, y + t], [x, y]]]) {
    g.fillStyle = f; poly(g, [p, q, m]); g.fill();
  }
  g.fillStyle = '#d9b25c'; g.fillRect(m[0] - 2, m[1] - 12, 4, 24); g.fillRect(m[0] - 8, m[1] - 6, 16, 4);
}

// Versunkene Straßen unter der Oberfläche, halbe Auflösung reicht
function seabed() {
  const c = canvas(W / 2, H / 2), g = c.getContext('2d'), r = rng(9);
  g.scale(0.5, 0.5);
  g.fillStyle = '#2c4a4a'; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.16;
  for (let i = 0; i < W * H / 7600; i++) { g.fillStyle = r() < 0.5 ? '#1f393c' : '#3f6260'; blob(g, r() * W, r() * H, 30 + r() * 90, 14 + r() * 40, 6, r, 0.5, r()); g.fill(); }
  g.globalAlpha = 0.3; g.fillStyle = '#b9b48e'; // Fahrbahnmarkierung
  for (let i = 0; i <= world.cols; i++) for (let y = 40; y < (world.edge ? 2240 : H); y += 62) g.fillRect(142 + i * 440, y, 7, 30);
  for (let j = 0; j < world.rows; j++) for (let x = 40; x < world.city; x += 62) g.fillRect(x, 130 + j * 420, 30, 7);
  for (let i = 0; i < 90; i++) { // versunkene Autos
    const v = r() < 0.5, k = Math.floor(r() * (v ? world.cols + 1 : world.rows));
    const x = v ? 140 + k * 440 + (r() < 0.5 ? -34 : 34) : r() * world.city, y = v ? r() * (world.edge ? 2240 : H) : 130 + k * 420 + (r() < 0.5 ? -30 : 30);
    g.save(); g.translate(x, y); g.rotate((v ? Math.PI / 2 : 0) + (r() - 0.5) * 0.5);
    g.globalAlpha = 0.45; g.fillStyle = ['#7a4a3c', '#8c8a70', '#3b5c66', '#22353a'][Math.floor(r() * 4)]; g.fillRect(-24, -11, 48, 22);
    g.fillStyle = '#16282c'; g.fillRect(-12, -9, 8, 18); g.fillRect(8, -9, 7, 18); g.restore();
  }
  g.globalAlpha = 0.55; g.fillStyle = '#142a2e';
  for (const b of [...withMall(), pier]) g.fillRect(b.x - 12, b.y - 10, b.w + 30, b.h + 34);
  if (world.wide) { // hinter der Stadt fällt der Grund ab
    const x0 = world.city; g.globalAlpha = 1; const q = g.createLinearGradient(x0 - 260, 0, x0 + 700, 0); q.addColorStop(0, 'rgba(10,30,40,0)'); q.addColorStop(1, 'rgba(8,24,36,.82)'); g.fillStyle = q; g.fillRect(x0 - 260, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = x0 + 60 + r() * (W - x0), y = r() * H; g.globalAlpha = 0.14 + r() * 0.16; g.fillStyle = ['#0a1d28', '#2b5050', '#123038', '#3f6250'][i % 4]; blob(g, x, y, 40 + r() * 150, 18 + r() * 60, 8, r, 0.5, r() * 3); g.fill(); }
    const b = buildings[ISLE]; for (const [k, a] of [[300, 0.12], [210, 0.16], [130, 0.22]]) { g.globalAlpha = a; g.fillStyle = '#7f9a72'; blob(g, b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + k, b.h / 2 + k, 18, r, 0.18); g.fill(); }
  }
  return c;
}

// Kachel mit kantigen Wellenstrichen
function waves(seed, color) {
  const n = 384, c = canvas(n, n), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = color;
  for (let i = 0; i < 54; i++) {
    const x = r() * n, y = r() * n, l = 12 + r() * 34, h = 2 + r() * 4.5;
    g.globalAlpha = 0.25 + r() * 0.6;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      poly(g, [[x + ox - l, y + oy + h * 0.4], [x + ox - l * 0.2, y + oy - h], [x + ox + l, y + oy], [x + ox + l * 0.1, y + oy + h * 0.5]]); g.fill();
    }
  }
  return c;
}

// Weiche, große Flecken: helle und dunkle Stellen im Wasser
function depth() {
  const n = 512, c = canvas(n, n), g = c.getContext('2d'), r = rng(8);
  for (let i = 0; i < 16; i++) {
    const x = r() * n, y = r() * n, q = 60 + r() * 110, col = i % 2 ? '92,124,92' : '4,20,25';
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
      f.addColorStop(0, `rgba(${col},.5)`); f.addColorStop(1, `rgba(${col},0)`); g.fillStyle = f; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
  return c;
}
function mistArt() {
  const c = canvas(256, 128), g = c.getContext('2d'), r = rng(21);
  for (let i = 0; i < 12; i++) {
    const x = 60 + r() * 136, y = 44 + r() * 40, q = 28 + r() * 32, f = g.createRadialGradient(x, y, 0, x, y, q);
    f.addColorStop(0, 'rgba(214,224,204,.22)'); f.addColorStop(1, 'rgba(214,224,204,0)'); g.fillStyle = f; g.fillRect(0, 0, 256, 128);
  }
  return c;
}
// Laternen, Treibgut und Dachfeuer, fest über die Karte verteilt
const withMall = () => buildings[MALL] ? [...buildings, buildings[MALL]] : buildings;
const props = { posts: [], junk: [] };
function litter() {
  const r = rng(303 + world.seed), far = buildings[ISLE]; props.posts = []; props.junk = [];
  for (const b of buildings) {
    if (r() < 0.75) props.posts.push({ x: b.x + b.w + 13, y: b.y - 12 + r() * 20, tilt: (r() - 0.5) * 0.5, kind: r() < 0.7 ? 0 : 1 });
    if (r() < 0.5) props.posts.push({ x: b.x - 13, y: b.y + b.h * (0.5 + r() * 0.5), tilt: (r() - 0.5) * 0.7, kind: r() < 0.7 ? 0 : 1 });
    if (r() < 0.42 && b.kind === 'block' && b.w > 110) b.fire = { x: b.x + b.w * (0.25 + r() * 0.5), y: b.y + b.h * (0.25 + r() * 0.5) };
  }
  for (let i = 0; i < W * H / 46000; i++) props.junk.push({ x: r() * W, y: r() * (world.edge ? 2520 : H), k: Math.floor(r() * 6), a: r() * 6.28, s: 0.7 + r() * 0.6 });
  if (far) props.junk = props.junk.filter(q => q.x < far.x - 70 || q.x > far.x + far.w + 60 || q.y < far.y - 60 || q.y > far.y + far.h + 60);
  const m = buildings[MALL]; if (!m) return; m.fire = { x: m.x + m.w * 0.3, y: m.y + m.h * 0.3 }; const out = q => q.x < m.x - 20 || q.x > m.x + m.w + 20 || q.y < m.y - 20 || q.y > m.y + m.h + 40; props.posts = props.posts.filter(out); props.junk = props.junk.filter(out);
}

const treeArt = () => [1, 2, 3].map(s => {
  const c = canvas(300, 300), g = c.getContext('2d'), r = rng(s * 31); // zweieinhalbfach, damit man Laub sieht
  g.scale(2.5, 2.5); g.translate(60, 60);
  g.fillStyle = 'rgba(12,26,28,.4)'; blob(g, 6, 8, 46, 44, 9, r, 0.2); g.fill();
  for (const [f, q, o] of [['#33483a', 46, 0], ['#4a6143', 36, -4], ['#6d7f4a', 24, -9], ['#95994f', 12, -13]]) { g.fillStyle = f; blob(g, o, o, q, q, 9, r, 0.35, r()); g.fill(); }
  for (let k = 0; k < 620; k++) { // Laub: oben links in der Sonne, unten rechts im Schatten
    const a = r() * TAU, d = Math.sqrt(r()) * 43, x = Math.cos(a) * d, y = Math.sin(a) * d, sun = clamp(0.5 - (x + y) / 80 + (r() - 0.5) * 0.45, 0, 1), t = r() * 3; g.globalAlpha = 0.75; g.fillStyle = ['#24382f', '#33483a', '#47603f', '#5f7a45', '#83924b', '#a9ab58'][Math.min(5, Math.floor(sun * 6))];
    g.beginPath(); g.ellipse(x, y, 1.6 + r() * 2.2, 0.8 + r() * 1.1, t, 0, TAU); g.fill();
  }
  g.globalAlpha = 0.7; g.strokeStyle = '#3a2c1f'; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const a = k * 1.3 + r(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a + 0.4) * (20 + r() * 9), Math.sin(a + 0.4) * (20 + r() * 9)); g.stroke(); } g.globalAlpha = 1;
  return c;
});

function banditArt() {
  const c = canvas(280, 200), g = c.getContext('2d'), r = rng(66);
  g.scale(4, 4); g.translate(33, 25);
  g.fillStyle = '#23282b'; poly(g, [[-22, -9], [6, -10], [24, 0], [6, 10], [-22, 9]]); g.fill();
  g.fillStyle = '#434b4d'; poly(g, [[-22, -9], [6, -10], [24, 0], [-22, 0]]); g.fill();
  g.fillStyle = '#8f2d20'; poly(g, [[-2, -9.8], [6, -10], [24, 0], [6, 10], [-2, 9.8], [8, 0]]); g.fill();
  g.fillStyle = '#5c4634'; poly(g, [[-19, -6], [2, -7], [8, 0], [2, 7], [-19, 6]]); g.fill();
  g.fillStyle = '#d8cda9'; blob(g, 15.5, 0, 3, 3, 7, r, 0.1); g.fill(); g.fillStyle = '#23282b'; g.fillRect(15.5, -1.8, 1.6, 1.3); g.fillRect(15.5, 0.6, 1.6, 1.3); // Totenkopf
  for (const [x, y, q] of [[-3, -2.6, '#c98a62'], [-12, 2.6, '#8a5d43']]) { g.fillStyle = '#2f3a34'; blob(g, x, y, 4.6, 5, 7, r, 0.1); g.fill(); g.fillStyle = q; blob(g, x + 0.6, y, 2.6, 2.6, 7, r, 0); g.fill(); g.fillStyle = '#8f2d20'; g.fillRect(x + 1.4, y - 2.4, 1.4, 4.8); }
  g.fillStyle = '#15191b'; g.fillRect(1, -3.4, 9, 1.6);
  g.fillRect(-29, -5.5, 8, 4.4); g.fillRect(-29, 1, 8, 4.4); g.fillStyle = '#a8432c'; g.fillRect(-29, -5.5, 5, 1.6); g.fillRect(-29, 1, 5, 1.6);
  return c;
}


/* ---------- Renderer ---------- */
export class Renderer {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d', { alpha: false });
    this.sea = canvas(1, 1); this.sg = this.sea.getContext('2d', { alpha: false }); this.dark = canvas(1, 1); this.dg = this.dark.getContext('2d');
    this.w1 = waves(1, '#8fb5a6'); this.w2 = waves(2, '#122d33'); this.trees = treeArt(); this.deep = depth(); this.mist = mistArt(); this.banditImg = banditArt(); this.bolts = [];
    this.gulls = [0, 1, 2, 3].map(i => ({ o: i * 1.7, r: 130 + i * 60, s: 0.16 + i * 0.03 }));
    this.parts = []; this.texts = []; this.rings = []; this.wake = []; this.wakeT = 0;
    this.fly = []; this.shake = 0; this.time = 0;
    this.cam = { x: HARBOR.x, y: HARBOR.y - 60 };
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.fine ? 2 : 1.6); // sparsam: ein Drittel weniger Bildpunkte
    this.w = w; this.h = h; this.d = d;
    this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d);
    this.z = clamp(Math.sqrt(w * h) / 590, 0.72, 2.2);
    this.sea.width = Math.ceil(w); this.sea.height = Math.ceil(h);
    this.dark.width = Math.ceil(w / 2); this.dark.height = Math.ceil(h / 2);
    this.vig = this.g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    this.vig.addColorStop(0, 'rgba(8,16,20,0)'); this.vig.addColorStop(1, 'rgba(5,10,13,.74)');
  }
  burst(x, y, n, cols, sp = 60, size = 4, life = 0.8) {
    for (let i = 0; i < n && this.parts.length < 260; i++) {
      const a = Math.random() * TAU, v = sp * (0.3 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * (0.5 + Math.random()), a, t: 0, l: life * (0.6 + Math.random() * 0.7), c: cols[i % cols.length] });
    }
  }
  ring(x, y, r, c = '#bcd3c2', l = 1.4) { if (this.rings.length < 60) this.rings.push({ x, y, r, c, t: 0, l }); }
  say(x, y, s, c = '#f1e6c2') { this.texts.push({ x, y: y - (this.texts.length % 4) * 14, s, c, t: 0 }); }

  // Dächer malen, bevor man sie sieht, höchstens eines je Bild
  ready(cx, cy) {
    let near = null, nd = 1100;
    for (const b of withMall()) { if (b.img || b.gone && !this.fall) continue; const d = Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy); if (d < nd) { nd = d; near = b; } }
    if (near) near.img = roof(near);
  }
  // Neue Karte: Dächer, Grund und Treibgut neu malen
  scape() {
    const grown = this.map === String(world.seed) && world.wide; this.map = world.key; this.fall = null; this.zone = 0; if (buildings[ISLE]) buildings[ISLE].img = null;
    for (const b of withMall()) { b.hue = b.seed % ROOFS.length; b.img = b.ruin = b.worn = null; }
    this.bed = seabed(); litter(); if (!grown) { this.cam.x = HARBOR.x; this.cam.y = HARBOR.y - 60; }
  }

  draw(S, dt) {
    if (this.map !== world.key) this.scape();
    if (S.in) { drawHouse(this, S, dt); return; }
    const { g, w, h, z, cam } = this, b = S.boat, T = (this.time += dt), nk = dark(S.t), mist = fogAt(S), wet = rainAt(S, nk), sun = sunAt(S, nk), dk = Math.max(nk, mist * 0.42), L = lamp(S); // nk: echte Nacht, dk: dazu die Düsternis im Nebel
    const k = 1 - Math.exp(-3 * dt), vw = w / z / 2, vh = h / z / 2;
    cam.x += (b.x + b.vx * 0.35 - cam.x) * k; cam.y += (b.y + b.vy * 0.35 + 24 / z - cam.y) * k;
    cam.x = W > vw * 2 ? clamp(cam.x, vw - 40, W - vw + 40) : W / 2;
    cam.y = clamp(cam.y, vh - 40, Math.max(vh - 40, H - vh + 90));
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const cx = cam.x + Math.sin(T * 71) * this.shake * 7, cy = cam.y + Math.cos(T * 83) * this.shake * 7;
    const see = (x, y, r) => Math.abs(x - cx) < vw + r && Math.abs(y - cy) < vh + r;
    const flat = () => g.setTransform(this.d, 0, 0, this.d, 0, 0);
    const view = () => g.setTransform(this.d * z, 0, 0, this.d * z, this.d * (w / 2 - cx * z), this.d * (h / 2 - cy * z));

    flat(); this.water(S, T, cx, cy, vw, vh, mix([62 + 14 * sun, 88 + 14 * sun, 86 + 6 * sun], [14, 32, 40], dk)); view();
    glitter(this, sun, T, cx, cy, vw, vh); drops(this, wet, T, cx, cy, vw, vh);
    this.ready(cx, cy);
    const vis = buildings.filter((q, i) => (!q.gone || this.fall?.i === i) && see(q.x + q.w / 2, q.y + q.h / 2, Math.max(q.w, q.h)));
    { const q = buildings[MALL]; if (q && see(q.x + q.w / 2, q.y + q.h / 2, q.w / 2 + 160)) vis.push(q); }
    if (world.wide) { const q = buildings[ISLE]; for (const o of world.rocks) if (see(o.x, o.y, 150)) drawReef(g, o, false); for (const o of world.wrecks) if (see(o.x, o.y, 220)) drawReef(g, o, true); if (see(q.x + q.w / 2, q.y + q.h / 2, 460)) drawIsle(this, q, S, T); }
    this.sinking(S, dt); buildings.forEach((q, i) => { q.wear = S.clean[i] ? 0 : stageOf(worth(S, i)); q.wearing = this.fall?.worn && this.fall.i === i ? clamp((this.fall.t - 0.4) / 1.6, 0, 1) : 1; q.wild = overgrown(S, i) ? this.fall?.wild && this.fall.i === i ? clamp((this.fall.t - 0.3) / 2.6, 0.001, 1) : 1 : 0; });
    this.shadows(vis, S.t, dk);
    for (const q of vis) if (q.wear && !q.gone) rubble(g, q, q.wear, T);
    this.junk(see, T);
    signalBuoys(this, see, T); this.wakes(S, dt);

    this.salv = S.salv && { i: S.salv.i, s: S.spots[S.salv.i], p: S.salv.p };
    S.spots.forEach(s => { if (s.loot.length && see(s.x, s.y, special(s) ? 210 : 60)) special(s) ? wreck(this, s, T) : s.type === 'beutel' ? sack(this, s.x, s.y, T, true) : this.spot(s, T); });
    for (const p of parks) if (see(p.x + p.w / 2, p.y + p.h / 2, 260)) this.park(p, b, T);
    harbour(this, S, T);
    for (const q of vis) if (q.kind === MALL) this.quay(q, S, T); else this.door(q, S, T);
    this.buoys(S, T);
    if (S.kraken) { if (S.kraken.kind) drawRotten(this, S.kraken, T); else this.kraken(S.kraken, T); }
    for (const q of S.guard?.list ?? []) if (!q.out && see(q.x, q.y, 120)) drawSerpent(this, q, T); // Haie auf ihrer Runde um die Insel
    for (const q of S.sea) drawSerpent(this, q, T);
    for (const q of S.bandits) if (see(q.x, q.y, 50)) this.bandit(q, T, S.patrol?.sus);
    if (S.mode !== 'dead') { this.boat(S, T); this.ropes(S, T); }

    const far = q => Math.hypot(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy);
    for (const q of props.posts) if (see(q.x, q.y, 60)) this.post(q, cx, cy);
    vis.sort((p, q) => far(q) - far(p)).forEach(q => this.building(q, cx, cy));
    heights(this, S, cx, cy, T);
    smoke(this, S, see, T);
    this.gloom(dk, cx, cy, vw, vh, T, sun); this.shotsFx(S, dt); this.particles(dt);
    if (dk < 0.4) this.birds(T, cx, cy, 1 - dk / 0.4);

    // Morgen- und Nachtdunst zieht über das Wasser
    const haze = Math.max(clamp(1 - S.t / 70, 0, 1) * 0.8, nk * 0.5, (0.42 + Math.sin(T * 0.05) * 0.14) * (1 - sun * 0.7));
    if (haze > 0) for (let i = 0; i < 9; i++) {
      const n = 620, x = ((i * 271 + T * (7 + i % 3 * 4)) % (vw * 2 + n * 2)) - vw - n, y = ((i * 397) % (vh * 2 + 200)) - vh - 100;
      g.globalAlpha = haze; g.drawImage(this.mist, cx + x, cy + y, n, n * 0.42);
    }
    g.globalAlpha = 1; swathes(this, Math.max(mist, nk * 0.3), vis, T, cx, cy, vw, vh);
    if (dk > 0.01) this.night(S, dk, L, cx, cy, view, vis, nk);
    if (mist > 0.01) { flat(); fogBank(this, S, mist, nk, z, cx, cy, T); view(); }
    const K = S.kraken, N = krakenOf(K);
    if (K && K.t < N.warn) { // Warnring liegt über der Dunkelheit, sonst sieht man ihn nicht
      g.globalAlpha = 0.65 + Math.sin(T * 14) * 0.3; g.strokeStyle = '#ff9b7d'; g.lineWidth = 3.5; g.setLineDash([14, 10]); g.beginPath(); g.arc(K.x, K.y, N.r, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    for (const q of S.guard?.list ?? []) if (!q.out && see(q.x, q.y, 120)) serpentGlow(this, q, T);
    for (const q of S.sea) serpentGlow(this, q, T);
    globs(this, S, T);
    for (const q of [...S.sea, ...(K?.t > N.warn ? [K] : [])]) if (q.max && q.hp < q.max) { // Lebensbalken nach dem ersten Treffer
      g.fillStyle = '#10201f'; g.fillRect(q.x - 24, q.y - 34, 48, 6); g.fillStyle = '#c95a3c'; g.fillRect(q.x - 23, q.y - 33, 46 * Math.max(0, q.hp) / q.max, 4);
    }
    S.spots.forEach(s => { if (special(s) && s.loot.length && see(s.x, s.y, 200)) wreckLight(this, s, T); });
    S.spots.forEach(s => { if (s.type === 'beutel' && s.loot.length && see(s.x, s.y, 80)) sackLight(this, s.x, s.y, T); });
    S.spots.forEach(s => { if (s.type === 'treibgut' && s.loot.length && see(s.x, s.y, 80)) this.glow(s.x, s.y, 44, '255,190,110', 0.42); });
    S.spots.forEach((s, i) => { if (s.type === 'leucht' && s.loot.length && see(s.x, s.y, 80)) this.glow(s.x, s.y, 46 + Math.sin(T * 3 + i) * 7, '120,235,190', 0.5); });

    signalLights(this, see, T, dk); this.buoyLights(S, dk, T); this.unloading(S, dt);
    this.labels(dt);
    this.fog(dk, cx, cy, vw, vh);
    flat();
    sunlight(this, sun, S.t / DAY);
    if (dk < 1) { // warmes Licht von links oben
      const q = g.createLinearGradient(0, 0, w * 0.8, h * 0.8); q.addColorStop(0, `rgba(214,200,140,${0.1 * (1 - dk)})`); q.addColorStop(1, 'rgba(214,200,140,0)');
      g.fillStyle = q; g.fillRect(0, 0, w, h);
    }
    rain(this, wet, nk, T);
    if (nk > 0.6 && wet > 0.5) { const f = (T + 9) % 31; if (f < 0.09 || (f > 0.17 && f < 0.3)) { g.fillStyle = 'rgba(176,204,214,.13)'; g.fillRect(0, 0, w, h); } } // Wetterleuchten
    g.fillStyle = this.vig; g.fillRect(0, 0, w, h);
    if (S.hit > 0) { S.hit = Math.max(0, S.hit - dt); g.fillStyle = `rgba(150,32,20,${S.hit * 0.75})`; g.fillRect(0, 0, w, h); }
    this.toScreen = (x, y) => [(x - cx) * z + w / 2, (y - cy) * z + h / 2];
    if (S.mode === 'play') farSmoke(this, S, T);
  }

  // Das Wasser ist weich gemalt: Seine vier Schichten entstehen in einfacher Auflösung und kommen als ein Bild auf den Schirm
  water(S, T, cx, cy, vw, vh, back) {
    const g = this.sg, { w, h, z } = this;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = back; g.fillRect(0, 0, w, h); g.setTransform(z, 0, 0, z, w / 2 - cx * z, h / 2 - cy * z);
    g.globalAlpha = 0.5 + dark(S.t) * 0.12; g.drawImage(this.bed, 0, 0, W, H);
    const tile = (img, ox, oy, a) => {
      const n = img.width; g.globalAlpha = a;
      const x0 = Math.floor((cx - vw - ox) / n) * n + ox, y0 = Math.floor((cy - vh - oy) / n) * n + oy;
      for (let y = y0; y < cy + vh; y += n) for (let x = x0; x < cx + vw; x += n) g.drawImage(img, x, y);
    };
    tile(this.deep, T * 3, T * 2, 0.7);
    tile(this.w2, Math.sin(T * 0.23) * 22 + T * 5, T * 3.2, 0.46);
    tile(this.w1, -T * 7 + Math.sin(T * 0.4) * 12, T * 4 + Math.cos(T * 0.31) * 10, 0.15);
    g.globalAlpha = 1;
    // Abend- und Morgenrot
    const dusk = clamp(1 - Math.abs(S.t - (DAY - 18)) / 50, 0, 1) + clamp(1 - S.t / 45, 0, 1) * 0.6;
    if (dusk > 0) { g.fillStyle = `rgba(214,120,58,${0.16 * dusk})`; g.fillRect(cx - vw, cy - vh, vw * 2, vh * 2); }
    this.g.drawImage(this.sea, 0, 0, this.sea.width, this.sea.height);
  }

  // Schatten wandern mit der Sonne, dazu Schaum an den Hauswänden
  shadows(vis, t, dk) {
    const g = this.g, T = this.time, day = clamp(t / DAY, 0, 1), dx = lerp(-74, 86, day), dy = 26 + Math.abs(day - 0.45) * 60;
    if (dk < 1) {
      g.fillStyle = `rgba(8,28,34,${0.36 * (1 - dk)})`;
      for (const b of [...vis, pier]) {
        const { x, y } = b, x2 = x + b.w, y2 = y + b.h, k = b === pier ? 0.25 : tallOf(b) / 120, X = dx * k, Y = dy * k;
        poly(g, X > 0 ? [[x2, y], [x2 + X, y + Y], [x2 + X, y2 + Y], [x + X, y2 + Y], [x, y2], [x, y]] : [[x, y], [x + X, y + Y], [x + X, y2 + Y], [x2 + X, y2 + Y], [x2, y2], [x2, y]]); g.fill();
      }
    }
    g.fillStyle = '#a9b8a4'; g.globalAlpha = 0.38 * (1 - dk * 0.4);
    for (const b of [...vis, pier]) { // Schaum aus unregelmäßigen Splittern
      const r = rng(Math.floor(b.x * 3 + b.y));
      g.beginPath();
      for (const [x, y, ux, uy, len] of [[b.x, b.y, 1, 0, b.w], [b.x, b.y + b.h, 1, 0, b.w], [b.x, b.y, 0, 1, b.h], [b.x + b.w, b.y, 0, 1, b.h]]) {
        const nx = uy ? (x > b.x ? 1 : -1) : 0, ny = ux ? (y > b.y ? 1 : -1) : 0;
        for (let q = -4; q < len;) {
          const l = 10 + r() * 34, o = 2 + r() * 5 + Math.sin(T * 1.2 + q * 0.05 + b.x) * 2, w = 1.5 + r() * 4;
          if (r() < 0.62) {
            const X = x + ux * q + nx * o, Y = y + uy * q + ny * o;
            g.moveTo(X, Y); g.lineTo(X + ux * l * 0.4 + nx * w, Y + uy * l * 0.4 + ny * w); g.lineTo(X + ux * l, Y + uy * l); g.lineTo(X + ux * l * 0.5 + nx, Y + uy * l * 0.5 + ny);
          }
          q += l + r() * 14;
        }
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // Geschaffte Häuser: das frische fällt gerade zusammen, die anderen sind Ruinen
  sinking(S, dt) {
    const f = this.fall; if (f && (f.t += dt) > (f.gone ? 5.4 : 3)) this.fall = null;
    buildings.forEach((b, i) => { b.sink = !S.clean[i] ? 0 : f?.i === i ? clamp((f.t - 0.5) / 1.7, 0, 1) ** 2 : 1; });
    if (f?.gone && f.t > 2.2) { const b = buildings[f.i]; b.fade = clamp((f.t - 2.4) / 2.8, 0, 1); for (let k = 0; k < 2; k++) if (Math.random() < 0.6) this.ring(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 20 + Math.random() * 26, '#b9cdbb', 1.1); if (Math.random() < 0.5) this.burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 2, ['#d5e2cf', '#8fb5a6'], 40, 6, 0.9); }
    if (f?.wild) { // Pilze wachsen vom Einstieg aus über das Haus
      const b = buildings[f.i], a = Math.random() * TAU, l = clamp((f.t - 0.3) / 2.6, 0, 1) * Math.hypot(b.w, b.h); this.shake = Math.max(this.shake, f.t < 2.4 ? 0.3 : 0); const x = clamp(b.door.x + Math.cos(a) * l, b.x, b.x + b.w), y = clamp(b.door.y + Math.sin(a) * l, b.y, b.y + b.h); this.burst(x, y, 2, ['#ffd891', '#d3e58a', '#c96f2c', '#f0c987'], 46, 4, 1.3); return;
    }
    if (!f || f.t > 2.4) return;
    const b = buildings[f.i]; this.shake = Math.max(this.shake, f.t < 0.5 ? 0.4 : 1.1);
    for (let k = 0; k < 4; k++) this.burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 2, ['#8d8a78', '#c9c1a0', '#5a564a', '#a7aba0'], 70, 13, 1.1);
    if (Math.random() < 0.5) this.ring(b.x + Math.random() * b.w, b.y + (Math.random() < 0.5 ? 0 : b.h), 70, '#d5e2cf', 1.2);
  }

  junk(see, T) {
    const g = this.g;
    for (const q of props.junk) {
      const x = q.x + Math.sin(T * 0.2 + q.a) * 9, y = q.y + Math.cos(T * 0.17 + q.a * 2) * 7; if (!see(x, y, 30)) continue;
      g.save(); g.translate(x, y); g.rotate(q.a + Math.sin(T * 0.3 + q.a) * 0.15); g.scale(q.s, q.s); g.globalAlpha = 0.8;
      if (q.k === 0) { g.fillStyle = '#6b4a2f'; g.fillRect(-13, -2, 26, 5); g.fillStyle = '#93693f'; g.fillRect(-13, -2, 26, 2); }
      else if (q.k === 1) for (const [a, b, c] of [[-7, 0, '#5f7f4a'], [5, -5, '#7f9a52'], [4, 6, '#4b6b44'], [15, 2, '#6f8a48']]) { g.fillStyle = c; poly(g, [[a - 6, b], [a - 2, b - 5], [a + 5, b - 3], [a + 6, b + 3], [a, b + 5], [a, b]]); g.fill(); }
      else if (q.k === 2) { g.fillStyle = '#c9c1a0'; g.fillRect(-4, -3, 8, 6); g.fillStyle = '#c9603f'; g.fillRect(8, 3, 5, 4); g.fillStyle = '#8fa9a0'; g.fillRect(-14, 5, 7, 3); }
      else if (q.k === 4) { // eine Leiche treibt mit dem Gesicht nach unten
        g.fillStyle = 'rgba(70,24,20,.35)'; blob(g, 0, 0, 24, 16, 10, () => 0, 0); g.fill(); g.fillStyle = '#3f4a45'; blob(g, 0, 0, 11, 7, 9, () => 0, 0); g.fill(); g.strokeStyle = '#7d8a72'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const [a, b, c, d] of [[7, -6, 15, -13], [7, 6, 13, 14]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.strokeStyle = '#2a3436'; g.lineWidth = 4.4; for (const s of [-3, 3]) { g.beginPath(); g.moveTo(-9, s); g.lineTo(-23, s * 2.2); g.stroke(); } g.fillStyle = '#8b9c70'; blob(g, 14, 0, 5, 4.6, 8, () => 0, 0); g.fill(); g.fillStyle = '#2b2018'; blob(g, 13, 0, 4, 4.2, 8, () => 0, 0); g.fill();
      } else if (q.k === 5) { // Fischgerippe und Ölfilm
        g.fillStyle = 'rgba(12,16,20,.4)'; blob(g, 0, 0, 26, 15, 11, () => 0, 0); g.fill(); g.strokeStyle = '#b9b08c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-12, 0); g.lineTo(11, 0); for (let i = 0; i < 6; i++) { g.moveTo(-9 + i * 3.4, -4.5 + i * 0.3); g.lineTo(-8 + i * 3.4, 4.5 - i * 0.3); } g.stroke(); g.fillStyle = '#b9b08c'; poly(g, [[11, -4], [18, 0], [11, 4]]); g.fill(); poly(g, [[-12, 0], [-18, -5], [-18, 5]]); g.fill();
      } else { g.fillStyle = 'rgba(28,62,54,.6)'; for (let i = 0; i < 4; i++) poly(g, [[-14 + i * 7, 8], [-12 + i * 7, -9 - i % 2 * 4], [-8 + i * 7, 7]]), g.fill(); }
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // Grauer Schleier über allem: der Himmel ist immer bedeckt, Wolkenschatten ziehen durch
  gloom(dk, cx, cy, vw, vh, T, sun = 0) {
    if (dk > 0.95) return; const g = this.g, k = 1 - dk; g.fillStyle = `rgba(20,30,35,${0.24 * k * (1 - sun * 0.75)})`; g.fillRect(cx - vw, cy - vh, vw * 2, vh * 2);
    for (let i = 0; i < 3; i++) { const n = 1500, x = ((i * 1130 + T * 11 - cx) % (n * 2) + n * 2) % (n * 2) - n + cx - vw * 0.5, y = cy - 420 + i * 330; const q = g.createRadialGradient(x, y, 40, x, y, 430); q.addColorStop(0, `rgba(6,14,18,${0.3 * k})`); q.addColorStop(1, 'rgba(6,14,18,0)'); g.fillStyle = q; g.fillRect(x - 430, y - 430, 860, 860); }
  }
  post(q, cx, cy) { // Laterne oder Schild ragt aus dem Wasser
    const g = this.g, x = q.x + (q.x - cx) * 0.1 + q.tilt * 30, y = q.y + (q.y - cy) * 0.1 - 6;
    g.strokeStyle = 'rgba(8,24,28,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 20, q.y + 14); g.stroke();
    g.strokeStyle = '#2c3536'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); g.stroke();
    g.strokeStyle = 'rgba(213,226,207,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, 6 + Math.sin(this.time * 1.5 + q.x) * 1.5, 0, TAU); g.stroke();
    if (q.kind) { g.fillStyle = '#d8cda9'; blob(g, x, y, 10, 10, 8, () => 0, 0, 0.39); g.fill(); g.fillStyle = '#a8432c'; blob(g, x, y, 8, 8, 8, () => 0, 0, 0.39); g.fill(); g.fillStyle = '#d8cda9'; g.fillRect(x - 5, y - 1.5, 10, 3); }
    else { g.fillStyle = '#3b4746'; g.fillRect(x - 4, y - 5, 17, 9); g.fillStyle = '#8d978c'; g.fillRect(x - 4, y - 5, 17, 3); }
  }

  birds(T, cx, cy, a) {
    const g = this.g;
    for (const q of this.gulls) {
      const p = q.o + T * q.s, x = cx + Math.cos(p) * q.r * 1.4 + Math.sin(T * 0.1 + q.o) * 60, y = cy - 60 + Math.sin(p * 1.3) * q.r, f = Math.sin(T * 5 + q.o * 3) * 5, d = Math.atan2(Math.cos(p * 1.3) * 1.3, -Math.sin(p) * 1.4);
      for (const [ox, oy, c, k] of [[26, 34, '#0a2026', 0.22], [0, 0, '#0d1213', 0.95]]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(d); g.globalAlpha = k * a; g.fillStyle = c;
        poly(g, [[6, 0], [1, -3], [-4, -11 - f], [-5, -11 - f], [-3, -2], [-8, 0], [-3, 2], [-5, 11 + f], [-4, 11 + f], [1, 3]]); g.fill(); g.restore();
      }
    }
    g.globalAlpha = 1;
  }

  bandit(q, T, sus = 0) {
    const g = this.g, sp = Math.hypot(q.vx, q.vy);
    if (Math.random() < sp / 260) this.burst(q.x - Math.cos(q.a) * 24, q.y - Math.sin(q.a) * 24, 1, ['#d5e2cf', '#8fb5a6'], 26, 4, 0.7);
    g.save(); g.translate(q.x, q.y); g.rotate(q.a);
    g.fillStyle = 'rgba(8,22,26,.4)'; poly(g, [[-22, -5], [24, 4], [8, 16], [-22, 15]]); g.fill();
    if (q.big) { g.scale(1.3, 1.3); g.fillStyle = '#3b4a51'; poly(g, [[-20, -13], [8, -13], [19, -6], [19, 6], [8, 13], [-20, 13]]); g.fill(); } g.drawImage(this.banditImg, -33, -25, 70, 50); if (q.big) for (const s of [-1, 1]) { g.fillStyle = '#7f8d93'; poly(g, [[-17, s * 8], [6, s * 8], [15, s * 3], [17, s * 5], [8, s * 12], [-17, s * 12]]); g.fill(); g.fillStyle = '#dfe6e6'; for (const x of [-13, -5, 3]) g.fillRect(x, s * 10 - 0.7, 1.4, 1.4); }
    q.loot.forEach((c, i) => { g.fillStyle = CARGO_COLORS[c][1]; g.fillRect(-18 + i * 5, 2, 4, 4); });
    g.restore();
    if (q.mode === 'hunt' || q.mode === 'patrol' && sus > 0.08) { // Fragezeichen: sie werden aufmerksam, Ausrufezeichen: sie jagen dich
      const hunt = q.mode === 'hunt', y = q.y - 38 - Math.sin(T * 6) * 2; g.font = '900 26px "Alegreya Sans", sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(8,16,18,.85)'; g.strokeText(hunt ? '!' : '?', q.x, y); g.fillStyle = hunt ? '#ff6a4a' : '#ffd98c'; g.fillText(hunt ? '!' : '?', q.x, y);
    }
    if (q.hp < 35 && Math.random() < 0.14) this.burst(q.x, q.y, 1, ['#2b3233'], 14, 7, 1.3);
  }

  // Kugeln und Harpunenbolzen
  shotsFx(S, dt) {
    const g = this.g;
    for (const q of S.balls) { const l = Math.hypot(q.vx, q.vy) / 9; g.strokeStyle = 'rgba(255,190,110,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx / l, q.y - q.vy / l); g.stroke(); g.fillStyle = '#ffe9a8'; blob(g, q.x, q.y, 4, 4, 6, () => 0, 0); g.fill(); }
    this.boltsFx(dt);
  }

  boltsFx(dt) {
    const g = this.g;
    for (const q of this.bolts) {
      q.t += dt; const f = q.t / 0.24; if (f > 1) continue;
      g.globalAlpha = 1 - f; g.strokeStyle = q.c; g.lineWidth = (q.w ?? 3.5) * (1 - f) + 0.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x2, q.y2); g.stroke();
    }
    this.bolts = this.bolts.filter(q => q.t < 0.24); g.globalAlpha = 1;
  }

  wakes(S, dt) {
    const g = this.g, b = S.boat, sp = speedOf(b);
    if (sp > 18 && S.mode === 'play' && (this.wakeT += dt) > 0.05) {
      this.wakeT = 0;
      const c = Math.cos(b.a), s = Math.sin(b.a), E = -SHAPE[stage(S)].e - 3;
      for (const q of [-1, 1]) this.wake.push({ x: b.x - c * E - s * 9 * q, y: b.y - s * E + c * 9 * q, a: b.a, s: q, t: 0, k: Math.min(1, sp / 140) });
    }
    g.fillStyle = '#d5e2cf';
    for (const q of this.wake) {
      q.t += dt; q.x -= Math.sin(q.a) * q.s * 14 * dt; q.y += Math.cos(q.a) * q.s * 14 * dt;
      const f = 1 - q.t / 1.7; if (f <= 0) continue;
      g.save(); g.translate(q.x, q.y); g.rotate(q.a + q.s * 0.35); g.globalAlpha = f * 0.6 * q.k;
      poly(g, [[-9, -1.5 - q.t * 2], [8, 0], [-7, 2 + q.t * 2]]); g.fill(); g.restore();
    }
    this.wake = this.wake.filter(q => q.t < 1.7);
    g.lineWidth = 2;
    for (const q of this.rings) {
      q.t += dt; const f = q.t / q.l; if (f >= 1) continue;
      g.globalAlpha = (1 - f) * 0.7; g.strokeStyle = q.c; g.beginPath();
      for (let i = 0; i <= 9; i++) { const a = (i / 9) * TAU; g.lineTo(q.x + Math.cos(a) * q.r * f, q.y + Math.sin(a) * q.r * f); }
      g.stroke();
    }
    this.rings = this.rings.filter(q => q.t < q.l); g.globalAlpha = 1;
  }

  park(p, b, T) {
    const g = this.g, r = rng(p.seed);
    for (let i = 0; i < 8; i++) {
      const x = p.x + r() * p.w, y = p.y + r() * p.h, s = 0.6 + r() * 0.6, q = Math.sin(T * 0.7 + i) * 2;
      if (Math.hypot(x - b.x, y - b.y) < 70) g.globalAlpha = 0.45;
      g.drawImage(this.trees[i % 3], x - 60 * s + q, y - 60 * s, 120 * s, 120 * s); g.globalAlpha = 1;
    }
  }

  // Wände kippen von der Bildmitte weg, dadurch wirken die Häuser hoch
  building(b, cx, cy) {
    b.img ??= roof(b);
    const g = this.g, sink = b.sink ?? 0, k = 1 + tallOf(b) * 0.00095, X = x => cx + (x - cx) * k, Y = y => cy + (y - cy) * k;
    const { x, y } = b, x2 = x + b.w, y2 = y + b.h;
    const face = (p, q, shade) => {
      const P = [X(p[0]), Y(p[1])], Q = [X(q[0]), Y(q[1])];
      const at = (u, v) => [lerp(lerp(p[0], q[0], u), lerp(P[0], Q[0], u), v), lerp(lerp(p[1], q[1], u), lerp(P[1], Q[1], u), v)];
      poly(g, [p, q, Q, P]); g.fillStyle = WALLS[b.hue]; g.fill(); g.fillStyle = shade; g.fill();
      const n = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 34);
      for (let i = 0; i < n; i++) for (const v of [0.2, 0.62]) {
        const u = (i + 0.28) / n, u2 = (i + 0.72) / n;
        g.fillStyle = (b.seed + i * 7 + (v > 0.5 ? 3 : 0)) % (b.kind === MALL ? 2 : 11) === 0 ? '#e0a94e' : 'rgba(18,30,34,.72)';
        poly(g, [at(u, v), at(u2, v), at(u2, v + 0.24), at(u, v + 0.24)]); g.fill();
        const m = (b.seed + i * 13 + (v > 0.5 ? 5 : 0)) % 7;
        if (m === 2) { g.fillStyle = '#6b4a2f'; for (const o of [0.03, 0.14]) { poly(g, [at(u - 0.05 / n, v + o), at(u2 + 0.05 / n, v + o + 0.03), at(u2 + 0.05 / n, v + o + 0.09), at(u - 0.05 / n, v + o + 0.06)]); g.fill(); } } // vernagelt
        else if (m === 4) { g.fillStyle = 'rgba(126,150,146,.55)'; poly(g, [at(u, v), at(u + 0.2 / n, v), at(u + 0.08 / n, v + 0.24), at(u, v + 0.24)]); g.fill(); } // Scherben
        if (m < 3) { g.fillStyle = 'rgba(10,16,16,.3)'; poly(g, [at(u + 0.06 / n, v), at(u2 - 0.1 / n, v), at(u2 - 0.2 / n, v - 0.17), at(u + 0.14 / n, v - 0.13)]); g.fill(); } // Schlieren
      }
      g.fillStyle = 'rgba(60,92,72,.55)'; poly(g, [p, q, at(1, 0.12), at(0, 0.12)]); g.fill(); // Algenrand
      if (!sink && b.kind !== MALL) for (let i = 0; i < n; i++) if ((b.seed + i * 5) % 7 === 0) { const u = (i + 0.5) / n, z = 0.12 + ((b.seed >> i % 9) & 3) * 0.05; for (const [c, k2] of [['#2f1d12', 1.2], ['#6d4122', 0.95], ['#9a6a3c', 0.5]]) { g.fillStyle = c; poly(g, [0, 1, 2, 3, 4, 5, 6].map(m => { const a = m / 7 * TAU; return at(clamp(u + Math.cos(a) * 0.3 / n * k2, 0, 1), clamp(0.1 + z * 0.4 + Math.sin(a) * z * k2, 0, 1)); })); g.fill(); } } // Pilz wuchert aus dem Wasser
      const v = b.seed % 5; // Ranken hängen vom Dach
      for (let i = 0; i < n; i++) if ((b.seed >> (i % 20)) & 1 && (i + v) % 3 === 0) {
        const u = (i + 0.02) / n, l = 0.3 + ((b.seed >> (i % 13)) & 3) * 0.16;
        g.fillStyle = i % 2 ? '#4f6a45' : '#3e5740'; poly(g, [at(u, 1), at(u + 0.34 / n, 1), at(u + 0.26 / n, 1 - l), at(u + 0.12 / n, 1 - l * 0.7)]); g.fill();
      }
    };
    if (cy < y) face([x, y], [x2, y], 'rgba(235,205,150,.12)'); else if (cy > y2) face([x, y2], [x2, y2], 'rgba(8,16,20,.32)');
    if (cx < x) face([x, y], [x, y2], 'rgba(235,205,150,.06)'); else if (cx > x2) face([x2, y], [x2, y2], 'rgba(8,16,20,.2)');
    const drop = this.fall?.gone && buildings[this.fall.i] === b ? b.fade ?? 0 : 0; g.globalAlpha = 1 - drop;
    g.drawImage(sink > 0.45 ? (b.ruin ??= ruinArt(b)) : b.img, X(x) + b.w * drop * 0.06, Y(y) + b.h * drop * 0.06, b.w * k * (1 - drop * 0.12), b.h * k * (1 - drop * 0.12)); g.globalAlpha = 1;
    if (b.wear && !sink) { // abgenutzt: jede Stufe mit mehr Rissen, Löchern und fehlenden Ecken
      const at = n => (b.worn ??= [])[n] ??= wornArt(b, n), put = (n, a) => { g.globalAlpha = a; g.drawImage(at(n), X(x), Y(y), b.w * k, b.h * k); g.globalAlpha = 1; };
      if (b.wearing < 1 && b.wear > 1) put(b.wear - 1, 1); put(b.wear, b.wearing);
    }
    if (b.wild && !sink) { // überwuchert, frisch wächst es kreisförmig vom Einstieg her
      if (!b.moss) { b.moss = canvas(b.w + PAD * 2, b.h + PAD * 2); overgrowth(b.moss.getContext('2d'), b.w, b.h, b.seed); }
      g.save(); if (b.wild < 1) { g.beginPath(); g.arc(X(b.door.x), Y(b.door.y), b.wild * (Math.hypot(b.w, b.h) + PAD * 2) * k, 0, TAU); g.clip(); }
      g.drawImage(b.moss, X(x) - PAD * k, Y(y) - PAD * k, b.moss.width * k, b.moss.height * k); g.restore();
    }
    if (b.fire && !sink) { // Feuerstelle mit Zelt
      const fx = X(b.fire.x), fy = Y(b.fire.y), f = Math.sin(this.time * 11 + b.x) * 1.5;
      g.fillStyle = 'rgba(16,20,20,.5)'; blob(g, fx, fy, 13, 11, 8, () => 0, 0); g.fill(); g.fillStyle = '#4a3324'; g.fillRect(fx - 8, fy - 2, 16, 4); g.fillRect(fx - 2, fy - 7, 4, 14);
      g.fillStyle = '#d9653f'; poly(g, [[fx - 6, fy + 3], [fx + f, fy - 10], [fx + 6, fy + 3], [fx, fy + 6]]); g.fill(); g.fillStyle = '#ffd58a'; poly(g, [[fx - 3, fy + 3], [fx + f * 0.6, fy - 4], [fx + 3, fy + 3]]); g.fill();
    }
  }

  spot(s, T) {
    const g = this.g, r = rng(Math.floor(s.x * 7 + s.y));
    if (Math.random() < 0.022) this.ring(s.x + (Math.random() - 0.5) * 16, s.y + (Math.random() - 0.5) * 16, 26);
    g.save(); g.translate(s.x, s.y + Math.sin(T * 1.3 + s.x) * 1.5); g.rotate(s.rot + Math.sin(T * 0.8 + s.y) * 0.05);
    g.fillStyle = 'rgba(10,26,30,.4)'; blob(g, 3, 5, 26, 19, 8, r, 0.2); g.fill();
    if (s.type === 'auto') {
      g.fillStyle = '#c08a34'; slab(g, -24, -12, 44, 24, r, 3); g.fill();
      g.fillStyle = '#e0b252'; poly(g, [[-24, -12], [20, -12], [-24, 6]]); g.fill();
      g.fillStyle = '#213339'; slab(g, -12, -10, 9, 20, r, 2); g.fill(); slab(g, 6, -10, 7, 20, r, 2); g.fill();
      g.fillStyle = 'rgba(52,92,92,.65)'; poly(g, [[-26, 2], [-8, 14], [-26, 14]]); g.fill();
    } else if (s.type === 'container' || s.type === 'leucht' || s.type === 'beute' || s.type === 'treibgut') {
      const [a, c, d] = s.type === 'leucht' ? ['#2f6b5c', '#8fe0bd', '#1d4a42'] : s.type === 'beute' ? ['#6e2419', '#c9603f', '#23282b'] : ['#7f5a34', '#b1824c', '#573c23'];
      for (const [x, y, q] of [[-20, -13, 21], [3, -10, 18], [-8, 5, 16]]) {
        g.fillStyle = a; slab(g, x, y, q, q * 0.9, r, 2); g.fill();
        g.fillStyle = c; poly(g, [[x, y], [x + q, y], [x, y + q * 0.8]]); g.fill();
        g.strokeStyle = d; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, q - 4, q * 0.9 - 4);
      }
    } else if (s.type === 'fenster') {
      g.fillStyle = '#5b6b6d'; slab(g, -20, -14, 40, 28, r, 3); g.fill();
      g.fillStyle = '#93a7a1'; slab(g, -16, -10, 32, 20, r, 2); g.fill();
      g.fillStyle = '#c9dccb'; poly(g, [[-16, -10], [6, -10], [-10, 10], [-16, 10]]); g.fill();
      g.fillStyle = '#3a4a4d'; g.fillRect(-2, -12, 3, 24); g.fillStyle = '#b8452e'; g.fillRect(9, 2, 6, 6);
    } else {
      for (const [x, y, c, l] of [[-10, -4, '#9c3524', '#cf5b3a'], [9, 5, '#b98c2b', '#e3bd55'], [5, -11, '#9c3524', '#cf5b3a']]) {
        g.fillStyle = c; blob(g, x, y, 10, 10, 9, r, 0.03); g.fill(); g.fillStyle = l; blob(g, x - 2, y - 2, 6, 6, 7, r, 0.1); g.fill();
      }
    }
    g.restore();
  }

  // Bojenkette: innerhalb davon ist man vor allem sicher außer vor Piraten
  ringOf(S, dt = 0.016) {
    const want = zoneR(S), r = this.zone = this.zone ? this.zone + (want - this.zone) * Math.min(1, dt * 1.5) : want, full = !world.edge, n = full ? 30 : 15;
    return Array.from({ length: n }, (_, i) => { const a = Math.PI + (i + 0.5) / n * Math.PI * (full ? 2 : 1); return [HARBOR.lampX + Math.cos(a) * r, HARBOR.lampY + Math.sin(a) * r]; }).filter(([x, y]) => (full ? x > 30 && x < W - 30 && y > 30 && y < H - 30 : y < pier.y - 6) && !solids.some(b => x > b.x - 12 && x < b.x + b.w + 12 && y > b.y - 12 && y < b.y + b.h + 12));
  }
  buoys(S, T) {
    const g = this.g, pts = this.ring_ = this.ringOf(S);
    g.strokeStyle = 'rgba(232,220,180,.4)'; g.lineWidth = 1.6; g.beginPath();
    pts.forEach(([x, y], i) => { const p = pts[i - 1]; if (p && Math.hypot(x - p[0], y - p[1]) < 110) { g.moveTo(...p); g.quadraticCurveTo((x + p[0]) / 2, (y + p[1]) / 2 + 9 + Math.sin(T + i) * 2, x, y); } }); g.stroke();
    pts.forEach(([x, y], i) => {
      const s = Math.sin(T * 1.6 + i) * 1.5;
      g.fillStyle = 'rgba(8,24,28,.4)'; blob(g, x + 4, y + 5, 11, 9, 8, () => 0, 0); g.fill();
      g.fillStyle = '#9c3524'; blob(g, x, y + s, 9.5, 9, 8, () => 0, 0); g.fill(); g.fillStyle = '#efe6c4'; g.fillRect(x - 9, y + s - 2.2, 18, 4.4); g.fillStyle = '#d9653f'; poly(g, [[x - 8, y + s - 3], [x - 3, y + s - 9], [x + 4, y + s - 8], [x, y + s - 3]]); g.fill();
      g.fillStyle = '#c9f0c0'; blob(g, x, y + s, 3.2, 3.2, 6, () => 0, 0); g.fill();
    });
  }
  buoyLights(S, dk, T) { if (dk > 0.1) this.ring_.forEach(([x, y], i) => this.glow(x, y, 30 + Math.sin(T * 2 + i * 0.8) * 5, '150,240,190', 0.75 * dk)); }

  // Ausladen: Teile fliegen auf den Kai, über dem Boot läuft der Balken
  unloading(S, dt) {
    const g = this.g, X = pier.x + 204, Y = pier.y + 20;
    for (const q of this.fly) {
      q.t += dt / 0.55; const f = clamp(q.t, 0, 1), x = lerp(q.x, X + (q.i % 3) * 13, f), y = lerp(q.y, Y - (q.i % 2) * 9, f) - Math.sin(f * Math.PI) * 46, s = 0.75 + Math.sin(f * Math.PI) * 0.5;
      g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); item(g, q.k); g.restore();
      if (q.t >= 1) this.burst(x, y, 3, ['#d8cda9', '#b1824c'], 40, 3, 0.35);
    }
    this.fly = this.fly.filter(q => q.t < 1);
    const u = S.unl; if (!u) return;
    const done = Object.values(u.got).reduce((a, b) => a + b, 0), per = clamp(2.4 / u.n, 0.1, 0.3), p = clamp((done + clamp(u.t / per, 0, 1)) / u.n, 0, 1), w = 104, x = S.boat.x - w / 2, y = S.boat.y - 62;
    g.fillStyle = 'rgba(12,24,28,.88)'; poly(g, [[x - 7, y - 21], [x + w + 6, y - 23], [x + w + 8, y + 18], [x - 6, y + 17]]); g.fill();
    g.fillStyle = '#0a1518'; g.fillRect(x, y, w, 10); g.fillStyle = '#e3bd55'; g.fillRect(x, y, w * p, 10); g.fillStyle = '#f7dd8f'; g.fillRect(x, y, w * p, 3);
    g.font = '800 14px "Alegreya Sans", sans-serif'; g.fillStyle = '#f1e6c2'; g.textAlign = 'left'; g.fillText(tr('Ausladen'), x, y - 6); g.textAlign = 'right'; g.fillText(`${done}/${u.n}`, x + w, y - 6);
  }

  boat(S, T) {
    const g = this.g, b = S.boat; g.save(); g.translate(b.x, b.y); g.rotate(b.a);
    const s = SHAPE[stage(S)].s * (1 + Math.sin(T * 1.9) * 0.012); g.scale(s, s);
    drawBoat(g, S.up, { aim: (b.aim ?? b.a) - b.a, guns: S.guns, aims: S.guns.map((n, i) => S.gunAim[i] == null ? undefined : S.gunAim[i] - b.a), kicks: S.guns.map((n, i) => n ? (S.gunCool[i] - TURRETS[n].wait) * 6 + 1 : 0), time: T, cargo: piles(S.cargo).map(c => CARGO_COLORS[c]) });
    g.restore();
    (S.pals ?? []).forEach((k, n) => { const c = Math.cos(b.a), s = Math.sin(b.a), z = SHAPE[stage(S)].s, u = -14 * z, v = (n % 2 ? 4 : -4) * z; g.save(); g.translate(b.x + c * u - s * v, b.y + s * u + c * v); g.scale(0.38, 0.38); person(g, { x: 0, y: 0, k, a: b.a }, T); g.restore(); });
    if (S.aboard) { const c = Math.cos(b.a), n = Math.sin(b.a), z = SHAPE[stage(S)].s; for (let k = 0; k < Math.min(5, S.aboard); k++) { const u = (-3 - (k >> 1) * 7) * z, v = (k === 4 ? 0 : k % 2 ? 4.5 : -4.5) * z; g.save(); g.translate(b.x + c * u - n * v, b.y + n * u + c * v); g.scale(0.36, 0.36); person(g, { x: 0, y: 0, a: b.a + (k % 2 ? 0.5 : -0.5), n: k * 3 + 1 }, T); g.restore(); } }
    if (S.slime > 0) for (let k = 0; k < 7; k++) { const a = k * 2.4, d = 5 + k * 2.6; g.globalAlpha = Math.min(0.85, S.slime); g.fillStyle = k % 2 ? '#8fa838' : '#b9d24a'; blob(g, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.8 + Math.sin(T * 5 + k), 7 - k * 0.5, 5.5 - k * 0.4, 9, () => 0, 0); g.fill(); g.globalAlpha = 1; }
    if (b.hp < 45 && Math.random() < 0.12) this.burst(b.x, b.y, 1, ['#3a4242'], 14, 7, 1.4);
  }

  // Leinen: beim Anlegen fliegen sie zu den Pollern, danach halten sie das Boot
  ropes(S, T) {
    const q = lying(S); if (!q) return; const g = this.g, b = S.boat, z = SHAPE[stage(S)], f = tied(S), c = Math.cos(b.a), s = Math.sin(b.a), w = (z.w - 3) * z.s * Math.sign(q.nx * -s + q.ny * c), at = u => [b.x + c * u * z.s - s * w, b.y + s * u * z.s + c * w], d = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
    let ends = [at(z.n * 0.55), at(z.e * 0.7)]; if (d(ends[0], q.posts[0]) + d(ends[1], q.posts[1]) > d(ends[0], q.posts[1]) + d(ends[1], q.posts[0])) ends.reverse();
    g.lineCap = 'round';
    q.posts.forEach(([x, y], k) => {
      g.fillStyle = 'rgba(8,24,28,.45)'; g.beginPath(); g.arc(x + 1.5, y + 2, 4.4, 0, TAU); g.fill(); g.fillStyle = '#2f3a3c'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); g.fillStyle = '#5d6b6a'; g.beginPath(); g.arc(x - 0.8, y - 1, 2.2, 0, TAU); g.fill();
      const [u, v] = ends[k], X = u + (x - u) * f, Y = v + (y - v) * f - Math.sin(f * Math.PI) * 14, mx = (u + X) / 2, my = (v + Y) / 2 + 3 + Math.sin(T * 1.9 + k) * 1.2;
      for (const [col, l, o] of [['rgba(8,20,24,.5)', 2.6, 2], ['#d9c391', 1.8, 0]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); g.moveTo(u, v + o); g.quadraticCurveTo(mx, my + o, X, Y + o); g.stroke(); }
      g.strokeStyle = '#d9c391'; g.lineWidth = 1.8; g.beginPath(); g.arc(X, Y, f < 1 ? 5.5 - f : 4.6, 0, TAU); g.stroke();
    });
  }

  // Anleger am Kaufhaus: breiter Steg, Laternen und Leute, die warten
  quay(b, S, T) {
    const g = this.g, { side, x, y } = b.door, a = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side];
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(8,24,28,.45)'; g.fillRect(-12, -66, 44, 140); g.fillStyle = '#4c3826'; g.fillRect(-15, -70, 46, 140);
    for (let k = 0; k < 17; k++) { g.fillStyle = k % 2 ? '#a57e53' : '#8f6b45'; g.fillRect(-14, -69 + k * 8.2, 44, 7.2); }
    g.fillStyle = '#141c1e'; g.fillRect(20, -22, 12, 44); g.fillStyle = '#e0a94e'; g.fillRect(24, -18, 8, 36); g.fillStyle = '#a8432c'; g.fillRect(14, -30, 10, 60); g.fillStyle = '#e8dcb8'; for (let k = 0; k < 4; k++) g.fillRect(14, -26 + k * 15, 10, 7);
    for (const o of [-62, 58]) { g.fillStyle = '#2f3a3c'; g.fillRect(-13, o, 7, 7); g.fillStyle = '#ffe9a8'; g.fillRect(-11.5, o + 1.5, 4, 4); }
    for (const o of [-44, 42]) { g.fillStyle = '#7f5a34'; g.fillRect(4, o - 8, 15, 15); g.fillStyle = '#b1824c'; poly(g, [[4, o - 8], [19, o - 8], [4, o + 4]]); g.fill(); }
    g.restore();
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    const [px, py] = at(6, -58), [qx, qy] = at(8, 57); for (const [x, y, d, n] of [[px, py, Math.PI, 3], [qx, qy, 2.6, 6]]) { g.save(); g.translate(x, y); g.scale(0.6, 0.6); person(g, { x: 0, y: 0, a: a + d, n }, T); g.restore(); }
    for (const o of [-58, 62]) this.glow(...at(-9, o), 52 + Math.sin(T * 3 + o) * 4, '255,205,120', 0.4); this.glow(x, y, 95, '255,190,100', 0.28);
  }
  // Steg und Einstieg am Haus, daneben eine Laterne
  door(b, S, T) {
    const g = this.g, { side, x, y } = b.door, i = buildings.indexOf(b), a = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side], done = cleaned(S, i), ruin = S.clean[i];
    g.save(); g.translate(x, y); g.rotate(a); // jetzt zeigt +x ins Haus
    g.fillStyle = 'rgba(8,24,28,.4)'; g.fillRect(-12, -15, 40, 36);
    g.fillStyle = '#4c3826'; g.fillRect(-14, -17, 42, 34);
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#a57e53' : '#8f6b45'; g.fillRect(-13 + k * 7, -16, 6, 32); }
    g.fillStyle = '#141c1e'; g.fillRect(20, -11, 10, 22);
    g.fillStyle = '#6b4a2f'; g.fillRect(18, -14, 12, 3); g.fillRect(18, 11, 12, 3);
    if (ruin) { g.fillStyle = '#1f3c40'; poly(g, [[-15, 2], [0, -4], [8, 18], [-15, 18]]); g.fill(); g.fillStyle = '#6d6a5c'; const r = rng(b.seed + 3); for (let k = 0; k < 9; k++) { slab(g, 10 + r() * 18, -20 + r() * 34, 6 + r() * 7, 5 + r() * 6, r, 3); g.fill(); } g.restore(); return; }
    if (dormant(S, i) && b.wear && !overgrown(S, i)) { boards(g); g.restore(); return; } // heute verschüttet, morgen wieder offen
    if (dormant(S, i)) { b.plug ??= (() => { const c = canvas(120, 120), q = c.getContext('2d'); q.scale(1.5, 1.5); q.translate(30, 40); plug(q, b.seed); return c; })(); const f = clamp((b.wild - 0.02) * 6, 0, 1) * (1 + Math.sin(T * 1.6 + x) * 0.03); g.scale(f, f); g.drawImage(b.plug, -30, -40, 80, 80); g.restore(); return; }
    fringe(g, rng(b.seed + 4), done); g.restore(); // Pilz rund um den Einstieg: hier haust noch etwas
    if (done) return;
    this.glow(x, y, 46 + Math.sin(T * 1.8 + x) * 5, '255,150,70', 0.42);
    if (guestAt(S, i)) { // hier wartet jemand: Laken mit Kreuz am Steg und ein Blinklicht
      const c = Math.cos(a), s = Math.sin(a), X = x - s * 27, Y = y + c * 27, on = T % 1.4 < 0.7; g.save(); g.translate(X, Y); g.rotate(a + Math.sin(T * 1.3) * 0.05); g.fillStyle = 'rgba(8,24,28,.45)'; g.fillRect(-8, -9, 24, 22); g.fillStyle = '#e9e2cc'; g.fillRect(-11, -12, 24, 22); g.fillStyle = '#c9402a'; g.fillRect(-1.5, -9, 5, 16); g.fillRect(-7, -3.5, 16, 5); g.restore();
      this.glow(X, Y, on ? 74 : 40, '255,96,60', on ? 0.75 : 0.25); if (on) { g.fillStyle = '#ffd0b8'; g.beginPath(); g.arc(X, Y - 14, 3.4, 0, TAU); g.fill(); }
    }
    for (let k = 0; k < 9; k++) { // Sporen wehen heraus
      const f = (T * 0.16 + k * 0.137 + b.seed % 7 * 0.1) % 1, w = a + Math.PI + Math.sin(k * 2.4) * 0.9, l = 8 + f * 46;
      g.globalAlpha = Math.sin(f * Math.PI) * 0.9; g.fillStyle = k % 3 ? '#ffd891' : '#d3e58a'; g.beginPath(); g.arc(x + Math.cos(w) * l, y + Math.sin(w) * l + Math.sin(T + k) * 3, 1.8, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }

  kraken(q, T) {
    const g = this.g, up = q.t - KRAKEN.warn, R = KRAKEN.r;
    if (up < 0) { // Schatten in der Tiefe, dazu ein Ring als Warnung
      const f = q.t / KRAKEN.warn; g.globalAlpha = 0.75 * f; g.fillStyle = '#04100f'; blob(g, q.x, q.y, R * (0.5 + f * 0.5), R * (0.45 + f * 0.45), 11, rng(5), 0.18, T * 0.2); g.fill();
      g.globalAlpha = 1;
      if (Math.random() < 0.4) this.ring(q.x + (Math.random() - 0.5) * R, q.y + (Math.random() - 0.5) * R, 18, '#d5e2cf', 0.6);
      return;
    }
    const f = Math.min(1, up * 5, (KRAKEN.hold - up) * 3);
    g.fillStyle = 'rgba(4,16,15,.7)'; blob(g, q.x, q.y, R * 0.8, R * 0.72, 11, rng(5), 0.2, T * 0.2); g.fill();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3, curl = Math.sin(T * 2.4 + i * 1.7) * 0.5 + 0.7, L = [], O = [], n = 9;
      for (let k = 0; k <= n; k++) {
        const u = k / n, r = (R * 0.98 - u * R * 0.75 * f), t = a + u * u * curl * 1.5, w = 9 * (1 - u) + 1.5, x = q.x + Math.cos(t) * r, y = q.y + Math.sin(t) * r - u * 14 * f;
        L.push([x + Math.cos(t + 1.57) * w, y + Math.sin(t + 1.57) * w]); O.push([x, y, w, t]);
      }
      const back = O.map(([x, y, w, t]) => [x - Math.cos(t + 1.57) * w, y - Math.sin(t + 1.57) * w]).reverse();
      g.globalAlpha = f; g.fillStyle = '#5a2438'; poly(g, [...L, ...back]); g.fill();
      g.fillStyle = '#8f3d52'; poly(g, [...L, ...O.map(p => [p[0], p[1]]).reverse()]); g.fill();
      g.fillStyle = '#d9a08c'; for (let k = 1; k < n; k += 1) { const [x, y, w, t] = O[k]; blob(g, x - Math.cos(t + 1.57) * w * 0.45, y - Math.sin(t + 1.57) * w * 0.45, w * 0.28, w * 0.28, 6, () => 0, 0); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  // Was am Boden liegen bleibt: Gefallene und Schleimflecken
  mark(o) { this.marks.push({ t: 0, ...o }); if (this.marks.length > 34) this.marks.shift(); }
  splat(x, y) { this.mark({ x, y, slime: 1, a: Math.random() * 6 }); }

  labels(dt) {
    const g = this.g;
    g.font = '800 15px "Alegreya Sans", sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(14,24,27,.8)';
    for (const t of this.texts) {
      t.t += dt; g.globalAlpha = clamp(2.4 - t.t * 1.6, 0, 1); const y = t.y - 26 - t.t * 22;
      g.strokeText(t.s, t.x, y); g.fillStyle = t.c; g.fillText(t.s, t.x, y);
    }
    this.texts = this.texts.filter(t => t.t < 1.5); g.globalAlpha = 1;
  }
  scene() { this.parts = []; this.rings = []; this.texts = []; this.wake = []; this.bolts = []; this.fly = []; this.marks = []; }

  particles(dt) {
    const g = this.g;
    for (const p of this.parts) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt;
      const f = 1 - p.t / p.l; if (f <= 0) continue;
      const r = p.r * (0.4 + f * 0.6), a = p.a + p.t * 3;
      g.globalAlpha = Math.min(1, f * 1.6); g.fillStyle = p.c;
      poly(g, [0, 2.3, 4.1].map(o => [p.x + Math.cos(a + o) * r, p.y + Math.sin(a + o) * r])); g.fill();
    }
    this.parts = this.parts.filter(p => p.t < p.l); g.globalAlpha = 1;
  }

  glow(x, y, r, c, a) {
    const g = this.g, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
  }

  // Dunkelheit als eigene Ebene, aus der die Lichter herausgestanzt werden
  // Nachts liegt ein Hauch Sepia über allem. k = 1 wäre ein altes Foto, das ist viel zu viel
  sepia(k) {
    if (k < 0.01) return; const { g, w, h } = this;
    g.globalCompositeOperation = 'color'; g.fillStyle = `rgba(132,106,72,${k})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }

  night(S, dk, L, cx, cy, view, vis, nk = dk) {
    const { dg, g, w, h, z } = this, b = S.boat, R = L.range, alive = S.mode !== 'dead';
    const near = solids.filter(q => q.x < b.x + R && q.x + q.w > b.x - R && q.y < b.y + R && q.y + q.h > b.y - R);
    const cone = [[b.x, b.y]];
    for (let i = 0; i <= 44; i++) {
      const a = b.a + (i / 22 - 1) * L.half, d = Math.min(R, ray(b.x, b.y, a, R, near) + 16);
      cone.push([b.x + Math.cos(a) * d, b.y + Math.sin(a) * d]);
    }
    dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over';
    dg.clearRect(0, 0, this.dark.width, this.dark.height);
    dg.fillStyle = `rgba(5,15,22,${0.93 * dk})`; dg.fillRect(0, 0, this.dark.width, this.dark.height);
    dg.setTransform(z / 2, 0, 0, z / 2, w / 4 - (cx * z) / 2, h / 4 - (cy * z) / 2);
    dg.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a, shape) => {
      const q = dg.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.55, `rgba(0,0,0,${a * 0.72})`); q.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = q;
      if (shape) { poly(dg, shape); dg.fill(); } else dg.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // Feuer der Überlebenden auf den Dächern
    const fires = vis.filter(q => q.fire && !q.sink).map(q => { const k = 1 + tallOf(q) * 0.00095; return [cx + (q.fire.x - cx) * k, cy + (q.fire.y - cy) * k]; });
    for (const [x, y] of fires) hole(x, y, 88 + Math.sin(this.time * 8 + x) * 5, 0.8);
    const m = buildings[MALL]; if (m) hole(m.door.x, m.door.y, 150, 0.8); { const q = buildings[ISLE]; if (q) { hole(q.door.x, q.door.y, 230, 0.85); for (const [x, y] of q.fires ?? []) hole(x, y, 120 + Math.sin(this.time * 7 + x) * 5, 0.75); } }
    { const K = S.kraken, N = krakenOf(K); if (K?.kind) hole(K.x, K.y, 170 + Math.min(1, Math.max(0, K.t - N.warn + 0.6)) * 90, K.t < N.warn ? 0.4 * K.t / N.warn : 0.72 * Math.min(1, (N.warn + N.hold - K.t) * 2 + 0.2)); for (const q of S.sea) if (q.kind === 'hai') hole(q.x, q.y, 120, q.mode === 'aim' || q.mode === 'charge' ? 0.6 : 0.35); } // im offenen Meer leuchtet das Wasser um die Ungeheuer
    if (alive) { hole(b.x, b.y, 105, 0.85); hole(b.x, b.y, R * 1.06, 1, cone); }
    if (genOn(S)) hole(HARBOR.lampX, HARBOR.lampY, lightR(S) * 1.2, S.gen < 12 ? 0.75 + Math.random() * 0.25 : 1);
    else hole(HARBOR.lampX, HARBOR.lampY, 90, 0.45);

    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.drawImage(this.dark, 0, 0, w, h); this.sepia(nk * 0.1); view();
    if (alive) {
      const q = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, R);
      q.addColorStop(0, `rgba(255,222,140,${0.34 * dk})`); q.addColorStop(1, 'rgba(255,200,110,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = q; poly(g, cone); g.fill(); g.globalCompositeOperation = 'source-over';
    }
    if (genOn(S)) this.glow(HARBOR.lampX, HARBOR.lampY, lightR(S), '255,205,120', 0.3 * dk);
    for (const [x, y] of fires) this.glow(x, y, 74 + Math.sin(this.time * 9 + x) * 6, '255,140,60', 0.5 * dk);
  }

  fog(dk, cx, cy, vw, vh) {
    const g = this.g, c = mix([92, 108, 104], [14, 25, 30], dk).slice(4, -1);
    for (const [x, y, x2, y2, rx, ry, rw, rh] of [
      [-60, 0, 70, 0, -700, cy - vh, 770, vh * 2], [W + 60, 0, W - 70, 0, W - 70, cy - vh, 770, vh * 2], [0, -60, 0, 70, cx - vw, -700, vw * 2, 770], ...(world.edge ? [] : [[0, H + 60, 0, H - 70, cx - vw, H - 70, vw * 2, 770]])]) {
      const q = g.createLinearGradient(x, y, x2, y2);
      q.addColorStop(0, `rgba(${c},.95)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(rx, ry, rw, rh);
    }
  }
}
