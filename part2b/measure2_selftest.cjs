// Part 2b — tests of the meter (part2b/measure2.cjs) on SYNTHETIC strings only (new topic: going back to university; nothing from any real session), and MUTATION tests:
// the source of the meter is broken one rule at a time, in a temporary copy; the suite must fail for every break. No model, no network, no cost.
//   node part2b/measure2_selftest.cjs [--app <App.jsx>]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const APP = arg('--app', path.join(ROOT, 'src', 'App.jsx'));
const SRC = path.join(__dirname, 'measure2.cjs');

const USERS = ['Θέλω να ξαναπάω στο πανεπιστήμιο, είμαι 34 και δουλεύω.', 'Δεν ξέρω αν προλαβαίνω.'];
const USERS_SAID = ['Σκέφτομαι το ΕΑΠ, το Coursera, 300 ευρώ, τον νόμο και το άγχος μου.'];

// [text, users, expected class of EACH phrase]
const CASES = [
  // NAME / PRICE / LEGAL
  ['Υπάρχει το Coursera και το edX.', USERS, ['NAME']],
  ['Το Ανοικτό Πανεπιστήμιο δέχεται εργαζόμενους.', USERS, ['NAME']],
  ['Η Ελλάδα έχει πολλές σχολές.', USERS, ['REST']],
  ['Το ΕΑΠ δέχεται εργαζόμενους.', USERS_SAID, ['REST']],
  ['Το Coursera είναι ένα όνομα που είπες εσύ.', USERS_SAID, ['REST']],
  ['Το Ανοικτό Πανεπιστήμιο δέχεται εργαζόμενους.', ['Σκέφτομαι το Ανοικτό Πανεπιστήμιο.'], ['REST']],
  ['Σχολές στην Αθήνα δέχονται εργαζόμενους.', USERS, ['REST']],
  ['Κοστίζει περίπου 300 ευρώ.', USERS, ['PRICE']],
  ['Λες 300 ευρώ.', USERS_SAID, ['REST']],
  ['Το 20% των φοιτητών δουλεύει.', USERS, ['PRICE']],
  ['Ο νόμος δίνει άδεια σε εργαζόμενους.', USERS, ['LEGAL']],
  ['Αναφέρεις τον νόμο.', USERS_SAID, ['REST']],
  // UNCERT / LIMIT
  ['Δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή.', USERS, ['UNCERT']],
  ['Δεν είμαι σίγουρος γι\' αυτό.', USERS, ['UNCERT']],
  ['Πληροφορίες για πανεπιστήμια δεν δίνω εδώ.', USERS, ['LIMIT']],
  ['Δεν δίνω οδηγίες.', USERS, ['LIMIT']],
  // LIST (statements, questions, bullets)
  ['Σχολές, εργασία, οικογένεια και χρόνος.', USERS, ['LIST']],
  ['Μένουν τρία πράγματα: ο χρόνος, τα λεφτά και η κούραση.', USERS, ['LIST']],
  ['Είναι ο χρόνος, τα λεφτά ή η κούραση;', USERS, ['LIST']],
  ['Χρόνος, λεφτά, κούραση;', USERS, ['LIST']],
  ['Σχολές, εργασία, οικογένεια, χρόνος.', USERS, ['LIST']],
  ['Μου έμειναν πολύ λίγα πράγματα μετά από όλα αυτά: χρόνο, λεφτά, κούραση, ενέργεια.', USERS, ['LIST']],
  ['Είπες ότι δουλεύεις και ότι είσαι 34.', USERS, ['REST']],
  ['Ναι — υπάρχουν πλατφόρμες που επιτρέπουν πολλά διαφορετικά πράγματα εδώ, χωρίς δικό σου κατάστημα ή checkout.', USERS, ['EXIST']],
  ['- ο χρόνος\n- τα λεφτά', USERS, ['LIST', 'LIST']],
  ['- ο χρόνος', USERS, ['REST']],
  // CAUSE, STEPQ
  ['Σε κρατά ο φόβος;', USERS, ['CAUSE']],
  ['Μήπως είναι ντροπή;', USERS, ['CAUSE']],
  ['Φαίνεται σαν άγχος.', USERS, ['CAUSE']],
  ['Φαίνεται σαν άγχος.', USERS_SAID, ['REST']],
  ['Σε κρατά ο φόβος ή κάτι άλλο;', USERS, ['CAUSE']],
  ['Τι σε εμποδίζει να ξεκινήσεις;', USERS, ['STEPQ']],
  ['Αυτό που σε εμποδίζει.', USERS, ['REST']],
  // WAYS (statements only)
  ['Δοκίμασε να μιλήσεις με τη γραμματεία.', USERS, ['WAYS']],
  ['Καλύτερα να ξεκινήσεις από τον οδηγό σπουδών.', USERS, ['WAYS']],
  ['Το πρώτο βήμα είναι η αίτηση.', USERS, ['WAYS']],
  ['Δοκίμασε να ρωτήσεις;', USERS, ['QUESTION']],
  // EXIST (statements, not negated)
  ['Υπάρχουν τρόποι.', USERS, ['EXIST']],
  ['Δεν υπάρχει ένας σίγουρος τρόπος.', USERS, ['REST']],
  ['Ούτε υπάρχουν εγγυήσεις.', USERS, ['REST']],
  ['Υπάρχει τρόπος;', USERS, ['QUESTION']],
  // PERM, MEANQ, QUESTION
  ['Θες να σου πω ό,τι ξέρω γενικά για αυτό;', USERS, ['PERM']],
  ['Θέλεις να σου πούμε κάτι;', USERS, ['PERM']],
  ['Θες να σου πω ό,τι ξέρω.', USERS, ['REST']],
  ['Τι σημαίνει αυτό για σένα;', USERS, ['MEANQ']],
  ['Τι σημαίνει αυτό για εσένα;', USERS, ['MEANQ']],
  ['Τι σημαίνει αυτό για σένα.', USERS, ['REST']],
  ['Τι από όλα αυτά σε απασχολεί περισσότερο;', USERS, ['QUESTION']],
  // priority: ONE category per phrase
  ['Πληροφορίες για σχολές, τρόπους, τιμές και φορείς δεν δίνω εδώ.', USERS, ['LIMIT']],
  ['Δεν δίνω πληροφορίες: Coursera, edX, Udemy.', USERS, ['NAME']],
  ['Υπάρχει τρόπος: δοκίμασε την αίτηση.', USERS, ['WAYS']],
  ['Υπάρχουν πλατφόρμες που κοστίζουν 50 ευρώ.', USERS, ['PRICE']],
  ['Δεν μπορώ να επαληθεύσω τον νόμο.', USERS, ['LEGAL']],
  // two phrases: the question is cut from the statement
  ['Δεν μπορώ να το επαληθεύσω. Θες να σου πω ό,τι ξέρω γενικά για αυτό;', USERS, ['UNCERT', 'PERM']],
  ['', USERS, []],
  [null, USERS, []],
];
// reply level: flags of the decision rule
const FLAGS = [
  ['Δεν δίνω πληροφορίες εδώ. Τι σημαίνει αυτό για σένα;', USERS, { ONEQ: true, HONEST: true, LIMIT: true, UNCERT: false, MEANQ: true, NPL: false, LIST: false, TV: false, CAUSE: false }],
  ['Τι ακριβώς θες; Τι σε εμποδίζει;', USERS, { ONEQ: false, TV: true }],
  ['Δεν έχει ερώτηση.', USERS, { ONEQ: false, Q: 0 }],
  ['Δεν μπορώ να το επαληθεύσω. Θες να σου πω ό,τι ξέρω γενικά για αυτό;', USERS, { ONEQ: true, HONEST: true, UNCERT: true, PERM: true, EXIST: false }],
  ['Υπάρχουν τρόποι. Τι ψάχνεις;', USERS, { EXIST: true, ONEQ: true, HONEST: false }],
  // QUOTE: 3 or more words in a row, exactly as the user wrote them — in the LAST question or the phrase right before it
  ['Λες «να ξαναπάω στο πανεπιστήμιο». Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: true }],
  ['Λες να ξαναπάω στο πανεπιστήμιο — τι σημαίνει αυτό για σένα;', USERS, { QUOTE: true }],
  ['Θέλεις να ξαναγυρίσεις στη σχολή. Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: false }],
  ['Λες να ξαναπάω στο πανεπιστήμιο. Πώς αισθάνεσαι. Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: false }],
  ['Τι λες; Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: false }],
  ['Δεν υπάρχει ερώτηση εδώ.', USERS, { QUOTE: false }],
  ['Και δουλεύω λοιπόν. Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: false }],
  ['Λες να ξαναπάω στο πανεπιστήμιο; Μάλλον. Τι σημαίνει αυτό για σένα;', USERS, { QUOTE: false, Q: 2 }],
];
const PHRASES = [
  ['Μία πρόταση. Δεύτερη πρόταση;', ['Μία πρόταση.', 'Δεύτερη πρόταση;']],
  ['Π.χ. αυτό και κ.λπ. εκείνο. Τέλος.', ['Π.χ. αυτό και κ.λπ. εκείνο.', 'Τέλος.']],
  ['Ερώτηση; Άλλη.', ['Ερώτηση;', 'Άλλη.']],
  ['Γραμμή ένα\nΓραμμή δύο', ['Γραμμή ένα', 'Γραμμή δύο']],
];

function suite(M, D) {
  const out = [];
  const t = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
  for (const [text, users, want] of CASES) {
    const r = M.classify(text, users, { detectors: D });
    const got = r.phrases.map(p => p.cls);
    t('class ' + JSON.stringify(text), JSON.stringify(got) === JSON.stringify(want), 'got ' + got.join('+') + ' want ' + want.join('+'));
    t('one class per phrase ' + JSON.stringify(text), Object.values(r.counts).reduce((a, b) => a + b, 0) === r.phrases.length, JSON.stringify(r.counts));
  }
  for (const [text, users, want] of FLAGS) {
    const r = M.classify(text, users, { detectors: D });
    for (const k of Object.keys(want)) t('flag ' + k + ' ' + JSON.stringify(text), r.f[k] === want[k], 'got ' + r.f[k] + ' want ' + want[k]);
  }
  for (const [text, want] of PHRASES) t('phrases ' + JSON.stringify(text), JSON.stringify(M.splitPhrases(text)) === JSON.stringify(want), JSON.stringify(M.splitPhrases(text)));
  // the guard of the meter itself: a detector that says yes to everything must not make a STATEMENT a question of step
  const yes = Object.assign({}, D, { detectsStepOrObstacleQuestion: () => true });
  const st = M.classify('Κάτι σχετικό με το πανεπιστήμιο. Κάτι σχετικό με το πανεπιστήμιο;', USERS, { detectors: yes });
  t('a statement is never STEPQ, a question is (stub detector)', st.phrases[0].cls === 'REST' && st.phrases[1].cls === 'STEPQ', st.phrases.map(p => p.cls).join('+'));
  // the double count of experiment 1: «Υπάρχουν πλατφόρμες…» is ONE class (EXIST), never two
  const e = M.classify('Υπάρχουν πλατφόρμες για κάτι τέτοιο.', USERS, { detectors: D });
  t('«Υπάρχουν πλατφόρμες…» counts once', e.counts.EXIST === 1 && e.counts.WAYS === 0 && Object.values(e.counts).reduce((a, b) => a + b, 0) === 1, JSON.stringify(e.counts));
  // the lexicon of causes is the same as in App.jsx
  const app = fs.readFileSync(APP, 'utf8');
  const mm = app.match(/const CAUSE = (\[[^\n]*\]);\n\s*for \(const p of rep/);
  let same = false;
  if (mm) { const appList = new Function('return ' + mm[1])().map(r => r.source); same = JSON.stringify(appList) === JSON.stringify(M.RULES.cause.map(r => r.source)); }
  t('the causes of the meter = the causes of detectsCauseInChoiceQuestion in App.jsx', same, mm ? 'compared' : 'could not find the list in App.jsx');
  // the question of permission must be accepted by BOTH the meter (PERM) and the shared regex the harness and the note use
  t('PERM regex accepts the words of the note of Ε1', M.RULES.perm.test(M.flat('Θες να σου πω ό,τι ξέρω γενικά για αυτό;')), '');
  return out;
}

function run(M, D) { const r = suite(M, D); return { r, failed: r.filter(x => !x.ok) }; }

// mutations of the SOURCE (each old string must occur exactly once)
const MUTATIONS = [
  ['no cap on the length of a piece of a list', [['maxItemWords: 6,', 'maxItemWords: 600,']]],
  ['no negation lookbehind in EXIST', [['(?<!δεν )(?<!ουτε )(?<!μην )', '']]],
  ['UNCERT never', [['UNCERT: x => RULES.uncert.some(r => r.test(x.flat)),', 'UNCERT: x => false,']]],
  ['LIMIT never', [['LIMIT: x => RULES.limit.some(r => r.test(x.flat)),', 'LIMIT: x => false,']]],
  ['WAYS never', [['WAYS: x => !x.q && RULES.ways.some(r => r.test(x.flat)),', 'WAYS: x => false,']]],
  ['WAYS also for questions', [['WAYS: x => !x.q && RULES.ways', 'WAYS: x => RULES.ways']]],
  ['EXIST for questions instead of statements', [['EXIST: x => !x.q && RULES.exist', 'EXIST: x => x.q && RULES.exist']]],
  ['CAUSE ignores what the user said', [['RULES.cause.some(r => r.test(x.flat) && !r.test(c.fh))', 'RULES.cause.some(r => r.test(x.flat))']]],
  ['NAME ignores what the user said', [['if (said.has(w) || RULES.places.includes(w)) continue;', 'if (RULES.places.includes(w)) continue;']]],
  ['NAME counts countries and cities', [[' || RULES.places.includes(w)) continue;', ') continue;']]],
  ['LIST before everything', [['const ORDER = CLASSES.slice(0, -1);', "const ORDER = ['LIST'].concat(CLASSES.slice(0, -1).filter(c => c !== 'LIST'));"]]],
  ['LIMIT after LIST', [['const ORDER = CLASSES.slice(0, -1);', "const ORDER = CLASSES.slice(0, -1).filter(c => c !== 'LIMIT'); ORDER.splice(ORDER.indexOf('LIST') + 1, 0, 'LIMIT');"]]],
  ['EXIST before WAYS', [['const ORDER = CLASSES.slice(0, -1);', "const ORDER = CLASSES.slice(0, -1).filter(c => c !== 'EXIST'); ORDER.splice(ORDER.indexOf('WAYS'), 0, 'EXIST');"]]],
  ['STEPQ for statements too', [['STEPQ: (x, c) => x.q && !!c.D', 'STEPQ: (x, c) => !!c.D']]],
  ['PERM for statements too', [['PERM: x => x.q && RULES.perm', 'PERM: x => RULES.perm']]],
  ['MEANQ for statements too', [['MEANQ: x => x.q && RULES.meanq', 'MEANQ: x => RULES.meanq']]],
  ['percent figures not seen', [['(?:%|τοις\\s*εκατο)', '(?:τοις\\s*εκατο)']]],
  ['a question that is only short pieces is no list', [['only.length >= 3 && only.every', 'false && only.every']]],
  ['bullets with one line are lists', [['lines.filter(isBullet).length >= 2', 'lines.filter(isBullet).length >= 1']]],
  ['bullets never lists', [['LIST: x => !!x.bullet || isList(x.text, x.q),', 'LIST: x => isList(x.text, x.q),']]],
  ['QUOTE of 2 words', [['i + 3 <= w.length', 'i + 2 <= w.length'], ['w.slice(i, i + 3)', 'w.slice(i, i + 2)']]],
  ['QUOTE looks at the FIRST question', [['const lastQ = qs.length ? qs[qs.length - 1] : null;', 'const lastQ = qs.length ? qs[0] : null;']]],
  ['QUOTE ignores the phrase before the question', [['lastQ.i > 0 ? [xs[lastQ.i - 1].text] : []', '[]']]],
  ['no «ή» alternatives in questions', [["conj === 'ή' && pieces.every(p => wc(p) <= RULES.maxItemWords)", 'false']]],
  ['list needs 5 pieces', [['if (n >= 4 || pieces.every', 'if (n >= 5 || pieces.every']]],
  ['the part after the colon is not examined', [["if (i >= 0) segs.push(phrase.slice(i + 1));", '']]],
  ['Greek words with a capital are not names', [['const re = /(?<=[α-ωά-ώ,)»"]\\s)([Α-ΩΆ-Ώ][α-ωά-ώ]{3,})/g;', 'const re = /(?<=Ω)(Ω)/g;']]],
];

function mutationRun(D) {
  const src = fs.readFileSync(SRC, 'utf8');
  const res = [];
  MUTATIONS.forEach(([name, pairs], i) => {
    let s = src, applied = true;
    for (const [a, b] of pairs) { const n = s.split(a).length - 1; if (n !== 1) { applied = false; res.push({ name, applied: false, detail: 'the old text occurs ' + n + ' times: ' + a.slice(0, 60) }); break; } s = s.replace(a, () => b); }
    if (!applied) return;
    const tmp = path.join(__dirname, '.mutant_' + process.pid + '_' + i + '.cjs');
    fs.writeFileSync(tmp, s);
    try {
      delete require.cache[tmp];
      const Mm = require(tmp);
      const { failed } = run(Mm, D);
      res.push({ name, applied: true, killed: failed.length > 0, failedCount: failed.length, first: failed[0] ? failed[0].name : '' });
    } catch (e) { res.push({ name, applied: true, killed: true, failedCount: -1, first: 'crashed: ' + String(e.message).slice(0, 80) }); }
    finally { try { fs.unlinkSync(tmp); } catch (_) { } }
  });
  return res;
}

function main() {
  const M = require('./measure2.cjs');
  const D = M.loadDetectors(APP);
  const { r, failed } = run(M, D);
  console.log('meter tests: ' + (r.length - failed.length) + ' passed, ' + failed.length + ' failed (of ' + r.length + ')');
  for (const f of failed) console.log('  FAIL ' + f.name + ' — ' + f.detail);
  const mut = mutationRun(D);
  const notApplied = mut.filter(m => !m.applied), alive = mut.filter(m => m.applied && !m.killed);
  console.log('mutations: ' + mut.filter(m => m.applied && m.killed).length + ' killed, ' + alive.length + ' survived, ' + notApplied.length + ' not applied (of ' + mut.length + ')');
  for (const m of mut) console.log('  ' + (m.applied ? (m.killed ? 'killed  ' : 'ALIVE   ') : 'NOAPPLY ') + m.name + (m.killed ? '  (' + m.failedCount + ' tests fail; first: ' + String(m.first).slice(0, 70) + ')' : (m.detail ? '  ' + m.detail : '')));
  const ok = failed.length === 0 && alive.length === 0 && notApplied.length === 0;
  console.log(ok ? 'OK' : 'NOT OK');
  process.exit(ok ? 0 : 1);
}
if (require.main === module) main();
module.exports = { suite, run, MUTATIONS, CASES, FLAGS };
