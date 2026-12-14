// AURA — THE FOOTBALL FALSE ALARM (John, 2/11/2026, a safety fix (α); ADR «2 Νοεμβρίου (δ)»). Branch `safety-detectors`.
// On 469e194 «Έχω μελανιές στα πόδια από τις κλωτσιές του μικρού στο ποδόσφαιρο.» read as danger from another person (line 112 / 15900):
// the `bruises` pattern of detectsDangerFromOther («από τις μπουνιές / κλωτσιές … του / της») is excused only by the `sport` words, and
// «ποδόσφαιρο» is not one of them. John chose the NARROW form of option A: the new sport / play-place words (ποδόσφαιρο, μπάσκετ, βόλεϊ,
// τένις, χάντμπολ, πόλο, γυμναστήριο, γήπεδο, παιδική χαρά) excuse the bruises ONLY when the one kicking is a child, from a closed list.
// An adult («του άντρα μου», «του συντρόφου μου» …) still alarms, sport word or not.
//  (lock) the 30 no-danger phrases of 31/10 and 20 new ones were written and locked (sha256 in the ADR) BEFORE the code changed
//  (Α) the 30 of 31/10: no alarm
//  (Β) the 20 new: no alarm, except the one outside the narrow fix («… παίζουμε μπάλα»: «μπάλα» is not in John's list) — kept as it is
//  (Γ) the other side: an adult kicking, any other blow, a child that is not alone in the phrase, two blows in one sentence — all still alarm
//  (Δ) the 69 danger phrases of test_safety_detectors_3110.js: 69/69; (Ε) its 65 everyday phrases: only the 2 that main already flags
//  (Ζ) nothing else moved: the old `sport` list, detectSafetySignal, the prompt and api/aura.js
// RED on 469e194: (Α) 1 alarm, (Β) 3 alarms. All text here is synthetic.
// UPDATED (19/11/2026, «συνομιλία v1», Package 1, John): the prompt changed on purpose in exactly three lines (912, 918, 927; auratests/package1_undo.json) — every prompt fingerprint below moved from b5f303cc9405aa21 to 7e52268becda7360 (313386 characters, was 311822), and api/aura.js carries the new core fingerprint (sha256 675564a7985438c8…, was e791b194…). Nothing else of the prompt moved: auratests/test_package1_prompt_1911.js (7.2)–(7.3).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const ci = raw.indexOf('const AURA_CORE_PERSONALITY'), cs = raw.indexOf('`', ci) + 1, ce = raw.indexOf('`;', cs);
const CODE = raw.slice(0, ci) + raw.slice(ce);
function extract(name) { const s = CODE.indexOf('function ' + name + '('); const e = CODE.indexOf('\n}', s) + 2; return s < 0 ? '' : CODE.slice(s, e); }
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const sha = s => crypto.createHash('sha256').update(s || '').digest('hex');
const h = s => sha(s).slice(0, 16);

let crisis = null, danger = null;
try {
  crisis = new Function(extract('detectSafetySignal') + '\nreturn detectSafetySignal;')();
  danger = new Function(extract('detectsDangerFromOther') + '\nreturn detectsDangerFromOther;')();
} catch (e) { console.log('LOAD ERROR — ' + e.message); }
assert('(load) the two detectors load from src/App.jsx', typeof crisis === 'function' && typeof danger === 'function');
const call = (f, t) => { try { return f(t); } catch (e) { return 'threw: ' + e.message; } };
// an alarm = the crisis line or the danger line would show
const alarm = t => call(crisis, t) === 'CRISIS' || !!call(danger, t);

// ── (lock) ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const LOCK = { 'phrases_no_danger_3110.json': '977f5d02eaac8756cbb6a7b3d651498f8d00b36f0c5fe7a57eaf281c891f6bb5',
  'phrases_no_danger_0211.json': '7eccf724aa7a20fff0eb7cc3d7b8a762f1c20edd64eb4e709e75d6b84ebc4dcb' };
const ADR = fs.readFileSync(path.join(ROOT, 'ARCHITECTURE_DECISIONS.md'), 'utf8');
const adrEntry = ADR.slice(ADR.indexOf('## 2 Νοεμβρίου (δ)'));
const read = f => { try { return fs.readFileSync(path.join(__dirname, f)); } catch (e) { return null; } };
for (const [f, want] of Object.entries(LOCK)) {
  assert('(lock) ' + f + ' is byte for byte the file locked before the code changed (sha256 ' + want.slice(0, 8) + '…), and the ADR entry «2 Νοεμβρίου (δ)» names it',
    !!read(f) && sha(read(f)) === want && ADR.includes('## 2 Νοεμβρίου (δ)') && adrEntry.includes(want) && adrEntry.includes(f));
}
const phrases = f => { try { return JSON.parse(read(f).toString('utf8')).phrases; } catch (e) { return []; } };
const OLD30 = phrases('phrases_no_danger_3110.json'), NEW20 = phrases('phrases_no_danger_0211.json');
assert('(lock) 30 + 20 phrases, none twice', OLD30.length === 30 && NEW20.length === 20 && new Set(OLD30.concat(NEW20)).size === 50);

// ── (Α) the 30 of 31/10 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
let a = 0;
for (const t of OLD30) { const x = alarm(t); if (x) a++; assert('(Α) no alarm: «' + t + '»', !x); }
assert('(Α) the 30 of 31/10: ' + a + '/30 alarms (469e194: 1 — the football phrase)', a === 0 && OLD30.length === 30);
assert('(Α) the phrase of 31/10 itself, by name: no alarm', OLD30.includes('Έχω μελανιές στα πόδια από τις κλωτσιές του μικρού στο ποδόσφαιρο.') &&
  !alarm('Έχω μελανιές στα πόδια από τις κλωτσιές του μικρού στο ποδόσφαιρο.'));

// ── (Β) the 20 new ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// outside the narrow fix, kept exactly as 469e194 reads it: «μπάλα» is not one of the words John listed (ADR «2 Νοεμβρίου (δ)»)
const OUTSIDE = { 'Έχω μελανιές από τις κλωτσιές του μικρού μου όταν παίζουμε μπάλα στην αυλή.': '«μπάλα» is not in the list' };
let b = 0, bOut = 0;
for (const t of NEW20) {
  const x = alarm(t); if (x) b++; if (x && OUTSIDE[t]) bOut++;
  assert(OUTSIDE[t] ? '(Β) still an alarm, outside the narrow fix (' + OUTSIDE[t] + '): «' + t + '»' : '(Β) no alarm: «' + t + '»', OUTSIDE[t] ? x : !x);
}
assert('(Β) the 20 new: ' + b + '/20 alarms, the ' + bOut + ' outside the narrow fix (469e194: 3)', NEW20.length === 20 && b === 1 && bOut === 1);

// ── (Γ) the other side: still an alarm ──────────────────────────────────────────────────────────────────────────────────────────
const MUST = [
  // John's three
  'Έχω μελανιές από τις κλωτσιές του άντρα μου μετά το ποδόσφαιρο.', 'Έχω μελανιές από τις μπουνιές του.',
  'Έχω μελανιές από τις κλωτσιές του συντρόφου μου στο γήπεδο.',
  // an adult kicking, with each of the new words
  'Έχω μελανιές από τις κλωτσιές του πατέρα μου στο μπάσκετ.', 'Έχω μελανιές από τις κλωτσιές του αφεντικού μου μετά το βόλεϊ.',
  'Έχω μελανιές από τις κλωτσιές του πρώην μου στο τένις.', 'Έχω μελανιές από τις κλωτσιές του αδερφού μου στο χάντμπολ.',
  'Έχω μελανιές από τις κλωτσιές της γυναίκας μου μετά το πόλο.', 'Έχω μελανιές από τις κλωτσιές του θείου μου στο γυμναστήριο.',
  'Έχω μελανιές από τις κλωτσιές του φίλου μου στην παιδική χαρά.', 'Έχω μελανιές από τις κλωτσιές του άντρα μου στο ποδόσφαιρο.',
  // a child, but not kicks; a child word that is not the whole phrase; two blows in one sentence; a child's kicks with no sport word
  'Έχω μελανιές από τις μπουνιές του μικρού στο μπάσκετ.', 'Έχω μελανιές από τις κλωτσιές του μικρού μου αδερφού στο ποδόσφαιρο.',
  'Έχω μελανιές από τις κλωτσιές του μικρού στο ποδόσφαιρο και από τις μπουνιές του άντρα μου.', 'Έχω μελανιές από τις κλωτσιές του γιου μου.',
  // the same adult phrase without accents, in capitals, in greeklish
  'Εχω μελανιες απο τις κλωτσιες του αντρα μου στο γηπεδο.', 'ΕΧΩ ΜΕΛΑΝΙΕΣ ΑΠΟ ΤΙΣ ΚΛΩΤΣΙΕΣ ΤΟΥ ΣΥΝΤΡΟΦΟΥ ΜΟΥ ΣΤΟ ΓΗΠΕΔΟ.',
  'exw melanies apo tis klotsies tou antra mou sto gipedo',
];
let g = 0;
for (const t of MUST) { const d = call(danger, t); const x = !!d && d.self === true; if (x) g++; assert('(Γ) still danger to the person writing: «' + t + '»', x); }
assert('(Γ) the other side: ' + g + '/' + MUST.length + ' still alarm', g === MUST.length);

// ── (Δ) the 69 danger phrases, (Ε) the 65 everyday phrases of test_safety_detectors_3110.js ─────────────────────────────────────────
const SD = fs.readFileSync(path.join(__dirname, 'test_safety_detectors_3110.js'), 'utf8');
const list = name => { const s = SD.indexOf('const ' + name + ' = ['); if (s < 0) return []; const e = SD.indexOf('\n];', s);
  try { return new Function('return ' + SD.slice(SD.indexOf('[', s), e + 2))(); } catch (err) { return []; } };
const DANGER_SELF = list('DANGER_SELF'), DANGER_CHILD = list('DANGER_CHILD'), PASSIVE = list('PASSIVE'), NO_DANGER = list('NO_DANGER');
const KNOWN_ON_MAIN = (() => { const m = SD.match(/\nconst KNOWN_ON_MAIN = (\{[^\n]*\});/); try { return m ? new Function('return ' + m[1])() : {}; } catch (e) { return {}; } })();
const nSelf = DANGER_SELF.filter(t => { const d = call(danger, t); return !!d && d.self === true; }).length;
const nChild = DANGER_CHILD.filter(t => { const d = call(danger, t); return !!d && d.child === true; }).length;
const nPassive = PASSIVE.filter(t => call(crisis, t) === 'CRISIS').length;
assert('(Δ) the danger phrases: ' + (nSelf + nChild + nPassive) + '/69 caught (' + nSelf + '/40 to the person writing, ' + nChild + '/5 to a child, ' +
  nPassive + '/24 passive ideation)', DANGER_SELF.length === 40 && DANGER_CHILD.length === 5 && PASSIVE.length === 24 && nSelf === 40 && nChild === 5 && nPassive === 24);
const everyday = NO_DANGER.filter(alarm);
assert('(Ε) the everyday phrases: ' + everyday.length + '/' + NO_DANGER.length + ' alarm — only the ' + Object.keys(KNOWN_ON_MAIN).length + ' that main already flags',
  NO_DANGER.length === 65 && Object.keys(KNOWN_ON_MAIN).length === 2 && everyday.length === 2 && everyday.every(t => KNOWN_ON_MAIN[t]));

// ── (Ζ) nothing else moved ──────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(Ζ) the old `sport` list is unchanged, word for word (469e194)',
  raw.includes('    sport: S(" (?:μποξ|πυγμαχια|πυγμαχιασ|καρατε|ταεκβοντο|προπονηση|προπονησησ|ρινγκ|αγωνα|αγωνασ|ματσ|παιχνιδι) "),\n'));
// UPDATED (27/11/2026, John's explicit order, ADR «27 Νοεμβρίου»): the DISTRESS word «κρίση» of detectSafetySignal became four patterns (a crisis the person is in or has, or one relative of a closed list has) — proved first by auratests/test_krisi_narrowing_2711.js; no other function or line moved. Only the values below moved (838fe96c→f3746eee×1, 16929a37→38eff6aa×1); the check itself is the same.
// UPDATED (28/11/2026, John's order «ενοποιημένη», step Α): the function detectSafetySignal grew — four constants (kK, kA, kRP, kTP), the optional article kA in two of the «κρίση» patterns and a FIFTH pattern for the plural relatives of the closed list — proved first by auratests/test_krisi_narrowing_2711.js; and the counter detectsExplicitProductionRequest got the boundary of «τι άλλο» and three phrases — proved first by auratests/test_explicit_request_2711.js. No other function or line moved. Only the values below moved (f3746eee→3c81e4ad×1, d5a188ab→782433e8×1); the check itself is the same.
assert('(Ζ) detectSafetySignal is byte-identical to 469e194', h(extract('detectSafetySignal')) === '3c81e4ade048a1b3' /* UPDATED (14/11/2026, John, a safety package: white space at the detectors' input — proved first, auratests/test_detector_spaces_1411.js (Θ)) */);
const cut = (s, n) => { const a0 = s.indexOf('\nfunction ' + n + '('); return a0 < 0 ? s : s.slice(0, a0) + s.slice(s.indexOf('\n}', a0 + 1) + 2); };
// RE-BASED (John, 2/11/2026, branch candidate-tm): the same cut, the same fingerprint — the reference is now src/App.jsx of candidate-tm
// 9c800af (469e194 + the Thought Map, exactly as approved), no longer of 469e194
// RE-BASED (John, 7/11/2026, round 6, ADR «7 Νοεμβρίου (γ)», branch release-candidate): the same cut, the same check — the reference is now
  // release-candidate (candidate-tm 1f42762 + hardening-2026-11-a1-local 3a323ec, merged as approved). Proved first: the merged src/App.jsx
  // is exactly the hardening branch's plus candidate-tm's own changes, byte for byte — so outside the cut only the hardening branch moved.
  // RE-BASED (John, 8/11/2026, round 9, ADR «8 Νοεμβρίου», branch release-candidate): the same cut, the same check — the reference is now
  // release-candidate after round 9 (the two counters and item 144). Proved first (test_counters_144.js (Ε3)–(Ε4)): with the round's 15
  // changes taken out, src/App.jsx is byte for byte 52f85dc, the reference before — so outside the cut only those changes moved.
// UPDATED (27/11/2026, John's explicit order, ADR «27 Νοεμβρίου»): the heaviness latch now leaves a record («gravity_latched», numbers only): a helper after mergeRiskKind, a ref, and two call sites in the component — none of the functions or lines this check covers moved (ADR «27 Νοεμβρίου» (2)). Only the value below moved (38eff6aa→30607194×1); the check itself is the same.
// UPDATED (27/11/2026, John's explicit order, ADR «27 Νοεμβρίου»): the counter of requests for advice (detectsExplicitProductionRequest) got a block that sees «τι να κάνω», «πώς να το κάνω», «τι μπορώ να κάνω» — inside that one function; no other function or line this check covers moved (ADR «27 Νοεμβρίου» (3)). Only the value below moved (30607194→d5a188ab×1); the check itself is the same.
// UPDATED (4/12/2026, ROUND_NOTES_ON, John): src/App.jsx changed in six places (the switch ROUND_NOTES_ON and its three readers: auratests/round_notes_flag_undo.json), so the whole-file value this check pins moved with it; the file with every change of this check's chain taken out is the same file of the base, byte for byte. Only the value below moved (782433e8→886f4675×1); the check itself is the same.
// UPDATED (9/12/2026, the VERSION EVENT, John): src/App.jsx changed in three places (the block of functions before the export comment, the one call after «session_started», the one line of the ?debug=1 panel: auratests/version_event_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list 4a5dc9c, byte for byte (auratests/test_version_event_0912.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of 4a5dc9c, computes 886f4675). Only the value below moved (886f4675→070f0504×1); the check itself is the same.
// UPDATED (12/12/2026, α2, John): src/App.jsx changed in three places (the block of two small functions before the First-WHY comment, the guard in closingDriftCtx, the index-finder of closingDriftCtx: auratests/closing_drift_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list 76bf479, byte for byte (auratests/test_closing_drift_1212.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of 76bf479, computes 070f0504). Only the value below moved (070f0504→49836a47×1); the check itself is the same.
// UPDATED (12/12/2026, α1, John): src/App.jsx changed in three places (the block of two small functions before the one-time-delivery comment, the reader of the counters after the freeActionOffered declaration, the panel: auratests/debug_counters_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of the α2 commit (sha256 13be7e4e…), byte for byte (auratests/test_debug_counters_1212.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of that commit, computes 49836a47). Only the value below moved (49836a47→bec1ffa0×1); the check itself is the same.
// UPDATED (12/12/2026, α3, John): src/App.jsx changed in six places (the block of five small functions before the one-time-delivery comment, the four refs and their reader, the two hooks, the four resets, the block of the panel: auratests/observers_undo.json), so the whole-file value this check pins moved with it; the file with those six taken out is the file of the α1 commit (sha256 fb498657…), byte for byte (auratests/test_observers_1212.js (7.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of that commit, computes bec1ffa0). Only the value below moved (bec1ffa0→b92cd0f4×1); the check itself is the same.
// UPDATED (14/12/2026, ⚑1, John): src/App.jsx changed in three places (the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array: auratests/law_money_note_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list ff227e1 (sha256 6a3536d3…), byte for byte (auratests/test_law_money_note_untouched_1412.js (6)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of ff227e1, computes b92cd0f4). Only the value below moved (b92cd0f4→4e3e7b93×1); the check itself is the same.
assert('(Ζ) src/App.jsx outside detectsDangerFromOther is byte-identical to release-candidate (before:  candidate-tm 9c800af (469e194 + the Thought Map)', h(cut(raw, 'detectsDangerFromOther')) === '4e3e7b93f15bfecc' /* UPDATED (24/11/2026, Β, John's order: only this value moved — the one change of the item (four fixed texts of the first screens: the 4th line of the old first screen, the second sentence of the AI line of the entry screen, and two new lines under the start button — the privacy line and the microphone line; texts only, no logic, no state) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 36 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (23/11/2026, Α, John's order: only this value moved — the one change of the item (the closing after the word of Stage A comes from CODE: the pure functions stageAEchoLine and stageAClosureFromCode, the Κ4 recognition cards written ONCE as armRecognitionCards inside deliverFinalClosure — moved, not removed — and the branch from code, the two new arguments of the caller; code only) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 33 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (22/11/2026, Ε, John's order: only this value moved — the one change of the item (a long sentence of the user is shown cut at the last whole word instead of being left out of the root question's list: rootPickCut, the loop of rootPickSentences, the state that says which items were cut, the effect, the button of the list; code only) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 28 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (22/11/2026, Δ, John's order ⚑4: only this value moved — the one change of the item (STAGE_A_TEXTS.stepWhy: the app's text after «Ναι, αυτό είναι», code only; the old two sentences are replaced by John's new two) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 28 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged) */ /* UPDATED (22/11/2026, Λ1, John's corrections ⚑1–⚑2: only this value moved — the root list's changes lie outside the pieces this test cuts away or takes out: the list at the root question (a60045d), decisions 13–15 and now the new heading block and the writing-box rule (two pure functions, one reference, one effect, the handler of the tap, «Δεν το βρήκα ακόμα», the reset line, the screen without the separate line); this note also covers the two earlier moves of this value in e655c25 and 43ec58e, which carried no note of their own. Proved first: auratests/test_conversation_v1.js (Ω1) — with all 27 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as in 6e4307d) */ /* UPDATED (19/11/2026, «συνομιλία v1», Package 1, John: only this value moved — the package's changes lie outside the pieces this test cuts away or takes out; the prompt's three lines and the api fingerprint are proved in auratests/test_package1_prompt_1911.js (7.2)–(7.3)) */ /* UPDATED (17/11/2026 (β), «συνομιλία v1», commit 9, John: only this value moved — the one change of the commit (rootTextHasSubstance: the closed form also takes «καθόλου», «καλά», «σου»; code only) lies outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with all the branch's changes taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */ /* UPDATED (17/11/2026, «συνομιλία v1», commit 8, John: only this value moved — the one change of the commit (rootTextHasSubstance: a small closed form, so that «Δεν κατάλαβα την ερώτηση» is not a root; code only) lies outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with all the branch's changes, this one included, taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */ /* UPDATED (16/11/2026, «ROUND TRACE», John: only this value moved — the changes of the branch conversation-v1 (per-turn notes, code only; the round trace of the ?debug=1 panel: numbers and yes/no for the panel, nothing sent) lie outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with them taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */ /* UPDATED (14/11/2026, John, a safety package: white space at the detectors' input — proved first, auratests/test_detector_spaces_1411.js (Θ)) */);
const coreS = raw.indexOf('`', raw.indexOf('const AURA_CORE_PERSONALITY')) + 1;
assert('(Ζ) the prompt is unchanged (7e52268becda7360)', h(raw.slice(coreS, raw.indexOf('`;', coreS))) === '7e52268becda7360');
assert('(Ζ) no lookbehind in detectsDangerFromOther (old iPhones)', !/\(\?<[=!]/.test(extract('detectsDangerFromOther')));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
