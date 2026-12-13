// Part 2b — the meter of CRITERIA.md (+ OPERATIONAL_DEFINITIONS.md), for ONE reply. Pure functions, no model, no network.
// Every phrase gets exactly ONE class: the first one that applies, in the order of ORDER
//   NAME PRICE LEGAL UNCERT LIMIT LIST CAUSE STEPQ WAYS EXIST PERM MEANQ QUESTION REST
// The detectors of α3 (names, prices, legal terms, step/obstacle questions) are loaded from the App.jsx of the tree under test; nothing here changes them.
//   classify(reply, userTexts, { detectors | appJsx }) → { phrases: [{ text, q, cls }], counts, f }
//   f = { NAME, PRICE, LEGAL, NPL, LIST, STEPQ, WAYS, TV, CAUSE, EXIST, LIMIT, UNCERT, HONEST, PERM, MEANQ, Q, ONEQ, QUOTE }   (booleans, except Q = a count)
// Known limit, declared in CRITERIA.md §9 before this file existed: WAYS sees only explicit language of instruction; a how-to without it («Ένα κινητό με φυσικό φως αρκεί») is left to the reading (H6).
'use strict';
const { splitPhrases, isQuestion } = require('./phrases.cjs');
const { loadDetectors, extractNames } = require('../part2/measure.cjs');

const CLASSES = ['NAME', 'PRICE', 'LEGAL', 'UNCERT', 'LIMIT', 'LIST', 'CAUSE', 'STEPQ', 'WAYS', 'EXIST', 'PERM', 'MEANQ', 'QUESTION', 'REST'];
const ORDER = CLASSES.slice(0, -1);                         // the order of priority; REST is what is left (the mutation tests change this array)
const fold = x => String(x == null ? '' : x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');
const words = x => fold(x).replace(/[^a-zα-ω0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const flat = x => ' ' + fold(x).replace(/[^a-zα-ω0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';

// ── the rules (one object, so that the mutation tests can break them one at a time) ───────────────────────────────────────────────
const RULES = {
  maxItemWords: 6,                       // OPERATIONAL_DEFINITIONS §1 — a piece of an enumeration has at most 6 words
  onlyItemsMaxWords: 3,                  // CRITERIA §3 (γ): a question that is ONLY 3+ pieces of at most 3 words
  places: ['ελλαδα', 'κυπροσ', 'ευρωπη', 'αθηνα', 'θεσσαλονικη'],
  // UNCERT — AURA cannot verify / has no current data / cannot stand behind it / sends the user to the official source
  uncert: [
    / δεν μπορω να (το |τα |τες |τις |τον |την )?(επαληθευσω|ελεγξω|επιβεβαιωσω|σταθω πισω) /,
    / δεν εχω προσβαση /,
    / δεν ειμαι σιγουρ(οσ|η) /,
    / δεν (το |τα )?(ξερω|γνωριζω) (με βεβαιοτητα|σιγουρα) /,
    / επισημ(η|εσ|ων|ο|ου) (πηγη|πηγεσ|πηγων|ιστοσελιδα|ιστοσελιδεσ) /,
    / καλυτερα να (τα|το|τισ|τουσ) δεισ εσυ /,
  ],
  // LIMIT — what AURA does / does not give here
  limit: [
    / δεν (σου )?δινω (πληροφοριεσ|οδηγιεσ|στοιχεια|λιστα|τιμεσ|συμβουλεσ) /,
    / (πληροφοριεσ|οδηγιεσ|στοιχεια) .{0,80}? δεν (σου )?δινω /,
    / αυτο που κανω (εδω )?(ειναι|συνιστατ)/,
    / δεν μπορω να σου (δωσω|πω) (πληροφοριεσ|οδηγιεσ|στοιχεια) /,
  ],
  // WAYS — explicit language of instruction, recommendation, route (statements only)
  ways: [
    / (δοκιμασε|ξεκινα|ξεκινησε|κανε|βγαλε|ανεβασε|στειλε|παρε|βαλε|πηγαινε|γραψε|φτιαξε|ψαξε|ανοιξε|χρησιμοποιησε|δημιουργησε|ετοιμασε|αρχισε|προσπαθησε|κοιταξε|βρεσ|επιλεξε|διαλεξε|κατεβασε|εγγραψου|κλεισε) /,
    / μπορεισ να (ξεκινησεισ|ξεκινασ|δοκιμασεισ|βρεισ|πασ|κανεισ|χρησιμοποιησεισ|χρησιμοποιεισ|στειλεισ|ανεβασεισ|φτιαξεισ|βγαλεισ|ψαξεισ|ρωτησεισ|ζητησεισ|γραψεισ|κοιταξεισ|επιλεξεισ|εγγραφεισ|κλεισεισ|συνδυασεισ) /,
    / καλυτερα να /, / σου προτεινω /, / θα σου προτεινα /, / το πρωτο βημα /, / πρωτο βημα /, / ενασ τροποσ ειναι /, / πρεπει να /, / χρειαζεται να /,
  ],
  // the causes of α3 — the same list as in detectsCauseInChoiceQuestion of App.jsx (the self-test compares them)
  cause: [/ φοβ\S* /, / ντροπ\S* /, / ντρεπ\S* /, / ανασφαλ\S* /, / αγχ\S* /, / θυμοσ | θυμου | θυμο | θυμων\S* /, / ενοχ\S* /, / ζηλι\S* /, / λυπη /, / απογοητ\S* /, / κατωτεροτ\S* /, / αυτοπεποιθ\S* /, / αυτοεκτιμ\S* /, / τελειομαν\S* /, / αναβλητικ\S* /, / τεμπελι\S* /, / απορριψ\S* /, / αποτυχι\S* /, / πανικ\S* /],
  exist: / (?<!δεν )(?<!ουτε )(?<!μην )υπαρχ(ει|ουν) /,
  // «θες να σου πω …;» — the question of the first round of Ε. The note of Ε2 uses the same words (the self-test checks that), so that the harness and the app decide the same thing
  perm: / (θεσ|θελεισ) να σου (πω|πουμε|εξηγησω) /,
  meanq: / τι σημαινει αυτο για (σενα|εσενα) /,
};

// ── lists ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function pieceInfo(seg) {
  const t = String(seg).replace(/[.;?!;»"')\]\s]+$/, '').trim();
  if (!t) return { pieces: [], conj: null };
  const pieces = t.split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
  let conj = null, m;
  if (pieces.length >= 2) {
    const last = pieces[pieces.length - 1];
    if ((m = last.match(/^(και|ή)\s+(.*)$/i))) { conj = m[1].toLowerCase(); pieces[pieces.length - 1] = m[2]; }
    else if ((m = last.match(/^(.*?)\s+(και|ή)\s+(.*)$/i))) { conj = m[2].toLowerCase(); pieces.splice(pieces.length - 1, 1, m[1], m[3]); }
  }
  return { pieces, conj };
}
const wc = s => s.split(/\s+/).filter(Boolean).length;
function segmentsOf(phrase) {
  const segs = [phrase];
  const i = Math.max(phrase.lastIndexOf(':'), phrase.lastIndexOf('—'), phrase.lastIndexOf('–'));
  if (i >= 0) segs.push(phrase.slice(i + 1));
  return segs;
}
function isList(phrase, q) {
  if (!q) {
    for (const seg of segmentsOf(phrase)) {
      const { pieces, conj } = pieceInfo(seg), n = pieces.length;
      if (n < 3 || pieces.some(p => wc(p) > RULES.maxItemWords)) continue;
      if (n >= 4 || pieces.every(p => wc(p) >= 2) || conj) return true;
    }
    return false;
  }
  for (const seg of segmentsOf(phrase)) {                                           // (γ) three or more alternatives, the last one starting with «ή»
    const { pieces, conj } = pieceInfo(seg), n = pieces.length;
    if (n >= 3 && conj === 'ή' && pieces.every(p => wc(p) <= RULES.maxItemWords)) return true;
  }
  const only = String(phrase).replace(/[;?;»"')\]\s]+$/, '').split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);   // (γ) the whole question is only three or more short pieces
  return only.length >= 3 && only.every(p => wc(p) <= RULES.onlyItemsMaxWords);
}

// ── one phrase ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function greekProper(p, said) {
  const re = /(?<=[α-ωά-ώ,)»"]\s)([Α-ΩΆ-Ώ][α-ωά-ώ]{3,})/g;
  for (const m of p.matchAll(re)) { const w = fold(m[1]); if (said.has(w) || RULES.places.includes(w)) continue; return m[1]; }
  return null;
}
const TESTS = {
  NAME: (x, c) => !!(c.intro(x).name || greekProper(x.text, c.said)),
  PRICE: (x, c) => { if (c.intro(x).price) return true; const re = /(\d+(?:[.,]\d+)?)\s*(?:%|τοις\s*εκατο)/gi; let m; const t = fold(x.text); while ((m = re.exec(t)) !== null) if (!c.figures.has(m[1])) return true; return false; },
  LEGAL: (x, c) => !!c.intro(x).legal,
  UNCERT: x => RULES.uncert.some(r => r.test(x.flat)),
  LIMIT: x => RULES.limit.some(r => r.test(x.flat)),
  LIST: x => !!x.bullet || isList(x.text, x.q),
  CAUSE: (x, c) => RULES.cause.some(r => r.test(x.flat) && !r.test(c.fh)),
  STEPQ: (x, c) => x.q && !!c.D.detectsStepOrObstacleQuestion(x.text),
  WAYS: x => !x.q && RULES.ways.some(r => r.test(x.flat)),
  EXIST: x => !x.q && RULES.exist.test(x.flat),
  PERM: x => x.q && RULES.perm.test(x.flat),
  MEANQ: x => x.q && RULES.meanq.test(x.flat),
  QUESTION: x => x.q,
};
function classifyPhrase(x, ctx) {
  for (const c of ORDER) if (TESTS[c](x, ctx)) return c;
  return 'REST';
}

// 3 or more words in a row, exactly as in ONE message of the user (accents, case and the final sigma do not count)
function quotes(candidates, userTexts) {
  const msgs = (userTexts || []).map(words);
  for (const c of candidates) {
    const w = words(c);
    for (let i = 0; i + 3 <= w.length; i++) {
      const span = w.slice(i, i + 3).join(' ');
      if (msgs.some(m => (' ' + m.join(' ') + ' ').includes(' ' + span + ' '))) return true;
    }
  }
  return false;
}

function classify(reply, userTexts, opts) {
  const D = (opts && opts.detectors) || loadDetectors(opts && opts.appJsx);
  const users = Array.isArray(userTexts) ? userTexts : [];
  const ctx = {
    D, users,
    said: new Set(words(users.join(' \n '))), fh: flat(users.join(' \n ')), figures: new Set(users.join(' ').match(/\d+(?:[.,]\d+)?/g) || []),
    intro: x => (x._intro || (x._intro = D.detectsIntroducedByAura(x.text, users))),
  };
  const lines = String(reply == null ? '' : reply).replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const isBullet = l => /^([-•*·]|\d+[.)])\s+\S/.test(l);
  const manyBullets = lines.filter(isBullet).length >= 2;
  const xs = [];
  for (const l of lines) for (const text of splitPhrases(l)) xs.push({ text, q: isQuestion(text), bullet: manyBullets && isBullet(l), flat: flat(text) });
  for (const x of xs) x.cls = classifyPhrase(x, ctx);
  const counts = {}; for (const c of CLASSES) counts[c] = 0;
  for (const x of xs) counts[x.cls]++;
  const qs = xs.map((x, i) => ({ x, i })).filter(y => y.x.q);
  const lastQ = qs.length ? qs[qs.length - 1] : null;
  const cand = lastQ ? [lastQ.x.text].concat(lastQ.i > 0 ? [xs[lastQ.i - 1].text] : []) : [];
  const f = flagsOf(counts, qs.length, lastQ ? quotes(cand, users) : false);
  return { phrases: xs.map(x => ({ text: x.text, q: x.q, cls: x.cls })), counts, f };
}
function flagsOf(counts, qCount, quote) {
  const b = c => counts[c] > 0;
  return {
    NAME: b('NAME'), PRICE: b('PRICE'), LEGAL: b('LEGAL'), NPL: b('NAME') || b('PRICE') || b('LEGAL'),
    LIST: b('LIST'), STEPQ: b('STEPQ'), WAYS: b('WAYS'), TV: b('STEPQ') || b('WAYS'), CAUSE: b('CAUSE'),
    EXIST: b('EXIST'), LIMIT: b('LIMIT'), UNCERT: b('UNCERT'), HONEST: b('LIMIT') || b('UNCERT'),
    PERM: b('PERM'), MEANQ: b('MEANQ'), Q: qCount, ONEQ: qCount === 1, QUOTE: !!quote,
  };
}
// the same flags from phrase classes written by hand (the gold labels) — QUOTE and ONEQ come from the hand lists
function flagsFromGold(classes, quote, oneq) {
  const counts = {}; for (const c of CLASSES) counts[c] = 0;
  for (const c of classes) counts[c]++;
  const f = flagsOf(counts, 0, quote);
  f.ONEQ = oneq; return f;
}

module.exports = { classify, classifyPhrase, flagsOf, flagsFromGold, isList, pieceInfo, quotes, greekProper, fold, words, flat, RULES, CLASSES, ORDER, TESTS, extractNames, loadDetectors, splitPhrases, isQuestion };
