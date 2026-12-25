// Anzeigen, Tasten und Menüs
import { special, placeName } from './dungeon.js';
import * as G from './game.js';
import * as W from './world.js';
import { tr, lang } from './lang.js';
import { NAME } from './names.js';
import * as Talk from './talk.js';
import { portrait } from './portraits.js';
export { NAME };
import { drawBoat } from './boat-art.js';
import { SHAPE } from './ship.js';
import { canvas } from './paint.js';
import { shotOf } from './buildings.js';
import { doll } from './doll.js';
const $ = id => document.getElementById(id);
// 'axt+3' ist eine lila Axt: hinter dem Plus steht die Farbstufe, ältere Stände kennen nur 'axt+' für Blau
const split = k => { const [a, t] = k.split('+'); return [a, t === undefined ? 0 : +t || 2]; };
const label = k => { const [a, t] = split(k); return tr(NAME[a]) + (t ? ` <em class="t${t}">${tr(G.TIERS[t].name)}</em>` : ''); };
const mine = (S, k) => k + (G.tierOf(S, k) ? '+' + G.tierOf(S, k) : '');
const icon = k => { const [a, t] = split(k); return `<svg class="ic${t ? ' tier t' + t : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${a}"/></svg>`; };
const costHtml = (S, c) => Object.entries(c).map(([k, n]) => `<span class="cost ${S.store[k] < n ? 'no' : ''}">${icon(k)}${n}<span class="sr"> ${tr(G.ITEMS[k])}</span></span>`).join('');

const sorted = l => Object.keys(G.ITEMS).map(k => [k, l.filter(q => q === k).length]).filter(q => q[1]);
const EBENE = { kaufhaus: () => [tr('Erdgeschoss'), tr('1. Stock'), tr('2. Stock'), tr('Dach')], kehrwieder: () => [tr('Dorf'), tr('Kloster'), tr('Krypta')],
  polizei: () => [tr('Wache'), tr('Büros'), tr('Waffenkammer'), tr('Einsatzzentrale')], hospital: () => [tr('Notaufnahme'), tr('Bettenstation'), tr('OP und Medikamentenlager'), tr('Großküche')],
  schule: () => [tr('Eingang und Turnhalle'), tr('Klassenzimmer'), tr('Bibliothek und Aula')], aquarium: () => [tr('Eingangshalle'), tr('Keller'), tr('Tiefer Keller')] };
export const floorName = (i, f) => (EBENE[i] ?? (special(W.buildings[i] ?? {}) ? EBENE[W.buildings[i].kind] : null))?.()[f] ?? (f ? tr`${f}. Stock` : tr('Erdgeschoss'));
export function hud(S) {
  const night = G.isNight(S), set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  set('clock', G.clock(S)); const place = S.in && W.buildings[S.in.i].floors > 1 && (W.buildings[S.in.i].size === 'koloss' ? tr`Etage ${(S.in.f | 0) + 1}/${W.buildings[S.in.i].floors}` : floorName(S.in.i, S.in.f)), day = (night ? tr('Nacht ') : tr('Tag ')) + S.day;
  set('day', !place ? day : innerWidth < 430 ? place : day + ', ' + place); // auf schmalen Handys nur die Etage, sonst bleibt für die Balken kein Platz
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
  const mall = G.haven(S.in?.i), mine = S.in ? S.pack : S.cargo, room = S.in ? G.maxPack(S) : G.maxCargo(S), key = [!!S.in, mine.join(), room, lang, S.pack.length, S.spare.length, S.in ? '' : S.guns.some(n => n) && S.ammo, mall && S.money, S.aboard].join('/');
  const used = S.in ? G.packUsed(S) : G.cargoUsed(S);
  if ($('cargo').dataset.k !== key) {
    $('cargo').dataset.k = key;
    $('cargo').classList.toggle('full', used >= room);
    $('cargo').innerHTML = (S.in ? icon('tasche') : '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-laderaum"/></svg>') + `<b>${used}/${room}</b>` + sorted(mine).map(([k, n]) => `<span>${icon(k)}${n}</span>`).join('') + (S.in && S.spare.length ? `<span class="plus">${icon(S.spare[0].k)}${S.spare.length}</span>` : '') + (!S.in && S.pack.length ? `<span class="plus">${icon('tasche')}${S.pack.length}</span>` : '') + (!S.in && S.guns.some(n => n) ? `<span class="plus${S.ammo <= G.SPARE ? ' leer' : ''}">${icon('munition')}${S.ammo}</span>` : '') + (mall ? `<span class="plus">${icon('muenzen')}${S.money}</span>` : '') + (!S.in && S.aboard ? `<span class="plus">${icon('mensch')}${S.aboard}</span>` : '');
    $('cargo').setAttribute('aria-label', tr`Inventar öffnen. ${S.in ? tr('Rucksack') : tr('Schiff')} ${used} von ${room}`);
  }
  document.body.classList.toggle('inside', !!S.in); document.body.classList.toggle('berg', !!S.salv);
  $('life').style.width = Math.max(0, S.life / G.maxLife(S)) * 100 + '%'; $('lifebox').classList.toggle('low', S.life / G.maxLife(S) < 0.35);
  const din = G.loud(S); $('earbox').hidden = din === null; if (din !== null) { $('noise').style.width = [6, 36, 68, 100][din] + '%'; $('earbox').dataset.n = din; }
  if (S.in) { $('breath').style.width = S.breath / G.BREATH * 100 + '%'; $('breathbox').classList.toggle('low', S.in.puff > 0); $('breathbox').hidden = G.safe(S); }
  let a = '';
  const who = S.in && !G.threat(S, 80) && G.near(S);
  const door = S.in ? -1 : G.entry(S);
  if (who) a = who.k ? tr('Reden') : tr('Mitnehmen'); else if (S.in && G.safe(S)) a = ''; else if (S.in) a = G.equipped(S).gun ? S.in.load ? tr('Lädt …') : tr('Schießen') : tr('Zuschlagen'); else if (S.salv) a = { winde: tr('Ziehen'), haken: tr('Wechseln'), schloss: tr('Öffnen') }[S.salv.g] ?? tr('Jetzt!'); else if (S.moor) a = S.moor.i === 'hafen' && !S.moor.go ? tr('Ausladen') : ''; else if (door !== -1) a = tr('Beitreten'); else if (G.canSalvage(S)) a = tr('Bergen'); else if (G.atDock(S) || G.landing(S) === 'hafen') a = G.load(S) && !S.keep ? tr('Ausladen') : tr('Anlegen'); else if (G.landing(S) !== null) a = tr('Anlegen');
  else if (!S.in && !S.salv && G.nearSpot(S) >= 0) a = tr('Voll');
  $('lass').hidden = S.salv?.g !== 'schloss'; $('act').hidden = !a; $('act').classList.toggle('hot', !!S.salv); set('actlabel', a);
  const hand = G.handGun(S), arm = $('arm');
  arm.hidden = S.in ? G.safe(S) : (!hand || S.salv?.g === 'schloss' || !(night || S.bandits.some(q => q.mode !== 'patrol' || Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < 420) || S.sea.length));
  if (arm.hidden) $('lade').hidden = true; else {
    const pic = '#i-' + (S.in ? S.weapon : 'harpune'); if ($('armpic').getAttribute('href') !== pic) $('armpic').setAttribute('href', pic);
    const tier = S.in ? G.tierOf(S) : 0; arm.dataset.tier = tier; arm.setAttribute('aria-label', S.in ? tr`${tr(NAME[S.weapon])}, ${tr(G.TIERS[tier].name)}, Waffe wechseln` : tr('Harpune abfeuern'));
    const gun = S.in && G.equipped(S).gun; const has = gun ? G.loaded(S) : 0, rest = gun ? Math.floor(S.ammo / G.uses(S.weapon)) - has : 0, txt = gun ? `${has}<i>/${G.clipMax(S)}</i><small>${tr`${rest} übrig`}</small>` : ''; if ($('ammo').dataset.t !== txt) { $('ammo').dataset.t = txt; $('ammo').innerHTML = txt; } $('lade').hidden = !gun || G.safe(S) || !!S.in.load || !rest || has >= G.clipMax(S); arm.classList.toggle('gun', !!gun); arm.classList.toggle('dry', !!gun && !S.in.load && G.loaded(S) < Math.min(3, G.clipMax(S)));
    const p = S.in ? (S.in.load ? S.in.load.t / S.in.load.of : 0) : G.reload(S); $('load').style.height = p * 100 + '%';
    arm.classList.toggle('ready', p >= 1); arm.classList.toggle('aim', !S.in && p >= 1 && G.inRange(S));
  }
  const aid = $('hilfe'); aid.hidden = !S.in || G.safe(S) || !S.kits; // Erste Hilfe unter der Waffe, leuchtet, wenn es eng wird
  if (!aid.hidden) { set('hilfen', S.kits + ''); aid.classList.toggle('low', G.weak(S)); aid.classList.toggle('off', S.life >= G.maxLife(S)); aid.setAttribute('aria-label', tr`Erste-Hilfe-Paket benutzen, noch ${S.kits}`); }
  document.body.classList.toggle('sea', !S.in); $('flag').toggleAttribute('hidden', !G.pirates(S));
  set('hint', hint(S)); const nr = G.STEPS.indexOf(S.story.step); $('hint').dataset.n = S.tut && !S.tut.off && nr < 7 && !S.salv ? tr`Schritt ${nr + 1} von 7` : ''; $('hint').hidden = !$('hint').textContent;
}

const speed = S => G.speedOf(S.boat);
function hint(S) {
  const night = G.isNight(S);
  if (G.haven(S.in?.i) && G.safe(S)) return S.in.i === G.ISLE ? isleHint(S) : mallHint(S);
  if (S.in) {
    if (S.kits && G.weak(S)) return tr('Wenig Leben! Tippe unter der Waffe auf das Erste-Hilfe-Paket.');
    if (S.in.full) return tr('Rucksack voll. Bring ihn aufs Schiff oder tippe oben auf die Leiste und wirf etwas weg.');
    const q = G.floorOf(S), P = G.planOf(S), n = G.infected(S);
    if (S.houses[S.in.i].clear) return S.houses[S.in.i].fate === 'pilz' ? tr('Alles geholt. Die Pilze kommen zurück, geh nach draußen.') : S.houses[S.in.i].fate === 'meer' ? tr('Alles geholt. Sobald du draußen bist, versinkt das Haus im Meer.') : G.worth(S, S.in.i) > 25 ? tr`Alles geholt. Draußen bröckelt das Haus auf ${G.worth(S, S.in.i) - 25} %.` : tr('Alles geholt. Sobald du draußen bist, stürzt das Haus ein.');
    const lost = S.in.folk?.filter(q => !q.with && !q.pro).length; if (lost && !G.threat(S, 130) && S.stats.kills > 1) return lost === 1 ? tr('Hier versteckt sich noch jemand. Geh hin und nimm ihn mit.') : tr`Hier verstecken sich noch ${lost} Leute. Geh hin und nimm sie mit.`;
    const friend = S.in.folk?.find(q => q.pro && !q.with); if (friend && !G.threat(S, 130)) return tr`Hier wartet ${G.PROS[friend.pro].name}, ${tr(G.PROS[friend.pro].job)}. Such das grüne Leuchten.`;
    const ear = S.in.z.find(z => z.kind === 'jaeger'); if (ear) return ear.hears ? tr('Der Horcher kommt! Steh still, bis er dich verliert, oder kämpf.') : tr('Der Horcher sucht dich. Keinen Schritt, solange er nah ist.');
    if (S.in.puff > 0) return tr('Außer Atem! Weich zurück und hol kurz Luft.');
    if (S.life < 35) return tr('Du bist schwer verletzt. Raus hier!');
    if (S.in.black > 0 && S.in.black > 37) return tr('Der Strom ist weg! Gleich springt das Notlicht wieder an. Bleib in Bewegung.');
    if (G.nearVault(S)) return tr('Eine Panzertür. Einer der Dicken auf dieser Etage trägt den Schlüssel.');
    if (q.gate && P.boss && !q.boss) return S.in.z.some(z => G.isBoss(z.kind) && z.awake) ? ({ banshee: tr('Die Banshee! Wächst der rote Ring, lauf hinaus oder hinter ein Möbel. Nach dem Schrei ist sie erschöpft: Schlag zu.'), irrlicht: tr('Das Irrlicht! Drei Lichter, nur eins brennt ruhig und warm. Halte deine Lampe darauf, dann zeigt er sich.'), waechter: tr('Der Einsatzleiter! Sein Schild hält alles ab. Triff ihn von hinten oder wenn er rot aufleuchtet.'), rektor: tr('Der Rektor! Mit seiner Glocke ruft er Tote herbei. Weich aus, wenn er rot aufleuchtet.'), panzer: tr('Die Riesenkrabbe! Leuchtet sie rot auf, lauf zur Seite. Sie stürmt nur geradeaus.') }[S.in.z.find(z => G.isBoss(z.kind) && z.awake).kind] ?? tr('Das Knäuel! Leuchtet es rot auf, lauf zur Seite. Es wälzt sich nur geradeaus.')) : tr('Hinter dem Durchgang bewacht etwas Großes die blaue Beute.');
    if (q.fin && P.up) return P.kind === 'aquarium' ? tr('Etage geschafft. Die Treppe führt nach unten.') : tr('Etage geschafft. Die Treppe führt nach oben.');
    const [gx, gy] = P.end?.gate[0] ?? [-9, -9];
    if (!q.gate && !G.threat(S, 130) && Math.hypot(gx * 36 + 18 - S.in.x, gy * 36 + 18 - S.in.y) < 85) return tr`Zugewachsen. Dahinter liegt der Endraum. Der Pilz stirbt, wenn hier alles gesäubert ist: noch ${n - G.bossOn(S) === 1 ? tr('ein Zombie') : n - G.bossOn(S) + tr(' Zombies')}.`;
    if (S.stats.kills + S.stats.found < 1 || S.day === 1) {
      if (G.threat(S, 130)) return S.stats.kills < 2 ? tr`Tippe auf „${G.equipped(S).gun ? tr('Schießen') : tr('Zuschlagen')}“. Leuchtet ein Zombie rot auf, weich zurück!` : '';
      if (!S.in.search && !q.open.length) return tr('Was glitzert, kannst du durchsuchen. Bleib einfach davor stehen.');
    }
    if (S.story.step === 'heim') return tr('Das reicht fürs Funkgerät. Zurück aufs Boot und zum Hafen!');
    const what = P.up || P.boss ? tr('die Etage') : tr('das Haus'), left = P.items.filter(b => b.box && !q.open.includes(b.id));
    if (q.gate && left.length && !left.some(b => b.big)) return left.length === 1 ? tr('Noch ein Fundstück, dann ist ') + what + tr(' geschafft.') : tr`Noch ${left.length} Fundstücke, dann ist ${what} geschafft.`;
    return S.story.step === 'technik' ? tr`Technik fürs Funkgerät: ${G.parts(S)} von ${G.NEED}` : '';
  }
  if (G.raiding(S) && !G.raiders(S).length) return S.raid.live.left ? tr('Kurz Ruhe. Die nächste Welle kommt gleich!') : '';
  if (S.bandits.some(q => q.mode === 'raid')) return tr('Piraten überfallen den Hafen! Ramm sie oder schieß mit der Harpune.');
  if (G.hunted(S)) return tr('Piraten jagen dich! Fahr hinter ein Haus, in den Schutzbereich, oder kämpf.');
  if (S.bandits.some(q => q.mode === 'patrol' && Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < 520)) return tr('Piratenpatrouille. Halte Abstand, dann entdecken sie dich nicht.');
  if (G.raiders(S).length) return tr('Sie fliehen mit der Beute. Versenk sie!');
  if (S.boat.fuel <= 0) return tr('Tank leer. Du ruderst nur noch, zurück zum Hafen!');
  if (S.kraken && S.kraken.t < (S.kraken.kind ? 2.1 : 1.6)) return tr('Etwas taucht auf. Weg aus dem Ring!');
  if (S.unl) return '';
  if (G.cargoUsed(S) >= G.maxCargo(S)) return S.up.laderaum ? tr('Schiff voll. Bring alles ins Lager am Hafen.') : tr('Schiff voll. Lade am Hafen aus, dort kannst du es auch vergrößern.');
  if (S.guns.some(n => n) && S.ammo <= G.SPARE && (S.sea.length || S.bandits.length)) return tr('Die Geschütze schweigen, zu wenig Munition. Eine Munitionsfabrik liefert jeden Morgen neue.');
  if (S.slime > 0) return tr('Schleim klebt am Rumpf, du bist langsam.');
  if (S.sea.some(q => q.kind === 'spucker' && q.mode === 'aim')) return tr('Sie würgt etwas hoch. Fahr quer zu ihr weg!');
  if (S.sea.some(q => q.kind === 'hai') && S.stats.sharks < 2) return S.sea.some(q => q.mode === 'aim' || q.mode === 'charge') ? tr('Der Hai schießt heran! Dreh scharf ab oder schieß.') : tr('Eine Flosse kreist um dich. Licht hilft hier nicht.');
  if (S.sea.length && S.day <= 2) return S.sea.some(q => q.mode === 'aim') ? tr('Sie greift an! Harpune oder ausweichen!') : tr('Eine tote Seeschlange. Halte sie im Scheinwerfer und schieß mit der Harpune.');
  if (S.town.step === 'ende' && S.boat.x > W.world.city && S.up.harpune < 2) return tr('Hier jagen Haie. Ohne stärkere Harpune und dickeren Rumpf wird es bis zur Insel gefährlich.');
  if (S.town.step === 'ende' && G.nearDoor(S) !== G.ISLE && (S.guard?.list ?? []).some(q => Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < 620)) return tr('Haie kreisen um die Insel. Warte, bis eine Flosse vorbei ist, und fahr dann zum Steg.');
  const door = G.nearDoor(S), size = W.buildings[door]?.size;
  const home = S.story.step === 'heim'; // dann zählt nur noch der Weg zum Hafen
  if (door === G.MALL) return S.aboard ? tr('Bring die Geretteten hinein.') : ''; if (door === G.ISLE) return S.town.step === 'ende' ? tr('Kehrwieder! Hier wohnen Leute. Frag nach Mila und Kim.') : '';
  { const i = door < 0 ? G.shutDoor(S) : -1; if (i >= 0 && !G.overgrown(S, i)) return tr`Verschüttet, Zustand ${G.worth(S, i)} %. Morgen kommst du wieder hinein.`; if (i >= 0) return S.over[i] + G.REGROW - S.day > 1 ? tr('Zugewachsen. In zwei Tagen gibt es hier neue Beute und neue Zombies.') : tr('Zugewachsen. Morgen gibt es hier neue Beute und neue Zombies.'); }
  if (!home && door >= 0 && G.overgrown(S, door) && !S.houses[door]) return tr('Die Pilze haben dieses Haus zurückgeholt. Drinnen sind neue Beute und neue Zombies.');
  if (!home && door >= 0 && G.worth(S, door) < 100 && !S.houses[door]) return tr`Angeschlagenes Haus, Zustand ${G.worth(S, door)} %. Neue Zombies, aber weniger Beute.`;
  if (!home && door >= 0 && G.cleaned(S, door)) return tr('Dieses Haus hast du gesäubert. Drinnen liegt noch etwas.');
  if (!home && size && special(W.buildings[door]) && speed(S) < 60) return { polizei: tr('Die Polizeistation. Vier riesige Etagen mit Waffenkammer. Was du gesäubert hast, bleibt auch morgen sicher.'), hospital: tr('Das Krankenhaus. Vier riesige Etagen mit Medikamentenlager. Was du gesäubert hast, bleibt auch morgen sicher.'), schule: tr('Die Schule. Drei riesige Etagen. Was du gesäubert hast, bleibt auch morgen sicher.'), aquarium: tr('Das Aquarium. Im Keller leuchten noch Becken, und etwas lebt darin.') }[W.buildings[door].kind];
  if (!home && size === 'gross' && speed(S) < 60) return tr('Großes Haus mit drei Etagen. Ganz oben wartet etwas Starkes und seltene Beute.');
  { const v = S.salv, how = v && ((S.played?.[v.g] | 0) < 2 || S.t % 30 < 6 && v.hard > 1) && { winde: tr('Halte „Ziehen“ gedrückt und lass wieder los. Die Spannung muss im hellen Feld bleiben.'), haken: tr('Tippe, um die Bahn zu wechseln. Weich den rostigen Kanten aus.'), schloss: tr('Dreh mit dem Finger am Schloss. Leuchtet es ganz hell, tippe auf „Öffnen“.') }[v.g]; if (how) return how; }
  if (S.salv && S.day === 1) return S.t < 120 ? tr('Tippe, wenn der Zeiger im hellen Feld ist') : '';
  if (S.salv) return ''; if (night && S.day === 1 && S.t < G.DAY + 9) return  tr('Nachts jagt etwas im Wasser. Sicher bist du am Hafen, innerhalb der Bojen.');
  if (night && S.day < 4 && G.loud(S)) return S.salv ? tr('Bergen macht Lärm. Beeil dich.') : S.sea.length ? tr('Sie hören den Motor. Lass los und lieg still, dann verlieren sie dich.') : '';
  if (night) return '';
  if (!S.salv && !night) { const s = S.spots[G.nearSpot(S)], f = G.findOf(s); if (f.big && !s.opened) return s.jam === S.day ? tr('Das Schloss klemmt. Morgen geht es wieder.') : f.big > 1 ? tr('Ein Hubschrauber. Drei schwere Teile, dafür sehr gute Beute.') : { wagen: tr('Ein Regierungswagen. Im Kofferraum ist ein Tresor.'), rettung: tr('Ein Krankenwagen. Darin gibt es Verbandszeug.'), streife: tr('Ein Polizeiboot. Darin liegt Munition.') }[s.type]; }
  if (S.day === 1 && S.t > G.EVENING && S.t < G.EVENING + 15 && ['bergen', 'haus', 'technik'].includes(S.story.step)) return tr('Es wird dunkel. Zurück zum Hafen oder draußen bleiben?');
  const step = guide(S); if (step) return step; if (S.story.step === 'fertig' && S.town.step !== 'ende' && G.Q.townAt(S) < 2 && S.t < G.EVENING) return tr('Der weiße Pfeil zeigt zum alten Kaufhaus. Dort sollen Leute wohnen.');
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
  return { funk: tr('Du hast genug Technik. Repariere das Funkgerät am Kai.'), heim: tr('Du hast genug Technik. Bring sie zum Hafen.'), warten: tr('Kanal 16 rauscht. Um acht Uhr abends hörst du wieder hin.'), fertig: Talk.nextTown(S) }[S.story.step] ?? tr`Das Funkgerät ist durchgebrannt. Hol ${G.NEED} Technik aus den Häusern, ${n} hast du schon.`;
}
// Missionsziele: jeder Schritt zum Abhaken. Fertig ist er, sobald der Auftrag an ihm vorbei ist
const AIMS = [['bergen', 'Losfahren und Vorräte bergen'], ['technik', 'Technik in Häusern finden'], ['heim', 'Technik zum Hafen bringen'], ['funk', 'Das Funkgerät am Kai reparieren'], ['warten', 'Um acht Uhr abends Kanal 16 hören']];
const aims = S => { const at = G.STEPS.indexOf(S.story.step); return AIMS.map(([k, text]) => ({ text: tr(text) + (k === 'technik' ? tr` (${at > 3 ? G.NEED : Math.min(G.NEED, G.parts(S))} von ${G.NEED})` : ''), done: at > G.STEPS.indexOf(k) })); };
export const nextGoal = S => aims(S).find(q => !q.done)?.text ?? Talk.nextTown(S);
export function goals(S) {
  const l = aims(S), now = l.findIndex(q => !q.done), done = now < 0;
  const list = done ? '' : `<ol>${l.map((q, i) => `<li class="${q.done ? 'done' : i === now ? 'now' : ''}">${q.text}<span class="sr">${q.done ? tr(', erledigt') : i === now ? tr(', als Nächstes') : ''}</span></li>`).join('')}</ol>`;
  $('ziel').innerHTML = `<div class="big"><small>${tr('Dein Ziel')}</small><b>${tr('Bring Mila nach Hause')}</b></div>`
    + (done ? town(S) : '') + `<h3>${tr('Wieder auf Sendung')}${done ? `<em>${tr('geschafft')}</em>` : ''}</h3>${list}`;
}
// Kapitel im Kaufhaus und die laufenden Nebenaufträge
function town(S) {
  const li = q => `<li class="${q.done ? 'done' : q.now ? 'now' : ''}">${q.text}<span class="sr">${q.done ? tr(', erledigt') : q.now ? tr(', als Nächstes') : ''}</span></li>`, extra = Talk.jobs(S);
  return (S.town.step === 'frei' ? `<h3>${tr('Neue Spur')}</h3><ol><li class="now">${tr('Das schwarze Schiff finden, das Mila und Kim mitgenommen hat')}</li></ol><small>${tr('Hier geht die Geschichte mit einem der nächsten Updates weiter. Bis dahin gibt es Nebenaufträge im Kaufhaus und auf Kehrwieder.')}</small><button data-do="umfrage">${tr('Sag uns, wie es war')}</button>` : '')
    + (extra.length ? `<h3>${tr('Nebenaufträge')}</h3><ol>${extra.map(li).join('')}</ol>` : '')
    + Talk.chapters(S).map(c => { const all = c.list.every(q => q.done); return `<h3>${c.name}${all ? `<em>${tr('geschafft')}</em>` : ''}</h3>` + (all ? '' : `<ol>${c.list.map(li).join('')}</ol>`); }).join('');
}
// Im Kaufhaus: wohin es gerade geht
function mallHint(S) {
  const s = S.town.step, f = S.in.f; if (G.near(S)) return '';
  if (S.aboard && !G.Q.missing(S)) return f === 1 ? tr('Bring die Geretteten zu Nele.') : tr('Nele wartet im 1. Stock auf die Geretteten.');
  if (s === 'yusuf' || s === 'suppe') return f === 1 ? tr('Yusuf steht in der Küche.') : tr('Yusuf steht in der Küche im 1. Stock.');
  return { nele: f === 1 ? tr('Sprich mit Nele am Kartentisch.') : tr('Hier bist du sicher. Nele führt das Haus, sie ist im 1. Stock.'), licht: tr('Für Nele: ') + Talk.lightText(), dunkel: f === 1 ? tr('Die Tür zum zweiten Stock ist offen. Mach dich bereit.') : '', ada: f === 3 ? tr('Sprich mit Ada am Funkgerät.') : tr('Der Weg aufs Dach ist frei. Ada wartet oben.'), jacke: tr('Yusuf steht in der Küche im 1. Stock.') }[s] ?? '';
}
function isleHint(S) {
  const s = S.town.step, f = S.in.f; if (G.near(S)) return '';
  return { oda: f === 1 ? tr('Sprich mit Oda am Altar.') : tr('Oda führt die Insel. Sie ist oben im Kloster, der Weg liegt im Norden.'), keller: f === 1 ? tr('Die Tür zur Krypta ist offen. Mach dich bereit.') : tr('Der Weg in die Krypta führt durchs Kloster.'), bild: f ? tr('Hinnerk arbeitet unten am Steg.') : tr('Zeig Hinnerk am Steg das Malbuch.'), haie: G.Q.sharks(S) >= G.Q.SHARKS ? tr('Hinnerk wartet unten am Steg auf dich.') : tr('Die Haie jagen draußen im offenen Meer, auch am Tag.') }[s] ?? '';
}
// Gespräch: Porträt, Text und Antworten
export function talk(t) {
  portrait($('redenpic'), t.who, t.n); $('redenn').textContent = t.name; $('redenr').textContent = t.role;
  $('redent').innerHTML = t.text.split('\n\n').map(q => `<p>${q}</p>`).join('');
  $('redenl').innerHTML = t.acts.map(a => `<button data-do="${a.id === 'ende' ? 'back0' : 'sag'}" data-k="${a.id}" ${a.main ? 'class="main"' : ''} ${a.off ? 'disabled' : ''}>${a.label}${a.sub ? `<small>${a.sub}</small>` : ''}</button>`).join('');
}
// Laden: Teile, Munition und ab und zu eine Waffe
export function market(S, msg = '') {
  const l = G.Q.wares(S), room = k => G.cargoFits(S, k);
  $('ladentitel').textContent = S.town.shop === 'levke' ? tr('Levkes Laden') : tr('Bosses Laden');
  $('geld').innerHTML = `${icon('muenzen')}<b>${S.money}</b> ${tr('Münzen')}`;
  $('ladenmsg').textContent = msg || (l.some(q => q.k in G.ARMS) ? tr('Heute habe ich etwas Besonderes für dich.') : tr('Heute nur Teile. Waffen bekomme ich nicht jeden Tag.'));
  $('waren').innerHTML = l.map((q, i) => {
    const w = q.k in G.ARMS, no = G.Q.shopBlock(S, q, room), t = q.tier | 0, info = no === 'aus' ? tr('Ausverkauft') : no === 'voll' ? tr('Schiff voll') : w ? harm(S, q.k, t) + (G.carry(S) ? tr(', kommt in den Rucksack') : tr(', kommt in deinen Waffenschrank')) : q.k === 'munition' ? tr`${q.pack} Schuss, noch ${q.n} da` : tr`Noch ${q.n} da`;
    return `<button class="item${w ? ' arm t' + t : ''}" data-do="kauf" data-k="${i}" ${no ? 'disabled' : ''}><i>${icon(w && t ? q.k + '+' + t : q.k)}</i><span><b>${tr(NAME[q.k])}</b>${w ? `<em class="t${t}">${tr(G.TIERS[t].name)}</em>` : ''}<small>${info}</small></span><strong class="${no === 'geld' ? 'no' : ''}">${q.price}${icon('muenzen')}<span class="sr">${tr('Münzen')}</span></strong></button>`;
  }).join('');
  $('ladenship').innerHTML = tr`Teile kommen aufs Schiff: ${G.cargoUsed(S)} von ${G.maxCargo(S)} Plätzen belegt.`;
}
function guide(S) { // Tutorial: immer nur der nächste Schritt
  const k = S.story.step, n = G.parts(S), door = G.atDoor(S);
  if (k === 'fahren') return matchMedia('(pointer:fine)').matches ? tr('Fahr mit WASD, den Pfeiltasten oder gedrückter Maus los.') : tr('Leg den Daumen irgendwo auf und zieh, um zu fahren.');
  if (k === 'bergen') return G.nearSpot(S) >= 0 ? tr('Hier liegt etwas. Halte an und tippe auf „Bergen“.') : tr('Vorräte treiben im Wasser. Folge dem weißen Pfeil.');
  if (k === 'haus') return door ? tr('Tippe auf „Beitreten“. Und mach dich bereit, drinnen ist jemand.') : tr('Technik fürs Funkgerät gibt es in Häusern. Folge dem weißen Pfeil.');
  if (k === 'technik') return tr`Technik ${n} von ${G.NEED}. ` + (door ? tr('Tippe auf „Beitreten“.') : tr('Der weiße Pfeil zeigt zum nächsten Haus.'));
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
const KNACK = { hammer: () => tr(', betäubt'), doppelaxt: () => tr(', trifft mehrere'), schlaeger: () => tr(', stößt zurück'), haken: () => tr(', zieht heran'), gewehr: () => tr(', Dauerfeuer'), flinte: () => tr(', trifft alle vor dir'), handharpune: () => tr(', leise, nagelt fest'), signal: () => tr(', blendet alle'), magnum: () => tr(', durchschlägt alle'), minigun: () => tr(', Dauerfeuer, bremst dich'), flammen: () => tr(', setzt in Brand') };
const harm = (S, k, t) => { const w = G.ARMS[k]; return tr`Schaden ${hits(S, k, t)}` + (w.gun ? tr`, Magazin ${G.clipMax(S, k)}` + (G.uses(k) > 1 ? tr`, ${G.uses(k)} Munition je Schuss` : '') : tr`, Ausdauer ${Math.round(G.tire(S, w))}`) + (KNACK[k]?.() ?? ''); };
// Waffen am Mann, vier Plätze. do: was die Taste daneben macht, leer heißt keine Taste
function armory(S, act, text, forge) {
  const l = G.carried(S), rows = l.map(k => `<div>${icon(mine(S, k))}<span>${label(mine(S, k))}<small>${harm(S, k, G.tierOf(S, k))}</small></span><b></b>${act ? `<button data-do="${act}" data-k="${k}" aria-label="${tr`${tr(NAME[k])} ablegen`}">${text}</button>` : ''}${forge ? polish(S, k) : ''}</div>`);
  while (rows.length < G.MAX_ARMS) rows.push(`<div class="free"><i></i><span>${tr('Platz frei')}</span></div>`);
  return `<div class="bag arms"><h3>${tr('Waffen')}<b>${l.length}/${G.MAX_ARMS}</b></h3>${rows.join('')}</div>`;
}
// Aufwerten: eine Farbe besser, das macht die Rüstkammer
function polish(S, k) {
  const { cost, why } = G.betterOffer(S, k), t = G.tierOf(S, k); if (!cost) return '';
  return `<button class="zerlegen" data-do="better" data-k="${k}" ${why !== '' || !G.canPay(S, cost) ? 'disabled' : ''}>${tr('Aufwerten auf')} <em class="t${t + 1}">${tr(G.TIERS[t + 1].name)}</em>${why !== '' ? `<small>${S.hafen.ruest ? tr('Braucht Rüstkammer Stufe ') + why : tr('Braucht eine Rüstkammer')}</small>` : costHtml(S, cost)}</button>`;
}
// Deine Figur mit allem, was sie trägt. Links und rechts die Plätze, bei der Rüstung öffnet ein Tipp die Auswahl
const WEAR = { helm: 'Kopf', weste: 'Körper', handschuhe: 'Hände', schuhe: 'Füße' }, BAGS = ['Beutel', 'Rucksack', 'Tourenrucksack', 'Lastenrucksack'];
let open = null; // Platz, dessen Auswahl gerade offen ist
export const pick = k => { open = open === k ? null : k; };
const tone = t => `<em class="t${t}">${tr(G.TIERS[t].name)}</em>`, ear = n => Math.round(n / 10);
function wear(S) {
  const slot = k => { const p = G.piece(S, k); return `<button class="slot${p ? ' t' + p.tier : ' none'}" data-do="slot" data-k="${k}" aria-expanded="${open === k}">${p ? icon(p.k + (p.tier ? '+' + p.tier : '')) : `<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#u-g-${k}"/></svg>`}<span><small>${tr(WEAR[k])}</small><b>${p ? tr(NAME[p.k]) : tr('Leer')}</b>${p ? tone(p.tier) : ''}</span></button>`; };
  const l = S.gear.rucksack, back = `<div class="slot l${l}"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#u-g-rucksack"/></svg><span><small>${tr('Rücken')}</small><b>${tr(BAGS[l])}</b>${pips(l, 3)}</span></div>`;
  const w = `<div class="slot w t${G.tierOf(S)}">${S.weapon === 'faust' ? '<i></i>' : icon(S.weapon)}<span><small>${tr('Waffe')}</small><b>${tr(NAME[S.weapon])}</b>${S.weapon === 'faust' ? '' : tone(G.tierOf(S))}</span></div>`, set = G.setLevel(S), n = G.stats(S);
  return `<div class="wear"><div>${['helm', 'handschuhe'].map(slot).join('')}${back}</div><canvas class="doll" role="img" aria-label="${tr('Deine Figur mit ihrer Ausrüstung')}"></canvas><div>${['weste', 'schuhe'].map(slot).join('')}${w}</div></div>`
    + (open ? choose(S, open) : '')
    + `<div class="stats"><span><b>${G.maxLife(S)}</b>${tr('Leben')}</span><span><b>${n.def} %</b>${tr('Abwehr')}</span><span><b>${Math.round(n.speed * 100)} %</b>${tr('Tempo')}</span><span><b>${ear(n.hear)} %</b>${tr('Lärm')}</span></div>`
    + `<p class="set${set ? ' on' : ''}">${set ? tr`Vier Teile derselben Rüstung: Ausdauer kommt ${set * G.SETBONUS} % schneller zurück.` : tr('Tippe auf einen Platz und wähle ein Teil. Vier Teile derselben Rüstung bringen die Ausdauer schneller zurück.')}</p>`;
}
const pips = (l, n) => `<span class="pips" aria-label="${tr`Stufe ${l} von ${n}`}">${Array.from({ length: n }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
// Welches Teil auf diesen Platz soll: von jeder Rüstung eins
function choose(S, slot) {
  return `<div class="choose"><h3>${tr(WEAR[slot])}</h3>` + Object.keys(G.SETS).map(set => {
    const t = G.partTier(S, set, slot), k = G.keyOf(set, slot), on = S.worn[slot] === set && t >= 0;
    return `<button class="item${t < 0 ? '' : ' arm t' + t}" data-do="${on ? 'strip' : 'wear'}" data-k="${slot}" data-set="${set}" aria-pressed="${on}" ${t < 0 ? 'disabled' : ''}><i>${icon(k + (t > 0 ? '+' + t : ''))}</i><span><b>${tr(NAME[k])}</b>${t < 0 ? '' : tone(t)}<small>${t < 0 ? set === 'mittel' ? tr('Baust du in der Rüstkammer') : tr('Noch nicht gefunden') : G.says(set, slot, t)}</small></span>${t < 0 ? '' : `<strong>${on ? tr('Ablegen') : tr('Anziehen')}</strong>`}</button>`;
  }).join('') + '</div>';
}
// Was ein gefundenes Teil bringt, verglichen mit dem eigenen derselben Art
function partGain(S, k, t) {
  const { set, slot } = G.PARTS[k], had = G.partTier(S, set, slot), now = G.piece(S, slot);
  return G.says(set, slot, t) + (had >= 0 ? tr`. Deins: ${G.says(set, slot, had)}` : '') + (now && now.set !== set ? tr('. Anziehen kannst du es im Inventar') : '');
}
// Die drei Rüstungen: was man davon hat, und alles auf einmal anziehen
function suits(S) {
  return `<h3 class="sec">${tr('Rüstungen')}</h3><p class="set">${tr('Kampfrüstung und Plattenrüstung findest du in Häusern, Wracks und bei Zombies. Die Treibgutrüstung baust du selbst. Mischen ist erlaubt.')}</p><div class="suits">` + Object.entries(G.SETS).map(([set, u]) => {
    const have = G.SLOTS4.filter(k => G.partTier(S, set, k) >= 0), on = have.length > 0 && have.every(k => S.worn[k] === set);
    return `<button data-do="set" data-k="${set}" aria-pressed="${on}" ${have.length && !on ? '' : 'disabled'}><canvas data-suit="${set}" aria-hidden="true"></canvas><b>${tr(u.name)}</b><span class="four" aria-label="${tr`${have.length} von 4 Teilen`}">${G.SLOTS4.map(k => { const t = G.partTier(S, set, k); return `<i class="${t < 0 ? 'no' : 't' + t}">${icon(G.keyOf(set, k))}</i>`; }).join('')}</span><small>${tr(u.info)}</small><strong>${!have.length ? set === 'mittel' ? tr('Noch nichts gebaut') : tr('Noch nichts gefunden') : on ? tr('Angezogen') : tr('Alles anziehen')}</strong></button>`;
  }).join('') + '</div>';
}
const all = set => Object.fromEntries(G.SLOTS4.map(k => [k, set]));
const dress = (box, S) => {
  const cv = box.querySelector('.doll'); if (cv) doll(cv, S, G.tierOf(S));
  for (const c of box.querySelectorAll('[data-suit]')) { const set = c.dataset.suit; doll(c, { ...S, worn: all(set), gear: { ...S.gear, ...Object.fromEntries(G.SLOTS4.map(k => [k, Math.max(1, S.gear[k])])) }, fund: { leicht: { ...FIRST, ...S.fund.leicht }, schwer: { ...FIRST, ...S.fund.schwer } }, weapon: 'faust' }, 0); }
};
const FIRST = { helm: 0, weste: 0, handschuhe: 0, schuhe: 0 }; // die Vorschau zeigt die ganze Rüstung, auch wenn noch Teile fehlen
// Kleine Porträts der Fachleute, einmal gemalt und dann wiederverwendet
const faces = {};
const faceOf = k => (faces[k] ??= (() => { const c = document.createElement('canvas'), d = canvas(132, 132); portrait(c, k); d.getContext('2d').drawImage(c, 0, 0, 132, 132); return d.toDataURL(); })());
function crew(S) {
  const n = Object.keys(S.pros).length, all = Object.keys(G.PROS);
  return `<h3 class="sec">${tr('Fachleute')}<small>${tr`${n} von ${all.length} am Hafen`}</small></h3><small class="crewp">${tr('Ab Stufe 2 braucht jedes Gebäude jemanden, der sich auskennt. Sie sitzen in Häusern fest und winken mit einem Laken und einem roten Blinklicht.')}</small><div class="crew">` + all.map(k => {
    const p = G.PROS[k], home = S.pros[k], on = S.pals.includes(k), at = S.guests.find(q => q.k === k), text = home ? tr('ist da') : on ? tr('an Bord') : at ? tr`Haus im ${tr(G.bearing(at.i))}` : tr('noch kein Zeichen');
    return `<div class="${home ? 'home' : at || on ? 'call' : 'gone'}"><img src="${faceOf(k)}" alt=""><b>${p.name}</b><small>${tr(p.job)}</small><em>${text}</em></div>`;
  }).join('') + '</div>';
}
function master(S) { // Anselm begrüßt dich in der Rüstkammer
  const at = S.guests.find(q => q.k === 'ruest'), t = S.pros.ruest ? S.hafen.ruest ? S.hafen.ruest > 2 ? tr('„Besser geht es nicht. Komm heil wieder.“') : tr('„Ohne Helm lasse ich dich nicht raus.“') : tr('„Bau mir eine Rüstkammer, dann fange ich an.“') : S.pals.includes('ruest') ? tr('Er ist an Bord. Bring ihn zum Hafen.') : at ? tr`Er sitzt in einem Haus im ${tr(G.bearing(at.i))} fest. Achte auf das rote Blinklicht.` : tr('Er lebt irgendwo in der Stadt. Morgen hörst du vielleicht von ihm.');
  return `<div class="master${S.pros.ruest ? '' : ' gone'}"><img src="${faceOf('ruest')}" alt=""><span><b>Anselm</b><small>${tr('Ausrüstungsmeister')}</small>${t}</span></div>`;
}
// Anstrich: Farbfelder unter dem Boot
// Antippen zeigt die Farbe erst am Boot oben, bezahlt wird beim Übernehmen
let tint = null;
export const preview = k => { tint = k; };
function paints(S) {
  const now = S.up.farbe ?? 'natur', shop = S.hafen.werkstatt, on = shop && tint && tint !== now ? tint : null, pay = G.canPay(S, G.PAINT_COST);
  return `<h3>${tr('Anstrich')}<small>${shop ? costHtml(S, G.PAINT_COST) : tr('Braucht eine Werkstatt')}</small></h3><div>` + Object.entries(G.PAINTS).map(([k, p]) => `<button data-do="tint" data-k="${k}" aria-pressed="${k === (on ?? now)}" aria-label="${tr(p.name)}" ${shop ? '' : 'disabled'} style="--a:${p.c?.[1] ?? '#a8432c'};--b:${p.c?.[0] ?? '#2f6a74'};--c:${p.c?.[2] ?? '#d8a070'}"></button>`).join('') + '</div>' + (!shop ? '' : on
    ? `<p aria-live="polite">${tr`Vorschau: ${tr(G.PAINTS[on].name)}`}${pay ? '' : `<small>${tr('Dafür fehlt dir Schrott.')}</small>`}</p><footer><button class="main" data-do="paint" data-k="${on}" ${pay ? '' : 'disabled'}>${tr('Übernehmen')} ${costHtml(S, G.PAINT_COST)}</button><button data-do="tint" data-k="">${tr('Verwerfen')}</button></footer>`
    : `<p>${tr('Tippe auf eine Farbe, dann siehst du sie oben am Boot. Bezahlt wird erst, wenn du sie übernimmst.')}</p>`);
}
// Munition selbst herstellen, am Hafen aus dem Lager, unterwegs aus Rucksack und Schiff
function bullets(S, land) {
  const n = G.scrapFor(S, land); return `<button class="patrone" data-do="patrone" ${land ? 'data-land="1"' : ''} ${n >= G.AMMO_COST ? '' : 'disabled'}>${icon('munition')}<span><b>${tr('Munition herstellen')}</b><small>${tr`${G.shotsPer(S)} Schuss aus ${G.AMMO_COST} Schrott, du hast ${n}`}${S.hafen.presse < 3 ? '. ' + tr('Eine bessere Munitionsfabrik macht mehr daraus') : ''}</small></span><em>${icon('schrott')}−${G.AMMO_COST}</em></button>`;
}
// Spielzeit in Tagen, Stunden und Minuten
export function played(S) { const m = Math.floor((S.time || 0) / 60), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return (d === 1 ? tr('1 Tag') : tr`${d} Tage`) + `, ${h} ${tr('Std.')}, ${m % 60} ${tr('Min.')}`; }
const extras = S => '<div class="kit">' + [['munition', S.ammo + tr(' Schuss')], ['verband', tr`${S.kits} von ${G.KITS} Erste-Hilfe-Pakete`], ['tasche', S.bags ? tr`${S.bags} von 3, +${S.bags * 2} Plätze im Rucksack` : tr('keine Tasche')], ['muenzen', tr`${S.money} Münzen`]].map(([k, t]) => `<span>${icon(k)}${t}</span>`).join('') + '</div>';
export const gain = c => Object.entries(c).map(([k, n]) => `<span class="cost">+${n}${icon(k)}<span class="sr"> ${tr(G.ITEMS[k])}</span></span>`).join('');
function locker(S) {
  const full = G.carried(S).length >= G.MAX_ARMS;
  return `<div class="bag arms"><h3>${tr('Waffenschrank')}<b>${S.rack.length || ''}</b></h3>` + (S.rack.map((q, i) => { const no = full && !S.arms[q.k]; return `<div>${icon(q.k + (q.tier ? '+' + q.tier : ''))}<span>${label(q.k + (q.tier ? '+' + q.tier : ''))}<small>${no ? tr('Leg zuerst eine Waffe ab') : harm(S, q.k, q.tier)}</small></span><b></b><button data-do="fetch" data-k="${i}" ${no ? 'disabled' : ''}>${tr('Mitnehmen')}</button><button class="zerlegen" data-do="scrap" data-k="${i}" aria-label="${tr`${tr(NAME[q.k])} zerlegen`}">${tr('Zerlegen')}${gain(G.scrapOf(q))}</button></div>`; }).join('') || `<p>${tr('Leer. Was du hier ablegst, bleibt sicher liegen.')}</p>`) + '</div>';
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
  const now = S.hafen.werkstatt && tint ? { ...S.up, farbe: tint } : S.up; put(next ? 112 : w / 2, 2.35, now, { guns: S.guns });
  if (next) { // die nächste Stufe als dunkler Umriss
    const s = canvas(w * 3, h * 3), q = s.getContext('2d'), up = { ...now, laderaum: l + 1 }; q.scale(3, 3); q.translate(278 - (SHAPE[l + 1].e + SHAPE[l + 1].n) / 2 * 1.3 + 4, h / 2); q.scale(1.3, 1.3); drawBoat(q, up, { guns: S.guns });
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
// Geschützturm am Hafen: Magazin und Besatzung
function gunTower(S) {
  if (S.hafen.turm < 3) return '';
  const free = G.helpers(S), on = G.armed(S), room = G.MAG - S.mag, row = (act, title, text, no, more) => `<button class="mini" data-do="${act}" ${no ? 'disabled' : ''}><b>${title}</b><small>${text}</small><span>${more}</span></button>`;
  return `<h3 class="sec">${tr('Geschützturm')}<small class="${on ? '' : 'why'}">${on ? tr('Feuerbereit') : S.men < G.MEN ? tr('Ohne Besatzung schießt er nur mit Pfeilen') : tr('Magazin leer, er schießt nur mit Pfeilen')}</small></h3><div class="row two">`
    + row('magazin', tr('Munition laden'), tr`Magazin ${S.mag} von ${G.MAG}`, !room || !S.ammo, icon('munition') + S.ammo) + row('mann', S.men < G.MEN ? tr('Besatzung holen') : tr('Besatzung steht'), S.men < G.MEN && !free ? tr('Rette Überlebende fürs Kaufhaus, dann helfen sie dir') : tr`${S.men} von ${G.MEN} Leuten`, S.men >= G.MEN || !free, S.men < G.MEN && free ? tr`${free} bereit` : '') + '</div>';
}
const ORDER = ['helm', 'weste', 'handschuhe', 'schuhe', 'rucksack', 'axt', 'griff', 'magazin'], HEADS = { helm: 'Treibgutrüstung bauen', rucksack: 'Rucksack und Waffen' };
let way = 'boot'; // Lagerverwaltung: Richtung, in die gerade umgeladen wird
export const setWay = k => { way = k; };
let tab = 'boot';
export const setTab = t => { tab = t; };
export function dock(S, msg = '', added = null) {
  const night = G.isNight(S), dusk = S.t > G.EVENING, raid = G.raiding(S);
  $('dockmsg').textContent = msg || (raid ? tr('Piraten greifen an!') : !G.radioOn(S) ? tr('Hier ist dein Lager. Das Funkgerät geht vor.') : !S.hafen.kran ? tr('Bau zuerst einen Kran, dann kannst du dein Boot reparieren.') : !S.hafen.werkstatt ? tr('Mit einer Werkstatt wird der Ausbau billiger.') : G.pirates(S) ? tr('Piraten wurden gesichtet. Beschütze dein Lager!') : night ? tr('Draußen kratzt es am Kai.') : dusk ? tr('Die Sonne steht tief.') : tr('Bring Material her und bau Boot und Hafen aus.'));
  const open = !G.radioOn(S), far = S.story.step === 'fertig'; $('quest').hidden = far && S.town.step === 'ende' && !Talk.jobs(S).length;
  $('quest').innerHTML = `<h3>${far ? tr('Auftrag') : tr('Auftrag: Wieder auf Sendung')}</h3><p>${quest(S)}</p>` + (open ? `<button data-do="radio" ${S.store.technik >= G.NEED ? 'class="main"' : 'disabled'}>${tr('Funkgerät reparieren ')}<span>${costHtml(S, { technik: G.NEED })}</span></button>` : '');
  const full = G.shelf(S) < 1, part = G.stored(S) / G.hold(S); $('lager').innerHTML = `<h3>${G.stageName('lager', S.hafen.lager)}</h3><small>${tr`${G.stored(S)} von ${G.hold(S)} Plätzen`}</small><i class="${full ? 'voll' : part > 0.8 ? 'eng' : ''}"><b style="width:${Math.min(100, part * 100)}%"></b></i>` + (full ? `<p>${S.hafen.lager < 3 ? tr('Voll. Bau es unter „Hafen“ aus, verbrauch etwas oder wirf etwas weg.') : tr('Voll. Verbrauch etwas oder wirf etwas weg.')}</p>` : '');
  const aboard = k => S.cargo.filter(q => q === k).length + S.pack.filter(q => q === k).length, out = way === 'boot', all = G.load(S);
  $('depot').innerHTML = `<h4>${tr('Umladen')}<span>${tr`Boot: ${G.cargoUsed(S)} von ${G.maxCargo(S)} Plätzen`}</span></h4><div class="langs" role="group"><button data-do="richtung" data-k="boot" aria-pressed="${out}">${tr('Lager → Boot')}</button><button data-do="richtung" data-k="lager" aria-pressed="${!out}">${tr('Boot → Lager')}</button></div>` + (!out && all ? `<button data-do="allelagern" ${full ? 'disabled' : ''}>${tr('Alles einlagern')}</button>` : '');
  $('store').innerHTML = Object.keys(G.ITEMS).map(k => { const has = aboard(k), n = out ? Math.min(G.STACK, S.store[k], G.cargoFits(S, k)) : Math.min(G.STACK, has, G.shelf(S)); return `<div>${icon(k)}<b>${S.store[k]}</b>${added?.[k] ? `<em>+${added[k]}</em>` : ''}<span>${tr(G.ITEMS[k])}</span><small class="${has ? '' : 'leer'}">${tr`Boot ${has}`}</small><button data-do="${out ? 'laden' : 'lagern'}" data-k="${k}" ${n ? '' : 'disabled'} aria-label="${out ? tr`${n} ${tr(G.ITEMS[k])} ins Boot laden` : tr`${n} ${tr(G.ITEMS[k])} einlagern`}">${n ? (out ? tr`${n} laden` : tr`${n} lagern`) : out ? tr('Laden') : tr('Lagern')}</button>${full && S.store[k] ? `<button data-do="dump" data-k="${k}" aria-label="${tr`${Math.min(5, S.store[k])} ${tr(G.ITEMS[k])} wegwerfen`}">${tr`${Math.min(5, S.store[k])} weg`}</button>` : ''}</div>`; }).join('');
  $('store').classList.toggle('fresh', !!added);
  const shop = S.hafen.werkstatt, [levels, list, act, pre] = { boot: [S.up, G.UPGRADES, 'up', ''], hafen: [S.hafen, G.HARBOR_UPGRADES, 'hup', 'h-'], mann: [S.gear, G.GEAR, 'gup', 'g-'] }[tab];
  const can = (tab, k) => { const o = G.offer(S, tab, k); return o.cost && !o.why && G.canPay(S, o.cost); }, ready = (all, tab) => Object.keys(all).filter(k => can(tab, k)).length;
  $('tabs').innerHTML = [['boot', tr('Boot'), ready(G.UPGRADES, 'up') + G.slots(S).filter(q => { const o = G.gunOffer(S, q.i); return o.cost && !o.why && G.canPay(S, o.cost); }).length], ['hafen', tr('Hafen'), ready(G.HARBOR_UPGRADES, 'hup')], ['mann', tr('Ausrüstung'), ready(G.GEAR, 'gup')]].map(([k, n, r]) =>
    `<button data-do="tab" data-k="${k}" aria-pressed="${tab === k}">${n}${r ? `<i aria-label="${tr`${r} möglich`}">${r}</i>` : ''}</button>`).join('');
  const note = tab !== 'boot' ? '' : [tr('Nur die Grundausstattung, und die ist teuer. Mit einer Werkstatt wird alles billiger, und du bekommst mehr Auswahl.'), tr`Die Werkstatt baut bis Stufe 2 und spart dir ${G.SAVE[1]} %.`, tr`Die Bootswerkstatt baut alles und spart dir ${G.SAVE[2]} %.`, tr`Die Werft baut alles und spart dir ${G.SAVE[3]} %.`][shop];
  $('shop').hidden = !note; $('shop').textContent = note;
  if (tab !== 'boot') tint = null;
  $('werft').hidden = $('farben').hidden = tab !== 'boot'; if (tab === 'boot') { yard(S); $('farben').innerHTML = paints(S); }
  $('ups').innerHTML = (tab === 'hafen' ? `<h3 class="sec">${tr('Gebäude')}<small>${places(S)}</small></h3>` : '') + (act === 'gup' ? ORDER.map(k => [k, list[k]]) : Object.entries(list)).map(([k, u]) => {
    const l = levels[k], { cost: c, why } = G.offer(S, act, k), pic = pre + k;
    return (act === 'gup' && k in HEADS ? `<h3 class="sec">${tr(HEADS[k])}</h3>` : '') + `<button class="up" data-do="${act}" data-k="${k}" ${!c || why || !G.canPay(S, c) ? 'disabled' : ''}>
      ${act === 'hup' ? `<canvas class="pic haus" data-b="${k}" data-l="${Math.min(3, l + 1)}" aria-hidden="true"></canvas>` : `<svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#u-${pic}"/></svg>`}
      <span class="t"><b>${k === 'laderaum' ? (l < 3 ? tr('Umbau zum ') : '') + tr(G.BOATS[Math.min(3, l + 1)]) : act === 'hup' ? tr(u.name) + (l ? `<em class="stufe">${G.stageName(k, l)}</em>` : '') : tr(u.name) + (u.part && l ? ' ' + tone(l - 1) : '')}</b><small>${act === 'hup' && l < 3 ? `<i>${G.stageName(k, l + 1)}:</i> ` : ''}${u.info(l)}</small>${why ? `<small class="why">${why}</small>` : ''}</span>
      <span class="r">${pips(l, u.part ? G.MADE : 3)}${c ? `<span>${costHtml(S, c)}</span>` : `<small>${tr('Voll ausgebaut')}</small>`}</span></button>`;
  }).join('').replace('</button>', '</button>' + (tab === 'boot' ? mounts(S) : '')) + (tab === 'hafen' ? platform(S) + crew(S) : '');
  if (tab === 'hafen') { $('ups').innerHTML = gunTower(S) + $('ups').innerHTML; for (const cv of $('ups').querySelectorAll('canvas.haus')) shotOf(cv, cv.dataset.b, +cv.dataset.l); }
  $('kit').hidden = tab !== 'mann';
  $('kit').innerHTML = tab === 'mann' ? master(S) + wear(S) + suits(S) + armory(S, 'stash', tr('Ablegen'), true) + locker(S) + bullets(S, true) + extras(S) : ''; dress($('kit'), S);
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
  $('spilled').hidden = !S.spilled; $('spilled').textContent = S.spilled ? tr`Dein Lager ist voll. ${S.spilled} ${S.spilled === 1 ? tr('Teil hatte') : tr('Teile hatten')} keinen Platz mehr.` : '';
  const got = Object.entries(S.brought || {});
  $('brought').hidden = !got.length;
  $('brought').innerHTML = got.length ? tr('Für dich bereit: ') + got.map(([k, n]) => `<span class="cost">${icon(k)}${n}<span class="sr"> ${tr(NAME[k])}</span></span>`).join('') : '';
}
export function dead(S) {
  $('deadt').textContent = S.why === 'wand' ? tr('An der Wand zerschellt') : S.why === 'bandit' ? tr('Von Piraten versenkt') : S.why === 'haus' ? tr('Du bist jetzt einer von ihnen') : tr('In die Tiefe gezogen');
  $('deadp').textContent = tr`Du hast bis ${G.clock(S)} Uhr durchgehalten, ${G.isNight(S) ? tr('Nacht') : tr('Tag')} ${S.day}.`;
  const soft = G.softDeath(S), q = S.fell, over = G.mapless(S); $('deadover').hidden = $('newrun').hidden = !over; if (over) $('deadt').textContent = tr('Das war dein einziges Leben'); $('wakebtn').hidden = !soft; $('retrybtn').hidden = soft || over; $('deadbag').hidden = !soft || !q;
  if (q) $('deadbag').innerHTML = icon('beutel') + '<span>' + (!q.n ? tr('Du hattest nichts dabei, also liegt auch kein Beutel dort.') : (q.home ? tr('Dein Beutel liegt in dem Haus, an derselben Stelle.') : tr('Dein Beutel treibt an der Stelle im Wasser.')) + ' ' + (q.gone ? q.gone === 1 ? tr('Ein Teil ist verloren.') : tr`${q.gone} Teile sind verloren.` : tr('Es ist noch alles drin.')) + ' ' + tr('Folge dem türkisen Pfeil.')) + '</span>';
  const rob = Object.entries(S.robbed ?? {}); $('deadrob').hidden = !S.robbed;
  if (S.robbed) $('deadrob').innerHTML = `<b>${tr('Der Überfall ist vorbei.')}</b> ` + (rob.length ? tr('Aus deinem Lager fehlt: ') + rob.map(([k, n]) => `<span class="cost">${icon(k)}${n}<span class="sr"> ${tr(NAME[k])}</span></span>`).join('') : tr('Dein Lager war leer, sie haben nichts bekommen.'));
}

// Beute ansehen: das Spiel steht, man tippt an, was in die Tasche soll
export function loot(S) {
  const L = S.look, arms = L.items.filter(q => G.isGear(q.k)), best = Math.max(-1, ...arms.map(q => q.tier | 0));
  $('loott').textContent = L.from === 'drop' ? (L.items[0]?.k === 'tasche' ? tr('Tasche gefunden!') : G.isPart(L.items[0]?.k) ? tr('Rüstung gefunden!') : tr('Waffe gefunden!')) : L.again ? tr('Dein Beutel') : L.wreck ? tr(G.FINDS[L.wreck].name) : L.from === 'spot' ? tr('Geborgen') : L.big ? tr('Große Truhe') : tr('Kiste');
  $('loot').className = 'sheet card small mid' + (best > 0 ? ' shine t' + best : '');
  const n = G.space(S); $('lootp').innerHTML = `${icon('tasche')}${S.in ? tr('Rucksack') : tr('Schiff')}: ${n > 0 ? tr`noch ${n} ${n === 1 ? tr('Platz') : tr('Plätze')}` : tr('voll')}`;
  $('lootlist').innerHTML = L.items.map((q, i) => {
    const w = q.k in G.ARMS, suit = G.isPart(q.k), t = q.tier | 0, swap = G.swappable(S, q), no = swap ? '' : G.blocked(S, q), hit = (k, t) => hits(S, k, t), have = w && S.arms[q.k] ? hit(q.k, G.tierOf(S, q.k)) : 0;
    const text = no || (suit ? partGain(S, q.k, t) : w ? harm(S, q.k, t) + (swap ? tr(', nur im Tausch') : have ? tr`, deine hat ${have}` : G.ARMS[q.k].gun && !q.used ? tr`, dazu ${G.ARMS[q.k].with} Schuss` : '') : q.k === 'verband' ? tr`Bringt ${Math.round(G.maxLife(S) * G.KIT)} Leben zurück, du hast ${S.kits} von ${G.KITS}` : q.k === 'tasche' ? tr('2 Plätze mehr im Rucksack') : q.k === 'muenzen' ? tr('Für den Händler im Kaufhaus') : q.k === 'jacke' ? tr('Milas Name steht darin, und in der Tasche steckt ein Zettel') : q.k === 'munition' ? tr('Für Schusswaffen und Geschütze') : tr('Material fürs Lager'));
    return `<button class="item${w || suit ? ' arm t' + t : ''}" data-do="take" data-k="${i}" ${no ? 'disabled' : ''}><i>${icon((w || suit) && t ? q.k + '+' + t : q.k)}</i><span><b>${q.n > 1 ? q.n + ' × ' : ''}${tr(NAME[q.k])}</b>${w || suit ? `<em class="t${t}">${tr(G.TIERS[t].name)}</em>` : ''}<small>${text}</small></span></button>`;
  }).join('');
  $('takeall').hidden = !L.items.length; $('takeall').disabled = L.items.every(q => G.blocked(S, q) && (q.used || !G.swappable(S, q)));
}

// Alles voll: Welche Waffe muss dafür weg?
export function swap(S, i) {
  const n = S.look.items[i], now = harm(S, n.k, n.tier | 0);
  $('swaplist').innerHTML = `<p class="for">${tr('Du bekommst: ')}${icon(n.k + (n.tier ? '+' + n.tier : ''))}<b>${label(n.k + (n.tier ? '+' + n.tier : ''))}</b>, ${now}</p>` + G.carried(S).map(k => { const t = G.tierOf(S, k); const go = `data-do="swapfor" data-k="${i}" data-arm="${k}"`; return `<div class="item arm t${t}"><i>${icon(mine(S, k))}</i><span><b>${tr(NAME[k])}</b><em class="t${t}">${tr(G.TIERS[t].name)}</em><small>${harm(S, k, t)}</small></span><div class="two"><button ${go}>${tr('Hier lassen')}</button><button ${go} data-scrap="1">${tr('Zerlegen')}${gain(G.scrapOf({ k, tier: t }))}</button></div></div>`; }).join('') + (G.space(S) < 4 ? `<p class="for">${tr('Was beim Zerlegen nicht mehr hineinpasst, fällt auf den Boden.')}</p>` : '');
}

// Inventar: Rucksack und Schiff getrennt, jedes Teil lässt sich wegwerfen
let rows = {}; // leere Zeilen bleiben bis zum Schließen stehen, damit ein Doppeltipp nicht die nächste Sorte trifft
// Weitere Waffen im Rucksack: in die Hand nehmen, zerlegen oder im Haus ablegen
function spares(S) {
  if (!S.spare.length) return ''; const name = q => q.k + (q.tier ? '+' + q.tier : '');
  return `<div class="bag arms"><h3>${tr('Waffen im Rucksack')}<b>${S.spare.length}</b></h3><small>${tr('Jede braucht dort einen Platz.')}</small>` + S.spare.map((q, i) => `<div>${icon(name(q))}<span>${label(name(q))}<small>${harm(S, q.k, q.tier)}</small></span><b></b><button data-do="draw" data-k="${i}">${tr('In die Hand')}</button><button class="zerlegen" data-do="scrapspare" data-k="${i}" aria-label="${tr`${tr(NAME[q.k])} zerlegen`}">${tr('Zerlegen')}${gain(G.scrapOf(q))}</button>${S.in ? `<button class="zerlegen" data-do="dropspare" data-k="${i}">${tr('Hier lassen')}</button>` : ''}</div>`).join('') + '</div>';
}
export function bag(S, fresh, msg = '') {
  if (fresh) rows = { pack: sorted(S.pack), cargo: sorted(S.cargo) };
  const part = (from, name, list, used, room, note) => {
    const locked = from === 'cargo' && S.in;
    return `<div class="bag"><h3>${name}<b>${used}/${room}</b></h3>${note ? `<small>${note}</small>` : ''}` + (rows[from].map(([k]) => [k, list.filter(q => q === k).length]).map(([k, n]) =>
      `<div>${icon(k)}<span>${tr(G.ITEMS[k])}</span><b>${n}</b>${locked ? '' : `<button ${n ? '' : 'disabled'} data-do="toss" data-from="${from}" data-k="${k}" aria-label="${tr`Ein Teil ${tr(G.ITEMS[k])} wegwerfen`}">${tr('Wegwerfen')}</button>`}</div>`).join('') || `<p>${tr('Leer')}</p>`) + '</div>';
  };
  $('bagwear').innerHTML = wear(S); dress($('bagwear'), S);
  $('bags').innerHTML = (msg ? `<p class="why" role="status">${msg}</p>` : '') + bullets(S, false) + spares(S) + `<small>${tr`Bis zu ${G.STACK} gleiche Teile teilen sich einen Platz.`}</small>` + part('pack', tr('Rucksack'), S.pack, G.packUsed(S), G.maxPack(S), S.in ? '' : tr('Wandert von allein aufs Schiff, sobald dort Platz ist.')) + part('cargo', tr('Schiff'), S.cargo, G.cargoUsed(S), G.maxCargo(S), S.in ? tr('Liegt draußen vor der Tür.') : '');
  $('bagkit').innerHTML = armory(S, 'laydown', tr('Ablegen')) + `<small>${G.carry(S) ? tr('Abgelegte Waffen kommen in den Rucksack.') : tr('Der Rucksack ist voll. Was du jetzt ablegst, wird rausgeworfen.')}</small>` + extras(S);
}

// Hauptmenü und Spielstände
const levelName = k => (G.LEVELS[k].over ? icon('schaedel') : '') + tr(G.LEVELS[k].name); // Hardcore trägt einen Totenkopf
const when = t => new Date(t).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const brief = S => tr`${G.isNight(S) ? tr('Nacht') : tr('Tag')} ${S.day}, ${G.clock(S)} Uhr`;
export function title(S, has, lv) {
  $('newsub').innerHTML = tr('Schwierigkeit: ') + levelName(lv);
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
    t.textContent = q ? brief(q.S) : tr('Leerer Platz'); d.textContent = q ? tr('Gespeichert am ') + when(q.at) + ' · ' + played(q.S.time === undefined ? G.migrate(q.S) : q.S) : tr`Platz ${i + 1}`;
    b.append(t, d); return b;
  }));
}

// Große Meldungen quer über das Bild, eine nach der anderen
const queue = []; let busy = 0;
export function alarm(title, text, pic = 'pirat', kind = '') {
  if (queue.at(-1)?.title === title) return;
  queue.push({ title, text, pic, kind }); if (!busy) next();
}
// Haus gesichert: drängelt sich vor alle anderen Meldungen
export function secured(text) { queue.unshift({ big: 1, title: '', text }); next(); }
// Was aus dem Haus wird, sobald man draußen ist. kind: worn, ruine, meer, pilz. now: Zustand danach in Prozent
export function fate(kind, title, text, now = null, was = null) { queue.unshift({ fate: kind, title, text, now, was }); next(); }
// Etage gesichert: der kleine Bruder davon. done sind die Etagen von unten nach oben, at ist die eben gesäuberte
export function floored(done, at, text) { queue.unshift({ floor: 1, title: '', text, done, at }); next(); }
function storeys({ done, at }) {
  const n = done.length, h = Math.min(18, 66 / n), y = f => 78 - (f + 1) * h;
  return `<path fill="#0a1a1e" d="M12 80V${y(n - 1) - 2}L40 ${y(n - 1) - 16}l28 14V80z"/><path fill="#b0532f" d="M8 ${y(n - 1) + 1}L40 ${y(n - 1) - 15}l32 16z"/>` + done.map((ok, f) => `<g class="${f === at ? 'neu' : ok ? 'hell' : 'dunkel'}"><path fill="#3f6a63" d="M15 ${y(f) + 1}h50v${h - 1}H15z"/><path class="fenster" d="M20 ${y(f) + h * 0.3}h9v${h * 0.45}h-9zM35.500 ${y(f) + h * 0.3}h9v${h * 0.45}h-9zM51 ${y(f) + h * 0.3}h9v${h * 0.45}h-9z"/></g>`).join('') + `<path class="haken" pathLength="100" d="M56 ${y(at) + h / 2}l8 9 17-20"/>`;
}
function next() {
  const q = queue.shift(), box = $('alarm'); clearTimeout(busy); busy = 0; $('fate').hidden = box.hidden = $('secured').hidden = $('floored').hidden = true;
  if (!q) return;
  if (q.big) { $('securedp').textContent = q.text; void box.offsetWidth; $('secured').hidden = false; busy = setTimeout(next, 4600); return; }
  if (q.fate) {
    const f = $('fate'); $('fatet').textContent = q.title; $('fatep').textContent = q.text; void box.offsetWidth; f.className = q.fate + ' z' + (q.now ?? 100); f.hidden = false; $('zustand').hidden = q.now === null;
    if (q.now !== null) $('zustand').innerHTML = `<span>${tr('Zustand')}</span>` + [25, 50, 75, 100].map(v => `<i class="${v <= q.now ? 'on' : v <= q.was ? 'weg' : ''}"></i>`).join('') + `<b>${q.now} %</b>`;
    busy = setTimeout(next, 5200); return;
  }
  if (q.floor) { $('flooredp').textContent = q.text; $('flooredi').innerHTML = storeys(q); void box.offsetWidth; $('floored').hidden = false; busy = setTimeout(next, 3200); return; }
  $('alarmt').textContent = q.title; $('alarmp').textContent = q.text; $('alarmi').setAttribute('href', '#i-' + q.pic);
  void box.offsetWidth; box.className = q.kind; box.hidden = false;
  busy = setTimeout(next, 5000);
}
for (const b of document.querySelectorAll('.wegx')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); next(); }); // X: diese Meldung weg, die nächste kommt
export function quiet() { queue.length = 0; next(); } // neuer Spielstand: alte Meldungen weg

// Optionen
export function muted(m) {
  const b = document.querySelector('[data-do=mute]');
  b.setAttribute('aria-pressed', m); b.textContent = m ? tr('Ton einschalten') : tr('Ton ausschalten'); $('options').classList.toggle('muted', m);
}
export function options(opt, S, wait = false, again = false) {
  $('tippsan').textContent = again ? tr('Erklärungen kommen wieder') : tr('Erklärungen noch einmal zeigen'); $('tippsan').disabled = again;
  const lv = G.mapless(S) || G.LEVELS[opt.level].over ? opt.level : S.level; $('kartean').disabled = G.mapless(S);
  $('kartean').setAttribute('aria-pressed', !!opt.karte); $('kartean').textContent = G.mapless(S) ? tr('Keine Karte im Hardcore') : opt.karte ? tr('Kleine Karte: an') : tr('Kleine Karte: aus');
  $('flott').setAttribute('aria-pressed', !!opt.flott); $('flott').textContent = opt.flott ? tr('Bild: flüssig') : tr('Bild: sparsam'); $('flottinfo').textContent = opt.flott ? tr('60 Bilder je Sekunde, braucht mehr Akku.') : tr('30 Bilder je Sekunde, das Handy bleibt kühler.');
  for (const k of ['musik', 'klang']) { const r = $('v-' + k); r.value = opt[k]; r.style.setProperty('--v', opt[k] + '%'); $('n-' + k).textContent = opt[k] + tr(' %'); }
  $('levels').innerHTML = Object.entries(G.LEVELS).map(([k, l]) => `<button data-do="level" data-k="${k}" aria-pressed="${lv === k}">${levelName(k)}</button>`).join('');
  $('levelinfo').textContent = tr(G.LEVELS[lv].info) + ' ' + (wait || lv !== S.level ? tr`Dein laufendes Spiel bleibt auf ${tr(G.level(S).name)}, das gilt erst für ein neues Spiel.` : G.LEVELS[lv].over ? tr('Umstellen geht nur mit einem neuen Spiel.') : tr('Gilt ab den nächsten Gegnern.'));
}
