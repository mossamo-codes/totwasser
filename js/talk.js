// Was die Leute im Kaufhaus und auf Kehrwieder sagen und welche Antworten man hat. Die Regeln dazu stehen in quests.js
import * as Q from './quests.js';
import { buildings } from './world.js';
import { isNight, canWait, maxHull, ITEMS } from './game.js';
import { maxLife } from './house.js';
import { tr } from './lang.js';

const WHO = { nele: ['Nele', () => tr('Hält hier alles zusammen')], bosse: ['Bosse', () => tr('Händler')], yusuf: ['Yusuf', () => tr('Schiffskoch')], ada: ['Ada', () => tr('Funkerin')],
  oda: ['Oda', () => tr('Hütet das Kloster')], hinnerk: ['Hinnerk', () => tr('Fischer')], levke: ['Levke', () => tr('Händlerin')] };
const list = c => Object.entries(c).map(([k, n]) => `${n} ${tr(ITEMS[k])}`).join(', ');
const pay = k => tr`${Q.PAY[k]} Münzen`;
const days = n => n === 1 ? tr('Morgen wieder') : tr`Wieder in ${n} Tagen`;
const bye = { id: 'ende', label: () => tr('Tschüss') };

// Nebenauftrag: annehmen, Stand ansehen oder abgeben
function job(S, k, name, offer, open, done) {
  if (Q.jobDone(S, k)) return { text: done, act: { id: 'job-' + k, label: tr('Abgeben'), sub: pay(k), main: 1 } };
  if (Q.jobOn(S, k)) return { text: open };
  const n = Q.jobWait(S, k); if (n) return { act: { id: '', label: name, sub: days(n), off: 1 } };
  return Q.jobReady(S, k) ? { text: offer, act: { id: 'job-' + k, label: name, sub: pay(k), main: 1 } } : {};
}
export const wanted = S => Q.missing(S) ? tr`${S.aboard} von ${Q.CREW} an Bord. ${Q.missing(S)} warten noch, der weiße Pfeil zeigt zum nächsten Haus.` : tr`Alle ${Q.CREW} sind an Bord. Bring sie ins Kaufhaus.`;
export const deepText = S => tr`Ungeheuer im offenen Meer erledigt: ${Q.hunted(S, 'fang')} von ${S.town.jobs.fang.n}`;
export const sharkText = S => tr`Zombie-Haie erlegen: ${Q.sharks(S)} von ${Q.SHARKS}`;
const bed = S => ({ id: 'schlafen', label: tr('Bis morgen hier schlafen'), sub: canWait(S) ? tr('kostet nichts') : tr('geht ab Mitternacht'), off: !canWait(S) });
export const huntText = S => { const q = S.town.jobs.jagd; return q.what === 'kills' ? tr`Zombies erledigt: ${Q.hunted(S)} von ${q.n}` : tr`Seemonster erledigt: ${Q.hunted(S)} von ${q.n}`; };
export const kitchenText = S => tr`Yusufs Küche braucht: ${list(S.town.jobs.kueche.want)}`;
export const lightText = () => tr`Bring Nele ${list(Q.LIGHT)}`;

function nele(S) {
  const s = S.town.step, acts = [];
  let text = '';
  if (s === 'nele') { text = tr('Du kommst vom Kai, oder? Dein Licht sehen wir jede Nacht. Du suchst deine Tochter? Ada auf dem Dach hört alle Kanäle ab. Aber der zweite Stock ist voller Toter, und ohne Strom gehe ich da nicht ran. Hilf uns, dann helfen wir dir.'); acts.push({ id: 'anfang', label: tr('Was braucht ihr?'), main: 1 }); }
  else if (s === 'licht') { const ok = Q.covers(S, Q.LIGHT); text = ok ? tr('Du hast alles dabei? Dann haben wir heute Nacht wieder Licht.') : tr`Der Generator ist trocken, und die Barrikaden sind morsch. Bring mir ${list(Q.LIGHT)}. Was in deinem Lager liegt, holen meine Leute ab.`; acts.push({ id: 'licht', label: tr('Material abgeben'), sub: list(Q.LIGHT), main: ok, off: !ok }); }
  else if (s === 'retten') { const ok = Q.fetched(S); text = ok ? tr('Du hast sie alle gefunden. Ich hatte schon keine Hoffnung mehr.') : tr`Fünf von uns sind beim Suchen nicht zurückgekommen. Sie sitzen in den Häusern fest, ich habe sie dir auf der Karte markiert. ` + wanted(S); if (ok) acts.push({ id: 'gerettet', label: tr('Alle in Sicherheit bringen'), sub: pay('retten'), main: 1 }); }
  else if (s === 'dunkel') text = tr('Jetzt sind wir genug, um die Tür zu halten. Geh hoch in den zweiten Stock und mach ihn sauber. Danach ist der Weg aufs Dach frei, zu Ada.');
  else if (s === 'ada') text = tr('Du hast es wirklich geschafft. Ada wartet oben auf dem Dach auf dich.');
  else {
    const q = job(S, 'rettung', tr('Fünf Überlebende retten'), tr('Ada hat neue Hilferufe gehört. Fünf Leute sitzen in den Häusern fest. Holst du sie mit deinem Schiff?'), wanted(S), tr('Fünf Menschen mehr. Wir rücken zusammen, das geht schon.'));
    text = q.text ?? tr('Ruh dich aus. Sobald wieder jemand um Hilfe ruft, sage ich dir Bescheid.'); if (q.act) acts.push(q.act);
  }
  if (isNight(S) && s !== 'nele') acts.push(bed(S));
  return { text, acts };
}
function bosse(S) {
  const q = job(S, 'jagd', tr('Kopfgeld annehmen'), tr('Komm näher, ich beiße nicht. Ich habe Teile, Munition und manchmal etwas Besonderes unter dem Tresen. Und wer draußen aufräumt, bekommt von mir Kopfgeld.'), tr('Na, wie läuft die Jagd? ') + (Q.jobOn(S, 'jagd') ? huntText(S) : ''), tr('Sauber. Hier, das hast du dir verdient.'));
  return { text: q.text ?? tr('Schau dich um. Jeden Tag kommt neue Ware herein.'), acts: [{ id: 'laden', label: tr('Laden ansehen'), sub: tr`Du hast ${S.money} Münzen`, main: !Q.jobDone(S, 'jagd') }, ...(q.act ? [{ ...q.act, main: Q.jobDone(S, 'jagd') }] : [])] };
}
function yusuf(S) {
  const s = S.town.step;
  if (s === 'jacke') return { text: tr('Woher hast du die Jacke? Die gehört Mila! Ich war Koch auf dem Boot, mit dem sie geflohen ist. Sie saß jeden Abend bei mir in der Kombüse, und Kim hat Kakao für alle gemacht. Zeig mir den Zettel.'), acts: [{ id: 'zettel', label: tr('Den Zettel geben'), main: 1 }] };
  if (s === 'yusuf') return { text: tr('Die Seestern. Hinnerk hat also ihren Rettungsring.\n\nIch habe dir nicht alles erzählt. Ich schäme mich dafür. Gib mir etwas in die Hand, dann kann ich reden. Meine Messer liegen noch in der Küche, in der ich früher gekocht habe.'), acts: [{ id: 'messer', label: tr('Ich hole deine Messer'), main: 1 }] };
  if (s === 'messer') return { text: buildings[S.town.target]?.kind === 'hospital' ? tr('Die Küche vom Krankenhaus. Ganz oben, in der großen Truhe. Pass auf dich auf, dort war es damals schon voll.') : tr('Das Krankenhaus steht nicht mehr. Aber jemand hat die Küche ausgeräumt und alles in ein anderes Haus gebracht. Ich habe es dir markiert.'), acts: [] };
  if (s === 'suppe') return { text: tr('Meine Messer. Alle sechs. Setz dich, ich mache dir einen Teller Suppe. Und dann erzähle ich dir, wer das Boot angehalten hat.'), acts: [{ id: 'wahrheit', label: tr('Zuhören'), main: 1 }] };
  const q = job(S, 'kueche', tr('Nachschub für die Küche'), tr('Hunger? Meine Suppe hilft gegen alles. Fast alles. Wenn du mir Nachschub für die Küche bringst, zahle ich dir etwas.'), Q.jobOn(S, 'kueche') ? kitchenText(S) : '', tr('Genau das hat gefehlt. Heute gibt es für alle einen Nachschlag.')), hurt = S.life < maxLife(S);
  return { text: q.text ?? tr('Setz dich. Hier isst niemand allein.'), acts: [...(q.act ? [q.act] : []), ...(s === 'frei' ? [{ id: 'umfrage', label: tr('Sag uns, wie es war'), sub: tr('Zehn kurze Fragen zum Spiel') }] : []), { id: 'suppe', label: tr('Teller Suppe'), sub: hurt ? tr`${Q.SOUP} Münzen, volle Gesundheit` : tr('Du bist gesund'), off: !hurt || S.money < Q.SOUP }] };
}
function ada(S) {
  const s = S.town.step, church = buildings[Q.bellAt(S)]?.kind === 'church';
  if (s === 'ada' && S.story.step !== 'fertig') return { text: tr('Du kommst vom Kai? Bring erst dein Funkgerät in Gang und hör um acht Uhr abends auf Kanal 16. Danach reden wir.'), acts: [] };
  if (s === 'ada') return { text: tr('Kanal 16, jeden Abend um acht. Ein Mädchen, vielleicht neun. „Hier ist das Licht noch an.“ Ich nehme alles auf. Setz dich und hör genau hin, nicht auf sie, sondern auf das dahinter.'), acts: [{ id: 'glocke', label: tr('Aufnahme anhören'), main: 1 }] };
  if (s === 'glocke') return { text: tr('Hörst du es? Da schlägt eine Glocke. ') + (church ? tr('Und Glocken gibt es in dieser Stadt nur noch in der Kirche. Geh hin und such ganz hinten, in der großen Truhe.') : tr('Die Kirche ist eingestürzt, aber jemand hat die Glocke in ein anderes Haus gebracht. Ich habe es dir markiert. Such dort in den Truhen.')), acts: [] };
  if (s === 'jacke') return { text: tr('Eine Kinderjacke, und ein Zettel für Yusuf? Unser Koch heißt so. Er steht unten in der Küche.'), acts: [] };
  if (Q.townAt(S) > Q.PATH.indexOf('jacke') && !Q.reached(S, 'oda')) return { text: tr('Kehrwieder liegt im Osten, hinter der letzten Häuserreihe. Das Meer dort ist weit und tief. Schlangen gibt es da keine. Aber etwas anderes. Tank voll, bevor du losfährst.'), acts: [] };
  return { text: tr('Ich höre weiter jeden Kanal ab. Wenn auf Kehrwieder jemand funkt, erfährst du es zuerst.'), acts: [] };
}
/* ---------- Kehrwieder ---------- */
function oda(S) {
  const s = S.town.step, acts = [];
  let text = tr('Kehrwieder heißt die Insel, weil hier bisher jeder zurückgekommen ist. Ich halte daran fest.');
  if (s === 'oda') { text = tr('Hier legt selten jemand an. Setz dich, du bist ja ganz nass.\n\nEine Frau und ein Mädchen mit gelber Jacke? Ja. Sie waren hier.'); acts.push({ id: 'insel', label: tr('Erzähl mir alles'), main: 1 }); }
  else if (s === 'keller') text = tr('Milas Malbuch liegt unten in der Krypta, in der großen Truhe. Die Tür habe ich dir aufgeschlossen. Mach alles sauber, sonst kommst du nicht an die Truhe.');
  else if (s === 'bild') text = tr('Das ist ihr Malbuch. Blätter zur letzten Seite. Das große schwarze Schiff habe ich nie gesehen, aber Hinnerk unten am Steg kennt jedes Schiff.');
  else if (s === 'haie') text = tr('Hinnerk redet nicht viel. Aber wenn er etwas verspricht, dann hält er es.');
  else if (s !== 'frei' && Q.reached(S, 'yusuf')) text = tr('Frag euren Koch. Manche Menschen brauchen Zeit, bis sie erzählen können.');
  else if (!Q.reached(S, 'ende')) text = tr('Willkommen auf Kehrwieder. Wir sind gut dreißig Leute hier oben. Am Steg bist du sicher, und im Kloster ist es warm.');
  if (isNight(S)) acts.push(bed(S));
  return { text, acts };
}
function hinnerk(S) {
  const s = S.town.step, b = S.boat, top = maxHull(S), acts = [];
  let text = tr('Moin. Draußen jagen die Haie, sogar am Tag. Schau auf die Flosse. Wird sie schneller, dreh ab.');
  if (s === 'bild') { text = tr('Moin. Oda schickt dich? Was hast du da für ein Heft?'); acts.push({ id: 'bild', label: tr('Das Malbuch zeigen'), main: 1 }); }
  else if (s === 'haie') { const ok = Q.sharks(S) >= Q.SHARKS; text = ok ? tr('Zwei Stück. Ich habe es vom Steg aus gesehen. Warte hier, ich hole das Netz ein.') : tr('Mein Netz hängt draußen an den Bojen, und dort jagen die toten Haie. Räum zwei von ihnen weg, dann hole ich es ein. ') + (S.up.harpune < 2 || S.up.rumpf < 2 ? tr('Aber nicht mit diesem Boot. Bau erst Harpune und Rumpf am Hafen auf Stufe 2 aus. ') : '') + sharkText(S) + '.'; if (ok) acts.push({ id: 'ring', label: tr('Was ist im Netz?'), sub: pay('ring'), main: 1 }); }
  else { const q = job(S, 'fang', tr('Das Meer sicherer machen'), tr('Das offene Meer gehört noch lange nicht uns. Hol mir zwei Ungeheuer da raus, Haie oder den Kraken, und ich zahle dir etwas.'), Q.jobOn(S, 'fang') ? deepText(S) + '.' : '', tr('Heute fahren wir wieder raus. Danke dir.')); text = q.text ?? text; if (q.act) acts.push(q.act); }
  acts.push({ id: 'tanken', label: tr('Volltanken'), sub: b.fuel > 95 ? tr('Tank ist voll') : tr`${Q.FUEL} Münzen`, off: b.fuel > 95 || S.money < Q.FUEL }, { id: 'flicken', label: tr('Boot flicken'), sub: b.hp >= top ? tr('Rumpf ist heil') : tr`${Q.PATCH} Münzen`, off: b.hp >= top || S.money < Q.PATCH });
  return { text, acts };
}
const levke = S => ({ text: tr('Was das Meer anspült, verkaufe ich weiter. Was es behält, will ich gar nicht wissen.'), acts: [{ id: 'laden', label: tr('Laden ansehen'), sub: tr`Du hast ${S.money} Münzen`, main: 1 }] });
const ISLANDERS = () => [tr('Abends sitzen wir hier und zählen die Lichter drüben in der Stadt. Seit Kurzem ist deins dabei.'), tr('Das Kloster stand schon, als hier noch ein Hügel war und kein Meer.'), tr('Der Brunnen hat süßes Wasser. Frag mich nicht, warum.'), tr('Ein kleines Mädchen hat uns mal die Glocke geläutet. Schief, aber laut.'), tr('Mein Mann ist draußen beim Fischen geblieben. Ich warte trotzdem.'), tr('Auf Odas Karte sind alle Riffe eingezeichnet. Und ein Schiff, das sich bewegt.'), tr('Heute gibt es Fischsuppe. Gestern auch. Morgen auch.'), tr('Unter uns klopft es manchmal. Dann beten wir lauter.')];
const CHAT = () => ['', tr('Bosse hat manchmal Waffen unter dem Tresen. Aber nur an guten Tagen.'), tr('Früher habe ich hier Schuhe gekauft. Heute wohne ich in der Abteilung.'), tr('Der Generator schluckt mehr, als wir finden.'), tr('Nachts hört man sie über uns laufen.'), tr('Bleib am Feuer, solange du magst.'), tr('Ich zähle die Tage an der Wand. Irgendwann habe ich aufgehört.'), tr('Yusuf kocht aus drei Dosen ein Festessen.'),
  tr('Du hast mich da rausgeholt. Das vergesse ich dir nie.'), tr('Hier ist es warm. Ich hatte vergessen, wie das ist.'), tr('Halt dich von den großen Häusern fern, bis du eine gute Waffe hast.'), tr('Meine Kinder schlafen endlich wieder durch.'), tr('Wenn du noch Leute brauchst, frag mich.'), tr('Vom Dach aus sieht man dein Hafenlicht.'), tr('Hinter der Stadt soll es eine Insel geben. Kehrwieder heißt sie.'), tr('Tomaten auf dem Dach. Wer hätte das gedacht.')];
export function talk(S, who, n = 0) {
  if (who === 'gast') return { who, n, name: tr('Bewohner'), role: n > 19 ? tr('Lebt auf Kehrwieder') : tr('Lebt im Kaufhaus'), text: (n > 19 ? ISLANDERS()[n - 20] : CHAT()[n]) ?? '', acts: [bye].map(a => ({ ...a, label: a.label() })) };
  const [name, role] = WHO[who], t = { nele, bosse, yusuf, ada, oda, hinnerk, levke }[who](S);
  return { who, n, name, role: role(), text: t.text, acts: [...t.acts, { ...bye, label: bye.label() }] };
}
// Was nach einem Schritt zu hören ist
export const reply = (id, S) => ({
  licht: () => tr('Das Licht flackert, dann geht es an. Alle atmen auf.\n\nEins noch: Fünf von uns sind beim Suchen nicht zurückgekommen. Sie sitzen in den Häusern fest. Hol sie mit deinem Schiff, ich habe sie dir markiert.'),
  anfang: () => tr`Der Generator ist trocken, und die Barrikaden sind morsch. Bring mir ${list(Q.LIGHT)}. Was in deinem Lager liegt, holen meine Leute ab.`,
  gerettet: () => tr('Danke. Wirklich.\n\nJetzt sind wir genug, um die Tür zu halten. Geh hoch in den zweiten Stock und mach ihn sauber. Danach ist der Weg aufs Dach frei, zu Ada.'),
  zettel: () => tr('„Für Yusuf, der den besten Kakao macht. Wir fahren zur Insel. Sag es weiter, falls uns jemand sucht. Mila“\n\nKehrwieder. So heißt die Insel hinter der Stadt. Deine Frau und deine Tochter wollten dorthin. Ich bin vorher über Bord gegangen, mehr weiß ich nicht. Aber jetzt weißt du, wo du suchen musst. Sie liegt im Osten, weit draußen.'),
  insel: () => tr('Eine Nacht, mitten im Sturm. Kim hat unsere Pumpe geflickt, bis vier Uhr früh. Und Mila hat die Glocke geläutet, damit draußen jemand nach Hause findet.\n\nAm Morgen sind sie weitergefahren, zum Treffpunkt. Mila hat ihr Malbuch vergessen. Es liegt unten in der Krypta. Aber dort hat das Wasser die alten Gräber geöffnet, und seitdem geht keiner von uns mehr hinunter.'),
  bild: () => tr('Ein Boot, darauf zwei, die winken. Und dahinter ein Schiff, ganz schwarz gemalt.\n\nDas kenne ich. An dem Morgen lag Nebel, und es ist ihnen gefolgt. Seitdem hängt etwas in meinem Netz, draußen an den Bojen. Aber dort jagen die toten Haie. Räum zwei von ihnen weg, dann hole ich es ein.'),
  ring: () => tr('Ein Rettungsring. „Seestern“ steht darauf, so hieß ihr Boot. Und ein Stück Tau, sauber durchgeschnitten. Da ist nichts gesunken. Jemand hat das Boot festgemacht und mitgenommen.\n\nWer auf der Seestern gefahren ist, weiß auch, wer sie angehalten hat. War da nicht dieser Koch, von dem du erzählt hast?'),
  wahrheit: () => tr('Es waren Piraten. Ein schwarzes Schiff, größer als alles, was sonst hier fährt. Sie haben gefragt, wer Motoren reparieren kann, und Kim hat die Hand gehoben, damit sie Mila in Ruhe lassen. Ich wollte dazwischengehen. Da bin ich über Bord gegangen.\n\nSie haben das Boot nicht versenkt. Sie brauchen Kim. Ich glaube fest daran, dass beide leben.\n\nUnd ab heute koche ich abends bei dir am Hafen. Wer Mila holen will, braucht etwas Warmes im Bauch.'),
})[id]?.() ?? (id === 'glocke' ? ada(S).text : id === 'messer' ? yusuf(S).text : '');

/* ---------- Missionsziele ---------- */
export function chapters(S) {
  const at = Q.townAt(S), P = k => Q.PATH.indexOf(k), row = (k, text) => ({ text, done: at > P(k), now: at === P(k) });
  const c = [{ name: tr('Das alte Kaufhaus'), list: [row('hin', tr('Fahr zum alten Kaufhaus')), row('nele', tr('Sprich mit Nele im 1. Stock')), row('licht', lightText()), row('retten', tr`Rette ${Q.CREW} Überlebende aus den Häusern` + (S.town.step === 'retten' ? ` (${S.aboard}/${Q.CREW})` : '')), row('dunkel', tr('Säubere den zweiten Stock'))] }];
  if (at >= P('ada')) c.unshift({ name: tr('Die Glocke'), story: 1, list: [row('ada', tr('Sprich mit Ada auf dem Dach')), row('glocke', S.town.target == null || buildings[Q.bellAt(S)]?.kind === 'church' ? tr('Durchsuche die Kirche') : tr('Durchsuche das Haus mit der Glocke')), row('jacke', tr('Bring Yusuf den Zettel aus der Jacke'))] });
  if (at >= P('ende')) c.unshift({ name: tr('Kehrwieder'), story: 1, list: [row('ende', tr('Fahr nach Osten zur Insel Kehrwieder')), row('oda', tr('Sprich mit Oda im Kloster')), row('keller', tr('Hol Milas Malbuch aus der Krypta')), row('bild', tr('Zeig Hinnerk am Steg das Malbuch')), row('haie', S.town.step === 'haie' && Q.sharks(S) >= Q.SHARKS ? tr('Hol dir bei Hinnerk, was im Netz war') : S.town.step === 'haie' ? sharkText(S) : tr`Erlege ${Q.SHARKS} Zombie-Haie für Hinnerk`)] });
  if (at >= P('yusuf')) c.unshift({ name: tr('Ein Teller Suppe'), story: 1, list: [row('yusuf', tr('Frag Yusuf nach der Seestern')), row('messer', S.town.target != null && buildings[S.town.target]?.kind !== 'hospital' && at === P('messer') ? tr('Hol Yusufs Messer aus dem markierten Haus') : tr('Hol Yusufs Messer aus dem Krankenhaus')), row('suppe', tr('Bring Yusuf die Messer ins Kaufhaus'))] });
  return c;
}
export function jobs(S) {
  return [['rettung', () => Q.missing(S) ? tr('Überlebende retten: ') + `${S.aboard}/${Q.CREW}` : tr('Bring die Geretteten ins Kaufhaus')], ['kueche', () => kitchenText(S)], ['jagd', () => huntText(S)], ['fang', () => deepText(S)]].filter(([k]) => Q.jobOn(S, k)).map(([k, f]) => ({ text: f() + (k !== 'rettung' && Q.jobDone(S, k) ? (k === 'fang' ? tr(', abgeben bei Hinnerk') : tr(', abgeben im Kaufhaus')) : ''), done: Q.jobDone(S, k) }));
}
export const nextTown = S => chapters(S).flatMap(c => c.list).find(q => q.now)?.text ?? jobs(S)[0]?.text ?? tr('Hilf im Kaufhaus und auf Kehrwieder, bis die Spur weiterführt');
