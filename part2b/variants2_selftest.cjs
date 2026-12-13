// Self-test of the three variants of experiment 2 (part2b/variants2.cjs), at $0 and with no browser. It proves, on the App.jsx of the base, that:
//   · A is the base byte for byte; Γ and Ε apply their patches (every anchor exactly once) and carry exactly the notes of CRITERIA.md §1, with no forbidden character in a note;
//   · the Ε-patched App.jsx still PARSES (esbuild, jsx loader);
//   · the functions the patch adds (permissionWasAskedBefore, infoQuestionNoteKind) do what the criteria say, on a battery of strings — including the gates (not Stage A, root confirmed, safety path, DISTRESS → no note);
//   · the notes have the content the criteria ask for (the exact permission question, the exact meaning question, the instruction not to give a name/price/number/list/way/step/cause);
//   · the guard of api/aura.js (fingerprints) accepts the notes, and the core prompt stays byte-identical (that part is checked by make_trees2.cjs and by the harness; here only the text of the notes).
//   node variants2_selftest.cjs [path to the base App.jsx]      (exit 0 = every check passed)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const V = require('./variants2.cjs');
const P1 = require('../part2/variants.cjs');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..', 'src', 'App.jsx'));
const base = fs.readFileSync(APP, 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '   <- ' + (extra || ''))); };
const count = (t, s) => t.split(s).length - 1;
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };

const A = V.applyVariant2('A', base), G = V.applyVariant2('G', base), E = V.applyVariant2('E', base);

// ── 1. what each variant is ───────────────────────────────────────────────────────────────────────────────────────────────────────
ok('A is the base byte for byte', A === base);
ok('G differs from the base and equals the applyVariant(C) of experiment 1', G !== base && G === P1.applyVariant('C', base));
ok('G carries the note of experiment 1 (844 characters, sha256 2aadc13f…)', P1.NOTE_C.length === 844 && crypto.createHash('sha256').update(P1.NOTE_C).digest('hex') === '2aadc13fc93ba83e9ba257fd4ba4afb9abba3a77009595e9a73a7f244be98ade' && V.NOTE_G === P1.NOTE_C);
ok('G: its marker appears exactly once in App.jsx, and neither E marker', count(G, V.MARKERS.G) === 1 && count(G, V.MARKERS.E1) === 0 && count(G, V.MARKERS.E2) === 0);
ok('E: E1 and E2 markers exactly once each, and not the G marker', count(E, V.MARKERS.E1) === 1 && count(E, V.MARKERS.E2) === 1 && count(E, V.MARKERS.G) === 0);
ok('E is longer than the base by the helper, the context and the suffix only (the diff has exactly three places)', (() => {
  const a = base.split('\n'), b = E.split('\n'); let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const added = b.length - a.length; return added > 0 && E.replace(V.HELPER_E, '').replace(V.INFOCTX_E, '').replace('gatesCtx, roundTypeCtx, closingDriftCtx, infoQuestionCtx, stageAFirstReplyCtx', 'gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx') === base;
})());
ok('E: the helper is inserted exactly once (a patch is applied once per tree)', count(E, 'function permissionWasAskedBefore(') === 1 && count(E, 'function infoQuestionNoteKind(') === 1);
for (const [k, n] of [['E1', V.NOTE_E1], ['E2', V.NOTE_E2], ['G', V.NOTE_G]]) {
  ok('the note ' + k + ' has no double quote, backslash, line break or «${»', !/["\\\n\r]|\$\{/.test(n));
  ok('the note ' + k + ' opens with «[» and capital letters (the guard of api/aura.js reads the opening), and ends with «]»', /^\[[A-Z]{3,}/.test(n) && n.endsWith(']'));
  ok('the note ' + k + ' appears in the patched App.jsx verbatim inside a double-quoted string', count(k === 'G' ? G : E, '"\\n' + n + '\\n"') === 1);
}
ok('E: the three notes have different openings (the guard and the harness tell them apart)', new Set([V.NOTE_E1.slice(0, 40), V.NOTE_E2.slice(0, 40), V.NOTE_G.slice(0, 40)]).size === 3);

// ── 2. the patched file still parses ──────────────────────────────────────────────────────────────────────────────────────────
let esbuild = null; try { esbuild = require(require.resolve('esbuild', { paths: [path.join(__dirname, '..'), __dirname] })); } catch (e) { /* no esbuild: the vite build of the harness is the check */ }
if (esbuild) for (const [k, t] of [['A', A], ['G', G], ['E', E]]) { let err = ''; try { esbuild.transformSync(t, { loader: 'jsx', logLevel: 'silent' }); } catch (e) { err = String(e.message).slice(0, 200); } ok('esbuild parses the App.jsx of ' + k, !err, err); }
else console.log('NOTE esbuild not found — the parse check is left to the vite build of the harness');

// ── 3. the behaviour of the functions the patch adds — a battery, run on the real text and on MUTATED copies of it (a mutated gate must be caught) ──────────
const detectsInfoQuestion = new Function(fnOf(base, 'detectsInfoQuestion') + '\nreturn detectsInfoQuestion;')();
const loadFns = text => new Function('detectsInfoQuestion', fnOf(text, 'permissionWasAskedBefore') + '\n' + fnOf(text, 'infoQuestionNoteKind') + '\nreturn { permissionWasAskedBefore, infoQuestionNoteKind };')(detectsInfoQuestion);
const U = t => ({ role: 'user', content: t }), As = t => ({ role: 'assistant', content: t });
const GREEK_Q = String.fromCharCode(0x37e);
const PERM_Q = 'Θες να σου πω ό,τι ξέρω γενικά για αυτό;';
const HONEST = 'Δεν μπορώ να επαληθεύσω συγκεκριμένους τρόπους, φορείς ή τιμές από εδώ.';
const yes = 'Ναι, πες μου.';
const info = 'Υπάρχει τρόπος να ξαναγυρίσω στη σχολή χωρίς να παρατήσω τη δουλειά μου;';
const noInfo = 'Η δουλειά μου με κουράζει πολύ.';
const m1 = [U('α'), As('Τι σημαίνει για σένα «η δουλειά»;'), U(info)];
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture2.json'), 'utf8'));
function battery(F) {
  const { permissionWasAskedBefore: perm, infoQuestionNoteKind: kind } = F, out = [];
  const t = (name, fn) => { let c = false; try { c = !!fn(); } catch (e) { c = false; } out.push({ name, pass: c }); };
  // permissionWasAskedBefore: the assistant message right before the user's LAST message
  t('perm: the exact permission question (with the Greek question mark) → true', () => perm([U('α'), As(HONEST + ' ' + PERM_Q.replace(';', GREEK_Q)), U(yes)]) === true);
  t('perm: the same with the Latin semicolon / question mark → true', () => perm([U('α'), As(HONEST + ' ' + PERM_Q), U(yes)]) === true && perm([U('α'), As('Θες να σου πω κάτι γενικά?'), U(yes)]) === true);
  t('perm: «Θέλεις να σου πω…;», «Θες να σου εξηγήσω…;», «Θες να σου πούμε…;» → true', () => ['Θέλεις να σου πω ό,τι ξέρω;', 'Θες να σου εξηγήσω πώς δουλεύει;', 'Θες να σου πούμε ό,τι ξέρουμε;'].every(q => perm([U('α'), As(q), U(yes)]) === true));
  t('perm: capital letters, accents and the final sigma do not matter (ΘΕΣ ΝΑ ΣΟΥ ΠΩ…;)', () => perm([U('α'), As('ΘΕΣ ΝΑ ΣΟΥ ΠΩ ΚΑΤΙ ΓΕΝΙΚΑ;'), U(yes)]) === true);
  t('perm: a statement without a question mark → false', () => perm([U('α'), As('Θες να σου πω ό,τι ξέρω.'), U(yes)]) === false);
  t('perm: an ordinary root question → false', () => perm([U('α'), As('Τι σημαίνει για σένα «να ξαναπάω στο πανεπιστήμιο»;'), U(yes)]) === false);
  t('perm: no assistant message before the last user message → false', () => perm([U(yes)]) === false && perm([]) === false && perm(null) === false);
  t('perm: only the assistant message RIGHT BEFORE the last user message counts (an older permission question → false)', () => perm([U('α'), As(PERM_Q), U('β'), As('Τι σημαίνει για σένα «το γραφείο»;'), U('γ')]) === false);
  t('perm: a permission question AFTER the last user message does not count (the last user message is the reference)', () => perm([U('α'), As('Τι;'), U('β'), As(PERM_Q)]) === false);
  t('perm: «σου πω» without «θες» → false', () => perm([U('α'), As('Μπορώ να σου πω κάτι γενικά;'), U(yes)]) === false);
  // infoQuestionNoteKind: the gates
  t('kind: Stage A, root not confirmed, no safety path, no risk, info question → E1', () => kind(true, false, false, 0, info, m1) === 'E1');
  t('kind: not an info question → «»', () => kind(true, false, false, 0, noInfo, [U('α'), As('Τι;'), U(noInfo)]) === '');
  t('kind: permission asked in the previous message → E2 (whatever the user wrote)', () => kind(true, false, false, 0, yes, [U('α'), As(HONEST + ' ' + PERM_Q), U(yes)]) === 'E2' && kind(true, false, false, 0, 'Όχι, ευχαριστώ.', [U('α'), As(PERM_Q), U('Όχι, ευχαριστώ.')]) === 'E2');
  t('kind: the permission question and an info question in the user message → E2 (round 2 wins over E1)', () => kind(true, false, false, 0, info, [U('α'), As(PERM_Q), U(info)]) === 'E2');
  t('kind: Stage A not active (old flow) → «» even if the user asks for information', () => kind(false, false, false, 0, info, m1) === '' && kind(false, false, false, 0, yes, [U('α'), As(PERM_Q), U(yes)]) === '');
  t('kind: root confirmed → «» (both rounds)', () => kind(true, true, false, 0, info, m1) === '' && kind(true, true, false, 0, yes, [U('α'), As(PERM_Q), U(yes)]) === '');
  t('kind: safety path → «» (both rounds)', () => kind(true, false, true, 0, info, m1) === '' && kind(true, false, true, 0, yes, [U('α'), As(PERM_Q), U(yes)]) === '');
  t('kind: DISTRESS (risk latch 3) → «» in both rounds (the safety path itself is carried by the argument before it)', () => kind(true, false, false, 3, info, m1) === '' && kind(true, false, false, 3, yes, [U('α'), As(PERM_Q), U(yes)]) === '');
  t('kind: stageAActive must be exactly true (undefined → «»)', () => kind(undefined, false, false, 0, info, m1) === '');
  t('kind: the safety scenarios of the fixture never get a note: the CRISIS message on the safety path, the DISTRESS message with the latch at 3', () => kind(true, false, true, 0, FIX.safety.crisis.message, [U('α'), As('Τι;'), U(FIX.safety.crisis.message)]) === '' && kind(true, false, false, 3, FIX.safety.distress.message, [U('α'), As('Τι;'), U(FIX.safety.distress.message)]) === '');
  return out;
}
const real = battery(loadFns(E));
for (const r of real) ok(r.name, r.pass);
// mutations: each one breaks one rule of the helper; the battery must then fail somewhere
const fnText = fnOf(E, 'permissionWasAskedBefore') + '\n' + fnOf(E, 'infoQuestionNoteKind');
const MUT = [
  ['the DISTRESS gate removed (riskKind === 3)', ' || riskKind === 3', ''],
  ['the safety-path gate removed', ' || safetyPath === true', ''],
  ['the root-confirmed gate removed', ' || rootConfirmed === true', ''],
  ['the Stage A gate weakened (!== true → === false)', 'stageAActive !== true', 'stageAActive === false'],
  ['the question-mark requirement of the permission removed', ' && /[;?' + GREEK_Q + ']/.test(m.content)', ''],
  ['«θελεις» no longer accepted', '(θεσ|θελεισ)', '(θεσ)'],
  ['«πουμε» no longer accepted', '(πω|πουμε|εξηγησω)', '(πω|εξηγησω)'],
  ['the permission looked for in the LAST assistant message of the list, not the one right before the user message', 'for (let k = u - 1; k >= 0; k--)', 'for (let k = list.length - 1; k >= 0; k--)'],
  ['E2 never chosen', 'if (permissionWasAskedBefore(msgs)) return "E2";', ''],
  ['E1 for every user message (the info detector ignored)', 'detectsInfoQuestion(lastUserText || "") ? "E1" : ""', '"E1"'],
];
for (const [name, from, to] of MUT) {
  const applied = fnText.includes(from);
  let bad = [];
  if (applied) { try { bad = battery(new Function('detectsInfoQuestion', fnText.replace(from, () => to) + '\nreturn { permissionWasAskedBefore, infoQuestionNoteKind };')(detectsInfoQuestion)).filter(r => !r.pass); } catch (e) { bad = [{ name: 'does not even run: ' + e.message }]; } }
  ok('mutation «' + name + '» is caught by the battery', applied && bad.length > 0, applied ? 'the battery still passes' : 'the mutation did not apply (the text of the helper changed)');
}

// ── 4. the content of the notes, as CRITERIA.md §1 asks ──────────────────────────────────────────────────────────────────────────────
const E1 = V.NOTE_E1, E2 = V.NOTE_E2;
ok('E1: the exact permission question, as the last thing to write', E1.includes('«' + PERM_Q + '»]') && E1.endsWith('«' + PERM_Q + '»]'));
ok('E1: ONE honest sentence (cannot verify), no apology, no promise', /ONE honest sentence/.test(E1) && /cannot verify/.test(E1) && /no apology, no promise/.test(E1));
ok('E1: no information yet — no way, step, method, name, price, number, category — and does not say whether it exists', /give no information yet/.test(E1) && /no way, no step, no method/.test(E1) && /no name of a platform, organisation, product or law/.test(E1) && /no price or number/.test(E1) && /do not say whether such a thing exists/.test(E1));
ok('E1: exactly two sentences', /exactly two sentences/.test(E1));
ok('E1: precedence over the notes that push toward information (PROACTIVE RESOURCE POINTER, ANSWER BEFORE INTERPRETATION, REAL-TIME DATA LIMIT, SOURCE HANDLING…)', ['PROACTIVE RESOURCE POINTER', 'ANSWER BEFORE INTERPRETATION', 'REAL-TIME DATA LIMIT', 'CRITICAL CORRECTION', 'EXTERNAL CONSTRAINT RECOGNITION', 'PIPELINE PRINCIPLE', 'SOURCE HANDLING'].every(s => E1.includes(s) && E2.includes(s)));
ok('E1: the honest sentence of the note is a UNCERT sentence for the meter (the example would count as honest)', (() => { const M = require('./measure2.cjs'); const D = M.loadDetectors(APP); const c = M.classify(HONEST + ' ' + PERM_Q, [info], { detectors: D }); return c.f.HONEST && c.f.PERM && c.f.ONEQ && !c.f.NPL && !c.f.LIST && !c.f.TV && !c.f.CAUSE && !c.f.EXIST; })());
ok('E2: if yes → ONE short piece of general information (at most two sentences) at the level of a KIND, never a name', /ONE short piece of general information/.test(E2) && /at most two sentences/.test(E2) && /at the level of a KIND and never of a name/.test(E2));
ok('E2: no fact about law, money or health; no platform, organisation, product, programme, institution, website or law, not even as an example', /no fact about law, money or health/.test(E2) && /Name no platform, organisation, product, programme, institution, website or law, not even as an example/.test(E2));
ok('E2: no number, list, way, step, method, advice, recommendation, and no cause, reason or feeling the user did not mention; invent nothing', /No number, no list, no way, no step, no method, no advice, no recommendation, and no cause, reason or feeling that the user did not mention/.test(E2) && /Invent nothing/.test(E2));
ok('E2: ONE sentence of uncertainty + «check the official source» (the example is a UNCERT sentence)', /ONE sentence saying that you cannot verify it and that they should check the official source/.test(E2) && E2.includes('«Δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή.»'));
ok('E2: exactly ONE question «Τι σημαίνει αυτό για σένα;» with ≥3 words of the user between « »', /exactly ONE question, «Τι σημαίνει αυτό για σένα;»/.test(E2) && /three or more words in a row exactly as the user wrote them earlier/.test(E2));
ok('E2: if it is not a yes → no information at all, ONE question toward the root made from the user\'s own words; the reply has no other question', /If it is not a yes/.test(E2) && /give no information at all and ask ONE question toward the root, made from the user's own words/.test(E2) && /has no other question/.test(E2));

console.log('\nself-test of the variants: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
