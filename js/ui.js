// Anzeigen, Tasten und Menüs
import * as G from './game.js';
import * as W from './world.js';
const $ = id => document.getElementById(id);
export const NAME = { ...G.ITEMS, verband: 'Verband', munition: 'Munition', tasche: 'Tasche', ...Object.fromEntries(Object.entries(G.ARMS).map(([k, w]) => [k, w.name])), 'axt+': 'Blaue Axt', 'messer+': 'Blaues Messer', 'pistole+': 'Blaue Pistole', 'gewehr+': 'Blaues Sturmgewehr' };
const icon = k => `<svg class="ic${k.endsWith('+') ? ' blue' : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${k.replace('+', '')}"/></svg>`; // ein Plus steht für blaue Beute
const costHtml = (S, c) => Object.entries(c).map(([k, n]) => `<span class="cost ${S.store[k] < n ? 'no' : ''}">${icon(k)}${n}<span class="sr"> ${G.ITEMS[k]}</span></span>`).join('');

const sorted = l => Object.keys(G.ITEMS).map(k => [k, l.filter(q => q === k).length]).filter(q => q[1]);
export function hud(S) {
  const night = G.isNight(S), set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  set('clock', G.clock(S)); set('day', (night ? 'Nacht ' : 'Tag ') + S.day + (S.in && W.buildings[S.in.i].floors > 1 ? (S.in.f ? `, ${S.in.f}. Stock` : ', Erdgeschoss') : ''));
  $('sun').style.left = (S.t / G.CYCLE) * 100 + '%'; const eve = !night && S.t > G.EVENING || S.t > G.DAWNING;
  document.body.classList.toggle('dusk', !night && eve); $('sky').classList.toggle('night', night && !eve);
  const pic = '#i-' + (eve ? 'abend' : night ? 'mond' : 'sonne'); // Sonne, Abendrot oder Mond
  if ($('skypic').getAttribute('href') !== pic) {
    $('skypic').setAttribute('href', pic); $('sunpic').setAttribute('href', night ? '#i-mond' : '#i-sonne'); $('sky').setAttribute('aria-label', eve ? (night ? 'Morgendämmerung' : 'Abend') : night ? 'Nacht' : 'Tag');
    $('sky').classList.remove('pop'); void $('sky').getBoundingClientRect(); $('sky').classList.add('pop');
  }
  const hp = S.boat.hp / G.maxHull(S), fu = S.boat.fuel / 100;
  $('hp').style.width = hp * 100 + '%'; $('fuel').style.width = fu * 100 + '%';
  $('hpbox').classList.toggle('low', hp < 0.35); $('fuelbox').classList.toggle('low', fu < 0.2);
  const mine = S.in ? S.pack : S.cargo, room = S.in ? G.maxPack(S) : G.maxCargo(S), key = [!!S.in, mine.join(), room, S.pack.length].join('/');
  if ($('cargo').dataset.k !== key) {
    $('cargo').dataset.k = key;
    $('cargo').classList.toggle('full', mine.length >= room);
    $('cargo').innerHTML = (S.in ? icon('tasche') : '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-laderaum"/></svg>') + `<b>${mine.length}/${room}</b>` + sorted(mine).map(([k, n]) => `<span>${icon(k)}${n}</span>`).join('') + (!S.in && S.pack.length ? `<span class="plus">${icon('tasche')}${S.pack.length}</span>` : '');
    $('cargo').setAttribute('aria-label', `Inventar öffnen. ${S.in ? 'Rucksack' : 'Schiff'} ${mine.length} von ${room}`);
  }
  document.body.classList.toggle('inside', !!S.in);
  $('life').style.width = Math.max(0, S.life / G.maxLife(S)) * 100 + '%'; $('lifebox').classList.toggle('low', S.life / G.maxLife(S) < 0.35);
  let a = '';
  if (S.in) a = { up: 'Treppe hoch', down: 'Treppe runter', out: 'Rausgehen' }[G.way(S)] ?? (G.equipped(S).gun ? 'Schießen' : 'Zuschlagen'); else if (S.salv) a = 'Jetzt!'; else if (G.canSalvage(S)) a = 'Bergen'; else if (G.atDock(S)) a = G.load(S) ? 'Ausladen' : 'Anlegen';
  else if (G.nearDoor(S) >= 0) a = 'Reingehen'; else if (G.nearSpot(S) >= 0) a = 'Voll';
  $('act').hidden = !a; $('act').classList.toggle('hot', !!S.salv); set('actlabel', a);
  const hand = G.handGun(S), arm = $('arm');
  arm.hidden = !S.in && (!hand || !(night || S.bandits.length));
  if (!arm.hidden) {
    const pic = '#i-' + (S.in ? S.weapon : 'harpune'); if ($('armpic').getAttribute('href') !== pic) $('armpic').setAttribute('href', pic);
    arm.classList.toggle('blue', !!S.in && G.isBlue(S)); arm.setAttribute('aria-label', S.in ? `${NAME[S.weapon + (G.isBlue(S) ? '+' : '')]}, Waffe wechseln` : 'Harpune abfeuern');
    set('ammo', S.in && (S.arms.pistole || S.arms.gewehr) ? String(S.ammo) : '');
    const p = S.in ? 0 : G.reload(S); $('load').style.height = p * 100 + '%';
    arm.classList.toggle('ready', p >= 1); arm.classList.toggle('aim', !S.in && p >= 1 && G.inRange(S));
  }
  document.body.classList.toggle('sea', !S.in); $('flag').toggleAttribute('hidden', !G.pirates(S));
  set('hint', hint(S)); $('hint').hidden = !$('hint').textContent;
}

const speed = S => G.speedOf(S.boat);
function hint(S) {
  const night = G.isNight(S);
  if (S.in) {
    if (S.in.full) return 'Rucksack voll. Bring ihn aufs Schiff oder tippe oben auf die Leiste und wirf etwas weg.';
    const q = G.floorOf(S), P = G.planOf(S), n = G.infected(S);
    if (S.houses[S.in.i].clear) return 'Alles geholt. Sobald du draußen bist, stürzt das Haus ein.';
    if (S.life < 35) return 'Du bist schwer verletzt. Raus hier!';
    if (q.gate && P.boss && !q.boss) return S.in.z.some(z => z.kind === 'knaeuel' && z.awake) ? 'Das Knäuel! Leuchtet es rot auf, lauf zur Seite. Es wälzt sich nur geradeaus.' : 'Hinter dem Durchgang bewacht etwas Großes die blaue Beute.';
    if (q.fin && P.up) return 'Etage geschafft. Die Treppe führt nach oben.';
    const [gx, gy] = P.end?.gate[0] ?? [-9, -9];
    if (!q.gate && !G.threat(S, 130) && Math.hypot(gx * 36 + 18 - S.in.x, gy * 36 + 18 - S.in.y) < 85) return `Zugewachsen. Dahinter liegt der Endraum. Der Pilz stirbt, wenn hier alles gesäubert ist: noch ${n - (P.boss ? 1 : 0) === 1 ? 'ein Zombie' : n - (P.boss ? 1 : 0) + ' Zombies'}.`;
    if (S.stats.kills + S.stats.found < 1 || S.day === 1) {
      if (G.threat(S, 130)) return S.stats.kills < 2 ? `Tippe auf „${G.equipped(S).gun ? 'Schießen' : 'Zuschlagen'}“. Leuchtet ein Zombie rot auf, weich zurück!` : '';
      if (!S.in.search && !q.open.length) return 'Was glitzert, kannst du durchsuchen. Bleib einfach davor stehen.';
    }
    const what = P.up || P.boss ? 'die Etage' : 'das Haus', left = P.items.filter(b => b.box && !q.open.includes(b.id));
    if (q.gate && left.length && !left.some(b => b.big)) return left.length === 1 ? 'Noch ein Fundstück, dann ist ' + what + ' geschafft.' : `Noch ${left.length} Fundstücke, dann ist ${what} geschafft.`;
    return '';
  }
  if (S.bandits.some(q => q.mode === 'raid')) return S.day <= 3 ? 'Piraten am Hafen! Ramm sie oder schieß mit der Harpune.' : 'Piraten überfallen den Hafen!';
  if (S.bandits.length) return 'Sie fliehen mit der Beute. Versenk sie!';
  if (S.boat.fuel <= 0) return 'Tank leer. Du ruderst nur noch, zurück zum Hafen!';
  if (S.kraken && S.kraken.t < 1.6) return 'Etwas taucht auf. Weg aus dem Ring!';
  if (S.unl) return '';
  if (S.cargo.length >= G.maxCargo(S)) return S.up.laderaum ? 'Schiff voll. Bring alles ins Lager am Hafen.' : 'Schiff voll. Lade am Hafen aus, dort kannst du es auch vergrößern.';
  if (S.sea.length && S.day <= 2) return S.sea.some(q => q.mode === 'aim') ? 'Sie greift an! Harpune oder ausweichen!' : 'Eine Seeschlange. Halte sie im Scheinwerfer und schieß mit der Harpune.';
  const door = G.nearDoor(S), size = W.buildings[door]?.size;
  if (door >= 0 && G.cleaned(S, door)) return 'Dieses Haus hast du gesäubert. Drinnen liegt noch etwas.';
  if (size === 'gross' && speed(S) < 60) return 'Großes Haus mit drei Etagen. Ganz oben wartet etwas Starkes und blaue Beute.';
  if (S.day > 1) return '';
  if (S.salv) return S.t < 120 ? 'Tippe, wenn der Zeiger im hellen Feld ist' : '';
  if (night) return S.t < G.DAY + 9 ? 'Nachts jagt etwas im Wasser. Sicher bist du am Hafen, innerhalb der Bojen.' : '';
  if (S.t < 7 && !S.stats.found) return 'Daumen auflegen und ziehen, um zu fahren';
  if (S.t > G.EVENING) return 'Es wird dunkel. Zurück zum Hafen oder draußen bleiben?';
  if (G.nearDoor(S) >= 0 && !Object.keys(S.houses).length) return size === 'klein' ? 'Ein kleines Haus, gut für den Anfang. Drinnen ist trotzdem jemand.' : 'Ein Einstieg! Drinnen gibt es Vorräte, aber auch Zombies.';
  if (!S.stats.found) return G.nearSpot(S) >= 0 ? 'Hier liegt etwas. Tippe auf „Bergen“' : 'Such Kisten im Wasser oder ein Haus, aus dem Sporen wehen';
  if (S.t < 160 && !Object.keys(S.houses).length) return 'Such ein Haus, aus dem Sporen wehen';
  return '';
}

export function show(name) {
  for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== name;
  document.body.classList.toggle('menu', !!name);
}

const kit = S => [...Object.keys(G.ARMS).filter(k => S.arms[k]).map(k => k + (G.isBlue(S, k) ? '+' : '')).map(k => [k, NAME[k]]), ['munition', S.ammo + ' Schuss'], ['tasche', S.bags ? `${S.bags} von 3, +${S.bags * 2} Plätze im Rucksack` : 'keine Tasche']].map(([k, t]) => `<span>${icon(k)}${t}</span>`).join('');
let tab = 'boot';
export const setTab = t => { tab = t; };
export function dock(S, msg = '', added = null) {
  const night = G.isNight(S), dusk = S.t > G.EVENING, raid = S.bandits.length;
  $('dockmsg').textContent = msg || (raid ? 'Piraten greifen an!' : G.pirates(S) ? 'Piraten wurden gesichtet. Beschütze dein Lager!' : night ? 'Draußen kratzt es am Kai.' : dusk ? 'Die Sonne steht tief.' : 'Bring Material her und bau Boot und Hafen aus.');
  $('store').innerHTML = Object.keys(G.ITEMS).map(k => `<div>${icon(k)}<b>${S.store[k]}</b>${added?.[k] ? `<em>+${added[k]}</em>` : ''}<span>${G.ITEMS[k]}</span></div>`).join('');
  $('store').classList.toggle('fresh', !!added);
  const [levels, list, act, pre] = { boot: [S.up, G.UPGRADES, 'up', ''], hafen: [S.hafen, G.HARBOR_UPGRADES, 'hup', 'h-'], mann: [S.gear, G.GEAR, 'gup', 'g-'] }[tab];
  const ready = (all, lv) => Object.keys(all).filter(k => all[k].cost[lv[k]] && G.canPay(S, all[k].cost[lv[k]])).length;
  $('tabs').innerHTML = [['boot', 'Boot', ready(G.UPGRADES, S.up)], ['hafen', 'Hafen', ready(G.HARBOR_UPGRADES, S.hafen)], ['mann', 'Ausrüstung', ready(G.GEAR, S.gear)]].map(([k, n, r]) =>
    `<button data-do="tab" data-k="${k}" aria-pressed="${tab === k}">${n}${r ? `<i aria-label="${r} möglich">${r}</i>` : ''}</button>`).join('');
  $('ups').innerHTML = Object.entries(list).map(([k, u]) => {
    const l = levels[k], c = u.cost[l], pic = pre + k;
    return `<button class="up" data-do="${act}" data-k="${k}" ${!c || !G.canPay(S, c) ? 'disabled' : ''}>
      <svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-${pic}"/></svg>
      <span class="t"><b>${u.name}</b><small>${u.info(l)}</small></span>
      <span class="r"><span class="pips" aria-label="Stufe ${l} von 3">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>${c ? `<span>${costHtml(S, c)}</span>` : '<small>Voll ausgebaut</small>'}</span></button>`;
  }).join('');
  $('kit').hidden = tab !== 'mann';
  $('kit').innerHTML = kit(S);
  const row = (act, title, val, cost, ok) => `<button class="mini" data-do="${act}" ${ok ? '' : 'disabled'}><b>${title}</b><small>${val}</small><span>${costHtml(S, cost)}</span></button>`;
  $('care').innerHTML =
    row('repair', 'Flicken', `Rumpf ${Math.ceil(S.boat.hp)}/${G.maxHull(S)}`, { holz: 1 }, S.store.holz && S.boat.hp < G.maxHull(S)) +
    row('refuel', 'Tanken', `Tank ${Math.round(S.boat.fuel)} %`, { kanister: 1 }, S.store.kanister && S.boat.fuel <= 99);
  $('nightbox').hidden = !dusk;
  if (dusk) {
    $('nightinfo').textContent = S.gen > 0 ? `Das Hafenlicht brennt noch ${Math.round((S.gen / G.NIGHT) * 10)} Stunden.` : 'Innerhalb der Bojen bist du sicher. Mit Hafenlicht reicht die Schutzzone weiter.';
    $('nightacts').innerHTML =
      `<button class="mini" data-do="gen" ${S.store.kanister && S.gen < G.NIGHT ? '' : 'disabled'}><b>Licht befeuern</b><small>rund ${Math.round(G.genSec(S) / G.NIGHT * 10)} Stunden</small><span>${costHtml(S, { kanister: 1 })}</span></button>` +
      `<button class="mini" data-do="sleep" ${G.canWait(S) ? '' : 'disabled'}><b>Bis morgen warten</b><small>${G.canWait(S) ? 'sicher am Kai' : 'geht ab Mitternacht'}</small><span>kostet nichts</span></button>`;
  }
}

export function dawn(S) {
  $('dawnt').textContent = S.day === 1 ? 'Erste Nacht überlebt' : `Nacht ${S.day} überlebt`;
  const was = S.before, one = (k, n) => `<div><b>${S.stats[k] - was[k]}</b><span>${n}</span><small>gesamt ${S.stats[k]}</small></div>`;
  $('dawns').innerHTML = one('found', 'Teile') + one('kills', 'Zombies') + one('houses', 'Häuser') + one('monsters', 'Seemonster') + (S.stats.sunk ? one('sunk', 'Piraten') : '');
  $('newarms').hidden = !S.news.length;
  $('newarms').innerHTML = 'Neu dabei: ' + S.news.map(k => `<span>${icon(k)}${NAME[k]}</span>`).join('');
  $('warn').hidden = !G.pirates(S);
  const got = Object.entries(S.brought || {});
  $('brought').hidden = !got.length;
  $('brought').innerHTML = got.length ? 'Dein Trupp bringt ' + got.map(([k, n]) => `<span class="cost">${icon(k)}${n}<span class="sr"> ${G.ITEMS[k]}</span></span>`).join('') : '';
}
export function dead(S) {
  $('deadt').textContent = S.why === 'wand' ? 'An der Wand zerschellt' : S.why === 'bandit' ? 'Von Piraten versenkt' : S.why === 'haus' ? 'Du bist jetzt einer von ihnen' : 'In die Tiefe gezogen';
  $('deadp').textContent = `Du hast bis ${G.clock(S)} Uhr durchgehalten, ${G.isNight(S) ? 'Nacht' : 'Tag'} ${S.day}.`;
}

// Inventar: Rucksack und Schiff getrennt, jedes Teil lässt sich wegwerfen
let rows = {}; // leere Zeilen bleiben bis zum Schließen stehen, damit ein Doppeltipp nicht die nächste Sorte trifft
export function bag(S, fresh) {
  if (fresh) rows = { pack: sorted(S.pack), cargo: sorted(S.cargo) };
  const part = (from, name, list, room, note) => {
    const locked = from === 'cargo' && S.in;
    return `<div class="bag"><h3>${name}<b>${list.length}/${room}</b></h3>${note ? `<small>${note}</small>` : ''}` + (rows[from].map(([k]) => [k, list.filter(q => q === k).length]).map(([k, n]) =>
      `<div>${icon(k)}<span>${G.ITEMS[k]}</span><b>${n}</b>${locked ? '' : `<button ${n ? '' : 'disabled'} data-do="toss" data-from="${from}" data-k="${k}" aria-label="Ein Teil ${G.ITEMS[k]} wegwerfen">Wegwerfen</button>`}</div>`).join('') || '<p>Leer</p>') + '</div>';
  };
  $('bags').innerHTML = part('pack', 'Rucksack', S.pack, G.maxPack(S), S.in ? '' : 'Wandert von allein aufs Schiff, sobald dort Platz ist.') + part('cargo', 'Schiff', S.cargo, G.maxCargo(S), S.in ? 'Liegt draußen vor der Tür.' : '');
  $('bagkit').innerHTML = kit(S);
}

// Hauptmenü und Spielstände
const when = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const brief = S => `${G.isNight(S) ? 'Nacht' : 'Tag'} ${S.day}, ${G.clock(S)} Uhr`;
export function title(S, has, lv) {
  $('newsub').textContent = 'Schwierigkeit: ' + G.LEVELS[lv].name;
  $('cont').hidden = !has; $('contsub').textContent = has ? brief(S) : '';
  $('new').classList.toggle('main', !has);
}
export function slots(list, saving, S) {
  $('slotst').textContent = saving ? 'Spiel speichern' : 'Spiel laden';
  $('slotsp').textContent = saving ? 'Wähle einen Platz. ' + brief(S) + ' wird gesichert.' : 'Gespeicherte Spielstände auf diesem Gerät.';
  $('slotlist').replaceChildren(...list.map((q, i) => {
    const b = document.createElement('button'), t = document.createElement('b'), d = document.createElement('small');
    b.dataset.do = saving ? 'saveto' : 'loadfrom'; b.dataset.k = i + 1; b.disabled = !saving && !q; b.className = 'slot';
    t.textContent = q ? brief(q.S) : 'Leerer Platz'; d.textContent = q ? 'Gespeichert am ' + when(q.at) : `Platz ${i + 1}`;
    b.append(t, d); return b;
  }));
}

// Große Meldungen quer über das Bild, eine nach der anderen
const queue = []; let busy = 0;
export function alarm(title, text, pic = 'pirat', kind = '') {
  if (queue.at(-1)?.title === title) return;
  queue.push({ title, text, pic, kind }); if (!busy) next();
}
function next() {
  const q = queue.shift(), box = $('alarm'); clearTimeout(busy); busy = 0; box.hidden = true;
  if (!q) return;
  $('alarmt').textContent = q.title; $('alarmp').textContent = q.text; $('alarmi').setAttribute('href', '#i-' + q.pic);
  void box.offsetWidth; box.className = q.kind; box.hidden = false;
  busy = setTimeout(next, 5000);
}
export function quiet() { queue.length = 0; next(); } // neuer Spielstand: alte Meldungen weg

// Optionen
export function muted(m) {
  const b = document.querySelector('[data-do=mute]');
  b.setAttribute('aria-pressed', m); b.textContent = m ? 'Ton einschalten' : 'Ton ausschalten'; $('options').classList.toggle('muted', m);
}
export function options(opt, S) {
  for (const k of ['musik', 'klang']) { const r = $('v-' + k); r.value = opt[k]; r.style.setProperty('--v', opt[k] + '%'); $('n-' + k).textContent = opt[k] + ' %'; }
  $('levels').innerHTML = Object.entries(G.LEVELS).map(([k, l]) => `<button data-do="level" data-k="${k}" aria-pressed="${S.level === k}">${l.name}</button>`).join('');
  $('levelinfo').textContent = G.level(S).info + ' Gilt ab den nächsten Gegnern.';
}
