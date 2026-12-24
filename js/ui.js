// Anzeigen, Tasten und Menüs
import * as G from './game.js';
import * as W from './world.js';
import { tr, lang } from './lang.js';
import { NAME } from './names.js';
export { NAME };
import { drawBoat } from './boat-art.js';
import { SHAPE } from './ship.js';
import { canvas } from './paint.js';
const $ = id => document.getElementById(id);
// 'axt+3' ist eine lila Axt: hinter dem Plus steht die Farbstufe, ältere Stände kennen nur 'axt+' für Blau
const split = k => { const [a, t] = k.split('+'); return [a, t === undefined ? 0 : +t || 2]; };
const label = k => { const [a, t] = split(k); return tr(NAME[a]) + (t ? ` <em class="t${t}">${tr(G.TIERS[t].name)}</em>` : ''); };
const mine = (S, k) => k + (G.tierOf(S, k) ? '+' + G.tierOf(S, k) : '');
const icon = k => { const [a, t] = split(k); return `<svg class="ic${t ? ' tier t' + t : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${a}"/></svg>`; };
const costHtml = (S, c) => Object.entries(c).map(([k, n]) => `<span class="cost ${S.store[k] < n ? 'no' : ''}">${icon(k)}${n}<span class="sr"> ${tr(G.ITEMS[k])}</span></span>`).join('');

const sorted = l => Object.keys(G.ITEMS).map(k => [k, l.filter(q => q === k).length]).filter(q => q[1]);
export function hud(S) {
  const night = G.isNight(S), set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  set('clock', G.clock(S)); set('day', (night ? tr('Nacht ') : tr('Tag ')) + S.day + (S.in && W.buildings[S.in.i].floors > 1 ? (S.in.f ? tr`, ${S.in.f}. Stock` : tr(', Erdgeschoss')) : ''));
  $('sun').style.left = (S.t / G.CYCLE) * 100 + '%'; const eve = !night && S.t > G.EVENING || S.t > G.DAWNING;
  document.body.classList.toggle('dusk', !night && eve); $('sky').classList.toggle('night', night && !eve);
  const pic = '#i-' + (eve ? 'abend' : night ? 'mond' : 'sonne'); // Sonne, Abendrot oder Mond
  if ($('skypic').getAttribute('href') !== pic || $('sky').lang !== lang) { $('sky').lang = lang;
    $('skypic').setAttribute('href', pic); $('sunpic').setAttribute('href', night ? '#i-mond' : '#i-sonne'); $('sky').setAttribute('aria-label', eve ? (night ? tr('Morgendämmerung') : tr('Abend')) : night ? tr('Nacht') : tr('Tag'));
    $('sky').classList.remove('pop'); void $('sky').getBoundingClientRect(); $('sky').classList.add('pop');
  }
  const hp = S.boat.hp / G.maxHull(S), fu = S.boat.fuel / 100;
  $('hp').style.width = hp * 100 + '%'; $('fuel').style.width = fu * 100 + '%';
  $('hpbox').classList.toggle('low', hp < 0.35); $('fuelbox').classList.toggle('low', fu < 0.2);
  const mine = S.in ? S.pack : S.cargo, room = S.in ? G.maxPack(S) : G.maxCargo(S), key = [!!S.in, mine.join(), room, lang, S.pack.length, S.in ? '' : S.guns.some(n => n) && S.ammo].join('/');
  if ($('cargo').dataset.k !== key) {
    $('cargo').dataset.k = key;
    $('cargo').classList.toggle('full', mine.length >= room);
    $('cargo').innerHTML = (S.in ? icon('tasche') : '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-laderaum"/></svg>') + `<b>${mine.length}/${room}</b>` + sorted(mine).map(([k, n]) => `<span>${icon(k)}${n}</span>`).join('') + (!S.in && S.pack.length ? `<span class="plus">${icon('tasche')}${S.pack.length}</span>` : '') + (!S.in && S.guns.some(n => n) ? `<span class="plus${S.ammo <= G.SPARE ? ' leer' : ''}">${icon('munition')}${S.ammo}</span>` : '');
    $('cargo').setAttribute('aria-label', tr`Inventar öffnen. ${S.in ? tr('Rucksack') : tr('Schiff')} ${mine.length} von ${room}`);
  }
  document.body.classList.toggle('inside', !!S.in);
  $('life').style.width = Math.max(0, S.life / G.maxLife(S)) * 100 + '%'; $('lifebox').classList.toggle('low', S.life / G.maxLife(S) < 0.35);
  let a = '';
  if (S.in) a = { up: tr('Treppe hoch'), down: tr('Treppe runter'), out: tr('Rausgehen') }[G.way(S)] ?? (G.equipped(S).gun ? tr('Schießen') : tr('Zuschlagen')); else if (S.salv) a = tr('Jetzt!'); else if (G.canSalvage(S)) a = tr('Bergen'); else if (G.atDock(S)) a = G.load(S) ? tr('Ausladen') : tr('Anlegen');
  else if (G.nearDoor(S) >= 0) a = tr('Reingehen'); else if (G.nearSpot(S) >= 0) a = tr('Voll');
  $('act').hidden = !a; $('act').classList.toggle('hot', !!S.salv); set('actlabel', a);
  const hand = G.handGun(S), arm = $('arm');
  arm.hidden = !S.in && (!hand || !(night || S.bandits.length));
  if (!arm.hidden) {
    const pic = '#i-' + (S.in ? S.weapon : 'harpune'); if ($('armpic').getAttribute('href') !== pic) $('armpic').setAttribute('href', pic);
    const tier = S.in ? G.tierOf(S) : 0; arm.dataset.tier = tier; arm.setAttribute('aria-label', S.in ? tr`${tr(NAME[S.weapon])}, ${tr(G.TIERS[tier].name)}, Waffe wechseln` : tr('Harpune abfeuern'));
    set('ammo', S.in && (S.arms.pistole || S.arms.gewehr) ? String(S.ammo) : '');
    const p = S.in ? 0 : G.reload(S); $('load').style.height = p * 100 + '%';
    arm.classList.toggle('ready', p >= 1); arm.classList.toggle('aim', !S.in && p >= 1 && G.inRange(S));
  }
  document.body.classList.toggle('sea', !S.in); $('flag').toggleAttribute('hidden', !G.pirates(S));
  set('hint', hint(S)); const nr = G.STEPS.indexOf(S.story.step); $('hint').dataset.n = S.tut && !S.tut.off && nr < 7 && !S.salv ? tr`Schritt ${nr + 1} von 7` : ''; $('hint').hidden = !$('hint').textContent;
}

const speed = S => G.speedOf(S.boat);
function hint(S) {
  const night = G.isNight(S);
  if (S.in) {
    if (S.in.full) return tr('Rucksack voll. Bring ihn aufs Schiff oder tippe oben auf die Leiste und wirf etwas weg.');
    const q = G.floorOf(S), P = G.planOf(S), n = G.infected(S);
    if (S.houses[S.in.i].clear) return tr('Alles geholt. Sobald du draußen bist, stürzt das Haus ein.');
    if (S.life < 35) return tr('Du bist schwer verletzt. Raus hier!');
    if (q.gate && P.boss && !q.boss) return S.in.z.some(z => z.kind === 'knaeuel' && z.awake) ? tr('Das Knäuel! Leuchtet es rot auf, lauf zur Seite. Es wälzt sich nur geradeaus.') : tr('Hinter dem Durchgang bewacht etwas Großes die blaue Beute.');
    if (q.fin && P.up) return tr('Etage geschafft. Die Treppe führt nach oben.');
    const [gx, gy] = P.end?.gate[0] ?? [-9, -9];
    if (!q.gate && !G.threat(S, 130) && Math.hypot(gx * 36 + 18 - S.in.x, gy * 36 + 18 - S.in.y) < 85) return tr`Zugewachsen. Dahinter liegt der Endraum. Der Pilz stirbt, wenn hier alles gesäubert ist: noch ${n - (P.boss ? 1 : 0) === 1 ? tr('ein Zombie') : n - (P.boss ? 1 : 0) + tr(' Zombies')}.`;
    if (S.stats.kills + S.stats.found < 1 || S.day === 1) {
      if (G.threat(S, 130)) return S.stats.kills < 2 ? tr`Tippe auf „${G.equipped(S).gun ? tr('Schießen') : tr('Zuschlagen')}“. Leuchtet ein Zombie rot auf, weich zurück!` : '';
      if (!S.in.search && !q.open.length) return tr('Was glitzert, kannst du durchsuchen. Bleib einfach davor stehen.');
    }
    if (S.story.step === 'heim') return tr('Das reicht fürs Funkgerät. Zurück aufs Boot und zum Hafen!');
    const what = P.up || P.boss ? tr('die Etage') : tr('das Haus'), left = P.items.filter(b => b.box && !q.open.includes(b.id));
    if (q.gate && left.length && !left.some(b => b.big)) return left.length === 1 ? tr('Noch ein Fundstück, dann ist ') + what + tr(' geschafft.') : tr`Noch ${left.length} Fundstücke, dann ist ${what} geschafft.`;
    return S.story.step === 'technik' ? tr`Technik fürs Funkgerät: ${G.parts(S)} von ${G.NEED}` : '';
  }
  if (S.bandits.some(q => q.mode === 'raid')) return S.day <= 3 ? tr('Piraten am Hafen! Ramm sie oder schieß mit der Harpune.') : tr('Piraten überfallen den Hafen!');
  if (S.bandits.length) return tr('Sie fliehen mit der Beute. Versenk sie!');
  if (S.boat.fuel <= 0) return tr('Tank leer. Du ruderst nur noch, zurück zum Hafen!');
  if (S.kraken && S.kraken.t < 1.6) return tr('Etwas taucht auf. Weg aus dem Ring!');
  if (S.unl) return '';
  if (S.cargo.length >= G.maxCargo(S)) return S.up.laderaum ? tr('Schiff voll. Bring alles ins Lager am Hafen.') : tr('Schiff voll. Lade am Hafen aus, dort kannst du es auch vergrößern.');
  if (S.guns.some(n => n) && S.ammo <= G.SPARE && (S.sea.length || S.bandits.length)) return tr('Die Geschütze schweigen, zu wenig Munition. Eine Munitionsfabrik liefert jeden Morgen neue.');
  if (S.slime > 0) return tr('Schleim klebt am Rumpf, du bist langsam.');
  if (S.sea.some(q => q.kind === 'spucker' && q.mode === 'aim')) return tr('Sie würgt etwas hoch. Fahr quer zu ihr weg!');
  if (S.sea.length && S.day <= 2) return S.sea.some(q => q.mode === 'aim') ? tr('Sie greift an! Harpune oder ausweichen!') : tr('Eine tote Seeschlange. Halte sie im Scheinwerfer und schieß mit der Harpune.');
  const door = G.nearDoor(S), size = W.buildings[door]?.size;
  const home = S.story.step === 'heim'; // dann zählt nur noch der Weg zum Hafen
  if (!home && door >= 0 && G.cleaned(S, door)) return tr('Dieses Haus hast du gesäubert. Drinnen liegt noch etwas.');
  if (!home && size === 'gross' && speed(S) < 60) return tr('Großes Haus mit drei Etagen. Ganz oben wartet etwas Starkes und seltene Beute.');
  if (S.salv && S.day === 1) return S.t < 120 ? tr('Tippe, wenn der Zeiger im hellen Feld ist') : '';
  if (S.salv) return ''; if (night && S.day === 1 && S.t < G.DAY + 9) return  tr('Nachts jagt etwas im Wasser. Sicher bist du am Hafen, innerhalb der Bojen.');
  if (night) return '';
  if (S.day === 1 && S.t > G.EVENING && S.t < G.EVENING + 15 && ['bergen', 'haus', 'technik'].includes(S.story.step)) return tr('Es wird dunkel. Zurück zum Hafen oder draußen bleiben?');
  const step = guide(S); if (step) return step;
  if (S.day > 1) return '';
  if (S.t > G.EVENING) return tr('Es wird dunkel. Zurück zum Hafen oder draußen bleiben?');
  if (G.nearDoor(S) >= 0 && !Object.keys(S.houses).length) return size === 'klein' ? tr('Ein kleines Haus, gut für den Anfang. Drinnen ist trotzdem jemand.') : tr('Ein Einstieg! Drinnen gibt es Vorräte, aber auch Zombies.');
  if (!S.stats.found) return G.nearSpot(S) >= 0 ? tr('Hier liegt etwas. Tippe auf „Bergen“') : tr('Such Kisten im Wasser oder ein Haus, aus dem Sporen wehen');
  if (S.t < 160 && !Object.keys(S.houses).length) return tr('Such ein Haus, aus dem Sporen wehen');
  return '';
}

// Der laufende Auftrag in einem Satz, auch für Hafen und Pause
export function quest(S) {
  const n = Math.min(G.NEED, G.parts(S));
  return { funk: tr('Du hast genug Technik. Repariere das Funkgerät am Kai.'), heim: tr('Du hast genug Technik. Bring sie zum Hafen.'), warten: tr('Kanal 16 rauscht. Um acht Uhr abends hörst du wieder hin.'), fertig: tr('Rette Mila. Finde heraus, von wo sie sendet. Die Spur führt bald zur ersten Insel.') }[S.story.step] ?? tr`Das Funkgerät ist durchgebrannt. Hol ${G.NEED} Technik aus den Häusern, ${n} hast du schon.`;
}
// Missionsziele: jeder Schritt zum Abhaken. Fertig ist er, sobald der Auftrag an ihm vorbei ist
const AIMS = [['bergen', 'Losfahren und Vorräte bergen'], ['technik', 'Technik in Häusern finden'], ['heim', 'Technik zum Hafen bringen'], ['funk', 'Das Funkgerät am Kai reparieren'], ['warten', 'Um acht Uhr abends Kanal 16 hören']];
const aims = S => { const at = G.STEPS.indexOf(S.story.step); return AIMS.map(([k, text]) => ({ text: tr(text) + (k === 'technik' ? tr` (${at > 3 ? G.NEED : Math.min(G.NEED, G.parts(S))} von ${G.NEED})` : ''), done: at > G.STEPS.indexOf(k) })); };
export const nextGoal = S => aims(S).find(q => !q.done)?.text ?? tr('Finde heraus, von wo Mila sendet');
export function goals(S) {
  const l = aims(S), now = l.findIndex(q => !q.done), done = now < 0;
  const list = done ? '' : `<ol>${l.map((q, i) => `<li class="${q.done ? 'done' : i === now ? 'now' : ''}">${q.text}<span class="sr">${q.done ? tr(', erledigt') : i === now ? tr(', als Nächstes') : ''}</span></li>`).join('')}</ol>`;
  $('ziel').innerHTML = `<div class="big"><small>${tr('Dein Ziel')}</small><b>${tr('Bring Mila nach Hause')}</b></div>`
    + (done ? `<h3>${tr('Neue Spur')}</h3><ol><li class="now">${tr('Finde heraus, von wo Mila sendet')}</li></ol><small>${tr('Die Spur führt bald zur ersten Insel. Bau bis dahin deinen Hafen aus.')}</small>` : '')
    + `<h3>${tr('Wieder auf Sendung')}${done ? `<em>${tr('geschafft')}</em>` : ''}</h3>${list}`;
}
function guide(S) { // Tutorial: immer nur der nächste Schritt
  const k = S.story.step, n = G.parts(S), door = G.nearDoor(S) >= 0;
  if (k === 'fahren') return matchMedia('(pointer:fine)').matches ? tr('Fahr mit WASD, den Pfeiltasten oder gedrückter Maus los.') : tr('Leg den Daumen irgendwo auf und zieh, um zu fahren.');
  if (k === 'bergen') return G.nearSpot(S) >= 0 ? tr('Hier liegt etwas. Halte an und tippe auf „Bergen“.') : tr('Vorräte treiben im Wasser. Folge dem weißen Pfeil.');
  if (k === 'haus') return door ? tr('Tippe auf „Reingehen“. Und mach dich bereit, drinnen ist jemand.') : tr('Technik fürs Funkgerät gibt es in Häusern. Folge dem weißen Pfeil.');
  if (k === 'technik') return tr`Technik ${n} von ${G.NEED}. ` + (door ? tr('Tippe auf „Reingehen“.') : tr('Der weiße Pfeil zeigt zum nächsten Haus.'));
  if (k === 'heim') return tr('Das reicht fürs Funkgerät. Zurück zum Hafen!');
  if (k === 'funk') return G.atDock(S) ? tr('Tippe auf „Anlegen“ und repariere das Funkgerät.') : tr('Zurück zum Hafen, das Funkgerät reparieren!');
  if (k === 'warten' && S.day === 1 && !S.hafen.kran && S.t - S.story.t >= 12) { // bis zum Abend: Material für den Kran
    if (S.t > G.EVENING - 25) return G.atDock(S) ? '' : tr('Bald ist es acht. Fahr zurück zum Hafen und hör auf Kanal 16.');
    const c = G.offer(S, 'hup', 'kran').cost, has = k => S.store[k] + S.cargo.filter(q => q === k).length, l = Object.entries(c).filter(([k, n]) => has(k) < n);
    return l.length ? tr('Sammle für den Kran: ') + l.map(([k, n]) => tr`${tr(G.ITEMS[k])} ${has(k)} von ${n}`).join(', ') : G.atDock(S) ? tr('Lege an und bau unter „Hafen“ den Kran.') : tr('Das reicht für den Kran. Zurück zum Hafen!');
  }
  return k === 'warten' && S.story.on === S.day && S.t - S.story.t < 12 ? tr('Das Funkgerät läuft. Um acht Uhr abends hörst du wieder hin.') : '';
}
// Funkspruch: die Sätze kommen nacheinander aus dem Rauschen
const CALL = ['„Hallo? Ist da jemand?“', '„Hier ist Mila. Hörst du mich?“', '„Hier ist das Licht noch an.“'];
let calls = [];
export function radio(all) {
  calls.forEach(clearTimeout); calls = []; const done = () => { $('funkend').hidden = false; $('funkbtn').hidden = false; };
  $('funktext').innerHTML = CALL.map(q => `<p>${tr(q)}</p>`).join(''); const l = [...$('funktext').children]; $('funkend').hidden = $('funkbtn').hidden = !all;
  if (all) { l.forEach(p => p.classList.add('in')); done(); return; }
  l.forEach((p, i) => calls.push(setTimeout(() => p.classList.add('in'), 1500 + i * 2300))); calls.push(setTimeout(done, 1500 + CALL.length * 2300));
}
export function show(name) {
  for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== name;
  document.body.classList.toggle('menu', !!name);
}

const hits = (S, k, t) => Math.round(G.ARMS[k].dmg * G.TIERS[t].dmg * (G.ARMS[k]?.gun ? G.PUNCH[S.hafen.presse] : 1));
const harm = (S, k, t) => tr`Schaden ${hits(S, k, t)}${k === 'gewehr' ? tr(', Dauerfeuer') : ''}`;
// Waffen am Mann, drei Plätze. do: was die Taste daneben macht, leer heißt keine Taste
function armory(S, act, text) {
  const l = G.carried(S), rows = l.map(k => `<div>${icon(mine(S, k))}<span>${label(mine(S, k))}<small>${harm(S, k, G.tierOf(S, k))}</small></span><b></b>${act ? `<button data-do="${act}" data-k="${k}" aria-label="${tr`${tr(NAME[k])} ablegen`}">${text}</button>` : ''}</div>`);
  while (rows.length < G.MAX_ARMS) rows.push(`<div class="free"><i></i><span>${tr('Platz frei')}</span></div>`);
  return `<div class="bag arms"><h3>${tr('Waffen')}<b>${l.length}/${G.MAX_ARMS}</b></h3>${rows.join('')}</div>`;
}
const extras = S => '<div class="kit">' + [['munition', S.ammo + tr(' Schuss')], ['tasche', S.bags ? tr`${S.bags} von 3, +${S.bags * 2} Plätze im Rucksack` : tr('keine Tasche')]].map(([k, t]) => `<span>${icon(k)}${t}</span>`).join('') + '</div>';
function locker(S) {
  const full = G.carried(S).length >= G.MAX_ARMS;
  return `<div class="bag arms"><h3>${tr('Waffenschrank')}<b>${S.rack.length || ''}</b></h3>` + (S.rack.map((q, i) => { const no = full && !S.arms[q.k]; return `<div>${icon(q.k + (q.tier ? '+' + q.tier : ''))}<span>${label(q.k + (q.tier ? '+' + q.tier : ''))}<small>${no ? tr('Leg zuerst eine Waffe ab') : harm(S, q.k, q.tier)}</small></span><b></b><button data-do="fetch" data-k="${i}" ${no ? 'disabled' : ''}>${tr('Mitnehmen')}</button></div>`; }).join('') || `<p>${tr('Leer. Was du hier ablegst, bleibt sicher liegen.')}</p>`) + '</div>';
}
// Plattform: Pontons auf dem Wasser und Stockwerke in die Höhe
const places = S => { const n = G.room(S); return tr`${n === 1 ? tr('Ein Bauplatz') : n > 0 ? n + tr(' Bauplätze') : tr('Kein Bauplatz')} frei, ${G.taken(S)} von ${G.sites(S).length} belegt`; };
function platform(S) {
  if (!S.hafen.werkstatt) return `<h3 class="sec">${tr('Plattform')}<small>${tr('Mit einer Werkstatt kannst du aufs Wasser und in die Höhe bauen')}</small></h3>`;
  const row = (act, k, pic, name, info, cost, ok, tag = '') => `<button class="up" data-do="${act}" data-k="${k}" ${ok ? '' : 'disabled'}><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-h-${pic}"/></svg><span class="t"><b>${name}</b><small>${info}</small></span><span class="r">${tag ? `<small>${tag}</small>` : ''}${cost ? `<span>${costHtml(S, cost)}</span>` : ''}</span></button>`;
  const cost = G.raftCost(S), pay = cost && G.canPay(S, cost), rows = G.rafts(S).filter(q => q.state !== 'gebaut' && q.state !== 'zu').map(q =>
    q.state === 'frei' ? row('raft', q.k, 'ponton', tr(q.name), tr('Ein Bauplatz mehr'), cost, pay)
      : q.state === 'ruine' ? row('ruin', q.k, 'ponton', tr(q.name), S.hafen.kran > 1 ? tr('Der Kran räumt die Ruine weg') : tr('Dort liegt eine Ruine. Ein Kran der Stufe 2 räumt sie weg'), G.CLEAR, S.hafen.kran > 1 && G.canPay(S, G.CLEAR))
        : row('raft', q.k, 'ponton', tr(q.name), tr('Dort steht noch ein Haus. Räum es leer, vielleicht versinkt es'), null, false));
  const s = S.hafen.stock, up = G.STORY[s]; if (up) rows.push(row('story', '', 'stock', s ? tr('Zweites Stockwerk') : tr('Stockwerk'), tr('Baut in die Höhe, ein Bauplatz mehr'), up, G.canPay(S, up)));
  return `<h3 class="sec">${tr('Plattform')}<small>${tr('Mehr Platz zum Bauen')}</small></h3>${rows.join('') || `<small>${tr('Größer geht es nicht.')}</small>`}`;
}
// Werft: dein Boot, wie es jetzt aussieht, und klein daneben die nächste Stufe
function yard(S) {
  const cv = $('boatpic'), w = 340, h = 128, l = S.up.laderaum, next = l < 3, g = cv.getContext('2d'); cv.width = w * 3; cv.height = h * 3; g.scale(3, 3);
  g.fillStyle = '#17343b'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e424a'; for (let k = 0; k < 9; k++) g.fillRect((k * 83) % w, 9 + k * 14, 46, 2);
  const put = (x, z, up, o) => { g.save(); g.translate(x - (SHAPE[up.laderaum].e + SHAPE[up.laderaum].n) / 2 * z + 6, h / 2); g.scale(z, z); drawBoat(g, up, o); g.restore(); };
  put(next ? 112 : w / 2, 2.35, S.up, { guns: S.guns });
  if (next) { // die nächste Stufe als dunkler Umriss
    const s = canvas(w * 3, h * 3), q = s.getContext('2d'), up = { ...S.up, laderaum: l + 1 }; q.scale(3, 3); q.translate(278 - (SHAPE[l + 1].e + SHAPE[l + 1].n) / 2 * 1.3 + 4, h / 2); q.scale(1.3, 1.3); drawBoat(q, up, { guns: S.guns });
    g.globalAlpha = 0.62; g.drawImage(s, 0, 0, w, h); g.globalAlpha = 1; g.fillStyle = '#e3bd55'; g.beginPath(); g.moveTo(218, h / 2 - 8); g.lineTo(228, h / 2); g.lineTo(218, h / 2 + 8); g.fill();
  }
  $('boatname').innerHTML = `<b>${tr(G.BOATS[l])}</b><small>${next ? tr('Als Nächstes: ') + tr(G.BOATS[l + 1]) : tr('Höchste Stufe')}</small>`;
}
// Geschützplätze: leer oder mit Turm
function mounts(S) {
  const l = G.slots(S), head = `<h3 class="sec">${tr('Geschützplätze')}<small>${l.length ? tr`${S.ammo} Schuss an Bord` : tr('Gibt es ab dem Kutter')}</small></h3>`;
  return head + l.map(q => {
    const { cost, why } = G.gunOffer(S, q.i), t = G.TURRETS[q.lv], n = G.TURRETS[q.lv + 1], p = G.PUNCH[S.hafen.presse], hit = t => Math.round(t.dmg * p);
    return `<button class="up${q.lv ? '' : ' empty'}" data-do="gun" data-k="${q.i}" ${!cost || why || !G.canPay(S, cost) ? 'disabled' : ''}><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-${q.lv ? 'turm' + q.lv : 'platz'}"/></svg><span class="t"><b>${tr(q.name)}</b><small>${t ? (n ? tr`Geschützturm, Schaden ${hit(t)} → ${hit(n)}` : tr`Geschützturm, Schaden ${hit(t)}`) : tr('Leer. Hier passt ein Geschützturm hin')}</small>${why ? `<small class="why">${why}</small>` : ''}</span><span class="r"><span class="pips" aria-label="${tr`Stufe ${q.lv} von 3`}">${[0, 1, 2].map(i => `<i class="${i < q.lv ? 'on' : ''}"></i>`).join('')}</span>${cost ? `<span>${costHtml(S, cost)}</span>` : `<small>${tr('Voll ausgebaut')}</small>`}</span></button>`;
  }).join('') + `<h3 class="sec">${tr('Ausbauten')}</h3>`;
}
let tab = 'boot';
export const setTab = t => { tab = t; };
export function dock(S, msg = '', added = null) {
  const night = G.isNight(S), dusk = S.t > G.EVENING, raid = S.bandits.length;
  $('dockmsg').textContent = msg || (raid ? tr('Piraten greifen an!') : !G.radioOn(S) ? tr('Hier ist dein Lager. Das Funkgerät geht vor.') : !S.hafen.kran ? tr('Bau zuerst einen Kran, dann kannst du dein Boot reparieren.') : !S.hafen.werkstatt ? tr('Mit einer Werkstatt wird der Ausbau billiger.') : G.pirates(S) ? tr('Piraten wurden gesichtet. Beschütze dein Lager!') : night ? tr('Draußen kratzt es am Kai.') : dusk ? tr('Die Sonne steht tief.') : tr('Bring Material her und bau Boot und Hafen aus.'));
  const open = !G.radioOn(S); $('quest').hidden = S.story.step === 'fertig';
  $('quest').innerHTML = `<h3>${tr('Auftrag: Wieder auf Sendung')}</h3><p>${quest(S)}</p>` + (open ? `<button data-do="radio" ${S.store.technik >= G.NEED ? 'class="main"' : 'disabled'}>${tr('Funkgerät reparieren ')}<span>${costHtml(S, { technik: G.NEED })}</span></button>` : '');
  $('store').innerHTML = Object.keys(G.ITEMS).map(k => `<div>${icon(k)}<b>${S.store[k]}</b>${added?.[k] ? `<em>+${added[k]}</em>` : ''}<span>${tr(G.ITEMS[k])}</span></div>`).join('');
  $('store').classList.toggle('fresh', !!added);
  const shop = S.hafen.werkstatt, [levels, list, act, pre] = { boot: [S.up, G.UPGRADES, 'up', ''], hafen: [S.hafen, G.HARBOR_UPGRADES, 'hup', 'h-'], mann: [S.gear, G.GEAR, 'gup', 'g-'] }[tab];
  const can = (tab, k) => { const o = G.offer(S, tab, k); return o.cost && !o.why && G.canPay(S, o.cost); }, ready = (all, tab) => Object.keys(all).filter(k => can(tab, k)).length;
  $('tabs').innerHTML = [['boot', tr('Boot'), ready(G.UPGRADES, 'up') + G.slots(S).filter(q => { const o = G.gunOffer(S, q.i); return o.cost && !o.why && G.canPay(S, o.cost); }).length], ['hafen', tr('Hafen'), ready(G.HARBOR_UPGRADES, 'hup')], ['mann', tr('Ausrüstung'), ready(G.GEAR, 'gup')]].map(([k, n, r]) =>
    `<button data-do="tab" data-k="${k}" aria-pressed="${tab === k}">${n}${r ? `<i aria-label="${tr`${r} möglich`}">${r}</i>` : ''}</button>`).join('');
  const note = tab === 'hafen' ? '' : [tr('Nur die Grundausstattung, und die ist teuer. Mit einer Werkstatt wird alles billiger, und du bekommst mehr Auswahl.'), tr('Die Werkstatt baut bis Stufe 2.'), tr('Die Werkstatt baut alles, 15 % billiger.'), tr('Die Werkstatt baut alles zum besten Preis.')][shop];
  $('shop').hidden = !note; $('shop').textContent = note;
  $('werft').hidden = tab !== 'boot'; if (tab === 'boot') yard(S);
  $('ups').innerHTML = (tab === 'hafen' ? `<h3 class="sec">${tr('Gebäude')}<small>${places(S)}</small></h3>` : '') + Object.entries(list).map(([k, u]) => {
    const l = levels[k], { cost: c, why } = G.offer(S, act, k), pic = pre + k;
    return `<button class="up" data-do="${act}" data-k="${k}" ${!c || why || !G.canPay(S, c) ? 'disabled' : ''}>
      <svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-${pic}"/></svg>
      <span class="t"><b>${k === 'laderaum' ? (l < 3 ? tr('Umbau zum ') : '') + tr(G.BOATS[Math.min(3, l + 1)]) : tr(u.name)}</b><small>${u.info(l)}</small>${why ? `<small class="why">${why}</small>` : ''}</span>
      <span class="r"><span class="pips" aria-label="${tr`Stufe ${l} von 3`}">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>${c ? `<span>${costHtml(S, c)}</span>` : `<small>${tr('Voll ausgebaut')}</small>`}</span></button>`;
  }).join('').replace('</button>', '</button>' + (tab === 'boot' ? mounts(S) : '')) + (tab === 'hafen' ? platform(S) : '');
  $('kit').hidden = tab !== 'mann';
  $('kit').innerHTML = armory(S, 'stash', tr('Ablegen')) + locker(S) + extras(S);
  const row = (act, title, val, cost, ok) => `<button class="mini" data-do="${act}" ${ok ? '' : 'disabled'}><b>${title}</b><small>${val}</small><span>${costHtml(S, cost)}</span></button>`;
  $('care').innerHTML =
    row('repair', tr('Reparieren'), S.hafen.kran ? tr`Rumpf ${Math.ceil(S.boat.hp)}/${G.maxHull(S)}` : tr`Rumpf ${Math.ceil(S.boat.hp)}/${G.maxHull(S)}. Braucht einen Kran`, { holz: 1 }, S.hafen.kran && S.store.holz && S.boat.hp < G.maxHull(S)) +
    row('refuel', tr('Tanken'), tr`Tank ${Math.round(S.boat.fuel)} %`, { kanister: 1 }, S.store.kanister && S.boat.fuel <= 99);
  $('nightbox').hidden = !dusk;
  if (dusk) {
    $('nightinfo').textContent = S.gen > 0 ? tr`Das Hafenlicht brennt noch ${Math.round((S.gen / G.NIGHT) * 10)} Stunden.` : tr('Innerhalb der Bojen bist du sicher. Mit Hafenlicht reicht die Schutzzone weiter.');
    $('nightacts').innerHTML =
      `<button class="mini" data-do="gen" ${S.store.kanister && S.gen < G.NIGHT ? '' : 'disabled'}><b>${tr('Licht befeuern')}</b><small>${tr('rund ')}${Math.round(G.genSec(S) / G.NIGHT * 10)}${tr(' Stunden')}</small><span>${costHtml(S, { kanister: 1 })}</span></button>` +
      `<button class="mini" data-do="sleep" ${G.canWait(S) ? '' : 'disabled'}><b>${tr('Bis morgen warten')}</b><small>${G.canWait(S) ? tr('sicher am Kai') : tr('geht ab Mitternacht')}</small><span>${tr('kostet nichts')}</span></button>`;
  }
}

export function dawn(S) {
  $('dawnt').textContent = S.day === 1 ? tr('Erste Nacht überlebt') : tr`Nacht ${S.day} überlebt`;
  const was = S.before, one = (k, n) => `<div><b>${S.stats[k] - was[k]}</b><span>${n}</span><small>${tr('gesamt ')}${S.stats[k]}</small></div>`;
  $('dawns').innerHTML = one('found', tr('Teile')) + one('kills', tr('Zombies')) + one('houses', tr('Häuser')) + one('monsters', tr('Seemonster')) + (S.stats.sunk ? one('sunk', tr('Piraten')) : '');
  $('newarms').hidden = !S.news.length;
  $('newarms').innerHTML = tr('Neu dabei: ') + S.news.map(k => `<span>${icon(k)}${label(k)}</span>`).join('');
  $('warn').hidden = !G.pirates(S);
  const got = Object.entries(S.brought || {});
  $('brought').hidden = !got.length;
  $('brought').innerHTML = got.length ? tr('Für dich bereit: ') + got.map(([k, n]) => `<span class="cost">${icon(k)}${n}<span class="sr"> ${tr(NAME[k])}</span></span>`).join('') : '';
}
export function dead(S) {
  $('deadt').textContent = S.why === 'wand' ? tr('An der Wand zerschellt') : S.why === 'bandit' ? tr('Von Piraten versenkt') : S.why === 'haus' ? tr('Du bist jetzt einer von ihnen') : tr('In die Tiefe gezogen');
  $('deadp').textContent = tr`Du hast bis ${G.clock(S)} Uhr durchgehalten, ${G.isNight(S) ? tr('Nacht') : tr('Tag')} ${S.day}.`;
}

// Beute ansehen: das Spiel steht, man tippt an, was in die Tasche soll
export function loot(S) {
  const L = S.look, arms = L.items.filter(q => q.k in G.ARMS), best = Math.max(-1, ...arms.map(q => q.tier | 0));
  $('loott').textContent = L.from === 'drop' ? (L.items[0]?.k === 'tasche' ? tr('Tasche gefunden!') : tr('Waffe gefunden!')) : L.from === 'spot' ? tr('Geborgen') : L.big ? tr('Große Truhe') : tr('Kiste');
  $('loot').className = 'sheet card small mid' + (best > 0 ? ' shine t' + best : '');
  const n = G.space(S); $('lootp').innerHTML = `${icon('tasche')}${S.in ? tr('Rucksack') : tr('Schiff')}: ${n > 0 ? tr`noch ${n} ${n === 1 ? tr('Platz') : tr('Plätze')}` : tr('voll')}`;
  $('lootlist').innerHTML = L.items.map((q, i) => {
    const w = q.k in G.ARMS, t = q.tier | 0, swap = G.swappable(S, q), no = swap ? '' : G.blocked(S, q), hit = (k, t) => hits(S, k, t), have = w && S.arms[q.k] ? hit(q.k, G.tierOf(S, q.k)) : 0;
    const text = no || (w ? harm(S, q.k, t) + (swap ? tr(', nur im Tausch') : have ? tr`, deine hat ${have}` : q.k in { pistole: 1, gewehr: 1 } && !q.used ? tr`, dazu ${G.ARMS[q.k].with} Schuss` : '') : q.k === 'verband' ? tr('+35 Leben') : q.k === 'tasche' ? tr('2 Plätze mehr im Rucksack') : q.k === 'munition' ? tr('Für Schusswaffen und Geschütze') : tr('Material fürs Lager'));
    return `<button class="item${w ? ' arm t' + t : ''}" data-do="take" data-k="${i}" ${no ? 'disabled' : ''}><i>${icon(w && t ? q.k + '+' + t : q.k)}</i><span><b>${q.n > 1 ? q.n + ' × ' : ''}${tr(NAME[q.k])}</b>${w ? `<em class="t${t}">${tr(G.TIERS[t].name)}</em>` : ''}<small>${text}</small></span></button>`;
  }).join('');
  $('takeall').hidden = L.items.length < 2; $('takeall').disabled = L.items.every(q => G.blocked(S, q));
}

// Vierte Waffe: Welche der drei bleibt dafür hier?
export function swap(S, i) {
  const n = S.look.items[i], now = harm(S, n.k, n.tier | 0);
  $('swaplist').innerHTML = `<p class="for">${tr('Du bekommst: ')}${icon(n.k + (n.tier ? '+' + n.tier : ''))}<b>${label(n.k + (n.tier ? '+' + n.tier : ''))}</b>, ${now}</p>` + G.carried(S).map(k => { const t = G.tierOf(S, k); return `<button class="item arm t${t}" data-do="swapfor" data-k="${i}" data-arm="${k}"><i>${icon(mine(S, k))}</i><span><b>${tr(NAME[k])}</b><em class="t${t}">${tr(G.TIERS[t].name)}</em><small>${harm(S, k, t)}${tr(', hier lassen')}</small></span></button>`; }).join('');
}

// Inventar: Rucksack und Schiff getrennt, jedes Teil lässt sich wegwerfen
let rows = {}; // leere Zeilen bleiben bis zum Schließen stehen, damit ein Doppeltipp nicht die nächste Sorte trifft
export function bag(S, fresh) {
  if (fresh) rows = { pack: sorted(S.pack), cargo: sorted(S.cargo) };
  const part = (from, name, list, room, note) => {
    const locked = from === 'cargo' && S.in;
    return `<div class="bag"><h3>${name}<b>${list.length}/${room}</b></h3>${note ? `<small>${note}</small>` : ''}` + (rows[from].map(([k]) => [k, list.filter(q => q === k).length]).map(([k, n]) =>
      `<div>${icon(k)}<span>${tr(G.ITEMS[k])}</span><b>${n}</b>${locked ? '' : `<button ${n ? '' : 'disabled'} data-do="toss" data-from="${from}" data-k="${k}" aria-label="${tr`Ein Teil ${tr(G.ITEMS[k])} wegwerfen`}">${tr('Wegwerfen')}</button>`}</div>`).join('') || `<p>${tr('Leer')}</p>`) + '</div>';
  };
  $('bags').innerHTML = part('pack', tr('Rucksack'), S.pack, G.maxPack(S), S.in ? '' : tr('Wandert von allein aufs Schiff, sobald dort Platz ist.')) + part('cargo', tr('Schiff'), S.cargo, G.maxCargo(S), S.in ? tr('Liegt draußen vor der Tür.') : '');
  $('bagkit').innerHTML = armory(S, S.in ? 'laydown' : '', tr('Ablegen')) + (S.in ? '' : `<small>${tr('Ablegen kannst du Waffen am Hafen im Waffenschrank.')}</small>`) + extras(S);
}

// Hauptmenü und Spielstände
const when = t => new Date(t).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const brief = S => tr`${G.isNight(S) ? tr('Nacht') : tr('Tag')} ${S.day}, ${G.clock(S)} Uhr`;
export function title(S, has, lv) {
  $('newsub').textContent = tr('Schwierigkeit: ') + tr(G.LEVELS[lv].name);
  $('cont').hidden = !has; $('contsub').textContent = has ? brief(S) : '';
  $('new').classList.toggle('main', !has);
}
export function news(list) {
  $('newst').textContent = list[0].name;
  $('newsl').innerHTML = list.map((v, i) => (i ? `<h3>${v.name}</h3>` : '') + `<dl>${v.list.map(([a, b]) => `<dt>${tr(a)}</dt><dd>${tr(b)}</dd>`).join('')}</dl>`).join('');
}
export function slots(list, saving, S) {
  $('slotst').textContent = saving ? tr('Spiel speichern') : tr('Spiel laden');
  $('slotsp').textContent = saving ? tr('Wähle einen Platz. ') + brief(S) + tr(' wird gesichert.') : tr('Gespeicherte Spielstände auf diesem Gerät.');
  $('slotlist').replaceChildren(...list.map((q, i) => {
    const b = document.createElement('button'), t = document.createElement('b'), d = document.createElement('small');
    b.dataset.do = saving ? 'saveto' : 'loadfrom'; b.dataset.k = i + 1; b.disabled = !saving && !q; b.className = 'slot';
    t.textContent = q ? brief(q.S) : tr('Leerer Platz'); d.textContent = q ? tr('Gespeichert am ') + when(q.at) : tr`Platz ${i + 1}`;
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
  b.setAttribute('aria-pressed', m); b.textContent = m ? tr('Ton einschalten') : tr('Ton ausschalten'); $('options').classList.toggle('muted', m);
}
export function options(opt, S) {
  for (const k of ['musik', 'klang']) { const r = $('v-' + k); r.value = opt[k]; r.style.setProperty('--v', opt[k] + '%'); $('n-' + k).textContent = opt[k] + tr(' %'); }
  $('levels').innerHTML = Object.entries(G.LEVELS).map(([k, l]) => `<button data-do="level" data-k="${k}" aria-pressed="${S.level === k}">${tr(l.name)}</button>`).join('');
  $('levelinfo').textContent = tr(G.level(S).info) + tr(' Gilt ab den nächsten Gegnern.');
}
