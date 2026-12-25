// Tutorial: hält das Spiel an, hebt genau eine Stelle hervor und erklärt sie. Jede Lektion kommt einmal, S.tut merkt sich welche
import * as G from './game.js';
import * as W from './world.js';
import { tr } from './lang.js';

const $ = id => document.getElementById(id), TILE = 36;
const step = S => S.story.step, sea = c => !c.screen && !c.S.in && !c.S.salv && !c.S.unl && !c.S.moor, calm = c => !c.screen && c.S.in && c.S.in.i !== G.MALL && !G.threat(c.S, 130);
// Nächste ungeöffnete Kiste im Haus
export function box(S) {
  const P = G.planOf(S), open = G.floorOf(S).open; let best = null, bd = 1e9;
  for (const q of P.items) if (q.box && !q.big && !open.includes(q.id)) { const x = (q.x + 0.5) * TILE, y = (q.y + 0.5) * TILE, d = Math.hypot(x - S.in.x, y - S.in.y); if (d < bd) { bd = d; best = { x, y }; } }
  return best;
}
// when: ab wann. at: Element oder Punkt auf dem Bildschirm [x, y, r]. tap: man muss die Stelle selbst antippen. gap: Pause seit der letzten Lektion in Sekunden
const LESSONS = [
  { id: 'start', when: c => sea(c) && step(c.S) === 'fahren', at: c => c.spot(c.S.boat, innerHeight < 520 ? 36 : 52), title: 'Das bist du', text: 'Hier am Hafen bist du sicher. Aber dein Funkgerät ist kaputt. Du brauchst 2 Technik, und die gibt es in den Häusern der Stadt.' },
  { id: 'pfeil', when: c => sea(c) && step(c.S) === 'bergen' && c.mark, at: c => [...c.mark, 34], title: 'Folge dem weißen Pfeil', text: 'Er zeigt immer zum nächsten Ziel. Der gelbe Pfeil zeigt zurück zum Hafen.' },
  { id: 'bergen', when: c => sea(c) && G.canSalvage(c.S), at: '#act', tap: 'act', title: 'Hier treiben Vorräte', text: 'Tippe auf „Bergen“.' },
  { id: 'zeiger', when: c => !c.screen && c.S.salv?.p > 0.02 && c.S.salv.g === 'ring', at: c => c.spot(c.S.boat, 74), title: 'Im richtigen Moment tippen', text: 'Ist der Zeiger im hellen Feld, tippe irgendwohin. Dann geht es schneller. Von allein klappt es auch.' },
  { id: 'beute', when: c => c.screen === 'loot', at: '#lootlist', low: '#lootlist .item', title: 'Deine Beute', text: 'Solange das Fenster offen ist, steht das Spiel. Tippe an, was du mitnehmen willst.' },
  { id: 'inventar', when: c => sea(c) && c.S.cargo.length, at: '#cargo', tap: 'bag', title: 'Dein Inventar', text: 'Hier siehst du, wie voll dein Schiff ist. Tippe darauf, um hineinzuschauen.' },
  { id: 'taschen', when: c => c.screen === 'bag', at: '#bags', low: '#bags h3', title: 'Rucksack und Schiff', text: 'Im Haus sammelst du in den Rucksack. Zurück am Boot wandert alles aufs Schiff. Ist es voll, wirf etwas weg oder bring es zum Hafen.' },
  { id: 'waffen', when: c => c.screen === 'bag', at: '#bagkit', low: '#bagkit h3', title: '4 Waffen griffbereit', text: 'Weitere kommen in den Rucksack, solange dort Platz ist. Hier kannst du sie auch zerlegen. Munition darfst du so viel haben, wie du willst.' },
  { id: 'zeit', when: c => sea(c) && c.S.tut.inventar, at: '.top', gap: 1.5, title: 'Behalte die Uhr im Auge', text: 'Die Sonne wandert nach rechts. Um 20 Uhr wird es Nacht: Dann jagen Seemonster, und Zombies werden stärker. Sei bis dahin am Hafen.' },
  { id: 'balken', when: c => sea(c) && c.S.tut.zeit, at: '.bars', gap: 5, title: 'Rumpf und Tank', text: 'Der rote Balken ist dein Boot, der gelbe dein Sprit. Tanken kannst du am Hafen. Reparieren geht, sobald dort ein Kran steht.' },
  { id: 'karte', when: c => sea(c) && c.S.tut.balken && c.map, at: '#map', gap: 5, tap: 'karte', title: 'Die Karte', text: 'Tippe sie an, dann wird sie groß. Wo du noch nicht warst, liegt Nebel. Orange Punkte sind Häuser mit Zombies.' },
  { id: 'rein', when: c => sea(c) && c.label === tr('Beitreten') && ['haus', 'technik'].includes(step(c.S)), at: '#act', tap: 'act', title: 'Ein Haus', text: 'Drinnen liegt Technik, aber da ist auch jemand. Tippe auf „Beitreten“.' },
  { id: 'leben', when: c => !c.screen && c.S.in && c.S.in.i !== G.MALL, at: '#lifebox', title: 'Drinnen zählt dein Leben', text: 'Wird der Balken knapp, lauf zurück zur Tür. Am Hafen wirst du wieder ganz gesund.' },
  { id: 'rot', when: c => !c.screen && c.S.in && c.windup(), at: c => c.spot(c.windup(), 46), title: 'Weg da!', text: 'Leuchtet ein Zombie rot auf, schlägt er gleich zu. Geh einen Schritt zurück und schlag danach zu.' },
  { id: 'kampf', when: c => !c.screen && c.label === tr('Zuschlagen') && G.threat(c.S, 150), at: '#act', title: 'Wehr dich', text: 'Mit der gelben Taste schlägst du zu. Gedrückt halten schlägt immer weiter.' },
  { id: 'kiste', when: c => calm(c) && step(c.S) === 'technik' && box(c.S) && c.spot(box(c.S), 40), at: c => c.spot(box(c.S), 40), gap: 1, title: 'Was glitzert, ist Beute', text: 'Stell dich vor die Kiste und bleib stehen. Dann durchsuchst du sie.' },
  { id: 'rucksack', when: c => calm(c) && c.S.pack.length, at: '#cargo', gap: 1, title: 'Dein Rucksack', text: 'Hier drin ist weniger Platz als auf dem Schiff. Tippe darauf, wenn du etwas ablegen willst.' },
  { id: 'wechsel', when: c => calm(c) && G.carried(c.S).length > 1, at: '#arm', gap: 1, title: 'Waffe wechseln', text: 'Mit dieser Taste nimmst du die nächste Waffe in die Hand.' },
  { id: 'raus', when: c => calm(c) && step(c.S) === 'heim' && c.mark, at: c => [...c.mark, 34], title: 'Das reicht!', text: 'Du hast genug Technik. Der weiße Pfeil zeigt zur Tür, lauf einfach hinaus. Du kannst auch erst noch weiter suchen.' },
  { id: 'heim', when: c => sea(c) && step(c.S) === 'heim' && c.mark, at: c => [...c.mark, 34], title: 'Zurück zum Hafen', text: 'Halte dort am Kai an. Dann wird alles von allein ins Lager geladen.' },
  { id: 'anlegen', when: c => sea(c) && step(c.S) === 'funk' && c.label === tr('Anlegen'), at: '#act', tap: 'act', title: 'Geschafft', text: 'Die Technik liegt im Lager. Tippe auf „Anlegen“.' },
  { id: 'funk', when: c => c.screen === 'dock' && step(c.S) === 'funk', at: '#quest button', tap: 'radio', title: 'Das Funkgerät', text: 'Du hast alles, was du brauchst. Repariere es.' },
  { id: 'ausbau', when: c => c.screen === 'dock' && G.radioOn(c.S), at: '#tabs', title: 'Hier baust du aus', text: 'Boot, Hafen und Ausrüstung. Die gelbe Zahl zeigt, wie viel du dir gerade leisten kannst. Zuerst lohnt sich der Kran unter „Hafen“.' },
  { id: 'kaufhaus', when: c => !c.screen && c.S.in?.i === G.MALL && c.label === tr('Reden'), at: '#act', tap: 'act', title: 'Reden', text: 'Hier greift dich niemand an. Tippe auf „Reden“, um jemanden anzusprechen.' },
  { id: 'retten', when: c => !c.screen && c.S.in && c.S.in.i !== G.MALL && c.label === tr('Mitnehmen'), at: '#act', tap: 'act', title: 'Jemand lebt!', text: 'Tippe auf „Mitnehmen“. Wen du rettest, der läuft dir bis zum Schiff nach.' },
  { id: 'abend', when: c => sea(c) && step(c.S) === 'warten' && c.S.t < G.EVENING, at: '.top', title: 'Bis acht Uhr', text: 'Um 20 Uhr hörst du wieder Funk. Sammle bis dahin Holz und Schrott für den Kran und sei rechtzeitig zurück.' },
];

let now = null, since = 0;
export const active = () => !!now;
export const on = S => !!S.tut && !S.tut.off;
const el = c => typeof now.at === 'string' ? document.querySelector(innerHeight < 520 && now.low || now.at) : null; // low: kleinere Stelle fürs Querformat
// Sucht die nächste fällige Lektion. c: { S, screen, label, mark, spot(p, r), windup() }
export function look(c) {
  if (now || !on(c.S)) return false;
  now = LESSONS.find(q => !c.S.tut[q.id] && !(q.gap && Math.abs(c.S.t - (c.S.tut.t ?? -99)) < q.gap) && q.when(c)) ?? null; if (!now) return false;
  const e = el(c); if (typeof now.at === 'string' && !(e && e.getBoundingClientRect().width)) { now = null; return false; }
  if (c.screen) e?.scrollIntoView({ block: 'center' });
  since = performance.now(); $('coacht').textContent = tr(now.title); $('coachp').textContent = tr(now.text); $('coachok').hidden = !!now.tap; $('coach').classList.toggle('tap', !!now.tap); $('coach').hidden = false; document.body.classList.add('coached'); place(c); return true;
}
export function place(c) {
  if (!now) return; const e = el(c), w = innerWidth, h = innerHeight, pad = 7; let r;
  if (e) { const q = e.getBoundingClientRect(); r = { x: q.left - pad, y: q.top - pad, w: q.width + 2 * pad, h: q.height + 2 * pad }; }
  else { const [x, y, k] = now.at(c) || now.p || [w / 2, h / 2, 0]; now.p = [x, y, k]; r = { x: x - k, y: y - k, w: 2 * k, h: 2 * k, round: 1 }; }
  const x0 = Math.max(3, r.x), y0 = Math.max(3, r.y); r = { ...r, x: x0, y: y0, w: Math.min(w - 3, r.x + r.w) - x0, h: Math.min(h - 3, r.y + r.h) - y0 };
  Object.assign($('coachring').style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: r.round ? '50%' : '6px' });
  const card = $('coachcard'), cw = card.offsetWidth, ch = card.offsetHeight, gap = 18, below = h - r.y - r.h, over = r.y;
  let x = Math.min(w - cw - 12, Math.max(12, r.x + r.w / 2 - cw / 2)), y = below >= ch + gap + 8 ? r.y + r.h + gap : over >= ch + gap + 8 ? r.y - ch - gap : -1;
  if (y < 0) { y = Math.max(8, Math.min(h - ch - 10, r.y + r.h / 2 - ch / 2)); if (r.x >= cw + gap + 8) x = r.x - cw - gap; else if (w - r.x - r.w >= cw + gap + 8) x = r.x + r.w + gap; else y = h - ch - 10; } // daneben, sonst ganz unten
  card.style.left = x + 'px'; card.style.top = y + 'px'; now.r = r;
}
// Fertig mit dieser Lektion. Liefert, was danach passieren soll
export function done(S, x, y) {
  if (!now || performance.now() - since < 320) return null;
  if (now.tap && x !== undefined) { const r = now.r; if (x < r.x - 8 || x > r.x + r.w + 8 || y < r.y - 8 || y > r.y + r.h + 8) { const c = $('coachring'); c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); return null; } }
  const q = now; S.tut[q.id] = 1; S.tut.t = S.t; hide(); return q.tap ?? 'ok';
}
export function hide() { now = null; $('coach').hidden = true; document.body.classList.remove('coached'); } // ohne gelernt zu haben, kommt die Lektion wieder
