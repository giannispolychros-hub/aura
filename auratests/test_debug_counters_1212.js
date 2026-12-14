// AURA — α1 (John, 12/12/2026): the ?debug=1 panel shows ALL the counters. Until now it painted ONE tally — the categories the output check puts in violationCounts («EVALUATION: 1») — while four more violation counters and the request counters
// were running, written to the device log at the end of a session and never on the screen: in a real session (build 76bf479, 18 rounds) the panel said «EVALUATION: 1» although UNSOURCED_OPTIONS had fired twice and the counter of requests
// for advice had run to a streak. DISPLAY ONLY — no counter, no detector, no request, no telemetry record, no stored value, no note and no prompt text changes; the panel paints numbers, made from numbers, inside the ?debug=1 block.
//  (1) debugCounterLines: the five lines — UNSOURCED_OPTIONS, USER_CLAIM, STAGE_A_FREE_ACTION, UNVERIFIED_FOUND, «αιτήματα» (the requests: the total, the streak now, the longest streak) — made ONLY from numbers: a word can never get through.
//  (2) debugCountersQuiet: true only when the four violation counters are all zero (the requests are not violations); the panel paints «καμία παραβίαση» only when its old condition (the tally is empty) AND this one hold — it must not contradict the lines beside it.
//  (3) the wiring: one function reads the seven refs for the panel (debugCountersNow), the panel calls the two helpers once each, inside the ?debug=1 block and nowhere else; the old lines of the panel stand; no word of the conversation can get there.
//  (4) nothing else moved: no new telemetry record, console line, storage or network call; the counters' own lines (where they are raised) are as they were — each of the seven refs gets exactly ONE new read, in debugCountersNow.
//  (5) with this commit's three changes taken out src/App.jsx is the file of α2 byte for byte; the prompt, api/aura.js, line 912, the detectors the counters are fed by, and the three switches are as they were.
// The browser side (a real session, the screen, the requests the model gets): scripts/e2e_stage_a.cjs, section DK.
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
// a function of the app, by its text; undefined when the app does not have it (the code before this commit has none of the new ones)
const fn = name => { try { return new Function(fnOf(raw, name) + '\nreturn ' + name + ';')(); } catch (e) { return undefined; } };
const lines = fn('debugCounterLines'), quiet = fn('debugCountersQuiet');
const safe = (f, ...a) => { try { return f(...a); } catch (e) { return 'THREW ' + e.message; } };
const J = x => JSON.stringify(x);

// ── (1) debugCounterLines ───────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) the function exists in src/App.jsx, takes one argument and needs nothing outside itself (it loads alone)', typeof lines === 'function' && lines.length === 1);
const SYN = { unsourcedOptions: 2, userClaims: 0, freeAction: 1, unverifiedFound: 3, requests: 4, streak: 2, streakMax: 3 };
assert('(1.2) five lines, in this order, with these labels: UNSOURCED_OPTIONS, USER_CLAIM, STAGE_A_FREE_ACTION, UNVERIFIED_FOUND, then the requests as «αιτήματα: total · σερί now · μέγιστο longest»',
  typeof lines === 'function' && J(safe(lines, SYN)) === J(['UNSOURCED_OPTIONS: 2', 'USER_CLAIM: 0', 'STAGE_A_FREE_ACTION: 1', 'UNVERIFIED_FOUND: 3', 'αιτήματα: 4 · σερί 2 · μέγιστο 3']));
const ZERO = ['UNSOURCED_OPTIONS: 0', 'USER_CLAIM: 0', 'STAGE_A_FREE_ACTION: 0', 'UNVERIFIED_FOUND: 0', 'αιτήματα: 0 · σερί 0 · μέγιστο 0'];
assert('(1.3) nothing known → zeros, never an exception: no argument, null, a number, a string, an array, an empty object',
  typeof lines === 'function' && [undefined, null, 5, 'x', [], {}].every(x => J(safe(lines, x)) === J(ZERO)));
const GARBAGE = { unsourcedOptions: '7', userClaims: NaN, freeAction: Infinity, unverifiedFound: -3, requests: null, streak: {}, streakMax: [] };
assert('(1.4) a value that is not a finite number counts as 0 (a string «7», NaN, Infinity, null, an object, an array), and a negative one too',
  typeof lines === 'function' && J(safe(lines, GARBAGE)) === J(['UNSOURCED_OPTIONS: 0', 'USER_CLAIM: 0', 'STAGE_A_FREE_ACTION: 0', 'UNVERIFIED_FOUND: 0', 'αιτήματα: 0 · σερί 0 · μέγιστο 0']));
assert('(1.5) whole numbers, as the telemetry keeps them (at most 9999): 2.9 → 2, 123456 → 9999, -0.5 → 0',
  typeof lines === 'function' && J(safe(lines, { unsourcedOptions: 2.9, userClaims: 123456, freeAction: -0.5, unverifiedFound: 9999, requests: 10000, streak: 1.99, streakMax: 0.2 })) ===
    J(['UNSOURCED_OPTIONS: 2', 'USER_CLAIM: 9999', 'STAGE_A_FREE_ACTION: 0', 'UNVERIFIED_FOUND: 9999', 'αιτήματα: 9999 · σερί 1 · μέγιστο 0']));
// a word that is fed to it in any field never gets out: the lines hold the fixed labels and digits and nothing else
{ const WORDS = { unsourcedOptions: 'Ο προϊστάμενος με πιέζει', userClaims: 'Αυτό το ξέρεις ήδη', freeAction: 'Πρώτα κάνε μια λίστα', unverifiedFound: 'τη θάλασσα', requests: 'Πες μου τι να κάνω', streak: ['x'], streakMax: { a: 'y' } };
  const out = typeof lines === 'function' ? safe(lines, WORDS) : null;
  assert('(1.6) made ONLY from numbers: words fed into every field (the kind of text a conversation holds) leave no trace — every line is a fixed label and digits, nothing else',
    Array.isArray(out) && out.length === 5 && out.every(l => /^(UNSOURCED_OPTIONS|USER_CLAIM|STAGE_A_FREE_ACTION|UNVERIFIED_FOUND): \d{1,4}$|^αιτήματα: \d{1,4} · σερί \d{1,4} · μέγιστο \d{1,4}$/.test(l)));
}
assert('(1.7) every line fits the panel (maxWidth 220 px, 11 px monospace ≈ 33 characters): the longest possible line is «αιτήματα: 9999 · σερί 9999 · μέγιστο 9999» — and the usual ones are far shorter',
  typeof lines === 'function' && (safe(lines, { unsourcedOptions: 9999, userClaims: 9999, freeAction: 9999, unverifiedFound: 9999, requests: 9999, streak: 9999, streakMax: 9999 }) || []).every(l => l.length <= 45) &&
    (safe(lines, SYN) || []).every(l => l.length <= 33));

// ── (2) debugCountersQuiet ─────────────────────────────────────────────────────────────────────────────────────────────────
assert('(2.1) the function exists in src/App.jsx, takes ONE argument (the counters) and needs nothing outside itself (it loads alone)', typeof quiet === 'function' && quiet.length === 1);
const Z = { unsourcedOptions: 0, userClaims: 0, freeAction: 0, unverifiedFound: 0, requests: 0, streak: 0, streakMax: 0 };
assert('(2.2) nothing at all → quiet: four zeros; also nothing known (undefined, null, an empty object) — the panel before the first reply',
  typeof quiet === 'function' && safe(quiet, Z) === true && safe(quiet, undefined) === true && safe(quiet, null) === true && safe(quiet, {}) === true);
assert('(2.3) each of the four violation counters alone → NOT quiet: UNSOURCED_OPTIONS, USER_CLAIM, STAGE_A_FREE_ACTION, UNVERIFIED_FOUND',
  typeof quiet === 'function' && ['unsourcedOptions', 'userClaims', 'freeAction', 'unverifiedFound'].every(k => safe(quiet, Object.assign({}, Z, { [k]: 1 })) === false));
assert('(2.4) several together and large ones → NOT quiet (1+2, 9999, a huge number)',
  typeof quiet === 'function' && safe(quiet, Object.assign({}, Z, { unsourcedOptions: 1, userClaims: 2 })) === false && safe(quiet, Object.assign({}, Z, { freeAction: 9999 })) === false && safe(quiet, Object.assign({}, Z, { unverifiedFound: 1e12 })) === false);
assert('(2.5) the requests are not violations: requests 5, streak 3, longest 3 and four zeros → still quiet',
  typeof quiet === 'function' && safe(quiet, Object.assign({}, Z, { requests: 5, streak: 3, streakMax: 3 })) === true);
assert('(2.6) a value that is not a finite positive number counts as 0 (the same rule as the lines): a string, NaN, a negative, null, Infinity → quiet',
  typeof quiet === 'function' && safe(quiet, { unsourcedOptions: 'a', userClaims: NaN, freeAction: -1, unverifiedFound: null }) === true && safe(quiet, { unsourcedOptions: Infinity }) === true);

// ── (3) the wiring ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const dcn = raw.indexOf('  const debugCountersNow = () => ({'), dcnEnd = dcn < 0 ? -1 : raw.indexOf('});', dcn) + 3;
const DCN = dcn < 0 ? '' : raw.slice(dcn, dcnEnd);
assert('(3.1) debugCountersNow is declared ONCE, in the component, as a local arrow function, right after the last of the refs it reads (freeActionOffered), and returns an object with the seven keys, each from its own ref',
  count(raw, 'const debugCountersNow') === 1 && DCN.includes('unsourcedOptions: unsourcedOptionOffers.current, userClaims: claimsAboutUser.current, freeAction: freeActionOffered.current, unverifiedFound: unverifiedFoundClaims.current, requests: explicitRequests.current, streak: requestStreak.current, streakMax: requestStreakMax.current') &&
  /\n  const freeActionOffered {5}= useRef\(0\);[^\n]*\n(  \/\/[^\n]*\n)*  const debugCountersNow = \(\) => \(\{/.test(raw) && DCN.split('\n').length === 1);
const pa = raw.indexOf('{debugMode.current && ('), PANEL = pa >= 0 ? raw.slice(pa, raw.indexOf('{/* ── Open anchors ── */}', pa)) : '';
assert('(3.2) the panel (inside the ?debug=1 block): one block marked data-counters, the lines made by debugCounterLines(debugCountersNow()) — one line of JSX each — and the «no violation» line decided by its old condition AND debugCountersQuiet(debugCountersNow()): Object.keys(violationCounts.current).length === 0 && debugCountersQuiet(debugCountersNow())',
  PANEL.length > 1000 && count(PANEL, 'data-counters="1"') === 1 && count(PANEL, 'debugCounterLines(debugCountersNow())') === 1 && count(PANEL, 'Object.keys(violationCounts.current).length === 0 && debugCountersQuiet(debugCountersNow())') === 1 && PANEL.includes('.map(t => (<div key={t}>{t}</div>))'));
{ const at = s => PANEL.indexOf(s);
  assert('(3.3) the order on the screen: the turn, the version line, the tally (or «no violation»), THEN the counters, then road: … , prov: … , the round trace and the export button',
    [at('turn: {turnCount.current}'), at('data-version="1"'), at('debugCountersQuiet('), at('data-counters="1"'), at('road: labels='), at('prov:'), at('data-round-trace="1"'), at('τηλεμετρία (.json)')].every((x, i, a) => x > 0 && (i === 0 || x > a[i - 1])));
}
assert('(3.4) the old lines of the panel stand: the tally still paints every category («{k}: {v}»), «καμία παραβίαση» is there ONCE, the export button and its handler, the road and provenance lines and the round trace',
  PANEL.includes('Object.entries(violationCounts.current).map(([k, v]) => (') && PANEL.includes('<div key={k}>{k}: {v}</div>') && count(PANEL, 'καμία παραβίαση') === 1 && PANEL.includes('onClick={exportTelemetry}') && PANEL.includes('road: labels=') && PANEL.includes('prov:') && PANEL.includes('roundTraceLine(r)'));
assert('(3.5) the panel still paints counters only (the rules of test_round_trace_debug (6.7)): no «.content», no «displayText», no «.on», under 6000 characters — and the new block names no ref, no storage and no network call',
  !/\.content\b/.test(PANEL) && !/displayText/.test(PANEL) && !PANEL.includes('.on') && PANEL.length < 6000 && !/(unsourcedOptionOffers|claimsAboutUser|freeActionOffered|unverifiedFoundClaims|explicitRequests|requestStreak)/.test(PANEL) &&
  !/(console|recordTelemetry|localStorage|sessionStorage|fetch|sendBeacon)/.test(PANEL.slice(PANEL.indexOf('data-counters="1"'), PANEL.indexOf('road: labels='))));
assert('(3.6) the two helpers and the reader are read in ONE place each — the panel: debugCounterLines( twice in the file (the declaration and one call), debugCountersQuiet( twice, debugCountersNow three times (the declaration and two calls)',
  count(CODE, 'debugCounterLines(') === 2 && count(CODE, 'debugCountersQuiet(') === 2 && count(CODE, 'debugCountersNow') === 3);
{ const gs = CODE.indexOf('const generateResponse = useCallback(async'), ge = CODE.indexOf('\n  }, [', gs);
  const GEN = gs < 0 || ge < 0 ? '' : CODE.slice(gs, ge);
  assert('(3.7) none of the three is read by generateResponse (the function that builds every request to the model) or by the prompt: the counters never reach a request',
    GEN.length > 100000 && !/debugCounterLines|debugCountersQuiet|debugCountersNow|data-counters/.test(GEN) && !/debugCounterLines|debugCountersQuiet|debugCountersNow/.test(raw.slice(_i, _e)) && !/debugCounterLines|debugCountersQuiet|debugCountersNow/.test(api));
}
{ const bodies = ['debugCounterLines', 'debugCountersQuiet'].map(n => fnOf(raw, n)).join('\n') + DCN;
  assert('(3.8) the new code logs nothing, stores nothing, sends nothing and changes nothing: no console, no recordTelemetry, no storage, no fetch, no assignment to a ref («.current =», «+=», «++»)',
    bodies.length > 500 && !/(console|recordTelemetry|localStorage|sessionStorage|fetch|sendBeacon|XMLHttpRequest)/.test(bodies) && !/\.current\s*(=[^=>]|\+=|-=)|\+\+|--/.test(bodies));
}

// ── (4) nothing else moved ──────────────────────────────────────────────────────────────────────────────────────────────────
// UPDATED (12/12/2026, α3, John): the file now also holds the six changes of α3, the four observers in the ?debug=1 panel (auratests/observers_undo.json). They are taken out FIRST — the newest first — and then the three of α1; what is left is the file of α2, as before, and the checks and their values are the same.
// UPDATED (14/12/2026, ⚑1, John): the file now also holds the three changes of the law-money note (auratests/law_money_note_undo.json: the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array — a pure addition of 15 lines). They are taken out FIRST — the newest first — before all the others; what is left is the file the check reached before, so the check and its value are the same.
const LUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
const OUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'observers_undo.json'), 'utf8'));
const UNDO = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'debug_counters_undo.json'), 'utf8')); } catch (e) { return []; } })();
let OLD = raw; for (const [nw, old] of LUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of OUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of UNDO) OLD = OLD.split(nw).join(old);
const REFS = ['unsourcedOptionOffers', 'claimsAboutUser', 'freeActionOffered', 'unverifiedFoundClaims', 'explicitRequests', 'requestStreak', 'requestStreakMax'];
assert('(4.1) the seven counters are raised and cleared where they were: with this commit taken out each ref is read exactly once less than now («.current»), in debugCountersNow — and nowhere else is a ref read or written differently',
  UNDO.length === 3 && REFS.every(n => count(raw, n + '.current') === count(OLD, n + '.current') + 1) && REFS.filter(n => n !== 'requestStreak').every(n => count(raw, n) === count(OLD, n) + 1) && count(raw, 'requestStreak') === count(OLD, 'requestStreak') + 2);
assert('(4.2) no new telemetry record, console line, storage or network call anywhere in the file: recordTelemetry(, console., localStorage, sessionStorage, fetch(, sendBeacon stand exactly as many times as before',
  UNDO.length === 3 && ['recordTelemetry(', 'console.', 'localStorage', 'sessionStorage', 'fetch(', 'sendBeacon'].every(s => count(raw, s) === count(OLD, s)));
{ const SAME = { recordTelemetry: 'bc79a4b2654cf306', buildTesterExport: '33dde012fd3a3c4e', exportTesterData: 'd3ee9ebe10c78f7a', exportTelemetry: '6748d853759a752e', isRemoteTelemetryActive: '1bdbee7cd0b0a04b', storedTelemetryCount: '905d5655bd54bf28' };
  const keep = Object.entries(SAME);
  assert('(4.3) the telemetry schema and the export are the ones of α2, byte for byte: recordTelemetry, buildTesterExport, exportTesterData, exportTelemetry, isRemoteTelemetryActive, storedTelemetryCount',
    keep.every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h));
}
{ const SAME = { detectsUnsourcedOptionOffer: '18d338d909937113', detectsClaimAboutUser: 'fe282f745f8eea8c', detectsUnverifiedFoundClaim: '0f77faf545c1796f', detectOutputViolation: '1bb89a09349efb6f', detectsExplicitProductionRequest: 'dbadaa681b1b4e4c', parseRoadMap: '5884df0ee710d19f', parseThreeBeatShift: '7bceea7040494611',
    detectSafetySignal: '3c81e4ade048a1b3', detectsDangerFromOther: '59e2f828fda103fa', roundTraceLine: 'f89ff3a3afcd3ce1' };
  assert('(4.4) the detectors the counters are fed by, the safety detectors and the round-trace line are byte for byte as in α2 (10 of 10)', Object.entries(SAME).every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h));
}

// ── (5) whole file ─────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(5.1) each of the ' + UNDO.length + ' changes of this commit is in src/App.jsx exactly once, and with them taken out src/App.jsx is byte for byte the file of α2 (sha256 13be7e4e…) — nothing else changed',
  UNDO.length === 3 && UNDO.every(([nw]) => count(raw, nw) === 1) && sha(OLD) === '13be7e4e204aad63106805b52fa46f95b81380ad1270dbdddab2c250c04d20bd');
{ const lit = new Function('return `' + raw.slice(_s, _e) + '`;')();
  assert('(5.2) the fixed prompt is 7e52268becda7360 (313386 characters), api/aura.js is 675564a7… byte for byte, and line 912 of src/App.jsx is the line of 76bf479 (287fb3ce5ee3c1fb)',
    sha(lit).slice(0, 16) === '7e52268becda7360' && lit.length === 313386 && sha(api) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077' && sha(raw.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb');
}
assert('(5.3) the three switches keep their values: ROUND_NOTES_ON false, STAGE_A_ENABLED true, STAGE_A_COACH_OFFER false; and nothing is sent (REMOTE_TELEMETRY_ENABLED false)',
  /\nconst ROUND_NOTES_ON = false;\n/.test(raw) && /\nconst STAGE_A_ENABLED = true;\n/.test(raw) && /\nconst STAGE_A_COACH_OFFER = false;\n/.test(raw) && /\nconst REMOTE_TELEMETRY_ENABLED = false;/.test(raw));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
