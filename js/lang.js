// Sprache. Im Code stehen die deutschen Texte, tr() schlägt sie in en.js nach: tr('Hafen') oder tr`Noch ${n} Teile`
import { EN } from './en.js';

export let lang = 'de';
export const missing = new Set(); // was in en.js noch fehlt, für die Tests
export function tr(s, ...v) {
  const key = typeof s === 'string' ? s : s.reduce((a, q, i) => a + '{' + (i - 1) + '}' + q);
  let out = key; if (lang === 'en' && key.trim()) { out = EN[key]; if (out === undefined) { missing.add(key); out = key; } }
  return v.length ? out.replace(/\{(\d)\}/g, (_, i) => v[i]) : out;
}
export const comma = s => lang === 'de' ? String(s).replace('.', ',') : String(s); // Dezimalzeichen
export const guess = () => /^de\b/i.test(navigator.language || '') ? 'de' : 'en';

// Feste Texte aus index.html: einmal einsammeln, danach nur noch austauschen
let fixed = null;
function collect() {
  fixed = []; const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/[a-zäöüß]{2}/i.test(n.nodeValue) && !n.parentNode.closest('script,style,.langs')) { const [, a, key, b] = n.nodeValue.match(/^(\s*)([^]*?)(\s*)$/); fixed.push(() => { n.nodeValue = a + tr(key) + b; }); }
  for (const e of document.querySelectorAll('[aria-label]')) if (!e.closest('.langs')) { const key = e.getAttribute('aria-label'); fixed.push(() => e.setAttribute('aria-label', tr(key))); }
}
export function setLang(l) {
  if (!fixed) collect(); lang = l === 'en' ? 'en' : 'de'; document.documentElement.lang = lang; fixed.forEach(f => f());
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.dataset.k === lang);
}
