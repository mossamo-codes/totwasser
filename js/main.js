import * as G from './game.js';
import * as W from './world.js';
import * as H from './house.js';
import { Renderer } from './render.js';
import * as A from './audio.js';
import * as U from './ui.js';
import { drawMap } from './minimap.js';

const { HARBOR } = W;
const $ = id => document.getElementById(id), KEY = 'nachtflut-1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; /* privater Modus */ } } };
const valid = s => s && s.v === 1 && s.boat && s.up;

const R = new Renderer($('game'));
let S, check, screen = 'title', saved = null, saveT = 0;
const inp = { x: 0, y: 0 }, keys = {}, ev = [];

const copy = o => JSON.parse(JSON.stringify(o));
const save = () => { if (screen !== 'title') { store.set('', S); store.set('-morgen', check); saved = true; } };
const checkpoint = () => { check = copy(S); save(); };
let deaf = 0; // bis dahin sind Menütasten taub, damit ein Tipp aus dem Spiel nichts auslöst
const mute_ = ms => { deaf = performance.now() + ms; };
function go(name) {
  screen = name; U.show(name); stopStick(); held.act = held.arm = false;
  if (name === 'dead' || name === 'dawn' || name === 'confirm') mute_(900);
  if (name === 'dock') { U.setTab('boot'); U.dock(S); }
  if (name === 'dawn') U.dawn(S);
  if (name === 'dead') U.dead(S);
  if (name === 'title') U.title(S, saved, opt.level);
}
const resume = () => go(S.mode === 'play' ? '' : S.mode);
// Menüs merken sich, woher man kam
const trail = [];
const open = name => { trail.push(screen); go(name); };
const back = () => { const t = trail.pop() ?? ''; if (t === '' || t === 'dock') { trail.length = 0; go(t); } else go(t); };
function pause() { if (screen === '' || screen === 'dock') { save(); trail.length = 0; open('pause'); } }
let onYes = null;
function confirm_(text, yes, fn) { $('conft').textContent = text; $('yes').textContent = yes; onYes = fn; open('confirm'); }
const slot = n => { const q = store.get('-platz' + n); return q && valid(q.S) ? q : null; };
const showSlots = saving => { U.slots([1, 2, 3].map(slot), saving, S); };
function start(state, from) { S = state; check = from; G.useMap(S); saved = true; R.scene(); R.fall = null; R.inCam = null; R.cam.x = S.boat.x; R.cam.y = S.boat.y; trail.length = 0; resume(); save(); U.quiet(); if (S.t < 1) hello(); }
const hello = () => U.alarm(`Tag ${S.day}`, G.pirates(S) ? 'Piraten wurden gesichtet. Beschütze dein Lager!' : 'Die Sonne geht auf. Sammle Vorräte, bevor es dunkel wird.', 'sonne', 'day');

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
function begin(data) {
  Object.assign(opt, store.get('-optionen')); for (const k of ['musik', 'klang']) A.volume(k, opt[k]);
  setMute(!!store.get('-stumm'));
  const old = data?.S || store.get(''); check = data?.check || store.get('-morgen');
  saved = valid(old);
  S = saved ? G.migrate(copy(old)) : G.newGame(opt.level);
  check = valid(check) ? G.migrate(check) : copy(S);
  G.useMap(S); R.scene();
  R.cam.x = S.boat.x; R.cam.y = S.boat.y;
  if (data?.live) resume(); else go('title');
}

/* ---------- Tasten im Menü ---------- */
const DO = {
  cont: () => { trail.length = 0; resume(); },
  resume: back, back, pause,
  help: () => open('help'),
  options: () => { open('options'); U.options(opt, S); },
  level: b => { setLevel(b.dataset.k); A.play('tap'); },
  menu: () => { save(); trail.length = 0; go('title'); },
  new: () => { const fresh = () => { const n = G.newGame(opt.level, window.dev?.map); start(n, copy(n)); }; if (saved) confirm_('Dein laufendes Spiel wird ersetzt. Gespeicherte Spielstände bleiben erhalten.', 'Neues Spiel', fresh); else fresh(); },
  retry: () => { S = copy(check); G.useMap(S); R.scene(); R.fall = null; go(''); save(); U.quiet(); hello(); },
  next: () => { G.nextDay(S); go(''); checkpoint(); hello(); },
  tab: b => { U.setTab(b.dataset.k); U.dock(S); A.play('tap'); },
  bag: () => { if (screen !== '' || S.mode !== 'play') return; A.start(); open('bag'); U.bag(S, true); A.play('tap'); },
  toss: b => { if (!G.toss(S, b.dataset.from, b.dataset.k)) return; U.bag(S); A.play('swing'); save(); },
  leave: () => { go(''); save(); },
  take: b => { if (!G.take(S, +b.dataset.k)) return; A.play('pick'); looted(); },
  takeall: () => { if (G.takeAll(S)) A.play('pick'); looted(); },
  lootclose: () => shut(),
  mute: b => setMute(b.getAttribute('aria-pressed') !== 'true'),
  yes: () => { const f = onYes; onYes = null; trail.pop(); f(); },
  slotsave: () => { open('slots'); showSlots(true); },
  slotload: () => { open('slots'); showSlots(false); },
  saveto: b => {
    const n = b.dataset.k, write = () => { go('slots'); const ok = store.set('-platz' + n, { S, check, at: Date.now() }); showSlots(true); $('slotsp').textContent = ok ? `Gespeichert auf Platz ${n}.` : 'Dieser Browser erlaubt hier kein Speichern.'; A.play(ok ? 'good' : 'miss'); };
    if (slot(n)) confirm_(`Platz ${n} überschreiben?`, 'Überschreiben', write); else write();
  },
  loadfrom: b => {
    const q = slot(b.dataset.k), load = () => start(G.migrate(q.S), G.migrate(q.check)); if (!q) return;
    if (saved && S.mode !== 'dead') confirm_('Dein laufendes Spiel wird durch diesen Spielstand ersetzt.', 'Laden', load); else load();
  },
};
// Beutefenster: geht von allein auf, sobald S.look gesetzt ist, und zu, wenn alles genommen ist
function look() { go('loot'); mute_(350); U.loot(S); const t = Math.max(-1, ...S.look.items.filter(q => q.k in G.ARMS).map(q => q.tier | 0)); A.play(t > 1 ? 'blue' : t >= 0 ? 'build' : 'good'); }
function looted() { save(); if (S.look.items.length) U.loot(S); else shut(); }
function shut() { G.closeLook(S, ev); go(''); mute_(200); save(); }
const HARBOR_ACTIONS = { up: k => G.upgrade(S, k), hup: k => G.upgradeHarbor(S, k), gup: k => G.upgradeGear(S, k), raft: k => G.addRaft(S, k), story: () => G.addStory(S), ruin: k => G.clearRuin(S, k, ev), repair: () => G.repair(S), refuel: () => G.refuel(S), gen: () => G.feedGen(S), sleep: () => G.sleep(S, []) };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (performance.now() < deaf) { mute_(700); return; } // wer weitertippt, verlängert die Sperre
  A.start();
  const d = b.dataset.do, k = b.dataset.k;
  if (DO[d]) DO[d](b);
  else if (HARBOR_ACTIONS[d]) {
    if (!HARBOR_ACTIONS[d](k)) return;
    const built = { up: G.UPGRADES, hup: G.HARBOR_UPGRADES, gup: G.GEAR }[d], done = built ? built[k].name + (built === G.HARBOR_UPGRADES && S.hafen[k] === 1 && k !== 'licht' ? ' gebaut.' : ' ausgebaut.') : { raft: 'Ponton gebaut. Dort ist jetzt Platz für ein Gebäude.', story: 'Stockwerk gebaut. Dort ist jetzt Platz für ein Gebäude.', ruin: 'Der Platz ist frei.' }[d];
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
$('game').addEventListener('pointerdown', e => {
  if (screen || stick) return;
  A.start();
  if (S.salv) G.action(S, ev);
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, live: !S.salv };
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
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('game').addEventListener(t, e => { if (stick && e.pointerId === stick.id) stopStick(); });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
const CODES = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => {
  if (CODES[e.code]) { keys[CODES[e.code]] = 1; if (!screen) e.preventDefault(); }
  if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); if (screen === '' || screen === 'dock') pause(); else if (screen === 'loot') shut(); else if (['pause', 'help', 'options', 'bag', 'slots', 'confirm'].includes(screen)) back(); return; }
  if (!e.repeat && (e.code === 'KeyI' || e.code === 'Tab') && (screen === '' || screen === 'bag')) { e.preventDefault(); if (screen) back(); else DO.bag(); return; }
  if (e.repeat || screen) return;
  if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); held.act = true; if (!S.in && $('act').hidden) { held.arm = true; arm(); } else act(); }
  if (e.code === 'KeyQ') { held.arm = true; arm(); }
});
addEventListener('keyup', e => { if (CODES[e.code]) keys[CODES[e.code]] = 0; if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ') held.act = held.arm = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; held.act = held.arm = false; });
addEventListener('resize', () => R.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); if (!screen) pause(); A.pause(true); } else A.pause(false);
});
addEventListener('pagehide', save);

/* ---------- Wirkung der Ereignisse ---------- */
function effects() {
  const b = S.boat, me = S.in || b; // Texte erscheinen dort, wo die Figur gerade ist
  for (const e of ev) {
    if (S.in && e.x !== undefined) { const d = Math.hypot(e.x - me.x, e.y - me.y); A.play(e.k, { kind: e.kind, v: Math.max(0.12, 1 - d / 440), pan: (e.x - me.x) / 260 }); } else A.play(e.k, e); // im Haus hört man, wo etwas ist
    if (e.k === 'door' || e.k === 'stairs') { R.scene(); R.inCam = null; }
    if (e.k === 'whack') { R.burst(e.x, e.y, 9, ['#7a2a22', '#a9b886', '#5c7154'], 110, 4, 0.5); R.shake = 0.35; }
    if (e.k === 'gun') { R.shake = 0.3; R.bolts.push({ ...e, t: 0, c: '#ffe9a8' }); R.burst(e.x, e.y, 4, ['#ffd58a', '#fff3cf'], 90, 3, 0.18); }
    if (e.k === 'empty') R.say(e.x, e.y - 26, 'Munition leer', '#ffb489');
    if (e.k === 'pick') { const heal = e.item === 'verband'; R.say(e.x, e.y - 12, heal ? '+35 Leben' : `+${e.n} ${U.NAME[e.item]}`, heal ? '#8fe0bd' : undefined); R.burst(e.x, e.y, 8, ['#ffe9a8', '#e3bd55', '#fffbe8'], 60, 3, 0.6); }
    if (e.k === 'sighted') U.alarm('Piraten wurden gesichtet!', 'Achtung, beschütze dein Lager.');
    if (e.k === 'raid') U.alarm('Die Piraten greifen an!', 'Sie wollen dein Lager am Hafen plündern.');
    if (e.k === 'knock') { R.shake = 0.4; R.say(e.x, e.y - 20, 'Etwas hämmert an der Tür!', '#ffb489'); }
    if (e.k === 'stairs') U.alarm(e.f ? e.f + 1 === e.of ? 'Oberstes Stockwerk' : `${e.f}. Stock` : 'Erdgeschoss', e.f + 1 === e.of ? 'Hier oben haust etwas Großes.' : e.f ? 'Es geht noch weiter nach oben.' : 'Der Ausgang ist auf dieser Etage.', 'treppe', 'day');
    if (e.k === 'floor') R.say(me.x, me.y - 30, 'Etage geschafft!', '#8fe0bd');
    if (e.k === 'spit') R.burst(e.x, e.y, 6, ['#b9d24a', '#6d8a2c'], 70, 3, 0.4);
    if (e.k === 'splat') { R.burst(e.x, e.y, 12, ['#b9d24a', '#6d8a2c', '#dff08a'], 90, 4, 0.6); R.splat(e.x, e.y); }
    if (e.k === 'thud') { R.shake = 1; R.burst(e.x, e.y, 16, ['#8d8a78', '#c9c1a0', '#5a564a'], 100, 5, 0.8); }
    if (e.k === 'tear') { R.shake = 0.8; R.burst(e.x, e.y, 34, ['#7a2a22', '#a8432c', '#8b9c70'], 170, 6, 0.9); R.say(e.x, e.y - 24, 'Einer reißt sich los!', '#ffb489'); }
    if (e.k === 'bossdead') { R.shake = 1.3; R.burst(e.x, e.y, 70, ['#7a2a22', '#a8432c', '#8b9c70', '#3f4a45', '#8fd0ff'], 200, 8, 1.4); R.ring(e.x, e.y, 130, '#8fd0ff'); U.alarm('Knäuel besiegt!', 'Die Truhe mit der seltenen Beute ist frei.', 'truhe', 'blue'); }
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
    if (e.k === 'slayn') { R.shake = 0.8; R.burst(e.x, e.y, 34, ['#3a6a68', '#c9603f', '#d5e2cf'], 150, 7, 1.3); R.say(e.x, e.y, e.kraken ? 'Krake vertrieben!' : { spucker: 'Spuckerschlange erlegt!', brut: 'Brut erlegt!' }[e.kind] ?? 'Seeschlange erlegt!', '#8fe0bd'); }
    if (e.k === 'loot') { const n = {}; e.got.forEach(k => n[k] = (n[k] || 0) + 1); for (const k in n) R.say(e.x, e.y, k === 'verband' ? '+35 Leben' : `+${n[k]} ${G.ITEMS[k]}`, k === 'verband' ? '#8fe0bd' : undefined); R.burst(e.x, e.y, 14, ['#d5e2cf', '#8fb5a6'], 80, 4); R.ring(e.x, e.y, 60); }
    if (e.k === 'good') R.burst(b.x, b.y, 6, ['#ffe9a8', '#d5e2cf'], 60, 3, 0.5);
    if (e.k === 'miss') R.shake = 0.35;
    if (e.k === 'ram') { R.burst(e.x, e.y, 14, ['#b58a5a', '#434b4d', '#d5e2cf'], 110, 5); R.shake = 0.6; }
    if (e.k === 'bump') { R.burst(e.x, e.y, 8, ['#b58a5a', '#d5e2cf'], 70, 4); R.shake = 0.7; }
    if (e.k === 'clean') { R.shake = 0.7; R.burst(e.x, e.y, 34, ['#b8622a', '#f0c987', '#5a3216'], 120, 7, 1.1); U.alarm(e.boss || e.more ? 'Etage gesäubert' : 'Haus gesäubert', e.boss ? S.ammo > 0 && (S.arms.pistole || S.arms.gewehr) ? 'Der Durchgang ist frei. Dahinter bewegt sich etwas Großes!' : 'Dahinter wartet etwas Großes. Ohne Schusswaffe hast du kaum eine Chance. Du kannst umkehren und später wiederkommen.' : e.more ? 'Such alles ab und nimm die Treppe nach oben.' : e.end ? 'Der Durchgang zum Endraum ist frei.' : 'Hier kommt nichts mehr nach.', 'brechstange', e.boss ? 'nox' : 'day'); }
    if (e.k === 'treasure') { R.shake = 0.4; R.burst(e.x, e.y, 40, ['#ffe9a8', '#e3bd55', '#fffbe8'], 150, 4, 0.9); R.ring(e.x, e.y, 90, '#ffe9a8'); }
    if (e.k === 'rumble') { R.shake = 1; R.say(me.x, me.y - 30, 'Das Haus bröckelt. Raus hier!', '#ffb489'); }
    if (e.k === 'collapse' && e.gone) { R.fall = { i: e.i, t: 0, gone: 1 }; setTimeout(() => A.play('sink'), 1500); }
    if (e.k === 'collapse' && e.gone && e.n < e.all) U.alarm('Das Haus versinkt!', `Es verschwindet im Meer und macht Platz. ${e.n} von ${e.all} Häusern.`, 'brechstange', 'day');
    else if (e.k === 'collapse') { R.fall ??= { i: e.i, t: 0 }; U.alarm(e.n < e.all ? 'Haus geschafft' : 'Die Stadt ist sauber!', e.n < e.all ? `Es stürzt ein und bleibt sauber. ${e.n} von ${e.all} Häusern.` : `Alle ${e.all} Häuser sind geschafft.`, 'brechstange', 'day'); }
    if (e.k === 'aboard') R.say(b.x, b.y - 14, e.rest ? `Schiff voll, ${e.rest} im Rucksack` : `${e.n} ${e.n === 1 ? 'Teil' : 'Teile'} aufs Schiff`, e.rest ? '#ffb489' : '#8fe0bd');
    if (e.k === 'stow') R.fly.push({ x: b.x, y: b.y, k: e.item, t: 0, i: e.n });
    if (e.k === 'unloaded') {
      if (e.menu && !screen) { go('dock'); mute_(400); U.dock(S, `${e.n} ${e.n === 1 ? 'Teil' : 'Teile'} eingelagert.`, e.got); } else R.say(b.x, b.y - 14, 'Alles im Lager', '#8fe0bd');
      save();
    }
    if (e.k === 'evening') U.alarm('Es wird Abend', S.in ? 'Bald ist Nacht. Dann werden die Zombies schneller.' : 'Bald ist Nacht. Fahr zum Hafen oder mach dich bereit.', 'sonne', 'eve');
    if (e.k === 'night') U.alarm(`Nacht ${S.day}`, S.in ? 'Hier bist du nicht sicher. Durch die Tür kommen neue.' : 'Etwas regt sich in der Tiefe. Sicher bist du am Hafen, innerhalb der Bojen.', 'mond', 'nox');
    if (e.k === 'dawning') U.alarm('Der Morgen graut', 'Halte noch einen Moment durch.', 'sonne', 'eve');
    if (e.k === 'genout') R.say(me.x, me.y - 30, 'Hafenlicht aus, die Schutzzone wird kleiner', '#ffb489');
    if (e.k === 'steal' && !S.in) R.say(e.x, e.y, `−1 ${G.ITEMS[e.item]}`, '#ff9b7d');
    if (e.k === 'shot') R.burst(e.x, e.y, 3, ['#ffd58a'], 50, 3, 0.3);
    if (e.k === 'hit') { R.shake = 0.6; R.burst(e.x, e.y, 9, ['#ffd58a', '#b58a5a', '#d5e2cf'], 90, 4, 0.5); }
    if (e.k === 'bolt') { R.bolts.push({ ...e, t: 0, c: e.from === 'turm' ? '#ffd58a' : '#e8dcb4' }); R.burst(e.x2, e.y2, 5, ['#e8dcb4', '#c9603f'], 70, 3, 0.4); }
    if (e.k === 'sunk') { R.shake = 0.9; R.burst(e.x, e.y, 34, ['#d9653f', '#ffd58a', '#23282b', '#d5e2cf'], 150, 7, 1.3); R.ring(e.x, e.y, 80); R.say(e.x, e.y, 'Versenkt! Beute treibt im Wasser'); }
    if (e.k === 'raidend') R.say(me.x, me.y - 34, e.lost ? `Entkommen mit ${e.lost} ${e.lost === 1 ? 'Teil' : 'Teilen'}` : e.beat ? 'Überfall abgewehrt!' : 'Nichts zu holen, die Piraten ziehen ab', e.lost ? '#ff9b7d' : e.beat ? '#8fe0bd' : '#f1e6c2');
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
  g.fillStyle = color; g.beginPath(); g.moveTo(14, 0); g.lineTo(-7, -10); g.lineTo(-2, 0); g.lineTo(-7, 10); g.fill();
}

let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  tick(Math.min(0.05, (now - lastT) / 1000 || 0)); lastT = now;
}
function tick(dt) {
  if (!screen) {
    let i = inp;
    const kx = (keys.r || 0) - (keys.l || 0), ky = (keys.d || 0) - (keys.u || 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); i = { x: kx / l, y: ky / l }; }
    repeat();
    if (dt) G.step(S, i, dt, ev);
    if (S.look && S.mode === 'play') look();
    if ((saveT += dt) > 4) { saveT = 0; save(); }
    A.engine(S.boat.fuel > 0 && !S.in ? Math.hypot(i.x, i.y) : 0, G.dark(S.t), S.in ? 'haus' : G.isNight(S) ? 'nacht' : 'tag');
  } else A.engine(0, G.dark(S.t), S.in && screen !== 'title' ? 'haus' : G.isNight(S) ? 'nacht' : 'tag');
  effects();
  R.draw(S, dt);
  if (!screen) { if (S.salv) dial(); else if (S.mode === 'play' && !S.in) { arrow(HARBOR.x, HARBOR.y + 40, '#e3bd55'); for (const q of S.bandits) arrow(q.x, q.y, '#ff6a4a', 0.85 + Math.sin(R.time * 8) * 0.12); } U.hud(S); drawMap(S, R.time); }
}

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, check, live: screen !== 'title' }));
const boot = d => { begin(d && valid(d.S) ? d : null); requestAnimationFrame(frame); };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (location.hostname === 'localhost') window.dev = { H, W, get S() { return S; }, set S(v) { S = v; }, G, R, U, go, tick, ev };
