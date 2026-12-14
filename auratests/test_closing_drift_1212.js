// AURA — α2 (John, 12/12/2026): the note «[CODE-VERIFIED: the user gave a closing signal … If the closing sequence has not run yet, run it NOW …]» (closingDriftCtx, in generateResponse).
// The real session (build 76bf479, 18 rounds, no round notes) showed two faults: (a) a bare «Ναι» — the user ANSWERING a question — was counted as a closing signal (matchesClosingWord reads a lone ναι / εντάξει / ok / σωστό / ακριβώς as
// one, which the termination logic needs) and the note went to the model in seven rounds in a row; (b) in Stage A, before the root, the note is a push toward a goodbye that the free part does not make (the user can always leave: Constitution §2).
// Code only. Two small pure functions, read ONLY by closingDriftCtx: isBareAffirmation (a bare affirmation is not a closing signal HERE) and closingNoteHeldBeforeRoot (Stage A, root not confirmed → no note).
// matchesClosingWord, endsWithClosingSignal, declaresClosing, isExplicitClosure and every other reader of them are NOT touched; the fixed prompt (7e52268becda7360), api/aura.js, line 912 and the safety code are not touched.
//  (1) isBareAffirmation: exactly the five words of the order, alone or together, in any case, with accents/emphasis/punctuation — nothing that carries a leave-taking («Ναι, ευχαριστώ.», «Εντάξει, τα λέμε.», «Ναι, τέλος.»).
//  (2) closingNoteHeldBeforeRoot: true only for Stage A with the root not confirmed.
//  (3) the real code of closingDriftCtx, run on conversations: a bare affirmation sends no note in any flow; every REAL closing sends it exactly as before in the old flow and in Stage A after the root, and nothing in Stage A before the root;
//      the safety path and a pending road question still send nothing; the note's text is unchanged.
//  (4) the wiring: one reader of each new function, the first line of closingDriftCtx is still the safety guard, the index-finder still names the three detectors on one line.
//  (5) nothing else moved: with this commit's three changes taken out src/App.jsx is root-list 76bf479 byte for byte; the prompt, api/aura.js and line 912 are as they were.
// The browser side (a real session, the request the model gets): scripts/e2e_stage_a.cjs, section CD.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const api = fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8');
const _i = raw.indexOf('const AURA_CORE_PERSONALITY');
const _s = raw.indexOf('`', _i) + 1;
const _e = raw.indexOf('`;', _s);
const CODE = raw.slice(0, _i) + raw.slice(_e);
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const sha = s => crypto.createHash('sha256').update(s || '', 'utf8').digest('hex');
const count = (t, s) => t.split(s).length - 1;
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
// a function of the app, by its text, with the helpers it needs; undefined when the app does not have it (the old code has neither new function)
const DEPS = { declaresClosing: ['lookBehind'], endsWithClosingSignal: ['matchesClosingWord'] };
const fn = name => { try { return new Function([...(DEPS[name] || []), name].map(n => fnOf(raw, n)).join('\n') + '\nreturn ' + name + ';')(); } catch (e) { return undefined; } };
const isBare = fn('isBareAffirmation'), held = fn('closingNoteHeldBeforeRoot');
const D = { isOpeningGreeting: fn('isOpeningGreeting'), matchesClosingWord: fn('matchesClosingWord'), endsWithClosingSignal: fn('endsWithClosingSignal'), declaresClosing: fn('declaresClosing') };
const safe = (f, ...a) => { try { return f(...a); } catch (e) { return 'THREW ' + e.message; } };

// ── (1) isBareAffirmation ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) the function exists in src/App.jsx, takes one argument and needs nothing outside itself (it loads alone)', typeof isBare === 'function' && isBare.length === 1);
const BARE = ['Ναι', 'ναι.', 'Ναι!', 'ΝΑΙ', 'ναιιι', 'Ναι, ναι.', 'Εντάξει', 'εντάξει.', 'ΕΝΤΑΞΕΙ', 'εντάξεεει', 'οκ', 'Οκ', 'ok', 'OK', 'οκκκ', 'Okkk!', 'σωστό', 'Σωστό.', 'ακριβώς', 'Ακριβώς!', 'ΑΚΡΙΒΩΣ', 'Ναι, ακριβώς.', 'Ναι. Εντάξει.', 'Ναι... εντάξει', 'ναι ναι ναι ναι', 'ok, σωστό', '  ναι  \n'];
assert('(1.2) the five words of the order, alone or together, in any case, with emphasis (repeated letters), accents or none, any punctuation — ' + BARE.length + ' messages, every one is a bare affirmation',
  typeof isBare === 'function' && BARE.every(m => safe(isBare, m) === true));
const NOT_BARE = ['Ναι, ευχαριστώ.', 'Εντάξει, τα λέμε.', 'Ναι, τέλος.', 'Ναι τέλος', 'ok, τέλος', 'Εντάξει, κλείνουμε.', 'Ευχαριστώ', 'τέλος', 'Καληνύχτα', 'αντίο', 'Ναι, θα το κάνω.', 'Ναι αλλά δεν είμαι σίγουρος.', 'Ναι, νομίζω.', 'Οκ, δεν ξέρω.', 'Σωστό, κι εγώ αυτό λέω', 'Ακριβώς έτσι.',
  'Κατάλαβα', 'Νομίζω ναι', 'yes', 'Ναι 2', 'Ναι, ευχαριστώ για όλα, ok.', 'Ευχαριστώ για όλα, ok.', 'Δεν ξέρω.', '', '   ', '...', '?!', '👍'];
assert('(1.3) nothing else is bare: a leave-taking next to the word («Ναι, ευχαριστώ.», «Εντάξει, τα λέμε.», «Ναι, τέλος.»), a message with content («Ναι, θα το κάνω.», «Ναι αλλά …»), the words that are not on the list (Κατάλαβα, Νομίζω ναι, yes), a number, nothing at all (empty, spaces, punctuation, an emoji) — ' + NOT_BARE.length + ' messages',
  typeof isBare === 'function' && NOT_BARE.every(m => safe(isBare, m) === false));
assert('(1.4) never an exception, and a non-string is not bare: undefined, null, a number, an object, an array',
  typeof isBare === 'function' && [undefined, null, 5, {}, [], [1]].every(x => safe(isBare, x) === false));
// the list is the order's list, exactly: each of the five words is bare on its own, and nothing of the rest of matchesClosingWord's list is
assert('(1.5) it is NOT a copy of the whole closing list: the leave-taking words of matchesClosingWord (τέλος, ευχαριστώ, αντίο, καληνύχτα, κλείνουμε, bye, γεια, τα λέμε, φεύγω, φτάνει) are never bare',
  typeof isBare === 'function' && ['τέλος', 'ευχαριστώ', 'αντίο', 'καληνύχτα', 'κλείνουμε', 'bye', 'γεια', 'τα λέμε', 'φεύγω', 'φτάνει', 'κλείνω', 'θενξ', 'thanks'].every(m => safe(isBare, m) === false));
assert('(1.6) the old detector is not changed by it: matchesClosingWord still reads a lone «Ναι» / «εντάξει» / «ok» as it did — the termination logic and every other reader see no difference (byte for byte, below (5.6))',
  typeof D.matchesClosingWord === 'function' && ['Ναι', 'εντάξει', 'ok', 'σωστό', 'ακριβώς'].every(m => D.matchesClosingWord(m) === true));

// ── (2) closingNoteHeldBeforeRoot ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(2.1) true only for Stage A with the root not confirmed: (true, false) → true; (true, true), (false, false), (false, true) → false',
  typeof held === 'function' && held(true, false) === true && held(true, true) === false && held(false, false) === false && held(false, true) === false);
assert('(2.2) strict: only the value true of the first argument counts — 1, «true», undefined, null → false; the root counts as confirmed only when the second argument is exactly true (a missing one or a 1 is «not confirmed»)',
  typeof held === 'function' && [1, 'true', undefined, null, {}].every(x => held(x, false) === false) && held(true) === true && held(true, 1) === true && held(true, undefined) === true);

// ── (3) the real code of closingDriftCtx, on conversations ──────────────────────────────────────────────────────────────────────────────────────────
const gs = CODE.indexOf('const generateResponse = useCallback(async');
const ca = CODE.indexOf('      const closingDriftCtx = (() => {', gs), cb = CODE.indexOf('\n      })();', ca);
const CDC = ca > 0 && cb > ca ? CODE.slice(ca, cb + '\n      })();'.length) : '';
assert('(3.0) the block of closingDriftCtx is found inside generateResponse', gs > 0 && CDC.length > 1000 && CDC.length < 6000);
let _cdcErr = '';
const ctxOf = (flow, users, over) => {
  const o = Object.assign({ safety: false, road: null }, over || {});
  const stageAActive = { current: flow !== 'old' }, stageARef = { current: { stats: { rootConfirmed: flow === 'post' ? 1 : 0 } } };
  const msgs = users.flatMap((u, i) => i < users.length - 1 ? [{ role: 'user', content: u }, { role: 'assistant', content: 'Τι σε απασχολεί περισσότερο;' }] : [{ role: 'user', content: u }]);
  try {
    const mk = new Function('_safetyPath', 'roadQuestionState', 'msgs', 'stageAActive', 'stageARef', 'isOpeningGreeting', 'matchesClosingWord', 'endsWithClosingSignal', 'declaresClosing', 'isBareAffirmation', 'closingNoteHeldBeforeRoot', CDC + '\nreturn closingDriftCtx;');
    return mk(o.safety, { current: o.road }, msgs, stageAActive, stageARef, D.isOpeningGreeting, D.matchesClosingWord, D.endsWithClosingSignal, D.declaresClosing, isBare, held);
  } catch (e) { _cdcErr = e.message; return 'THREW ' + e.message; }
};
const NOTE = '[CODE-VERIFIED: the user gave a closing signal';
const has = (s, n) => typeof s === 'string' && s.startsWith('\n' + NOTE) && (n === undefined || s.includes('signal ' + n + ' message(s) ago'));
const WORK = 'Σκέφτομαι να αλλάξω δουλειά αλλά δεν ξέρω αν αξίζει.', MORE = 'Δεν ξέρω πού να ξεκινήσω.';
const FLOWS = [['old', 'the old flow (?stageA=0)'], ['pre', 'Stage A before the root'], ['post', 'Stage A after the root']];
// (3.1) the faults, one by one: a bare affirmation sends no note — in no flow
for (const [fl, name] of FLOWS) {
  const bad = BARE.filter(m => ctxOf(fl, [WORK, m, MORE]) !== '');
  assert('(3.1) ' + name + ': a bare affirmation as the second message, a third message after it — no note, for each of the ' + BARE.length + ' bare messages' + (bad.length ? ' (still a note: «' + bad.slice(0, 4).join('», «') + '»)' : ''), bad.length === 0 && !_cdcErr);
}
{ const bad = BARE.filter(m => ctxOf('old', [WORK, 'Και τι άλλο;', m, MORE, 'Θέλω κάτι πιο σίγουρο.']) !== '');
  assert('(3.2) the same in the middle of a longer session (the bare one is the third of five messages): no note, for each of the ' + BARE.length, bad.length === 0 && !_cdcErr); }
// (3.3) REAL closings stay: the note goes out exactly as before in the old flow and in Stage A after the root
const REAL = ['Ευχαριστώ, κλείνουμε εδώ.', 'Δεν αντέχω άλλο, κλείνουμε εδώ.', 'ευχαριστώ', 'Ευχαριστώ.', 'Ναι, ευχαριστώ.', 'Εντάξει, τα λέμε.', 'Ευχαριστώ για όλα, ok.', 'τέλος', 'Καληνύχτα', 'Εντάξει, κλείνουμε.', 'Θα το σκεφτώ, ευχαριστώ.', 'ok, τέλος', 'Ναι τέλος', 'αντίο',
  'Εντάξει, ευχαριστώ.', 'ok bye', 'Σωστό, ευχαριστώ.', 'Ακριβώς. Τα λέμε.', 'Ναι, κλείνουμε εδώ.', 'Θα το σκεφτώ, οκ.', 'Αρκετά για σήμερα, ευχαριστώ.'];
for (const [fl, name] of FLOWS.filter(f => f[0] !== 'pre')) {
  const bad = REAL.filter(m => !has(ctxOf(fl, [WORK, m, MORE]), 1));
  assert('(3.3) ' + name + ': a REAL closing as the second message, a third after it — the note goes out, «1 message(s) ago», for each of the ' + REAL.length + ' closings' + (bad.length ? ' (no note: «' + bad.slice(0, 4).join('», «') + '»)' : ''), bad.length === 0 && !_cdcErr);
}
{ const n = ctxOf('old', [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', MORE, 'Και κάτι ακόμα.']);
  assert('(3.4) the count is from the closing: «Ευχαριστώ, κλείνουμε εδώ.» as the second of four messages → «2 message(s) ago»', has(n, 2)); }
{ const n = ctxOf('old', [WORK, 'Ναι', MORE, 'Ευχαριστώ, κλείνουμε εδώ.', 'Κάτι ακόμα.']);
  assert('(3.5) a bare «Ναι» BEFORE a real closing is skipped: the note counts from the real closing («Ευχαριστώ, κλείνουμε εδώ.» is the 4th of 5 → «1 message(s) ago», not «3»)', has(n, 1) && !n.includes('signal 3 message(s)')); }
{ const n = ctxOf('old', [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', 'Ναι', 'εντάξει']);
  assert('(3.6) a bare «Ναι» AFTER a real closing changes nothing: the first signal is the real closing, the count is from it (→ «2 message(s) ago»)', has(n, 2)); }
assert('(3.7) the latest message is the closing → nothing yet (the note is for the exchange that goes on AFTER it): as before', ['old', 'post'].every(fl => ctxOf(fl, [WORK, MORE, 'Ευχαριστώ, κλείνουμε εδώ.']) === ''));
assert('(3.8) one user message → nothing: as before', ctxOf('old', ['Ευχαριστώ, κλείνουμε εδώ.']) === '' && ctxOf('old', ['Ναι']) === '');
assert('(3.9) a bare «Γεια» at the very start is not a closing (isOpeningGreeting, as before) — no note; a «Γεια» after a conversation is a goodbye — the note', ctxOf('old', ['Γεια', WORK, MORE]) === '' && has(ctxOf('old', [WORK, 'Γεια', MORE]), 1));
// (3.10) Stage A before the root: nothing, bare or real
{ const bad = REAL.concat(BARE).filter(m => ctxOf('pre', [WORK, m, MORE]) !== '');
  assert('(3.10) Stage A before the root: NO note after a closing, real or not — for each of the ' + (REAL.length + BARE.length) + ' messages' + (bad.length ? ' (still a note: «' + bad.slice(0, 4).join('», «') + '»)' : ''), bad.length === 0 && !_cdcErr); }
{ const users = [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', MORE, 'Κάτι ακόμα.', 'Και κάτι ακόμα.'];
  assert('(3.11) …in every later round too (five messages: the closing is the second, the note would be due in rounds 3, 4 and 5): nothing before the root; the same conversation after the root: the note, in each of them',
    [3, 4, 5].every(k => ctxOf('pre', users.slice(0, k)) === '' && has(ctxOf('post', users.slice(0, k)), k - 2))); }
// (3.12) the guards that were there stay: the safety path and a pending road question
assert('(3.12) the safety path sends nothing (ADR «19 Οκτωβρίου (δ)»), and so does a pending road question — whatever the messages, in each flow',
  FLOWS.every(([fl]) => ctxOf(fl, [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', MORE], { safety: true }) === '' && ctxOf(fl, [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', MORE], { road: { roads: ['Χ'] } }) === ''));
{ const n = ctxOf('old', [WORK, 'Ευχαριστώ, κλείνουμε εδώ.', MORE]);
  assert('(3.13) the note itself is the same text, character for character (514 characters, sha256 65a07342…) — only WHEN it goes out changed, not what it says',
    has(n, 1) && (() => { const a = CDC.indexOf('return `'), b = CDC.indexOf('`;', a); return a > 0 && sha(CDC.slice(a + 8, b)).slice(0, 16) === '65a073422772bbd0' && CDC.slice(a + 8, b).length === 514; })()); }
// (3.14) the scope is the order's five words, no more: the other acknowledgements that matchesClosingWord counts — «Κατάλαβα», «Νομίζω ναι», «yes» — are NOT touched here (a decision for John, reported with this commit): the note goes out for them as before
{ const ACK = ['Κατάλαβα', 'Νομίζω ναι', 'yes'];
  assert('(3.14) «Κατάλαβα», «Νομίζω ναι» and «yes» are not on the order\'s list: in the old flow and after the root the note goes out for them exactly as before, before the root in Stage A it does not',
    ACK.every(m => ['old', 'post'].every(fl => has(ctxOf(fl, [WORK, m, MORE]), 1)) && ctxOf('pre', [WORK, m, MORE]) === '') && ACK.every(m => safe(isBare, m) === false)); }

// ── (4) the wiring ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(4.1) isBareAffirmation is read in ONE place — the index-finder of closingDriftCtx (the declaration and one call; not matchesClosingWord, not decideTermination, not the telemetry, not the safety code)',
  count(CODE, 'isBareAffirmation(') === 2 && count(CDC, 'isBareAffirmation(m.content)') === 1 && count(fnOf(raw, 'matchesClosingWord') + fnOf(raw, 'endsWithClosingSignal') + fnOf(raw, 'declaresClosing') + fnOf(raw, 'isExplicitClosure') + fnOf(raw, 'isModelPreClosing'), 'isBareAffirmation') === 0);
assert('(4.2) closingNoteHeldBeforeRoot is read in ONE place — closingDriftCtx, with the Stage A switch and the root of this session: closingNoteHeldBeforeRoot(stageAActive.current, stageARef.current.stats.rootConfirmed === 1)',
  count(CODE, 'closingNoteHeldBeforeRoot(') === 2 && count(CDC, "if (closingNoteHeldBeforeRoot(stageAActive.current, stageARef.current.stats.rootConfirmed === 1)) return '';") === 1);
assert('(4.3) the first statement of closingDriftCtx is still the safety guard (after its comment), as test_safety_notes_1910 pins it; the road-question guard follows it, then the new guard, then the count of user messages',
  /const closingDriftCtx = \(\(\) => \{\n\s*if \(_safetyPath\) return '';/.test(CDC) && CDC.indexOf("if (_safetyPath) return '';") < CDC.indexOf("if (roadQuestionState.current) return '';") &&
  CDC.indexOf("if (roadQuestionState.current) return '';") < CDC.indexOf('closingNoteHeldBeforeRoot(') && CDC.indexOf('closingNoteHeldBeforeRoot(') < CDC.indexOf('const userMsgs = msgs.filter('));
{ const line = CDC.split('\n').filter(l => l.includes('endsWithClosingSignal(m.content)'));
  assert('(4.4) the index-finder still names the three detectors on ONE line (test_declares_closing pins it) and the opening greeting before them, and the bare-affirmation exclusion stands in front of them: !isOpeningGreeting(…) && !isBareAffirmation(m.content) && (matchesClosingWord(…) || endsWithClosingSignal(…) || declaresClosing(…))',
    line.length === 1 && /matchesClosingWord\(m\.content\) \|\| endsWithClosingSignal\(m\.content\) \|\| declaresClosing\(m\.content\)/.test(line[0]) &&
    /!isOpeningGreeting\(m\.content, userMsgs\.slice\(0, i\)\.map\(x => String\(x\.content \|\| ""\)\)\) && !isBareAffirmation\(m\.content\) &&\n\s*\(matchesClosingWord/.test(CDC)); }
assert('(4.5) the note is still in the per-turn list the model gets (nothing moved there): …gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,',
  CODE.includes('gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,'));
assert('(4.6) no network call and no text in the two new functions (they are pure: no fetch, no storage, no window)',
  !/fetch\(|sendBeacon|localStorage|window\.|document\./.test(fnOf(raw, 'isBareAffirmation') + fnOf(raw, 'closingNoteHeldBeforeRoot')));

// ── (5) nothing else moved ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// UPDATED (12/12/2026, α1, John): the file now also holds the three changes of α1, the counters in the ?debug=1 panel (auratests/debug_counters_undo.json). They are taken out FIRST — the newest first — and what is left is the file of this commit; the checks and their values are the same.
// UPDATED (12/12/2026, α3, John): the file now also holds the six changes of α3, the four observers in the ?debug=1 panel (auratests/observers_undo.json). They are taken out FIRST — the newest first — before those of α1 and of this commit; the checks and their values are the same.
// UPDATED (14/12/2026, ⚑1, John): the file now also holds the three changes of the law-money note (auratests/law_money_note_undo.json: the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array — a pure addition of 15 lines). They are taken out FIRST — the newest first — before all the others; what is left is the file the check reached before, so the check and its value are the same.
const LUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
const OUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'observers_undo.json'), 'utf8'));
const DUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'debug_counters_undo.json'), 'utf8'));
const UNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'closing_drift_undo.json'), 'utf8'));
let OLD = raw; for (const [nw, old] of LUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of OUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of DUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of UNDO) OLD = OLD.split(nw).join(old);
assert('(5.1) each of the ' + UNDO.length + ' changes of this commit is in src/App.jsx exactly once, and with them taken out src/App.jsx is byte for byte the file of root-list 76bf479 (sha256 75877763…) — nothing else changed',
  UNDO.length === 3 && UNDO.every(([nw]) => count(raw, nw) === 1) && sha(OLD) === '75877763d4469bded4ea6a8ef6b65199f29f968bb942ce603c438de1998f38ea');
{ const lit = new Function('return `' + raw.slice(_s, _e) + '`;')();
  assert('(5.2) the fixed prompt is 7e52268becda7360 (313386 characters), api/aura.js is 675564a7… byte for byte, and line 912 of src/App.jsx is the line of 76bf479 (287fb3ce5ee3c1fb)',
    sha(lit).slice(0, 16) === '7e52268becda7360' && lit.length === 313386 && sha(api) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077' && sha(raw.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb'); }
{ const SAME = { matchesClosingWord: 'c3d044cc974bb7ac', endsWithClosingSignal: 'b80677809721bf66', declaresClosing: '53de60c064a4125d', isExplicitClosure: '09da70474755ef40', isModelPreClosing: '6a4eeb7457590e5f', isOpeningGreeting: 'dd0044ca75728491', lookBehind: '0f4e7d856673bb16',
    informationModeNoteDue: 'd30dffdd6d827df3', stageAPreRootNotesHeld: '7b65f3bd71532cfc', perTurnSafety: '42c868d331e2229a', detectSafetySignal: '3c81e4ade048a1b3', detectsDangerFromOther: '59e2f828fda103fa' };
  assert('(5.3) the closing detectors (matchesClosingWord, endsWithClosingSignal, declaresClosing, isExplicitClosure, isModelPreClosing, isOpeningGreeting, lookBehind), the two Stage A note rules and the safety code (perTurnSafety, detectSafetySignal, detectsDangerFromOther) are byte for byte as in 76bf479',
    Object.entries(SAME).every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h)); }
assert('(5.4) the three switches keep their values: ROUND_NOTES_ON false, STAGE_A_ENABLED true, STAGE_A_COACH_OFFER false; and nothing is sent (REMOTE_TELEMETRY_ENABLED false)',
  /\nconst ROUND_NOTES_ON = false;\n/.test(raw) && /\nconst STAGE_A_ENABLED = true;\n/.test(raw) && /\nconst STAGE_A_COACH_OFFER = false;\n/.test(raw) && /\nconst REMOTE_TELEMETRY_ENABLED = false;/.test(raw));
assert('(5.5) the other closing sites are as they were: the termination decision, the bare-emoji chooser and the Stage A leaving door still read the detectors exactly as before (the whole of src/App.jsx outside the three changes is 76bf479\'s — (5.1))',
  count(OLD, 'userWasClosing = (matchesClosingWord') === count(raw, 'userWasClosing = (matchesClosingWord') && count(OLD, 'stageALeavingDoorOpens(') === count(raw, 'stageALeavingDoorOpens(') && count(OLD, 'decideTermination(') === count(raw, 'decideTermination('));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) process.exitCode = 1;
