// Kurz erklärt: Kommt ein Minispiel, ein Ereignis oder ein neuer Gegner zum ersten Mal vor, hält das Spiel an und sagt, wie es geht.
// when: ab wann. now: sofort, auch über einer großen Meldung. Alle anderen warten, bis die Meldung weg ist
import * as G from './game.js';
import * as Coach from './coach.js';

const near = (S, q, r) => Math.hypot(q.x - S.boat.x, q.y - S.boat.y) < r, foe = (S, f) => !!S.in && S.in.z.some(f), boss = kind => S => foe(S, z => z.kind === kind && z.awake);
const sea = S => !S.in && !S.salv && !S.unl && !S.moor, house = S => S.in && !G.safe(S), game = g => S => S.salv?.g === g;
const TIPPS = [
  // Minispiele
  { id: 'ring', now: 1, icon: 'schrott', when: S => game('ring')(S) && !Coach.on(S), title: 'Bergen: der Zeiger', text: 'Ein Zeiger läuft im Kreis. Tippe, wenn er im hellen Feld ist, dann bist du schneller fertig. Daneben tippen macht Lärm.' },
  { id: 'winde', now: 1, icon: 'schrott', when: game('winde'), title: 'Bergen: die Seilwinde', text: 'Halte „Ziehen“ gedrückt und lass wieder los, so bleibt die Spannung im hellen Feld. Wird das Seil zu straff, rutscht es ab.' },
  { id: 'haken', now: 1, icon: 'schrott', when: game('haken'), title: 'Bergen: der Haken', text: 'Der Haken gleitet auf zwei Bahnen am Wrack entlang. Tippe, um die Bahn zu wechseln, und weich den rostigen Kanten aus.' },
  { id: 'schloss', now: 1, icon: 'truhe', when: game('schloss'), title: 'Bergen: das Schloss', text: 'Dreh mit dem Finger am Schloss. Je heller es leuchtet, desto näher bist du dran. Leuchtet es ganz hell, tippe auf „Öffnen“. Nach drei Fehlern klemmt es bis morgen.' },
  { id: 'wrack', icon: 'schrott', when: S => sea(S) && G.canSalvage(S) && G.findOf(S.spots[G.nearSpot(S)]).big, title: 'Ein besonderes Wrack', text: 'Es ist schwerer zu bergen und besteht aus mehreren Teilen, dafür ist die Beute viel besser. Geschaffte Teile bleiben geschafft, auch wenn du wegfährst.' },
  // Gegner im Haus
  { id: 'knaeuel', now: 1, icon: 'brechstange', when: boss('knaeuel'), title: 'Endgegner: das Knäuel', text: 'Leuchtet es rot auf, wälzt es sich gleich geradeaus los. Lauf zur Seite. Prallt es gegen die Wand, ist es kurz offen: Dann schlag zu.' },
  { id: 'banshee', now: 1, icon: 'geist', when: boss('banshee'), title: 'Endgegner: die Banshee', text: 'Wächst um sie ein roter Ring, schreit sie gleich. Lauf aus dem Ring oder hinter ein Möbel. Nach dem Schrei ist sie erschöpft: Schlag zu. Ihre Irrwische kannst du wegschlagen.' },
  { id: 'irrlicht', now: 1, icon: 'licht', when: boss('irrlicht'), title: 'Endgegner: das Irrlicht', text: 'Es wird dunkel, und drei Lichter schweben umher. Nur eins brennt ruhig und warm. Halte deine Lampe darauf, dann siehst du ihn. Wird sein Licht groß und hell, springt er: Lauf zur Seite.' },
  { id: 'waechter', now: 1, icon: 'brechstange', when: boss('waechter'), title: 'Endgegner: der Einsatzleiter', text: 'Sein Schild hält von vorn alles ab. Triff ihn von hinten oder wenn er rot aufleuchtet.' },
  { id: 'rektor', now: 1, icon: 'brechstange', when: boss('rektor'), title: 'Endgegner: der Rektor', text: 'Mit seiner Glocke ruft er Tote herbei. Räum sie schnell weg und weich aus, wenn er rot aufleuchtet.' },
  { id: 'panzer', now: 1, icon: 'brechstange', when: boss('panzer'), title: 'Endgegner: die Riesenkrabbe', text: 'Leuchtet sie rot auf, lauf zur Seite. Sie stürmt nur geradeaus und braucht danach einen Moment.' },
  { id: 'horcher', now: 1, icon: 'ohr', when: S => foe(S, z => z.kind === 'jaeger'), title: 'Der Horcher', text: 'Er ist blind, aber er hört jeden Schritt und jeden Schuss. Steh still, dann verliert er dich. Willst du kämpfen, weich seinem Hieb aus: Danach taumelt er.' },
  { id: 'wandlung', now: 1, icon: 'mond', when: S => foe(S, z => z.turning > 0 || z.mut), title: 'Die Zombies verwandeln sich', text: 'Nachts erwacht der Pilz in ihnen. Sie sind dann schneller, halten mehr aus und treffen härter. Am Morgen ist es vorbei.' },
  // Im Haus
  { id: 'falle', now: 1, icon: 'ohr', when: S => S.in?.wave && G.planOf(S).trap && G.floorOf(S).trap, title: 'Eine Falle', text: 'Gleich kommen viele Zombies auf einmal. Stell dich in eine Tür oder einen Gang, dann kommen sie nacheinander zu dir.' },
  { id: 'tresor', icon: 'truhe', when: S => house(S) && G.nearVault(S), title: 'Die Panzertür', text: 'Dahinter liegt besonders gute Beute. Den Schlüssel trägt einer der großen Zombies auf dieser Etage, über ihm schwebt ein goldener Schlüssel.' },
  { id: 'leer', icon: 'truhe', when: S => S.in && S.houses[S.in.i]?.clear, title: 'Haus geschafft', text: 'Sobald du draußen bist, entscheidet der Zufall: Das Haus bröckelt und verliert Beute, es versinkt im Meer, oder die Pilze holen es sich zurück. Überwucherte Häuser füllen sich nach ein paar Tagen wieder.' },
  { id: 'kugeln', icon: 'munition', when: S => (S.in || sea(S)) && S.ammo < 4 && !(S.in && G.threat(S, 220)) && G.scrapFor(S) >= G.AMMO_COST && G.carried(S).some(k => G.ARMS[k].gun), title: 'Munition herstellen', text: 'Unterwegs findest du nur wenig Munition. Im Inventar machst du aus Schrott neue. Spar die Kugeln für schwere Gegner und nimm für den Rest eine Nahkampfwaffe.' },
  // Auf dem Wasser
  { id: 'nacht', icon: 'mond', when: S => sea(S) && G.isNight(S), title: 'Die Nacht', text: 'Im Wasser jagen jetzt Seemonster, und sie hören deinen Motor. Fahr langsam oder bleib stehen, dann finden sie dich schlechter. Am Hafen bist du sicher.' },
  { id: 'nebel', icon: 'nebel', when: S => sea(S) && G.foggy(S), title: 'Nebel', text: 'Du siehst kaum etwas, und auch am Tag ist es jetzt so gefährlich wie nachts. Die Pfeile auf den Signalbojen zeigen zum Hafen.' },
  { id: 'schlange', now: 1, icon: 'harpune', when: S => !S.in && S.sea.some(q => q.kind !== 'hai' && near(S, q, 260)), title: 'Eine Seeschlange', text: 'Dreh das Licht deines Bootes auf sie, das vertreibt sie mit der Zeit. Schießt sie auf dich zu, bricht nur ein Treffer mit der Harpune den Angriff ab.' },
  { id: 'krake', now: 1, icon: 'harpune', when: S => !S.in && !!S.kraken, title: 'Der Krake', text: 'Unter dir taucht etwas auf. Fahr sofort aus dem Ring heraus, bevor er sich schließt.' },
  { id: 'hai', now: 1, icon: 'harpune', when: S => !S.in && (S.sea.some(q => q.kind === 'hai') || (S.guard?.list ?? []).some(q => near(S, q, 420))), title: 'Zombie-Haie', text: 'Sie kreisen um die Insel und jagen dich, wenn du ihnen zu nahe kommst. Warte, bis eine Flosse vorbei ist, oder wehr dich mit der Harpune. Am Steg bist du sicher.' },
  { id: 'patrouille', icon: 'pirat', when: S => sea(S) && S.bandits.some(q => q.mode === 'patrol' && near(S, q, 620)), title: 'Piratenpatrouille', text: 'Sie suchen dich. Halte Abstand oder versteck dich hinter Häusern. Über dem Boot steht ein Fragezeichen, wenn sie dich bemerken, und ein Ausrufezeichen, wenn sie dich jagen.' },
  { id: 'ueberfall', icon: 'pirat', when: S => S.bandits.some(q => q.mode === 'raid'), title: 'Überfall auf den Hafen', text: 'Die Piraten wollen dein Lager plündern, und das in mehreren Wellen. Schieß mit der Harpune oder ramm sie. Fliehen sie mit Beute, versenk sie, dann treibt alles im Wasser.' },
  { id: 'beutel', icon: 'beutel', when: S => sea(S) && G.bags(S).length > 0, title: 'Dein Beutel', text: 'Beim Sterben ist deine Beute liegen geblieben. Der türkise Pfeil zeigt dir, wo. Hol sie dir zurück.' },
];
export const seen = {}; // was auf diesem Gerät schon erklärt wurde
export const forget = () => { for (const k in seen) delete seen[k]; };
// Die nächste fällige Erklärung. busy: Gerade steht eine große Meldung im Bild
export function due(S, busy) {
  const q = TIPPS.find(q => !seen[q.id] && (q.now || !busy) && q.when(S)); if (q) seen[q.id] = 1; return q ?? null;
}
export const all = TIPPS;
