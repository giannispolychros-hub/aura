// AURA — ROUND_NOTES_ON (John, 4/12/2026). ONE switch for the notes of «συνομιλία v1» that reach the model: note 3 (the ROUND TYPE note), note 4 (the one brief recognition inside the NEW MATERIAL note)
// and notes 5 and 6 (the speak-right offer and its follow-up). It ships CLOSED (false). Code only: the fixed prompt (7e52268becda7360), api/aura.js (675564a7…), line 912, the safety path, the list Λ1
// and the code closing are not touched. Why: in the two real-model runs that can be compared (#74 with the notes, #75 without; same prompt, same personas) the notes reached 10 of 26 requests and nothing
// can be concluded from n=1 — and a revert of the five commits does not exist (66 conflicting places, and the list Λ1 reads the speak-right helpers). One switch at the call sites does.
//  (1) the switch: one declaration, closed; three readers, all at call sites in generateResponse; and, since 9/12, ONE report of its value (currentVersionFields, for the «version» record of a session — never a gate); nobody else reads it.
//  (2) CLOSED: what the three call sites do (the lines are evaluated, with stand-ins): no decision, no note; NEW MATERIAL is never withdrawn; its text is the one of e4b2ae6, without the recognition sentence.
//  (3) OPEN: the code of root-list 835bdcb, byte for byte — the six changes of this commit (auratests/round_notes_flag_undo.json, new → old), taken out, give that file (sha256 c60a021e…).
//  (4) nothing else moved: the prompt, api/aura.js, line 912, the list Λ1, the code closing, the safety detectors and the other notes.
// The requests the app really sends, open and closed (byte for byte against root-list 835bdcb): scripts/e2e_stage_a.cjs, section NF.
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
const load = n => { try { return new Function(fnOf(raw, n) + '\nreturn ' + n + ';')(); } catch (e) { console.log('LOAD ERROR ' + n + ' — ' + e.message); return null; } };

// the file of root-list 835bdcb, rebuilt from this one: the six changes of this commit taken out
// UPDATED (9/12/2026, the VERSION EVENT): the file now also holds the three changes of the version event (auratests/version_event_undo.json). They are taken out FIRST — that gives the file of 4a5dc9c, this switch's commit — and then the six, exactly as before.
// UPDATED (12/12/2026, α2, John): and the three changes of α2, the closing note (auratests/closing_drift_undo.json), come off before those — the newest first; the file the check reaches is the same.
// UPDATED (12/12/2026, α1, John): and the three changes of α1, the counters in the ?debug=1 panel (auratests/debug_counters_undo.json), come off before all of those — the newest first; the file the check reaches is the same.
// UPDATED (12/12/2026, α3, John): the file now also holds the six changes of α3, the four observers in the ?debug=1 panel (auratests/observers_undo.json). They are taken out FIRST — the newest first — before all of those; the file the check reaches is the same.
// UPDATED (14/12/2026, ⚑1, John): the file now also holds the three changes of the law-money note (auratests/law_money_note_undo.json: the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array — a pure addition of 15 lines). They are taken out FIRST — the newest first — before all the others; what is left is the file the check reached before, so the check and its value are the same.
const LUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
const OUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'observers_undo.json'), 'utf8'));
const DUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'debug_counters_undo.json'), 'utf8'));
const CUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'closing_drift_undo.json'), 'utf8'));
const VUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'version_event_undo.json'), 'utf8'));
const UNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'round_notes_flag_undo.json'), 'utf8'));
const present = UNDO.filter(([nw]) => count(raw, nw) === 1).length;
let OLD = raw; for (const [nw, old] of LUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of OUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of DUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of CUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of VUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of UNDO) OLD = OLD.split(nw).join(old);
const OLD_APP_SHA = 'c60a021eaf782aebcba75736b688cbcb8195b117d2a0765c5652290c3a4360d0';

// ── (1) the switch ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) ONE declaration at the top level of src/App.jsx, CLOSED: «const ROUND_NOTES_ON = false;» — with its comment right above it', count(raw, '\nconst ROUND_NOTES_ON = false;\n') === 1 &&
  /\n\/\/ It is read in three places only, at the call sites in generateResponse[^\n]*\nconst ROUND_NOTES_ON = false;\n/.test(raw) && !/\n\s+const ROUND_NOTES_ON\b/.test(raw) && !/\bROUND_NOTES_ON = true\b/.test(raw));
// UPDATED (9/12/2026, the VERSION EVENT): a fifth place — currentVersionFields — reads the switch to REPORT it in the one «version» record of a session: a report, never a gate (nothing branches on what it returns; test_version_event_0912.js (3.5)).
// The three readers of the notes are as they were; the count was 4 (the declaration and three readers) and is 5; the new one is pinned to its function.
assert('(1.2) the name stands in five places only: the declaration, three readers (the decision, the note, the NEW MATERIAL call) and the one report of the version record (currentVersionFields) — not in the prompt, not in any other function',
  count(CODE, 'ROUND_NOTES_ON') === count(CODE.split('\n').filter(l => /^\/\/ /.test(l)).join('\n'), 'ROUND_NOTES_ON') + 5 && count(fnOf(raw, 'currentVersionFields'), 'ROUND_NOTES_ON') === 1 && count(raw.slice(_i, _e), 'ROUND_NOTES_ON') === 0);
assert('(1.3) reader 1: the decision of the speak-right offer is made only when the switch is open — closed it is «nothing», held false',
  CODE.includes('const _sr = ROUND_NOTES_ON ? speakRightDecision(_saNotesHeld, _srAsked, msgs, speakRightRef.current, { riskKind: riskSignalKind.current }) : { kind: "", held: false };'));
assert('(1.4) reader 2: the one note of the slot (ROUND TYPE, the offer, its follow-up) is built only when the switch is open — closed it is the empty string',
  CODE.includes("const roundTypeCtx = ROUND_NOTES_ON ? describeSpeakRightCtx(_sr, msgs, _srAsked) : '';"));
assert('(1.5) reader 3: the NEW MATERIAL call passes the switch as the third argument, after !_safetyPath (the safety path is not decided by it: the sentence is only ever off the safety path)',
  CODE.includes("let repeatedElementsCtx = _notSupportive ? describeRepeatedElementsCtx(repeatedUserElements(msgs), !_safetyPath, ROUND_NOTES_ON) : ''; // ADR «15 Νοεμβρίου» (δ)"));
{ // the declaration sits outside every block that the other tests read: after the tension detector, before the speak-right block; and not among the Λ1 constants
  const d = raw.indexOf('\nconst ROUND_NOTES_ON = false;\n'), t = raw.indexOf('\nfunction detectSelfMarkedTension('), sp = raw.indexOf('\nconst SPEAK_RIGHT_PARAMS = '), rl = raw.indexOf('\nconst ROOT_LIST_MIN = ');
  assert('(1.6) the declaration is after detectSelfMarkedTension and before the speak-right block, and far from the Λ1 constants (' + (rl - d) + ' characters)', t > 0 && d > t && sp > d && rl > 0 && Math.abs(rl - d) > 50000);
}

// ── (2) CLOSED: what the call sites do ────────────────────────────────────────────────────────────────────────────────────────────────────
{ const lineOf = re => { const m = re.exec(CODE); return m ? m[0].trim() : ''; };
  const L_SR = lineOf(/^\s*const _sr = .*$/m), L_RT = lineOf(/^\s*const roundTypeCtx = .*$/m), L_NM = lineOf(/^\s*let repeatedElementsCtx = .*$/m);
  const calls = [];
  const run = open => {
    calls.length = 0;
    const f = new Function('ROUND_NOTES_ON', 'speakRightDecision', 'describeSpeakRightCtx', 'describeRepeatedElementsCtx', 'repeatedUserElements', '_saNotesHeld', '_srAsked', '_safetyPath', '_notSupportive', 'msgs', 'speakRightRef', 'riskSignalKind',
      L_SR + '\n' + L_RT + '\n' + L_NM + '\nreturn { _sr, roundTypeCtx, repeatedElementsCtx };');
    return f(open,
      (...a) => { calls.push(['decision', a]); return { kind: 'speak', held: true, userCount: 6, mass: 40 }; },
      (...a) => { calls.push(['note', a]); return 'NOTE'; },
      (...a) => { calls.push(['new material', a]); return 'NM'; },
      m => ['x'], true, false, false, true, ['m1'], { current: { at: 0, mass: 0 } }, { current: 0 });
  };
  const closed = run(false), closedCalls = calls.slice();
  assert('(2.1) CLOSED: the decision and the note are not even asked — no call, the decision is «nothing», the note is the empty string',
    L_SR !== '' && L_RT !== '' && !closedCalls.some(c => c[0] === 'decision' || c[0] === 'note') && closed._sr.kind === '' && closed._sr.held === false && closed.roundTypeCtx === '');
  assert('(2.2) CLOSED: the NEW MATERIAL builder is called with the third argument false (and the safety-path argument as before)',
    closedCalls.some(c => c[0] === 'new material' && c[1][1] === true && c[1][2] === false));
  const open = run(true), openCalls = calls.slice();
  assert('(2.3) OPEN: the decision is asked with the Stage A rule, the readiness answer, the messages, the record and the risk; the note is built from that decision — and its text is the note',
    openCalls.some(c => c[0] === 'decision' && c[1][0] === true && c[1][1] === false && c[1][2][0] === 'm1' && c[1][4].riskKind === 0) && openCalls.some(c => c[0] === 'note' && c[1][0].kind === 'speak') && open.roundTypeCtx === 'NOTE' && open._sr.kind === 'speak');
  assert('(2.4) OPEN: the NEW MATERIAL builder gets the third argument true', openCalls.some(c => c[0] === 'new material' && c[1][2] === true));
}
{ const D = load('describeRepeatedElementsCtx'), L = ['δώδεκα χρόνια', 'ωράριο εργασίας'];
  // repeatedElementsForRound reads roundTypeNoteSent (the test of «is the ROUND TYPE note in the slot»): both are loaded together
  const W = (() => { try { return new Function(fnOf(raw, 'roundTypeNoteSent') + '\n' + fnOf(raw, 'repeatedElementsForRound') + '\nreturn repeatedElementsForRound;')(); } catch (e) { console.log('LOAD ERROR repeatedElementsForRound — ' + e.message); return null; } })();
  const ADD = 'One brief recognition of what they just said is allowed: one plain sentence in your own words, not a stock phrase, and never the same recognition phrase you already used earlier in this conversation. ';
  const E4B2AE6_OFF = 'ec9b9b227327e8a7dbe57be4e513f0eadf38c6bf540db489cea84a0d0c0ecb37', E4B2AE6_ON = 'd5f4c57297b769669df4389832338e67e9bdef4a6402e7d6ccce52694323b5f1';
  const shut = typeof D === 'function' ? D(L, true, false) : '', open = typeof D === 'function' ? D(L, true) : '';
  assert('(2.5) CLOSED: the NEW MATERIAL note is exactly the note of e4b2ae6, byte for byte (sha256 ec9b9b22…): the recognition sentence is not in it',
    typeof D === 'function' && sha(shut) === E4B2AE6_OFF && !shut.includes('brief recognition') && D(L, true, false) === D(L, true, 0) );
  assert('(2.6) OPEN (the default, as every call before this commit): the note is the one of root-list 835bdcb — the same text with exactly the one sentence added',
    typeof D === 'function' && open.includes(ADD) && sha(open.replace(ADD, '')) === E4B2AE6_OFF && D(L, true, true) === open);
  assert('(2.7) on the safety path the third argument changes nothing: the text is the one that was sent, word for word (sha256 d5f4c572…), whatever it is',
    typeof D === 'function' && [D(L, false), D(L, false, false), D(L, false, true), D(L)].every(t => sha(t) === E4B2AE6_ON));
  assert('(2.8) nothing when no words were said back, closed or open, either path',
    typeof D === 'function' && [true, false].every(p => [true, false].every(w => D([], p, w) === '' && D(null, p, w) === '')));
  assert('(2.9) CLOSED: the note of the slot is the empty string, so NEW MATERIAL is never withdrawn (Package 1, item 3 only withdraws it for a ROUND TYPE note that is in the request)',
    typeof W === 'function' && W('NM', '') === 'NM' && W('NM', undefined) === 'NM' && W('', '') === '');
  assert('(2.10) OPEN: with the ROUND TYPE note in the request NEW MATERIAL is withdrawn, as before; with another note in the slot it is not',
    typeof W === 'function' && W('NM', '\n[CODE-VERIFIED: this reply must not end with a question. Counted from this conversation, not inferred: x]\n') === '' && W('NM', '\n[CODE-VERIFIED: the previous reply of yours was sent with a permission to say back a connection between things the user gave; x]\n') === 'NM');
}

// ── (3) OPEN = root-list 835bdcb, byte for byte ───────────────────────────────────────────────────────────────────────────────────────────────
assert('(3.1) each of the ' + UNDO.length + ' changes of this commit is in src/App.jsx exactly once', UNDO.length === 6 && present === UNDO.length);
assert('(3.2) … and with them taken out, src/App.jsx is byte for byte the file of root-list 835bdcb (sha256 c60a021e…) — nothing else changed; so with the switch open the code is that code',
  present === UNDO.length && sha(OLD) === OLD_APP_SHA);
assert('(3.3) the changes are small: the declaration block (5 lines), one comment line and five changed places — no function was moved or rewritten',
  UNDO[0][0].split('\n').length === 6 && UNDO[0][1] === '' && UNDO.slice(1).every(([nw, old]) => nw.length < 400 && old.length < 300));

// ── (4) nothing else moved ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
{ const lit = new Function('return `' + raw.slice(_s, _e) + '`;')();
  assert('(4.1) the fixed prompt is 7e52268becda7360 (313386 characters), api/aura.js is 675564a7… byte for byte, and line 912 of src/App.jsx is the line of root-list 835bdcb (287fb3ce5ee3c1fb)',
    sha(lit).slice(0, 16) === '7e52268becda7360' && lit.length === 313386 && sha(api) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077' && sha(raw.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb' && sha(OLD.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb');
  const PROTECTED = ['rootPickSentences', 'rootPickView', 'rootPickRecord', 'rootPickCut', 'rootListScrollPlan', 'rootPickTapBox', 'rootPickBackBox', 'rootAskNumber', 'stageAClosureFromCode',
    'detectSafetySignal', 'detectsDangerFromOther', 'describeSafetyPathCtx', 'branchSessionSafe', 'stageAPreRootNotesHeld', 'describeRoundTypeCtx', 'describeSpeakRightCtx', 'speakRightDecision', 'repeatedElementsForRound', 'roundTypeNoteSent'];
  const same = PROTECTED.filter(n => fnOf(raw, n) !== '' && fnOf(raw, n) === fnOf(OLD, n));
  assert('(4.2) the list Λ1, the code closing, the safety detectors, the Stage A rule and the functions of the other notes are as they were, byte for byte (' + same.length + ' of ' + PROTECTED.length + ')', same.length === PROTECTED.length);
  assert('(4.3) the switch is not read by the list Λ1, the code closing or the safety path: none of those functions names it',
    ['rootPickSentences', 'rootPickView', 'rootPickRecord', 'stageAClosureFromCode', 'detectSafetySignal', 'describeSafetyPathCtx', 'branchSessionSafe'].every(n => fnOf(raw, n) !== '' && !fnOf(raw, n).includes('ROUND_NOTES_ON')));
}
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) process.exitCode = 1;
