// Die Geschichte „Kanal 16“. Kapitel 1, „Wieder auf Sendung“, ist zugleich das Tutorial.
import { HARBOR, buildings } from './world.js';
import { dormant } from './house.js';

export const NEED = 2; // so viel Technik braucht das Funkgerät
export const STEPS = ['fahren', 'bergen', 'haus', 'technik', 'heim', 'funk', 'warten', 'fertig'];
export const newStory = () => ({ step: 'fahren', on: 0, t: 0 });
// Ältere Spielstände können schon fahren und kämpfen, das Funkgerät fehlt ihnen trotzdem
export const oldStory = () => ({ step: 'haus', on: 0, t: 0 });
const at = S => STEPS.indexOf(S.story.step);
export const parts = S => S.store.technik + [...S.cargo, ...S.pack].filter(k => k === 'technik').length;
export const radioOn = S => at(S) >= 6;

export function stepStory(S, ev) {
  const q = S.story, was = q.step, n = parts(S); if (at(S) >= 6) return;
  if (S.store.technik >= NEED) q.step = 'funk';
  else if (n >= NEED) q.step = 'heim';
  else if (S.in || at(S) > 3) q.step = 'technik'; // auch, wenn die Technik für etwas anderes draufging
  else if (q.step === 'fahren' && Math.hypot(S.boat.x - HARBOR.x, S.boat.y - HARBOR.y) > 150) q.step = 'bergen';
  else if (q.step === 'bergen' && S.stats.found) q.step = 'haus';
  if (q.step !== was) ev.push({ k: 'quest', step: q.step });
}
// Solange Technik fehlt, liegt in jeder neu geöffneten Kiste im Haus welche
export function gift(S, items) {
  if (S.story && at(S) < 4 && parts(S) < NEED && !items.some(q => q.k === 'technik')) items.unshift({ k: 'technik', n: 1 });
  return items;
}
export function fixRadio(S, day) { // day: Tageslänge. Nach acht Uhr hört man erst am nächsten Abend etwas
  if (at(S) >= 6 || S.store.technik < NEED) return false;
  S.store.technik -= NEED; Object.assign(S.story, { step: 'warten', on: S.day + (S.t >= day ? 1 : 0), t: S.t }); return true;
}
// Um acht Uhr abends kommt der Funkspruch
export const calling = (S, day) => S.story.step === 'warten' && S.day >= S.story.on && S.t >= day;
export const heard = S => { S.story.step = 'fertig'; };

// Wohin der weiße Pfeil zeigt
export function goal(S) {
  const k = S.story.step, b = S.boat; if (S.in || S.salv) return null;
  const near = l => l.reduce((a, q) => { const d = Math.hypot(q.x - b.x, q.y - b.y); return !a || d < a.d ? { x: q.x, y: q.y, i: q.i, d } : a; }, null);
  if (k === 'bergen') return near(S.spots.filter(s => s.loot.length && ['auto', 'container', 'tonne'].includes(s.type)));
  if (k === 'haus' || k === 'technik') { const l = buildings.map((q, i) => ({ ...q.door, i, small: q.size === 'klein' })).filter(q => !S.clean[q.i] && !dormant(S, q.i) && !S.houses[q.i]?.clear), s = l.filter(q => q.small); return near(s.length ? s : l); }
  if (k === 'heim' || (k === 'funk' && Math.hypot(b.x - HARBOR.x, b.y - HARBOR.y) > HARBOR.dockR)) return { x: HARBOR.x, y: HARBOR.y, d: 0 };
  return null;
}
