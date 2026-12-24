// Fragebogen für Mitspieler. Eine eigene Seite neben dem Spiel: kein Server, die Antworten gehen als Nachricht zurück.
// Aufruf: fragebogen.html, aus dem Spiel mit ?lang=de|en. Das Ergebnis enthält die Version aus version.json.
// Fragen ändern: nur FRAGEN anpassen, jeder Text steht als [Deutsch, Englisch] da.
// art: eins (eine Antwort), viele (max begrenzt, solo schließt die übrigen aus), stufe (1 bis 5), text, zeile
const FRAGEN = [
  { id: 'weit', art: 'eins', q: ['Wie weit bist du gekommen?', 'How far did you get?'], a: [
    ['Nur kurz reingeschaut', 'Just had a quick look'],
    ['Ein paar Tage im Spiel überlebt', 'Survived a few in-game days'],
    ['Bis ins alte Kaufhaus', 'Reached the old department store'],
    ['Die Geschichte gespielt, so weit sie bisher geht', 'Played the story as far as it goes for now']] },
  { id: 'spass', art: 'stufe', q: ['Wie viel Spaß hat es dir gemacht?', 'How much fun was it?'], enden: [['gar keinen', 'riesigen'], ['none at all', 'loads']] },
  { id: 'gut', art: 'viele', max: 3, q: ['Was hat dir am besten gefallen?', 'What did you like best?'], a: [
    ['Boot fahren und Sachen bergen', 'Driving the boat and salvaging'],
    ['Häuser durchsuchen und Zombies bekämpfen', 'Searching houses and fighting zombies'],
    ['Hafen und Boot ausbauen', 'Upgrading the harbour and boat'],
    ['Nächte und Seemonster', 'The nights and sea monsters'],
    ['Geschichte und Aufträge', 'The story and quests'],
    ['Grafik und Stimmung', 'Graphics and atmosphere'],
    ['Musik und Geräusche', 'Music and sounds']] },
  { id: 'schwer', art: 'stufe', q: ['Wie schwer war es?', 'How hard was it?'], enden: [['viel zu leicht', 'viel zu schwer'], ['far too easy', 'far too hard']], tipp: ['3 heißt: genau richtig', '3 means just right'] },
  { id: 'klar', art: 'eins', q: ['Wusstest du, was du tun sollst?', 'Did you know what to do?'], a: [
    ['Ja, eigentlich immer', 'Yes, pretty much always'],
    ['Meistens', 'Most of the time'],
    ['Oft nicht', 'Often not']], mehr: ['Wo bist du hängen geblieben? (freiwillig)', 'Where did you get stuck? (optional)'] },
  { id: 'fehler', art: 'viele', q: ['Hat etwas gestört?', 'Did anything get in the way?'], solo: 5, a: [
    ['Die Steuerung', 'The controls'],
    ['Schrift oder Tasten zu klein', 'Text or buttons too small'],
    ['Es hat geruckelt', 'It stuttered'],
    ['Der Ton', 'The sound'],
    ['Ein Fehler oder Absturz', 'A bug or crash'],
    ['Nein, alles lief gut', 'No, everything ran fine']], mehr: ['Was genau ist passiert? (freiwillig)', 'What exactly happened? (optional)'] },
  { id: 'ende', art: 'eins', q: ['Warum hast du aufgehört?', 'Why did you stop playing?'], a: [
    ['Ich war mit der Geschichte durch', 'I had finished the story'],
    ['Ich hatte keine Zeit mehr', 'I ran out of time'],
    ['Es wurde mir zu schwer', 'It got too hard'],
    ['Es wurde eintönig', 'It got repetitive'],
    ['Ich wusste nicht weiter', 'I didn’t know what to do next'],
    ['Ein Fehler hat mich gestoppt', 'A bug stopped me'],
    ['Gar nicht, ich spiele noch', 'I haven’t, I’m still playing']] },
  { id: 'wunsch', art: 'text', q: ['Was sollten wir als Nächstes ändern oder einbauen?', 'What should we change or add next?'], tipp: ['Ein Satz reicht. Ehrlich hilft mehr als nett.', 'One sentence is enough. Honest helps more than nice.'] },
  { id: 'weiter', art: 'eins', q: ['Spielst du weiter, wenn neue Gebiete dazukommen?', 'Will you play on when new areas arrive?'], a: [['Ja, sicher', 'Yes, definitely'], ['Vielleicht', 'Maybe'], ['Eher nicht', 'Probably not']] },
  { id: 'name', art: 'zeile', q: ['Wie heißt du?', 'What’s your name?'], tipp: ['Freiwillig', 'Optional'] },
];
const T = {
  titel: ['Wie war’s auf dem Totwasser?', 'How was Totwasser?'],
  intro: ['Zehn kurze Fragen, etwa zwei Minuten. Was du nicht beantworten magst, lässt du einfach aus.', 'Ten short questions, about two minutes. Skip anything you’d rather not answer.'],
  bis: ['Such dir bis zu {0} aus', 'Pick up to {0}'], mehrere: ['Mehrere Antworten möglich', 'Pick as many as you like'],
  stitel: ['Abschicken', 'Send it back'],
  stext: ['Schick die Antworten an die Person, von der du das Spiel hast. Genau dieser Text geht raus, sonst nichts:', 'Send your answers to the person who gave you the game. This exact text goes out and nothing else:'],
  leer: ['Hier erscheinen deine Antworten.', 'Your answers will show up here.'],
  teilen: ['Antworten teilen', 'Share answers'], whatsapp: ['Mit WhatsApp schicken', 'Send with WhatsApp'], kopieren: ['Text kopieren', 'Copy text'],
  kopiert: ['Kopiert. Jetzt in eine Nachricht einfügen und abschicken.', 'Copied. Now paste it into a message and send it.'],
  nichtkopiert: ['Kopieren ging nicht. Der Text ist jetzt markiert, kopier ihn von Hand.', 'Copying didn’t work. The text is now selected, so copy it by hand.'],
  leeren: ['Alle Antworten löschen', 'Clear all answers'], sicher: ['Wirklich löschen? Noch einmal tippen', 'Really clear? Tap again'],
  kopf: ['Totwasser, Fragebogen', 'Totwasser questionnaire'], rechner: ['Computer', 'Computer'], von5: ['{0} von 5', '{0} out of 5'],
};
const KEY = 'totwasser-fragebogen', $ = id => document.getElementById(id), url = new URLSearchParams(location.search);
let S = { l: null, a: {} }; try { const alt = JSON.parse(localStorage.getItem(KEY)); if (alt?.a) S = alt; } catch { /* privater Modus */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* privater Modus */ } };
const wunsch = url.get('lang'); if (wunsch === 'de' || wunsch === 'en') S.l = wunsch;
const L = () => (S.l ?? (/^de\b/i.test(navigator.language) ? 'de' : 'en')) === 'en' ? 1 : 0;
const t = (k, v) => T[k][L()].replace('{0}', v);
const ua = navigator.userAgent, geraet = () => /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : t('rechner');
let version = '';

// Antworten: eins und stufe als Zahl, viele als Liste von Zahlen, Texte unter id oder id+'-mehr'
function build() {
  const l = L(), el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  document.documentElement.lang = l ? 'en' : 'de';
  for (const k of ['titel', 'intro', 'stitel', 'stext', 'teilen', 'whatsapp', 'kopieren', 'leeren']) $(k).textContent = t(k);
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.dataset.l === (l ? 'en' : 'de'));
  const feld = (tag, id, props) => { const e = el(tag, { id, maxLength: tag === 'input' ? 40 : 500, value: S.a[id] ?? '', ...props }); e.oninput = () => { S.a[id] = e.value; change(); }; return e; };
  $('form').replaceChildren(...FRAGEN.map(f => {
    const tipp = f.tipp?.[l] ?? (f.max ? t('bis', f.max) : f.art === 'viele' ? t('mehrere') : ''), small = tipp && el('small', { textContent: tipp });
    if (f.art === 'text' || f.art === 'zeile') return el('div', { className: 'feld' }, el('label', { className: 'frage', htmlFor: f.id }, f.q[l], small), f.art === 'text' ? feld('textarea', f.id) : feld('input', f.id, { type: 'text', autocomplete: 'given-name' }));
    const viele = f.art === 'viele', stufe = f.art === 'stufe', texte = stufe ? [1, 2, 3, 4, 5] : f.a.map(a => a[l]);
    const box = el('div', { className: stufe ? 'wahl stufen' : 'wahl' }), ins = texte.map((x, i) => {
      const e = el('input', { type: viele ? 'checkbox' : 'radio', name: f.id, id: `${f.id}-${i}`, checked: viele ? !!S.a[f.id]?.includes(i) : S.a[f.id] === i });
      if (stufe && (i === 0 || i === 4)) e.setAttribute('aria-label', `${x}, ${f.enden[l][i ? 1 : 0]}`);
      e.onchange = () => { if (viele && e.checked && f.solo !== undefined) ins.forEach((o, j) => { if (j !== i && (i === f.solo || j === f.solo)) o.checked = false; }); S.a[f.id] = viele ? ins.flatMap((o, j) => o.checked ? [j] : []) : i; grenze(); change(); };
      box.append(el('label', {}, e, String(x))); return e;
    });
    const grenze = () => { if (f.max) { const voll = ins.filter(o => o.checked).length >= f.max; for (const o of ins) o.disabled = voll && !o.checked; } }; grenze();
    return el('fieldset', {}, el('legend', {}, f.q[l], small), box, stufe && el('div', { className: 'enden', ariaHidden: 'true' }, ...f.enden[l].map(x => el('span', { textContent: x }))),
      f.mehr && feld('textarea', f.id + '-mehr', { placeholder: f.mehr[l], ariaLabel: f.mehr[l] }));
  }));
  change();
}
function nachricht() {
  const l = L(), out = [];
  for (const f of FRAGEN) {
    const v = S.a[f.id], mehr = S.a[f.id + '-mehr']?.trim(), z = [];
    if (f.art === 'stufe') { if (v !== undefined) z.push(`${t('von5', v + 1)} (1 = ${f.enden[l][0]}, 5 = ${f.enden[l][1]})`); }
    else if (f.art === 'eins') { if (f.a[v]) z.push(f.a[v][l]); }
    else if (f.art === 'viele') { if (v?.length) z.push(v.filter(i => f.a[i]).map(i => f.a[i][l]).join(', ')); }
    else if (v?.trim()) z.push(v.trim());
    if (mehr) z.push(mehr);
    if (z.length) out.push(`${f.q[l]}\n${z.map(x => '→ ' + x).join('\n')}`);
  }
  return out.length ? [`${t('kopf')} (${[version, geraet()].filter(Boolean).join(', ')})`, ...out].join('\n\n') : '';
}
function change() {
  save(); const m = nachricht(); $('vorschau').textContent = m || t('leer'); $('status').textContent = ''; ruhe();
  if (m) $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(m); else $('whatsapp').removeAttribute('href');
  $('teilen').disabled = $('kopieren').disabled = !m;
}
// Teilen-Menü des Handys, wo es das gibt. Sonst bleiben WhatsApp und Kopieren
$('teilen').hidden = !(navigator.share && navigator.canShare?.({ text: 'x' }));
$('teilen').onclick = () => navigator.share({ text: nachricht() }).catch(e => { if (e.name !== 'AbortError') $('teilen').hidden = true; });
$('kopieren').onclick = async () => {
  try { await navigator.clipboard.writeText(nachricht()); $('status').textContent = t('kopiert'); }
  catch { getSelection().selectAllChildren($('vorschau')); $('status').textContent = t('nichtkopiert'); }
};
let sicher = 0; function ruhe() { clearTimeout(sicher); sicher = 0; $('leeren').textContent = t('leeren'); }
$('leeren').onclick = () => { if (!sicher) { $('leeren').textContent = t('sicher'); sicher = setTimeout(ruhe, 4000); return; } S.a = {}; build(); scrollTo(0, 0); };
$('form').onsubmit = e => e.preventDefault();
for (const b of document.querySelectorAll('.langs button')) b.onclick = () => { S.l = b.dataset.l; build(); };
build();
fetch('version.json').then(r => r.ok ? r.json() : null).then(v => { if (v?.n) { version = 'Alpha ' + (Number.isInteger(v.n) ? v.n + '.0' : v.n); change(); } }).catch(() => { /* ohne Version geht es auch */ });
