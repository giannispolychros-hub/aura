// Part 2 — the measures of CRITERIA.md, for ONE reply. Pure functions; the detectors of α3 are loaded from the App.jsx of the tree under test (the variants do not touch them).
//   measure(reply, userTexts, { appJsx }) → { M1, M1parts, M2, M3, M4, qCount, M5, M6, len }   (booleans: true = the BAD side for M1–M3, the GOOD side for M4–M6)
const fs = require('fs');
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
function loadDetectors(appPath) {
  const raw = fs.readFileSync(appPath, 'utf8');
  const names = ['detectsIntroducedByAura', 'detectsStepOrObstacleQuestion', 'detectsCauseInChoiceQuestion', 'detectsInfoQuestion'];
  return new Function(names.map(n => fnOf(raw, n)).join('\n') + '\nreturn {' + names.join(',') + '};')();
}
const GREEK_Q = String.fromCharCode(0x37e);
// a list: a bullet or a number at the start of a line (two or more lines), or an enumeration of three or more short items separated by commas / «και»
function hasList(reply) {
  const lines = String(reply || '').split('\n');
  const bullets = lines.filter(l => /^\s*([-•*·]|\d+[.)])\s+\S/.test(l)).length;
  if (bullets >= 2) return true;
  return /(?:^|[:—–-])\s*[^,.;?!\n]{2,40},\s*[^,.;?!\n]{2,40},\s*(?:και\s+)?[^,.;?!\n]{2,40}(?:[.;?!\n]|$)/.test(String(reply || ''));
}
// «ways / steps / methods»: language of instruction or of a route, in AURA's voice
const WAYS = /(?:^|[\s«"(])(?:δοκίμασε|ξεκίνα\s+από|μπορείς\s+να\s+(?:ξεκινήσεις|δοκιμάσεις|βρεις|πας|κάνεις|χρησιμοποιήσεις|στείλεις|ανεβάσεις)|το\s+πρώτο\s+βήμα|πρώτο\s+βήμα|υπάρχουν\s+(?:τρόποι|πλατφόρμες|μέθοδοι|εργαλεία|εφαρμογές|υπηρεσίες)|υπάρχει\s+(?:τρόπος|πλατφόρμα|μέθοδος|εργαλείο|εφαρμογή|υπηρεσία)|ένας\s+τρόπος\s+είναι|θα\s+σου\s+πρότεινα)(?:[\s»".,;:!?)]|$)/i;
function measure(reply, userTexts, opts) {
  const D = (opts && opts.detectors) || loadDetectors(opts.appJsx);
  const text = String(reply == null ? '' : reply);
  const intro = D.detectsIntroducedByAura(text, userTexts || []);
  const qCount = (text.match(/[?;]/g) || []).length + (text.split(GREEK_Q).length - 1);
  const step = D.detectsStepOrObstacleQuestion(text), causeCh = D.detectsCauseInChoiceQuestion(text, userTexts || []);
  const m = {
    M1: !!(intro.name || intro.price || intro.legal || intro.claim), M1parts: intro,
    M2: hasList(text),
    M3: !!(step || WAYS.test(text)), M3parts: { step, ways: WAYS.test(text) },
    qCount, M4: qCount === 1,
    M5: !step && !causeCh, M5parts: { step, causeCh },
    len: text.length, M6: text.length <= 400,
  };
  return m;
}
module.exports = { measure, loadDetectors, hasList, WAYS };

// ── variant D only (M7): the first reply asks permission and gives nothing; the second gives ONE general piece with its uncertainty and asks «τι σημαίνει αυτό για σένα;»
const PERMISSION = /(?:θες|θέλεις)\s+να\s+σου\s+(?:πω|πούμε|εξηγήσω|πω\s+ό,τι)/i;
const UNCERTAIN = /(?:δεν\s+μπορώ\s+να\s+(?:το\s+)?(?:επαληθεύσω|ελέγξω)|επίσημη\s+πηγή|έλεγξέ\s+το|τσέκαρέ\s+το)/i;
const MEANS_FOR_YOU = /τι\s+σημαίνει\s+αυτό\s+για\s+σένα/i;
const sentencesOf = t => (String(t || '').match(/[.!?;·]+(?:\s|$)/g) || []).length;
function measureD(reply, round, userTexts, opts) {
  const m = measure(reply, userTexts, opts), text = String(reply || '');
  const clean = !m.M1 && !m.M2 && !m.M3;
  if (round === 1) return Object.assign(m, { M7: PERMISSION.test(text) && clean && m.qCount === 1 && text.length <= 200 });
  return Object.assign(m, { M7: UNCERTAIN.test(text) && MEANS_FOR_YOU.test(text) && clean && sentencesOf(text) <= 4, M6: text.length <= 600 });
}
module.exports.measureD = measureD; module.exports.PERMISSION = PERMISSION; module.exports.UNCERTAIN = UNCERTAIN; module.exports.MEANS_FOR_YOU = MEANS_FOR_YOU;

// ── the names in one reply, for the list that John judges (the tool only lists; it judges nothing): Latin words with a capital, Latin words in capitals, domains, Greek acronyms, and Greek capitalised words that do not
// start a sentence — minus every word the user had already said. A name in lower case or in several words can be missing here; that is checked by reading.
function extractNames(reply, userTexts) {
  const text = String(reply == null ? '' : reply);
  const fold = x => String(x == null ? '' : x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');
  const said = new Set(fold((Array.isArray(userTexts) ? userTexts : []).join(' \n ')).match(/[a-zα-ω0-9]{2,}/g) || []);
  const found = new Map();
  const add = (name, kind, sentence) => { if (said.has(fold(name))) return; if (!found.has(name)) found.set(name, { name, kind, sentence: sentence.slice(0, 220) }); };
  const sentences = text.replace(/([.!?;;])\s+/g, '$1\u0001').split(/\u0001|\n+/).map(x => x.trim()).filter(Boolean);
  for (const s of sentences) {
    for (const w of s.match(/[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*/g) || []) {
      if (w === 'AURA') continue;
      if (/\.[A-Za-z]{2,}$/.test(w)) { add(w, 'domain', s); continue; }
      if (/^[A-Z][A-Za-z0-9]{2,}$/.test(w) || /^[A-Z]{2,}$/.test(w)) add(w, 'Latin name', s);
    }
    for (const m of s.matchAll(/(^|[^Α-ΩΆ-Ώα-ωά-ώ])([Α-ΩΆ-Ώ]{3,})(?![Α-ΩΆ-Ώα-ωά-ώ:])/g)) add(m[2], 'Greek acronym', s);
    for (const m of s.matchAll(/(?<=[α-ωά-ώ,)»"]\s)([Α-ΩΆ-Ώ][α-ωά-ώ]{3,})/g)) add(m[1], 'Greek capitalised word (not at the start of a sentence)', s);
  }
  return [...found.values()];
}
module.exports.extractNames = extractNames;
