import * as G from './game.js';
import * as W from './world.js';
import * as H from './house.js';
import { Renderer } from './render.js';
import * as A from './audio.js';
import * as U from './ui.js';
import { drawMap, drawBig, onMap } from './minimap.js';
import * as Film from './intro.js';
import * as Coach from './coach.js';
import { talk, reply, wanted } from './talk.js';
import { tr, lang, setLang, guess, missing } from './lang.js';
import { NEWS, VERSION } from './news.js';

const { HARBOR } = W;
const $ = id => document.getElementById(id), KEY = 'nachtflut-1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; /* privater Modus */ } } };
const valid = s => s && s.v === 1 && s.boat && s.up;

const R = new Renderer($('game'));
let S, check, screen = 'title', saved = null, saveT = 0;
const inp = { x: 0, y: 0 }, keys = {}, ev = [];

const copy = o => JSON.parse(JSON.stringify(o));
const save = () => { if (saved && screen !== 'title') { // ohne begonnenes Spiel gibt es nichts zu sichern
  store.set('', S); store.set('-morgen', check); saved = true; } };
const checkpoint = () => { check = copy(S); save(); };
let deaf = 0; // bis dahin sind Menütasten taub, damit ein Tipp aus dem Spiel nichts auslöst
const mute_ = ms => { deaf = performance.now() + ms; };
function go(name) {
  const from = screen; screen = name; U.show(name); stopStick(); held.act = held.arm = false;
  if (name === 'dead' || name === 'dawn' || name === 'confirm') mute_(900);
  if (name === 'dock') { if (from !== 'confirm') U.setTab('boot'); U.dock(S); } // nach einer Rückfrage bleibt der Reiter stehen
  if (name === 'dawn') U.dawn(S);
  if (name === 'dead') U.dead(S);
  if (name === 'title') U.title(S, saved, opt.level);
  if (name === 'pause') $('questp').textContent = U.nextGoal(S);
}
const resume = () => go(S.mode === 'play' ? '' : S.mode);
// Menüs merken sich, woher man kam
const trail = [];
const open = name => { trail.push(screen); go(name); };
const back = () => { const t = trail.pop() ?? ''; if (t === '' || t === 'dock') { trail.length = 0; go(t); } else go(t); };
function pause() { Coach.hide(); if (screen === '' || screen === 'dock') { save(); trail.length = 0; open('pause'); } }
// Kleine Animation für eine Etage in Häusern mit mehreren. Vor dem Knäuel folgt noch die Warnung
function storey(e) {
  const m = S.in, n = m && W.buildings[m.i].floors; if (!n || n < 2) return false;
  const done = Array.from({ length: n }, (_, f) => !!G.floorOf(S, m.i, f)?.gate), at = m.f | 0; R.sure = { x: e.x, y: e.y, t: 0, small: 1 }; A.play('floored');
  U.floored(done, at, (e.place ? '' : tr`${done.filter(Boolean).length} von ${n} Etagen` + ' · ') + (e.boss ? tr('Durchgang frei') : at + 1 < n ? tr('Weiter nach oben') : tr('Durchsuch alles in Ruhe')));
  if (e.boss) U.alarm(tr('Da ist noch etwas'), S.ammo > 0 && (S.arms.pistole || S.arms.gewehr) ? tr('Dahinter bewegt sich etwas Großes!') : tr('Dahinter wartet etwas Großes. Ohne Schusswaffe hast du kaum eine Chance. Du kannst umkehren und später wiederkommen.'), 'brechstange', 'nox');
  return true;
}
let onYes = null;
function confirm_(text, yes, fn) { $('conft').textContent = text; $('yes').textContent = yes; onYes = fn; open('confirm'); }
const slot = n => { const q = store.get('-platz' + n); return q && valid(q.S) ? q : null; };
const showSlots = saving => { U.slots([1, 2, 3].map(slot), saving, S); };
function start(state, from) { S = state; check = from; G.useMap(S); saved = true; R.scene(); R.fall = null; R.inCam = null; R.cam.x = S.boat.x; R.cam.y = S.boat.y; trail.length = 0; resume(); save(); U.quiet(); if (S.t < 1 && !Coach.on(S)) hello(); }
const hello = () => U.alarm(tr`Tag ${S.day}`, S.day === 1 && !G.radioOn(S) ? tr('Das Funkgerät ist tot. Für die Reparatur brauchst du 2 Technik.') : G.pirates(S) ? tr('Piraten wurden gesichtet. Beschütze dein Lager!') : tr('Die Sonne geht auf. Sammle Vorräte, bevor es dunkel wird.'), 'sonne', 'day');

// Intro: beim ersten Start auf diesem Gerät und vor jedem neuen Spiel, aber nicht zweimal hintereinander
let watched = false;
function film(done) { watched = true; store.set('-intro', 1); go('intro'); Film.start(() => { mute_(350); done(); }); }

// Einstellungen gelten für das Gerät, die Schwierigkeit steckt zusätzlich im Spielstand
const opt = { musik: 60, klang: 80, level: 'mittel' };
const keep = () => store.set('-optionen', opt);
function setMute(m) { U.muted(m); A.mute(m); store.set('-stumm', m); }
function setLevel(k) {
  opt.level = k; keep(); S.level = check.level = k;
  if (saved) { store.set('', S); store.set('-morgen', check); }
  U.options(opt, S);
}
for (const k of ['musik', 'klang']) {
  const r = $('v-' + k);
  r.addEventListener('pointerdown', () => A.start());
  r.addEventListener('input', () => { A.start(); opt[k] = +r.value; A.volume(k, opt[k]); if (store.get('-stumm')) setMute(false); U.options(opt, S); });
  r.addEventListener('change', () => { keep(); if (k === 'klang') A.play('good'); });
}
// Neue Version: Wer schon gespielt hat, bestätigt einmal, was neu ist. Neue Spieler sehen gleich das Intro
let since = VERSION.n; // zuletzt bestätigte Version
const home = () => { if (since < VERSION.n) { U.news(NEWS.filter(v => v.n > since)); go('news'); mute_(500); } else if (store.get('-intro')) go('title'); else film(() => go('title')); };
// Bleibt das Spiel tagelang offen, fragt es beim Zurückkommen nach, ob es etwas Neues gibt
let offered = VERSION.n, asked = 0;
async function look4() {
  if (Date.now() - asked < 60000) return; asked = Date.now();
  try {
    const { n } = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (n > offered && (screen === 'title' || screen === 'pause')) { offered = n; open('update'); mute_(500); } else if (n > offered) asked = 0;
  } catch { /* ohne Netz einfach weiterspielen */ }
}
async function reload() { // alle Dateien frisch holen, damit nicht alte und neue gemischt laufen
  save(); const own = performance.getEntriesByType('resource').map(q => q.name).filter(u => u.startsWith(location.origin));
  await Promise.race([Promise.allSettled([...new Set([location.href, ...own])].map(u => fetch(u, { cache: 'reload' }))), new Promise(f => setTimeout(f, 8000))]); location.reload();
}
function speak() { setLang(opt.lang ?? guess()); U.muted(!!store.get('-stumm')); U.quiet(); } // ohne Auswahl gilt die Sprache des Geräts
function begin(data) {
  Object.assign(opt, store.get('-optionen')); speak(); for (const k of ['musik', 'klang']) A.volume(k, opt[k]);
  setMute(!!store.get('-stumm'));
  $('alpha').textContent = VERSION.name; const seen = store.get('-version'), known = ['', '-optionen', '-intro', '-platz1', '-platz2', '-platz3'].some(k => store.get(k));
  since = seen ?? (known ? 2 : VERSION.n); if (!known) store.set('-version', VERSION.n); // bis Alpha 2 wurde das noch nicht gemerkt
  const old = data?.S || store.get(''); check = data?.check || store.get('-morgen');
  saved = valid(old);
  S = saved ? G.migrate(copy(old)) : G.newGame(opt.level);
  check = valid(check) ? G.migrate(check) : copy(S);
  G.useMap(S); R.scene();
  R.cam.x = S.boat.x; R.cam.y = S.boat.y;
  if (data?.live) resume(); else home();
  look4();
}

/* ---------- Tasten im Menü ---------- */
const DO = {
  cont: () => { trail.length = 0; resume(); },
  resume: back, back, pause,
  help: () => open('help'),
  ziele: () => { U.goals(S); open('ziele'); A.play('tap'); },
  lang: b => { opt.lang = b.dataset.k; keep(); speak(); A.play('tap'); if (screen === 'title') U.title(S, saved, opt.level); else U.options(opt, S); },
  options: () => { open('options'); U.options(opt, S); },
  level: b => { setLevel(b.dataset.k); A.play('tap'); },
  menu: () => { save(); trail.length = 0; home(); },
  news: () => { U.news(NEWS.slice(0, 3)); open('news'); },
  newsok: () => { A.start(); if (since < VERSION.n) { since = VERSION.n; store.set('-version', since); home(); } else back(); },
  updatenow: b => { b.disabled = true; b.textContent = tr('Lädt …'); reload(); },
  new: () => { const fresh = () => { const n = G.newGame(opt.level, window.dev?.map); if (window.dev?.plain) n.tut.off = 1; const go_ = () => start(n, copy(n)); if (watched) { watched = false; go_(); } else film(() => { watched = false; go_(); }); }; if (saved) confirm_(tr('Dein laufendes Spiel wird ersetzt. Gespeicherte Spielstände bleiben erhalten.'), tr('Neues Spiel'), fresh); else fresh(); },
  retry: () => { const tut = S.tut; S = copy(check); S.tut = tut; G.useMap(S); R.scene(); R.fall = null; go(''); save(); U.quiet(); hello(); },
  next: () => { G.nextDay(S); go(''); checkpoint(); hello(); },
  tab: b => { U.setTab(b.dataset.k); U.dock(S); A.play('tap'); },
  bag: () => { if (screen !== '' || S.mode !== 'play') return; A.start(); open('bag'); U.bag(S, true); A.play('tap'); },
  karte: () => { if (screen !== '' || S.mode !== 'play' || S.in || S.salv) return; A.start(); delete $('kartebox').dataset.on; open('karte'); mute_(350); A.play('tap'); },
  toss: b => { if (!G.toss(S, b.dataset.from, b.dataset.k)) return; U.bag(S); A.play('swing'); save(); },
  umfrage: () => { save(); $('bogen').src = `fragebogen.html?lang=${lang}`; open('umfrage'); mute_(250); }, // eigene Seite im Rahmen, das Spiel bleibt offen
  umfragezu: () => { $('bogen').removeAttribute('src'); const t = trail.at(-1); back(); if (t === 'reden') U.talk(talk(S, with_.who, with_.n)); mute_(250); },
  back0: () => { go(''); mute_(200); save(); },
  sag: b => say(b.dataset.k),
  kauf: b => { const i = +b.dataset.k, got = G.Q.buyWare(S, i, G.maxCargo(S) - S.cargo.length); if (!got) return; A.play(got === 'ware' ? 'pick' : 'build'); U.market(S, { ware: tr('Gern. Darf es noch etwas sein?'), waffe: tr('Gute Wahl. Pass auf deine Finger auf.'), schrank: tr('Du trägst schon drei. Ich lasse sie in deinen Waffenschrank am Hafen bringen.') }[got]); save(); },
  ladenzu: () => { go('reden'); U.talk(talk(S, with_.who)); mute_(200); },
  leave: () => { go(''); save(); },
  swapfor: b => { if (!G.take(S, +b.dataset.k, b.dataset.arm)) return; A.play('pick'); go('loot'); mute_(300); if (S.look.items.every(q => q.used)) shut(); else looted(); },
  swapno: () => { go('loot'); U.loot(S); },
  stash: b => { if (!G.stash(S, b.dataset.k)) return; A.play('build'); U.dock(S); save(); },
  fetch: b => { if (!G.fetchArm(S, +b.dataset.k)) return; A.play('pick'); U.dock(S); save(); },
  scrap: b => { const i = +b.dataset.k, q = S.rack[i]; if (!q) return; confirm_(tr`${tr(G.ARMS[q.k].name)} (${tr(G.TIERS[q.tier | 0].name)}) zerlegen? Du bekommst ${Object.entries(G.scrapOf(q)).map(([k, n]) => `${n} ${tr(G.ITEMS[k])}`).join(', ')}. Die Waffe ist dann weg.`, tr('Zerlegen'), () => { if (S.rack[i] === q && G.scrapArm(S, i)) A.play('scrap'); go('dock'); save(); }); },
  laydown: b => { if (!G.layDown(S, b.dataset.k)) return; A.play('swing'); U.bag(S); save(); },
  take: b => { const q = S.look?.items[+b.dataset.k]; if (q && G.swappable(S, q)) { U.swap(S, +b.dataset.k); go('swap'); mute_(300); return; } if (!G.take(S, +b.dataset.k)) return; A.play('pick'); looted(); },
  takeall: () => { const any = G.takeAll(S), i = S.look.items.findIndex(q => !q.used && G.swappable(S, q)); if (any) A.play('pick'); if (i < 0) looted(); else { save(); U.loot(S); U.swap(S, i); go('swap'); mute_(300); } }, // vierte Waffe: gleich zum Tausch
  lootclose: () => shut(),
  introskip: () => Film.stop(),
  intro: () => { trail.push(screen); film(() => { watched = false; back(); }); },
  radio: () => { if (!G.radio(S)) return; A.play('build'); U.dock(S, tr('Das Funkgerät läuft wieder.')); save(); },
  funkend: () => { G.heard(S); go(''); mute_(200); save(); if (after) { const f = after; after = null; f(); } else U.alarm(tr('Auftrag geschafft'), tr('Mila lebt. Im alten Kaufhaus sollen Leute wohnen, vielleicht weiß dort jemand mehr. Folge dem weißen Pfeil.'), 'funk', 'day'); },
  mute: b => setMute(b.getAttribute('aria-pressed') !== 'true'),
  yes: () => { const f = onYes; onYes = null; trail.pop(); f(); },
  slotsave: () => { open('slots'); showSlots(true); },
  slotload: () => { open('slots'); showSlots(false); },
  saveto: b => {
    const n = b.dataset.k, write = () => { go('slots'); const ok = store.set('-platz' + n, { S, check, at: Date.now() }); showSlots(true); $('slotsp').textContent = ok ? tr`Gespeichert auf Platz ${n}.` : tr('Dieser Browser erlaubt hier kein Speichern.'); A.play(ok ? 'good' : 'miss'); };
    if (slot(n)) confirm_(tr`Platz ${n} überschreiben?`, tr('Überschreiben'), write); else write();
  },
  loadfrom: b => {
    const q = slot(b.dataset.k), load = () => start(G.migrate(q.S), G.migrate(q.check)); if (!q) return;
    if (saved && S.mode !== 'dead') confirm_(tr('Dein laufendes Spiel wird durch diesen Spielstand ersetzt.'), tr('Laden'), load); else load();
  },
};
// Beutefenster: geht von allein auf, sobald S.look gesetzt ist, und zu, wenn alles genommen ist
function look() { go('loot'); mute_(350); U.loot(S); const t = Math.max(-1, ...S.look.items.filter(q => q.k in G.ARMS).map(q => q.tier | 0)); A.play(t > 1 ? 'blue' : t >= 0 ? 'build' : 'good'); }
function looted() { save(); if (S.look.items.length) U.loot(S); else shut(); }
function shut() { G.closeLook(S, ev); go(''); mute_(200); save(); }
// Gespräch im Kaufhaus: hält das Spiel an
let with_ = null;
function chat(who, n) { with_ = { who, n }; go('reden'); U.talk(talk(S, who, n)); mute_(350); A.play('tap'); }
function say(id) {
  const show = text => { const t = talk(S, with_.who, with_.n); if (text) t.text = text; U.talk(t); $('reden').scrollTop = 0; mute_(250); };
  if (id === 'umfrage') { DO.umfrage(); return; }
  if (id === 'laden') { S.town.shop = with_.who; go('laden'); U.market(S); mute_(250); A.play('tap'); return; }
  if (id === 'schlafen') { const f = () => { G.sleep(S, ev); go('dawn'); save(); }; if (G.canWait(S)) { if (G.called(S)) radio(f); else f(); } return; }
  if (id === 'suppe') { if (S.money < G.Q.SOUP || S.life >= G.maxLife(S)) return; S.money -= G.Q.SOUP; S.life = G.maxLife(S); A.play('good'); show(tr('Langsam, sie ist heiß. So, schon besser.')); save(); return; }
  if (id === 'tanken' || id === 'flicken') { if (!G.Q.serve(S, id, G.maxHull(S))) return; A.play('build'); show(id === 'tanken' ? tr('So, randvoll. Komm heil wieder.') : tr('Hält wieder. Fahr nicht gleich gegen den nächsten Felsen.')); save(); return; }
  if (id.startsWith('job-')) {
    const k = id.slice(4), done = G.Q.jobDone(S, k); if (!(done ? G.Q.endJob(S, k) : G.Q.startJob(S, k))) return;
    A.play(done ? 'treasure' : 'good'); show(done ? tr`Hier sind deine ${G.Q.PAY[k]} Münzen. In drei Tagen habe ich wieder etwas für dich.` : ''); save(); return;
  }
  const gain = { licht: 'licht', gerettet: 'retten', zettel: 'jacke', bild: 'keller', ring: 'ring', wahrheit: 'messer' }[id]; if (!G.Q.step(S, id, ev)) return;
  A.play(gain ? 'treasure' : id === 'glocke' || id === 'insel' ? 'funk' : 'good'); show(reply(id, S) + (gain ? '\n\n' + tr`Du bekommst ${G.Q.PAY[gain]} Münzen.` : '')); save();
}
// Funkspruch um acht: hält das Spiel an
let after = null;
function radio(then = null) { after = then; go('funk'); mute_(500); U.radio(false); A.play('funk'); }
const HARBOR_ACTIONS = { up: k => G.upgrade(S, k), hup: k => G.upgradeHarbor(S, k), gup: k => G.upgradeGear(S, k), gun: k => G.mountGun(S, +k), raft: k => G.addRaft(S, k), story: () => G.addStory(S), magazin: () => G.loadTower(S), mann: () => G.manTower(S), ruin: k => G.clearRuin(S, k, ev), repair: () => G.repair(S), refuel: () => G.refuel(S), gen: () => G.feedGen(S), sleep: () => G.sleep(S, []) };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (performance.now() < deaf) { mute_(700); return; } // wer weitertippt, verlängert die Sperre
  A.start();
  const d = b.dataset.do, k = b.dataset.k;
  if (DO[d]) DO[d](b);
  else if (HARBOR_ACTIONS[d]) {
    if (d === 'sleep' && G.called(S) && G.canWait(S)) { radio(() => { G.sleep(S, []); go('dawn'); save(); }); return; } // erst zuhören, dann schlafen
    if (!HARBOR_ACTIONS[d](k)) return;
    const built = { up: G.UPGRADES, hup: G.HARBOR_UPGRADES, gup: G.GEAR }[d], done = d === 'up' && k === 'laderaum' ? tr`Dein Boot ist jetzt ein ${tr(G.BOATS[S.up.laderaum])}.` : built ? tr(built[k].name) + (built === G.HARBOR_UPGRADES && S.hafen[k] === 1 && k !== 'licht' ? tr(' gebaut.') : tr(' ausgebaut.')) : { gun: S.guns[k] > 1 ? tr('Geschützturm verstärkt.') : tr('Der Kran hebt den Geschützturm an Bord. Er feuert von allein.'), raft: tr('Ponton gebaut. Dort ist jetzt Platz für ein Gebäude.'), story: tr('Stockwerk gebaut. Dort ist jetzt Platz für ein Gebäude.'), ruin: tr('Der Platz ist frei.') }[d];
    A.play(done ? 'build' : d === 'sleep' ? 'dawn' : 'tap');
    if (d === 'sleep') go('dawn'); else U.dock(S, done ?? '');
    save();
  }
});
function act() {
  if (screen || S.mode !== 'play') return;
  A.start();
  if (!S.in && !S.salv && !G.canSalvage(S) && G.atDock(S)) {
    if (G.load(S)) { G.startUnload(S, true); return; } // der Hafen öffnet sich, wenn alles an Land ist
    S.life = G.maxLife(S); S.boat.vx = S.boat.vy = 0; go('dock'); mute_(400); save();
  } else G.action(S, ev);
}
// Zweite Waffentaste: im Haus wechseln, auf dem Boot die Harpune
function arm() { if (screen || S.mode !== 'play') return; A.start(); if (S.in) { G.nextWeapon(S); A.play('tap'); } else G.harpoon(S, ev); }
const held = { act: false, arm: false }; // gedrückt halten schlägt und schießt weiter
function repeat() {
  if (S.in) { if (held.act && S.in.cool <= 0 && !G.way(S)) G.action(S, ev); } else if (held.arm) G.harpoon(S, ev);
}
for (const [id, f] of [['act', act], ['arm', arm]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); held[id] = true; f(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(t, () => { held[id] = false; });
}

/* ---------- Steuern: Daumen irgendwo auflegen und ziehen ---------- */
let stick = null;
const RAD = 54;
function stopStick() { stick = null; inp.x = inp.y = 0; $('stick').hidden = true; $('map').classList.remove('away'); }
$('film').addEventListener('click', () => /* nicht pointerdown, sonst trifft der letzte Tipp das Menü darunter */ { A.start(); Film.next(); });
$('funk').addEventListener('pointerdown', e => { if (performance.now() > deaf && $('funkbtn').hidden) { U.radio(true); mute_(350); } });
$('game').addEventListener('pointerdown', e => {
  if (screen || stick) return;
  A.start();
  if (S.salv) G.action(S, ev);
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, live: !S.salv, tap: !S.salv && !S.in && onMap(e.clientX, e.clientY) ? e.timeStamp : 0, x0: e.clientX, y0: e.clientY };
  try { $('game').setPointerCapture(e.pointerId); } catch { /* egal */ }
});
$('game').addEventListener('pointermove', e => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy);
  if (!stick.live) { if (d < 26) return; stick.live = true; }
  if (d > RAD) { stick.x += dx * (1 - RAD / d); stick.y += dy * (1 - RAD / d); dx *= RAD / d; dy *= RAD / d; d = RAD; }
  const k = d < 7 ? 0 : 1 / RAD; inp.x = dx * k; inp.y = dy * k;
  $('map').classList.toggle('away', stick.x < 200 && stick.y > R.h - 240); // Daumen liegt darauf
  $('stick').hidden = false; $('stick').style.transform = `translate(${stick.x}px,${stick.y}px)`;
  $('knob').style.transform = `translate(${dx}px,${dy}px)`;
});
$('game').addEventListener('pointerup', e => { // kurz auf die kleine Karte getippt, nicht gezogen
  if (stick?.tap && e.pointerId === stick.id && e.timeStamp - stick.tap < 350 && Math.hypot(e.clientX - stick.x0, e.clientY - stick.y0) < 12) DO.karte();
});
$('bigmap').addEventListener('click', () => { if (screen === 'karte' && performance.now() > deaf) back(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('game').addEventListener(t, e => { if (stick && e.pointerId === stick.id) stopStick(); });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
const CODES = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => {
  if (Coach.active()) { if (!e.repeat && ['Enter', 'Space', 'KeyE', 'Escape'].includes(e.code)) { e.preventDefault(); learned(Coach.done(S)); } else if (e.code === 'Tab') e.preventDefault(); return; }
  if (CODES[e.code]) { keys[CODES[e.code]] = 1; if (!screen) e.preventDefault(); }
  if (screen === 'intro') { if (!e.repeat && (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); A.start(); if (e.code === 'Escape') Film.stop(); else Film.next(); } return; }
  if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); if (screen === '' || screen === 'dock') pause(); else if (screen === 'loot') shut(); else if (screen === 'reden') DO.back0(); else if (screen === 'laden') DO.ladenzu(); else if (screen === 'umfrage') DO.umfragezu(); else if (['pause', 'ziele', 'update', 'help', 'options', 'bag', 'karte', 'slots', 'confirm'].includes(screen)) back(); return; }
  if (!e.repeat && (e.code === 'KeyI' || e.code === 'Tab') && (screen === '' || screen === 'bag')) { e.preventDefault(); if (screen) back(); else DO.bag(); return; }
  if (!e.repeat && e.code === 'KeyM' && (screen === '' || screen === 'karte')) { e.preventDefault(); if (screen) back(); else DO.karte(); return; }
  if (e.repeat || screen) return;
  if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); held.act = true; if (!S.in && $('act').hidden) { held.arm = true; arm(); } else act(); }
  if (e.code === 'KeyQ') { held.arm = true; arm(); }
});
addEventListener('keyup', e => { if (CODES[e.code]) keys[CODES[e.code]] = 0; if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ') held.act = held.arm = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; held.act = held.arm = false; });
addEventListener('resize', () => R.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); if (!screen) pause(); A.pause(true); } else { A.pause(false); look4(); }
});
addEventListener('pagehide', save);

/* ---------- Wirkung der Ereignisse ---------- */
const NEWS_OF = { // was beim Finden und Ankommen groß eingeblendet wird
  oda: () => [tr('Kehrwieder'), tr('Hier bist du sicher. Such Oda, sie ist oben im Kloster.'), 'mensch'],
  bild: () => [tr('Milas Malbuch!'), tr('Auf der letzten Seite ist ein schwarzes Schiff. Zeig es Hinnerk am Steg.'), 'malbuch'],
  suppe: () => [tr('Yusufs Messer!'), tr('Bring sie ihm ins Kaufhaus. Er schuldet dir eine Antwort.'), 'kochmesser'],
  frei: () => [tr('Yusuf kocht für dich'), tr`Jeden Abend steht am Hafen ein warmes Essen. Du hast ab jetzt ${G.Q.COOK} Leben mehr.`, 'leben'],
};
function effects() {
  const b = S.boat, me = S.in || b; // Texte erscheinen dort, wo die Figur gerade ist
  for (const e of ev) {
    if (S.in && e.x !== undefined) { const d = Math.hypot(e.x - me.x, e.y - me.y); A.play(e.k, { kind: e.kind, v: Math.max(0.12, 1 - d / 440), pan: (e.x - me.x) / 260 }); } else A.play(e.from === 'geschuetz' || e.from === 'kanone' ? 'salve' : e.k, e); // im Haus hört man, wo etwas ist
    if (e.k === 'talk') chat(e.who, e.n);
    if (e.k === 'folk') { R.say(e.x, e.y - 26, e.left ? tr('„Danke! Da sind noch mehr.“') : tr('„Danke! Bring mich hier raus.“'), '#8fe0bd'); A.play('good'); }
    if (e.k === 'saved') U.alarm(tr`${e.n} ${e.n === 1 ? tr('Mensch') : tr('Menschen')} an Bord`, wanted(S), 'mensch', 'day');
    if (e.k === 'town' && e.step === 'nele') U.alarm(tr('Das alte Kaufhaus'), tr('Hier unten bist du sicher. Sprich mit den Leuten.'), 'mensch', 'day');
    if (e.k === 'town' && e.step === 'jacke' && !S.in) U.alarm(tr('Milas Jacke!'), tr('In der Tasche steckt ein Zettel: „Für Yusuf“. Bring ihn ins Kaufhaus.'), 'jacke', 'day');
    if (e.k === 'town' && e.step === 'jacke' && S.in) U.alarm(tr('Milas Jacke!'), tr('In der Tasche steckt ein Zettel: „Für Yusuf“. Bring ihn ins Kaufhaus.'), 'jacke', 'day');
    if (e.k === 'grow') { G.grow(S); setTimeout(() => U.alarm(tr('Die Karte ist größer geworden'), tr('Hinter der Stadt liegt jetzt offenes Meer. Dort jagt etwas anderes als Schlangen.'), 'karte', 'day'), 900); }
    if (e.k === 'town' && NEWS_OF[e.step]) U.alarm(...NEWS_OF[e.step](), 'day');
    if (e.k === 'door' || e.k === 'stairs') { R.sure = null; R.scene(); R.inCam = null; }
    if (e.k === 'whack') { R.burst(e.x, e.y, 9, ['#7a2a22', '#a9b886', '#5c7154'], 110, 4, 0.5); R.shake = 0.35; }
    if (e.k === 'gun') { R.shake = 0.3; R.bolts.push({ ...e, t: 0, c: '#ffe9a8' }); R.burst(e.x, e.y, 4, ['#ffd58a', '#fff3cf'], 90, 3, 0.18); }
    if (e.k === 'empty') R.say(e.x, e.y - 26, tr('Munition leer'), '#ffb489');
    if (e.k === 'pick') { const heal = e.item === 'verband'; R.say(e.x, e.y - 12, heal ? tr('+35 Leben') : `+${e.n} ${tr(U.NAME[e.item])}`, heal ? '#8fe0bd' : undefined); R.burst(e.x, e.y, 8, ['#ffe9a8', '#e3bd55', '#fffbe8'], 60, 3, 0.6); }
    if (e.k === 'quest' && e.step === 'heim') R.say(me.x, me.y - 40, tr('Genug Technik!'), '#8fe0bd');
    if (e.k === 'sighted') U.alarm(tr('Piraten wurden gesichtet!'), tr('Achtung, beschütze dein Lager.'));
    if (e.k === 'raid') U.alarm(tr('Die Piraten greifen an!'), tr('Sie wollen dein Lager am Hafen plündern.'));
    if (e.k === 'knock') { R.shake = 0.4; R.say(e.x, e.y - 20, tr('Etwas hämmert an der Tür!'), '#ffb489'); }
    if (e.k === 'stairs' && S.in.i === W.MALL) U.alarm([tr('Erdgeschoss'), tr('1. Stock'), tr('2. Stock'), tr('Dach')][e.f], [tr('Der Markt. Bosse verkauft hier Teile.'), tr('Hier wohnen die Überlebenden.'), G.Q.reached(S, 'ada') ? tr('Hier ist es jetzt still.') : tr('Hier sind die Toten. Mach alles sauber.'), tr('Ada hört hier alle Kanäle ab.')][e.f], 'treppe', 'day');
    else if (e.k === 'stairs' && S.in.i === W.ISLE) U.alarm(U.floorName(W.ISLE, e.f), [tr('Marktstände, Zelte und der Steg.'), tr('Hier oben ist es warm und trocken.'), S.in.z.length ? tr('Die Gräber sind offen. Mach alles sauber.') : tr('Hier ist es jetzt still.')][e.f], 'treppe', 'day');
    else if (e.k === 'stairs') U.alarm(e.f ? e.f + 1 === e.of ? tr('Oberstes Stockwerk') : tr`${e.f}. Stock` : tr('Erdgeschoss'), e.f + 1 === e.of ? tr('Hier oben haust etwas Großes.') : e.f ? tr('Es geht noch weiter nach oben.') : tr('Der Ausgang ist auf dieser Etage.'), 'treppe', 'day');
    if (e.k === 'floor') R.say(me.x, me.y - 30, tr('Etage geschafft!'), '#8fe0bd');
    if (e.k === 'spit') R.burst(e.x, e.y, 6, ['#b9d24a', '#6d8a2c'], 70, 3, 0.4);
    if (e.k === 'splat') { R.burst(e.x, e.y, 12, ['#b9d24a', '#6d8a2c', '#dff08a'], 90, 4, 0.6); R.splat(e.x, e.y); }
    if (e.k === 'thud') { R.shake = 1; R.burst(e.x, e.y, 16, ['#8d8a78', '#c9c1a0', '#5a564a'], 100, 5, 0.8); }
    if (e.k === 'tear') { R.shake = 0.8; R.burst(e.x, e.y, 34, ['#7a2a22', '#a8432c', '#8b9c70'], 170, 6, 0.9); R.say(e.x, e.y - 24, tr('Einer reißt sich los!'), '#ffb489'); }
    if (e.k === 'bossdead') { R.shake = 1.3; R.burst(e.x, e.y, 70, ['#7a2a22', '#a8432c', '#8b9c70', '#3f4a45', '#8fd0ff'], 200, 8, 1.4); R.ring(e.x, e.y, 130, '#8fd0ff'); U.alarm(tr('Knäuel besiegt!'), tr('Die Truhe mit der seltenen Beute ist frei.'), 'truhe', 'blue'); }
    if (e.k === 'slain' && e.kind !== 'knaeuel') R.mark({ x: e.x, y: e.y, kind: e.kind, v: Math.floor(Math.random() * 6), a: Math.random() * 6.3 });
    if (e.k === 'slain') R.burst(e.x, e.y, 20, ['#7a2a22', '#8b9c70', '#3f4a45'], 120, 6, 0.8);
    if (e.k === 'bite') { R.shake = 0.8; R.burst(e.x, e.y, 10, ['#c9402a', '#7a2a22'], 100, 4, 0.5); }
    if (e.k === 'chomp') { R.shake = 1.2; R.burst(e.x, e.y, 18, ['#b58a5a', '#d5e2cf', '#a8432c'], 140, 6, 0.8); }
    if (e.k === 'spew') R.burst(e.x, e.y, 10, ['#b9d24a', '#6d8a2c', '#dff08a'], 100, 4, 0.5);
    if (e.k === 'slimed') { R.shake = 0.7; R.burst(e.x, e.y, 26, ['#b9d24a', '#6d8a2c', '#dff08a'], 130, 6, 0.9); }
    if (e.k === 'plop') { R.burst(e.x, e.y, 7, ['#b9d24a', '#6d8a2c'], 60, 4, 0.6); R.ring(e.x, e.y, 30, '#b9d24a', 0.9); }
    if (e.k === 'haul') R.fall = { i: e.i, t: 2, gone: 1 };
    if (e.k === 'lunge') R.burst(e.x, e.y, 10, ['#d5e2cf', '#8fb5a6'], 110, 5, 0.6);
    if (e.k === 'erupt') { R.shake = 1; R.burst(e.x, e.y, 40, ['#d5e2cf', '#8fb5a6', '#8f3d52'], 190, 7, 1); R.ring(e.x, e.y, 130); }
    if (e.k === 'slayn') { R.shake = 0.8; R.burst(e.x, e.y, 34, ['#3a6a68', '#c9603f', '#d5e2cf'], 150, 7, 1.3); R.say(e.x, e.y, e.kraken ? e.kind ? tr('Riesenkrake besiegt!') : tr('Krake vertrieben!') : { hai: tr('Zombie-Hai erlegt!'), spucker: tr('Spuckerschlange erlegt!'), brut: tr('Brut erlegt!') }[e.kind] ?? tr('Seeschlange erlegt!'), '#8fe0bd'); }
    if (e.k === 'loot') { const n = {}; e.got.forEach(k => n[k] = (n[k] || 0) + 1); for (const k in n) R.say(e.x, e.y, k === 'verband' ? tr('+35 Leben') : `+${n[k]} ${tr(G.ITEMS[k])}`, k === 'verband' ? '#8fe0bd' : undefined); R.burst(e.x, e.y, 14, ['#d5e2cf', '#8fb5a6'], 80, 4); R.ring(e.x, e.y, 60); }
    if (e.k === 'good') R.burst(b.x, b.y, 6, ['#ffe9a8', '#d5e2cf'], 60, 3, 0.5);
    if (e.k === 'miss') R.shake = 0.35;
    if (e.k === 'ram') { R.burst(e.x, e.y, 14, ['#b58a5a', '#434b4d', '#d5e2cf'], 110, 5); R.shake = 0.6; }
    if (e.k === 'bump') { R.burst(e.x, e.y, 8, ['#b58a5a', '#d5e2cf'], 70, 4); R.shake = 0.7; }
    if (e.k === 'clean') { R.shake = 0.7; R.burst(e.x, e.y, 34, ['#b8622a', '#f0c987', '#5a3216'], 120, 7, 1.1); if (ev.some(q => q.k === 'secured')) continue; if (e.place === W.ISLE) U.alarm(tr('Die Krypta ist still'), tr('Die große Truhe lässt sich jetzt öffnen.'), 'truhe', 'day'); else if (e.place) { storey(e); U.alarm(tr('Der zweite Stock ist frei!'), tr`Du bekommst ${G.Q.PAY.dunkel} Münzen. Die Treppe zum Dach ist offen, dort wartet Ada.`, 'mensch', 'day'); } else if (!storey(e)) U.alarm(tr('Haus gesäubert'), e.end ? tr('Der Durchgang zum Endraum ist frei.') : tr('Hier kommt nichts mehr nach.'), 'brechstange', 'day'); }
    if (e.k === 'secured') { R.shake = 1; R.sure = { x: e.x, y: e.y, t: 0 }; U.secured([e.floors > 1 ? tr`${e.floors} Etagen sauber` : '', e.n ? tr`${e.n} ${e.n === 1 ? tr('Zombie') : tr('Zombies')} erledigt` : '', e.boss ? tr('Die große Truhe ist frei') : e.end ? tr('Der Endraum ist offen') : tr('Durchsuch alles in Ruhe')].filter(Boolean).join(' · ')); }
    if (e.k === 'treasure') { R.shake = 0.4; R.burst(e.x, e.y, 40, ['#ffe9a8', '#e3bd55', '#fffbe8'], 150, 4, 0.9); R.ring(e.x, e.y, 90, '#ffe9a8'); }
    if (e.k === 'rumble') { R.shake = 1; R.say(me.x, me.y - 30, e.fate === 'pilz' ? tr('Die Pilze kommen zurück. Raus hier!') : tr('Das Haus bröckelt. Raus hier!'), '#ffb489'); }
    if (e.k === 'overgrow') { R.fall = { i: e.i, t: 0, wild: 1 }; U.alarm(tr('Haus überwuchert'), tr`Es wächst zu. In ${e.days} Tagen gibt es hier neue Beute und neue Zombies.`, 'pilz', 'wild'); }
    if (e.k === 'collapse' && e.gone) { R.fall = { i: e.i, t: 0, gone: 1 }; setTimeout(() => A.play('sink'), 1500); }
    if (e.k === 'collapse' && e.gone && e.n < e.all) U.alarm(tr('Das Haus versinkt!'), tr`Es verschwindet im Meer und macht Platz. ${e.n} von ${e.all} Häusern.`, 'brechstange', 'day');
    else if (e.k === 'collapse') { R.fall ??= { i: e.i, t: 0 }; U.alarm(e.n < e.all ? tr('Haus geschafft') : tr('Die Stadt ist sauber!'), e.n < e.all ? tr`Es stürzt ein und bleibt sauber. ${e.n} von ${e.all} Häusern.` : tr`Alle ${e.all} Häuser sind geschafft.`, 'brechstange', 'day'); }
    if (e.k === 'aboard') R.say(b.x, b.y - 14, e.rest ? tr`Schiff voll, ${e.rest} im Rucksack` : tr`${e.n} ${e.n === 1 ? tr('Teil') : tr('Teile')} aufs Schiff`, e.rest ? '#ffb489' : '#8fe0bd');
    if (e.k === 'stow') R.fly.push({ x: b.x, y: b.y, k: e.item, t: 0, i: e.n });
    if (e.k === 'unloaded') {
      if (e.menu && !screen) { go('dock'); mute_(400); U.dock(S, tr`${e.n} ${e.n === 1 ? tr('Teil') : tr('Teile')} eingelagert.`, e.got); } else R.say(b.x, b.y - 14, tr('Alles im Lager'), '#8fe0bd');
      save();
    }
    if (e.k === 'evening') U.alarm(tr('Es wird Abend'), S.in ? tr('Bald ist Nacht. Dann werden die Zombies schneller.') : tr('Bald ist Nacht. Fahr zum Hafen oder mach dich bereit.'), 'sonne', 'eve');
    if (e.k === 'night') U.alarm(tr`Nacht ${S.day}`, S.in?.i === W.MALL ? tr('Hier im Kaufhaus bist du sicher. Nele hat ein Bett für dich.') : S.in?.i === W.ISLE ? tr('Auf Kehrwieder bist du sicher. Oda hat ein Bett für dich.') : S.in ? tr('Hier bist du nicht sicher. Durch die Tür kommen neue.') : tr('Etwas regt sich in der Tiefe. Sicher bist du am Hafen, innerhalb der Bojen.'), 'mond', 'nox');
    if (e.k === 'night' && S.story.step === 'fertig') { U.alarm(tr('Kanal 16'), tr('„Hörst du mich? Hier ist das Licht noch an.“'), 'funk', 'nox'); A.play('rauschen'); }
    if (e.k === 'dawning') U.alarm(tr('Der Morgen graut'), tr('Halte noch einen Moment durch.'), 'sonne', 'eve');
    if (e.k === 'genout') R.say(me.x, me.y - 30, tr('Hafenlicht aus, die Schutzzone wird kleiner'), '#ffb489');
    if (e.k === 'steal' && !S.in) R.say(e.x, e.y, `−1 ${tr(G.ITEMS[e.item])}`, '#ff9b7d');
    if (e.k === 'shot') R.burst(e.x, e.y, 3, ['#ffd58a'], 50, 3, 0.3);
    if (e.k === 'hit') { R.shake = 0.6; R.burst(e.x, e.y, 9, ['#ffd58a', '#b58a5a', '#d5e2cf'], 90, 4, 0.5); }
    if (e.k === 'bolt') { R.bolts.push({ ...e, t: 0, c: e.from === 'kanone' || e.from === 'geschuetz' ? '#ffd58a' : e.from === 'speer' ? '#bfe0d0' : '#e8dcb4', w: e.from === 'speer' ? 6 : e.from === 'pfeil' ? 2.2 : 3.5 }); R.burst(e.x2, e.y2, 5, ['#e8dcb4', '#c9603f'], 70, 3, 0.4); if (e.from === 'geschuetz' || e.from === 'kanone') { R.burst(e.x, e.y, 4, ['#ffd58a', '#fff3cf'], 90, 3, 0.18); R.burst(e.x2, e.y2, 6, ['#ffb35c', '#3a4242'], 110, 4, 0.5); } }
    if (e.k === 'scrape') R.burst(e.x, e.y, 5, ['#ffd58a', '#b58a5a', '#d5e2cf'], 80, 3, 0.4);
    if (e.k === 'dryTower') R.say(HARBOR.lampX, HARBOR.lampY, tr('Geschützturm leer!'), '#ffb489');
    if (e.k === 'sunk') { R.shake = 0.9; R.burst(e.x, e.y, 34, ['#d9653f', '#ffd58a', '#23282b', '#d5e2cf'], 150, 7, 1.3); R.ring(e.x, e.y, 80); R.say(e.x, e.y, tr('Versenkt! Beute treibt im Wasser')); }
    if (e.k === 'raidend') R.say(me.x, me.y - 34, e.lost ? tr`Entkommen mit ${e.lost} ${e.lost === 1 ? tr('Teil') : tr('Teilen')}` : e.beat ? tr('Überfall abgewehrt!') : tr('Nichts zu holen, die Piraten ziehen ab'), e.lost ? '#ff9b7d' : e.beat ? '#8fe0bd' : '#f1e6c2');
    if (e.k === 'dead') { R.shake = 1.4; R.burst(e.x, e.y, 40, ['#a8432c', '#b58a5a', '#d5e2cf', '#3a4242'], 130, 7, 1.8); R.ring(e.x, e.y, 90, '#d5e2cf', 2); setTimeout(() => S.mode === 'dead' && go('dead'), 1500); }
    if (e.k === 'dawn') setTimeout(() => S.mode === 'dawn' && go('dawn'), 1300);
  }
  ev.length = 0;
}

function dial() { // Bergungsring um das Boot
  const v = S.salv, g = R.g, [x, y] = R.toScreen(S.boat.x, S.boat.y), r = 62;
  g.setTransform(R.d, 0, 0, R.d, 0, 0); g.lineCap = 'butt';
  const arc = (a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  arc(0, 7, 'rgba(12,24,28,.82)', 20);
  arc(v.zone - v.half, v.zone + v.half, v.lock > 0 ? '#7d2f22' : v.good > 0 ? '#fff3cf' : '#e3bd55', 14);
  g.strokeStyle = '#8fe0bd'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 15, -Math.PI / 2, -Math.PI / 2 + Math.min(1, v.p) * Math.PI * 2); g.stroke();
  const c = Math.cos(v.ang), s = Math.sin(v.ang);
  g.strokeStyle = v.lock > 0 ? '#d9653f' : '#fffbe8'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + c * (r - 15), y + s * (r - 15)); g.lineTo(x + c * (r + 13), y + s * (r + 13)); g.stroke();
}
function arrow(wx, wy, color, big = 1) { // Pfeil am Bildrand auf ein Ziel außerhalb
  const [hx, hy] = R.toScreen(wx, wy), m = 30, top = 180, bot = R.h > 520 ? 185 : 60;
  if (hx > m && hx < R.w - m && hy > top && hy < R.h - bot) return;
  const cx = R.w / 2, cy = R.h / 2, dx = hx - cx, dy = hy - cy;
  const k = Math.min((R.w / 2 - m) / Math.abs(dx || 1e-3), Math.max(40, dy > 0 ? R.h / 2 - bot : R.h / 2 - top) / Math.abs(dy || 1e-3));
  const g = R.g; g.setTransform(R.d, 0, 0, R.d, 0, 0); g.translate(cx + dx * k, cy + dy * k); g.rotate(Math.atan2(dy, dx)); g.scale(big, big);
  g.fillStyle = 'rgba(12,24,28,.8)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(-12, -16); g.lineTo(-5, 0); g.lineTo(-12, 16); g.fill();
  g.fillStyle = color; g.beginPath(); g.moveTo(14, 0); g.lineTo(-7, -10); g.lineTo(-2, 0); g.lineTo(-7, 10); g.fill(); return [cx + dx * k, cy + dy * k];
}

// Tutorial: eine Stelle hervorheben und kurz anhalten
let mark = null; // wo der weiße Pfeil gerade auf dem Bildschirm steht
const lessonCtx = () => ({ S, screen, label: $('act').hidden ? '' : $('actlabel').textContent, mark, spot: (p, r) => { const [x, y] = R.toScreen(p.x, p.y); return x > 20 && x < R.w - 20 && y > 20 && y < R.h - 20 ? [x, y, r] : null; }, windup: () => S.in?.z.find(z => z.wind > 0 && Math.hypot(z.x - S.in.x, z.y - S.in.y) < 120) });
function learned(what) { if (!what) return; A.start(); A.play('tap'); mute_(what === 'ok' ? 200 : 0); if (what === 'act') act(); else if (what !== 'ok') DO[what](); save(); }
$('coach').addEventListener('click', e => {
  if (e.target.id === 'coachoff') { S.tut.off = 1; Coach.hide(); mute_(250); save(); return; }
  if (e.target.id === 'coachok') learned(Coach.done(S)); else if ($('coachok').hidden) learned(Coach.done(S, e.clientX, e.clientY));
});
// Im Haus zeigt der weiße Pfeil zur nächsten Kiste und danach zur Tür
function indoors() {
  if (G.haven(S.in.i)) return mallMark(); if (!G.threat(S, 150)) { const q = S.in.folk?.find(q => !q.with); if (q) return q; } if (S.story.step === 'heim') { const [x, y] = G.planOf(S).exit; return S.in.f ? null : { x, y }; } return S.story.step === 'technik' && Coach.on(S) && !G.threat(S, 150) ? Coach.box(S) : null; }

function mallMark() { // zur Treppe, zur Tür oder zu dem, mit dem man reden soll
  const to = G.Q.townSeek(S), P = G.planOf(S); if (!to || S.story.step !== 'fertig' && to === 'raus') return null; if (to === 'raus') return { x: P.exit[0], y: P.exit[1] };
  const [who, f] = to; if (f !== S.in.f) { const [x, y] = f > S.in.f ? P.up.at : P.exit; return { x, y }; }
  return who ? P.npc.find(q => q.k === who) : G.threat(S, 260) ? null : S.in.z[0] ?? null;
}
function marker() { // weißer Pfeil: hier geht der Auftrag weiter
  mark = null; const q = S.in ? indoors() : G.goal(S); if (!q) return; mark = arrow(q.x, q.y, '#f4ffe9', 1.35 + Math.sin(R.time * 5) * 0.12);
  const [x, y] = R.toScreen(q.x, q.y), g = R.g, h = y - 40 - Math.abs(Math.sin(R.time * 3.4)) * 12; if (!mark) mark = [x, y]; if (x < 0 || x > R.w || y < 150 || y > R.h) return;
  g.setTransform(R.d, 0, 0, R.d, 0, 0); for (const [c, k] of [['rgba(12,24,28,.85)', 1.35], ['#f4ffe9', 1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, h + 13 * k); g.lineTo(x - 15 * k, h - 9 * k); g.lineTo(x, h - 3 * k); g.lineTo(x + 15 * k, h - 9 * k); g.fill(); }
}

let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  tick(Math.min(0.05, (now - lastT) / 1000 || 0)); lastT = now;
}
function tick(dt) {
  if (screen === 'intro') { Film.draw(dt); A.engine(0, 0.6, 'nacht'); return; }
  if (screen === 'karte') drawBig(S, performance.now() / 1000);
  if (!screen && !Coach.active()) {
    let i = inp;
    const kx = (keys.r || 0) - (keys.l || 0), ky = (keys.d || 0) - (keys.u || 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); i = { x: kx / l, y: ky / l }; }
    repeat();
    if (dt) G.step(S, i, dt, ev);
    if (S.look && S.mode === 'play') look(); else if (G.called(S)) radio();
    if ((saveT += dt) > 4) { saveT = 0; save(); }
    A.engine(S.boat.fuel > 0 && !S.in ? Math.hypot(i.x, i.y) : 0, G.dark(S.t), S.in && !G.safe(S) ? G.isNight(S) ? 'hausnacht' : 'haus' : G.isNight(S) ? 'nacht' : 'tag');
  } else A.engine(0, G.dark(S.t), S.in && !G.safe(S) && screen !== 'title' ? G.isNight(S) ? 'hausnacht' : 'haus' : G.isNight(S) ? 'nacht' : 'tag');
  effects();
  R.draw(S, dt);
  if (!screen) { if (S.salv) dial(); else if (S.mode === 'play' && S.in) marker(); else if (S.mode === 'play') { marker(); arrow(HARBOR.x, HARBOR.y + 40, '#e3bd55'); for (const q of S.bandits) arrow(q.x, q.y, '#ff6a4a', 0.85 + Math.sin(R.time * 8) * 0.12); } U.hud(S); drawMap(S, R.time); $('ghost').hidden = !(S.story.step === 'fahren' && Coach.on(S) && !Coach.active() && !stick && !matchMedia('(pointer:fine)').matches); }
  if (S.mode === 'play' && ['', 'loot', 'bag', 'dock'].includes(screen)) { if (Coach.active()) Coach.place(lessonCtx()); else if (Coach.look(lessonCtx())) { stopStick(); held.act = held.arm = false; for (const k in keys) keys[k] = 0; } }
}

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, check, live: screen !== 'title' }));
const boot = d => { begin(d && valid(d.S) ? d : null); requestAnimationFrame(frame); };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (location.hostname === 'localhost') window.dev = { talk, chat, missing, setLang, H, W, get S() { return S; }, set S(v) { S = v; }, G, R, U, go, tick, ev };
