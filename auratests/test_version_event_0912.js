// AURA — the VERSION EVENT (John, 9/12/2026). ONE record per session in the testers' device log — and one line in the ?debug=1 panel — that says which build the numbers came from: the commit the build was made from, the
// fingerprint of its prompt, and the values of the three switches ROUND_NOTES_ON, STAGE_A_ENABLED and STAGE_A_COACH_OFFER. NUMBERS ONLY (a switch is 0 or 1, like every other flag of the log). Why: the audit of the real-model runs #74 and #75 could tie a run to a version
// only by git archaeology (the older reports have no commit, none has the switches). Code only: the fixed prompt (7e52268becda7360), api/aura.js (675564a7…), line 912, the safety path and the other branches are not touched.
//  (1) the codes: a hex code is written as whole numbers of three hex digits (0–4095), a switch as 0 (closed) or 1 (open); the functions are pure and never throw.
//  (2) the schema is NOT touched: recordTelemetry and the export keep dropping every string — so no text can get in (proved through the real function, with text passed on purpose).
//  (3) the record: what is written, once per session, right after «session_started»; read back as the same hex codes; shown in the ?debug=1 panel.
//  (4) the build: scripts/build_info.cjs (commit from Vercel's variable or git, validated; the fingerprint computed from the prompt's own text) and the two places that use it.
//  (5) nothing is sent, nothing else moved: REMOTE_TELEMETRY_ENABLED is false, the functions of the schema and the gates are as they were, and with the change taken out src/App.jsx is root-list 4a5dc9c byte for byte.
// The browser side (a real session: the record in the log, once, the panel, the export, no request but /api/aura): scripts/e2e_stage_a.cjs, section VE.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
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
const KEYS = { commit: ['cA', 'cB', 'cC', 'cD'], prompt: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF'] };
const VERSION_KEYS = KEYS;
// the pure part, as the app has it, evaluated alone (the tests run functions by their text, as everywhere in this folder)
const loadAll = () => { try { return new Function('VERSION_KEYS', 'BUILD_COMMIT', 'BUILD_PROMPT', 'ROUND_NOTES_ON', 'STAGE_A_COACH_OFFER', 'isStageAActive', ['hexToCodes', 'codesToHex', 'buildVersionFields', 'currentVersionFields', 'versionText'].map(n => fnOf(raw, n)).join('\n') +
  '\nreturn { hexToCodes, codesToHex, buildVersionFields, currentVersionFields, versionText };'); } catch (e) { console.log('LOAD ERROR — ' + e.message); return null; } };
const make = (commit, prompt, notes, stageA, coach) => { const f = loadAll(); try { return f ? f(VERSION_KEYS, commit, prompt, notes, coach, () => stageA) : null; } catch (e) { return null; } };
const F = make('4a5dc9c45223', '7e52268becda7360', false, true, false) || {};
const has = n => typeof F[n] === 'function';
const safe = (fn, ...a) => { try { return fn(...a); } catch (e) { return 'THREW ' + e.message; } };

// ── (1) the codes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) the five functions exist: hexToCodes, codesToHex, buildVersionFields, currentVersionFields, versionText', ['hexToCodes', 'codesToHex', 'buildVersionFields', 'currentVersionFields', 'versionText'].every(has));
assert('(1.2) 12 hex digits → 4 whole numbers of 3 digits («4a5dc9c45223» → 1189, 3529, 3141, 547), 16 digits → 5 of 3 and one of 1 («7e52268becda7360» → 2021, 550, 2238, 3290, 1846, 0); and back, to the same hex',
  has('hexToCodes') && JSON.stringify(F.hexToCodes('4a5dc9c45223', 12)) === '[1189,3529,3141,547]' && JSON.stringify(F.hexToCodes('7e52268becda7360', 16)) === '[2021,550,2238,3290,1846,0]' &&
  F.codesToHex([1189, 3529, 3141, 547], 12) === '4a5dc9c45223' && F.codesToHex([2021, 550, 2238, 3290, 1846, 0], 16) === '7e52268becda7360' && F.codesToHex(F.hexToCodes('00000000000f', 12), 12) === '00000000000f');
assert('(1.3) every number is a whole number from 0 to 4095 — inside what the device log keeps (0–9999) — whatever the hex is (all 4096 three-digit values go and come back)',
  has('hexToCodes') && (() => { for (let v = 0; v < 4096; v++) { const h = v.toString(16).padStart(3, '0'); const c = F.hexToCodes(h + 'abcabcabc', 12); if (c.length !== 4 || c[0] !== v || c.some(x => !Number.isInteger(x) || x < 0 || x > 4095) || F.codesToHex(c, 12) !== h + 'abcabcabc') return false; } return true; })());
assert('(1.4) a code that is not a code gives nothing: not a string, the wrong length, capitals, a letter outside a–f, a space, text — [] going, «» coming back; never an exception',
  has('hexToCodes') && has('codesToHex') && [undefined, null, 5, {}, [], '4a5dc9c4522', '4A5DC9C45223', '4a5dc9c4522g', '4a5dc9c 4522', 'hello world!'].every(x => safe(F.hexToCodes, x, 12).length === 0) &&
  [undefined, null, 'x', [1, 2, 3], [1, 2, 3, 4096], [1, 2, 3, -1], [1, 2, 3, 1.5], [1, 2, 3, '4'], [1, 2, 3, NaN]].every(x => safe(F.codesToHex, x, 12) === ''));
{ const f = has('buildVersionFields') ? F.buildVersionFields('4a5dc9c45223', '7e52268becda7360', { roundNotes: false, stageA: true, coachOffer: false }) : {};
  assert('(1.5) the record fields: 4 numbers for the commit (cA cB cC cD), 6 for the prompt (pA … pF), 3 switches as 0 or 1 (roundNotes, stageA, coachOffer) — and nothing else; every value a whole number, no boolean, no string, no object, no array',
    has('buildVersionFields') && Object.keys(f).sort().join(',') === 'cA,cB,cC,cD,coachOffer,pA,pB,pC,pD,pE,pF,roundNotes,stageA' && Object.values(f).every(v => Number.isInteger(v) && v >= 0 && v <= 4095) &&
    f.cA === 1189 && f.pF === 0 && f.roundNotes === 0 && f.stageA === 1 && f.coachOffer === 0 && Object.keys(f).every(k => /^[a-zA-Z]{1,24}$/.test(k)));
  const t = has('buildVersionFields') ? F.buildVersionFields('Δεν ξέρω αν πρέπει να φύγω', 'το μήνυμά μου', { roundNotes: 'yes', stageA: 1, coachOffer: 'true' }) : { x: 'text' };
  assert('(1.6) text where a code should be is not written at all (no commit, no prompt fields), and a switch is 1 only when its value is exactly true — «yes», 1, «true» come out 0; nothing else can appear',
    has('buildVersionFields') && Object.keys(t).sort().join(',') === 'coachOffer,roundNotes,stageA' && t.roundNotes === 0 && t.stageA === 0 && t.coachOffer === 0 && !String(safe(F.buildVersionFields)).startsWith('THREW') && !String(safe(F.buildVersionFields, null, null, null)).startsWith('THREW'));
  assert('(1.7) a commit of any length is cut to its first 12 digits, a fingerprint to 16 (the full 40-digit hash of a commit goes in, the 12 come out); a shorter code is not a code',
    has('buildVersionFields') && JSON.stringify(F.buildVersionFields('4a5dc9c4522339c3e53eda3a117a207e94b7c90e', '7e52268becda7360ffff', {})) === JSON.stringify(F.buildVersionFields('4a5dc9c45223', '7e52268becda7360', {})) &&
    !('cA' in F.buildVersionFields('4a5dc9c', '7e52268becda7360', {})) && !('pA' in F.buildVersionFields('4a5dc9c45223', '7e5226', {})));
}
{ const g = make('4a5dc9c45223', '7e52268becda7360', true, false, true) || {}, h = make('4a5dc9c45223', '7e52268becda7360', false, true, false) || {};
  assert('(1.8) currentVersionFields reads the build and the three switches: the values of ROUND_NOTES_ON, of the Stage A switch (through isStageAActive, no URL) and of STAGE_A_COACH_OFFER come out as 1 (open) or 0 (closed), either way',
    typeof g.currentVersionFields === 'function' && typeof h.currentVersionFields === 'function' && (() => { try { const a = g.currentVersionFields(), b = h.currentVersionFields(); return a.roundNotes === 1 && a.stageA === 0 && a.coachOffer === 1 && b.roundNotes === 0 && b.stageA === 1 && b.coachOffer === 0 && a.cA === 1189 && b.pA === 2021; } catch (e) { return false; } })());
  const r = has('buildVersionFields') ? F.buildVersionFields('4a5dc9c45223', '7e52268becda7360', { roundNotes: false, stageA: true, coachOffer: false }) : {};
  assert('(1.9) versionText gives the line of the ?debug=1 panel from the record: «έκδοση 4a5dc9c45223 · prompt 7e52268becda7360 · roundNotes 0 · stageA 1 · coachOffer 0»; a record without codes shows «?», a switch that is not 0 or 1 shows «?»',
    has('versionText') && F.versionText(r) === 'έκδοση 4a5dc9c45223 · prompt 7e52268becda7360 · roundNotes 0 · stageA 1 · coachOffer 0' &&
    F.versionText({ roundNotes: 1, stageA: 0, coachOffer: 1 }) === 'έκδοση ? · prompt ? · roundNotes 1 · stageA 0 · coachOffer 1' && F.versionText(null) === 'έκδοση ? · prompt ? · roundNotes ? · stageA ? · coachOffer ?' &&
    F.versionText({ roundNotes: true, stageA: 'yes', coachOffer: 2 }) === 'έκδοση ? · prompt ? · roundNotes ? · stageA ? · coachOffer ?' &&
    safe(F.versionText, 'text', 5, undefined) !== undefined);
}

// ── (2) the schema is not touched: no string gets in ──────────────────────────────────────────────────────────────────────────────────────────
const recorder = () => { try { const log = []; const win = { __auraTelemetry: log, location: { search: '' }, localStorage: { getItem() { return null; }, setItem() {} } };
  const f = new Function('window', 'console', 'URLSearchParams', fnOf(raw, 'recordTelemetry') + '\nreturn recordTelemetry;')(win, { log() {} }, URLSearchParams); return { rec: f, log }; } catch (e) { return null; } };
{ const R = recorder();
  const full = has('buildVersionFields') ? F.buildVersionFields('4a5dc9c45223', '7e52268becda7360', { roundNotes: false, stageA: true, coachOffer: false }) : {};
  const got = R ? R.rec('version', full) : null;
  assert('(2.1) through the REAL recordTelemetry the record keeps all 13 fields and adds only its name and the time: version + t + 4 + 6 + 3 numbers — and every value besides the name is a whole number (the invariant of the device log: numbers only)',
    !!got && got.ev === 'version' && Object.keys(got).filter(k => k !== 'ev' && k !== 't').sort().join(',') === Object.keys(full).sort().join(',') && Object.keys(full).length === 13 && Object.keys(got).length === 15 && R.log.length === 1 &&
    Object.entries(got).every(([k, v]) => k === 'ev' || Number.isInteger(v)) && JSON.stringify(full) === JSON.stringify(Object.fromEntries(Object.entries(got).filter(([k]) => k !== 'ev' && k !== 't'))));
  const bad = R ? R.rec('version', { commit: '4a5dc9c45223', prompt: '7e52268becda7360', message: 'Δεν ξέρω αν πρέπει να φύγω', cA: 'hello', pA: 'a message the user typed', roundNotes: 'ναι' }) : null;
  assert('(2.2) text passed on purpose is dropped by the schema, hex strings included — a string cannot be written under any key; the log then holds only the event name and the time (no commit, no message, no switch)',
    !!bad && Object.keys(bad).sort().join(',') === 'ev,t' && JSON.stringify(R.log).indexOf('hello') < 0 && JSON.stringify(R.log).indexOf('4a5dc9c') < 0 && JSON.stringify(R.log).indexOf('Δεν ξέρω') < 0);
  const typed = ['Δεν ξέρω αν πρέπει να φύγω από τη δουλειά μου στην τράπεζα.', 'Φοβάμαι ότι θα μετανιώσω'];
  const viaText = has('buildVersionFields') && R ? R.rec('version', F.buildVersionFields(typed[0], typed[1], { roundNotes: typed[0], stageA: typed[1] })) : null;
  assert('(2.3) even when the user\'s own sentences are handed to the version function as the commit and the prompt, no word of them reaches the record',
    !!viaText && JSON.stringify(viaText).indexOf('Δεν') < 0 && JSON.stringify(viaText).indexOf('μετανιώσω') < 0 && Object.keys(viaText).sort().join(',') === 'coachOffer,ev,roundNotes,stageA,t');
  const exp = (() => { try { return new Function(fnOf(raw, 'buildTesterExport') + '\nreturn buildTesterExport;')(); } catch (e) { return null; } })();
  const ex = exp && got ? exp([got], '2026-12-09T00:00:00.000Z') : null;
  assert('(2.4) the tester export keeps the whole record — the 13 fields as they are — and its note still says «counts and flags only, never anything a person typed»',
    !!ex && ex.events.length === 1 && JSON.stringify(ex.events[0]) === JSON.stringify(got) && ex.note === 'AURA tester log — counts and flags only, never anything a person typed.');
  assert('(2.5) a 14th field with text in the export is dropped by the second filter too: the export of a record with a string keeps only the numbers',
    !!exp && (() => { const e2 = exp([Object.assign({}, got, { text: 'Δεν ξέρω', commit: '4a5dc9c' })], 'x'); return e2.events.length === 1 && !('text' in e2.events[0]) && !('commit' in e2.events[0]) && e2.events[0].cA === got.cA; })());
}

// ── (3) the record: once per session, after «session_started»; the panel ──────────────────────────────────────────────────────────────────────
assert('(3.1) ONE call in the whole file: recordTelemetry("version", currentVersionFields()), right after the start of the session — in the handler of the start button, after recordTelemetry("session_started")',
  count(CODE, 'recordTelemetry("version"') === 1 && count(CODE, 'recordTelemetry("session_started")') === 1 &&
  CODE.includes('setSessionStarted(true);recordTelemetry("session_started");recordTelemetry("version", currentVersionFields());setTimeout(()=>textareaRef.current?.focus(),50);'));
assert('(3.2) the start button is the only place a session starts (one setSessionStarted(true) in the file), so there is one record per session — a new session starts through that button again',
  count(CODE, 'setSessionStarted(true)') === 1);
assert('(3.3) the panel of ?debug=1 has the line, built by versionText from currentVersionFields, inside the block that exists only with debugMode.current — and nowhere else on the screen',
  count(CODE, 'data-version="1"') === 1 && count(CODE, 'versionText(currentVersionFields())') === 1 && (() => { const a = CODE.indexOf('{debugMode.current && ('), b = CODE.indexOf('data-version="1"'), c = CODE.indexOf('data-round-trace="1"'); return a > 0 && b > a && c > b && b - a < 3000; })());
assert('(3.4) the build constants are read once each, at the top level: BUILD_COMMIT and BUILD_PROMPT come from __AURA_COMMIT__ and __AURA_PROMPT__ only when they are strings (without the build\'s define the value is empty and the event has no codes)',
  CODE.includes('const BUILD_COMMIT = typeof __AURA_COMMIT__ === "string" ? __AURA_COMMIT__ : "";') && CODE.includes('const BUILD_PROMPT = typeof __AURA_PROMPT__ === "string" ? __AURA_PROMPT__ : "";') &&
  count(CODE, '__AURA_COMMIT__') === 3 + count(CODE.split('\n').filter(l => /^\/\/ /.test(l)).join('\n'), '__AURA_COMMIT__') && CODE.includes('/* global __AURA_COMMIT__, __AURA_PROMPT__ */'));
assert('(3.5) currentVersionFields is the one place that reads the switches for the record, and nothing branches on it: ROUND_NOTES_ON, isStageAActive("") and STAGE_A_COACH_OFFER in one call of buildVersionFields; it returns the record and does nothing else',
  fnOf(raw, 'currentVersionFields').replace(/\s+/g, ' ') === 'function currentVersionFields() { return buildVersionFields(BUILD_COMMIT, BUILD_PROMPT, { roundNotes: ROUND_NOTES_ON, stageA: isStageAActive(""), coachOffer: STAGE_A_COACH_OFFER }); }');
assert('(3.6) the new functions call nothing outside themselves and each other: no fetch, no beacon, no storage, no console, no timer, no clock, no randomness',
  ['hexToCodes', 'codesToHex', 'buildVersionFields', 'currentVersionFields', 'versionText'].every(n => fnOf(raw, n) !== '' && !/fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|console\.|setTimeout|setInterval|Date\.|Math\.random|window\.|document\./.test(fnOf(raw, n))));

// ── (4) the build ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const BI = (() => { try { return require(path.join(ROOT, 'scripts', 'build_info.cjs')); } catch (e) { return null; } })();
assert('(4.1) scripts/build_info.cjs exists and exports buildCommit, promptFingerprint and buildDefines', !!BI && ['buildCommit', 'promptFingerprint', 'buildDefines'].every(n => typeof BI[n] === 'function'));
{ const ok = !!BI && typeof BI.buildCommit === 'function';
  const none = fs.mkdtempSync(path.join(require('os').tmpdir(), 'aura_bi_'));
  assert('(4.2) the commit: Vercel\'s own variable first — a valid hex hash of 12–40 digits gives its first 12; capitals are folded; anything else (text, a short hash, a hash with a letter outside a–f, an empty value) is not a commit: «» when git has no answer either',
    ok && BI.buildCommit(none, { VERCEL_GIT_COMMIT_SHA: '4a5dc9c4522339c3e53eda3a117a207e94b7c90e' }) === '4a5dc9c45223' && BI.buildCommit(none, { VERCEL_GIT_COMMIT_SHA: '4A5DC9C4522339C3E53EDA3A117A207E94B7C90E' }) === '4a5dc9c45223' &&
    ['Δεν ξέρω', '4a5dc9c', '4a5dc9c4522g', '', '<script>alert(1)</script>', undefined].every(v => BI.buildCommit(none, { VERCEL_GIT_COMMIT_SHA: v }) === ''));
  const head = (() => { try { return cp.execSync('git rev-parse HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().slice(0, 12); } catch (e) { return null; } })();
  assert('(4.3) without the variable the commit is git\'s HEAD of the folder it builds (first 12 digits); in a folder with no git it is «» — never an exception', ok && (head === null || BI.buildCommit(ROOT, {}) === head) && BI.buildCommit(none, {}) === '');
  try { fs.rmSync(none, { recursive: true, force: true }); } catch (e) { /* scratch */ }
}
{ const ok = !!BI && typeof BI.promptFingerprint === 'function';
  assert('(4.4) the fingerprint is computed from the prompt\'s own text (the template literal as JavaScript evaluates it): this tree gives 7e52268becda7360 — the value of the stress report, of api/aura.js and of every test; a source with no prompt gives «»',
    ok && BI.promptFingerprint(raw) === '7e52268becda7360' && BI.promptFingerprint('const x = 1;') === '' && BI.promptFingerprint(undefined) === '');
  const d = !!BI && typeof BI.buildDefines === 'function' ? BI.buildDefines(ROOT, { VERCEL_GIT_COMMIT_SHA: '4a5dc9c4522339c3e53eda3a117a207e94b7c90e' }) : null;
  assert('(4.5) buildDefines gives exactly the two constants the app reads, each as a JSON string (what vite\'s define wants): __AURA_COMMIT__ and __AURA_PROMPT__',
    !!d && Object.keys(d).sort().join(',') === '__AURA_COMMIT__,__AURA_PROMPT__' && d.__AURA_COMMIT__ === '"4a5dc9c45223"' && d.__AURA_PROMPT__ === '"7e52268becda7360"');
}
const VITE = (() => { try { return fs.readFileSync(path.join(ROOT, 'vite.config.js'), 'utf8'); } catch (e) { return ''; } })();
const E2E = (() => { try { return fs.readFileSync(path.join(ROOT, 'scripts', 'e2e_stage_a.cjs'), 'utf8'); } catch (e) { return ''; } })();
assert('(4.6) the real build (vite.config.js: the production build and the dev server) takes the two constants from build_info.cjs through «define», and the browser tests build the same way (scripts/e2e_stage_a.cjs passes the same defines)',
  VITE.includes("scripts/build_info.cjs") && /define:\s*buildDefines\(/.test(VITE) && E2E.includes("require('./build_info.cjs')") && /define:\s*BUILD_INFO\.buildDefines\(REPO, (env \|\| )?process\.env\)/.test(E2E));
assert('(4.7) the build does not change api/aura.js: node scripts/gen_prompt_fingerprints.cjs --check says it is up to date (no new note opening, no new prompt text came in with the new code)',
  (() => { try { cp.execSync('node scripts/gen_prompt_fingerprints.cjs --check', { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); return true; } catch (e) { return false; } })());

// ── (5) nothing is sent, nothing else moved ───────────────────────────────────────────────────────────────────────────────────────────────────
// UPDATED (12/12/2026, α2, John): the file now also holds the three changes of α2, the closing note (auratests/closing_drift_undo.json). They are taken out FIRST — that gives the file of 76bf479, the commit of the version event — and then the three of
// the version event, exactly as before; the check and its value (the file of 4a5dc9c) are the same.
// UPDATED (12/12/2026, α1, John): and the three changes of α1, the counters in the ?debug=1 panel (auratests/debug_counters_undo.json), come off before those — the newest first; the file the check reaches is the same.
// UPDATED (12/12/2026, α3, John): the file now also holds the six changes of α3, the four observers in the ?debug=1 panel (auratests/observers_undo.json). They are taken out FIRST — the newest first — before all of those; the file the check reaches is the same.
// UPDATED (14/12/2026, ⚑1, John): the file now also holds the three changes of the law-money note (auratests/law_money_note_undo.json: the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array — a pure addition of 15 lines). They are taken out FIRST — the newest first — before all the others; what is left is the file the check reached before, so the check and its value are the same.
const LUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
const OUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'observers_undo.json'), 'utf8'));
const DUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'debug_counters_undo.json'), 'utf8'));
const CUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'closing_drift_undo.json'), 'utf8'));
const UNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'version_event_undo.json'), 'utf8'));
let OLD = raw; for (const [nw, old] of LUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of OUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of DUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of CUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of UNDO) OLD = OLD.split(nw).join(old);
assert('(5.1) each of the ' + UNDO.length + ' changes of this commit is in src/App.jsx exactly once, and with them taken out src/App.jsx is byte for byte the file of root-list 4a5dc9c (sha256 2a6a0507…) — nothing else changed',
  UNDO.length === 3 && UNDO.every(([nw]) => count(raw, nw) === 1) && sha(OLD) === '2a6a0507ed596f251362c141899e0cbaf49bcf8189395ce6f7f9b1c8f7cc19c4');
{ const SAME = { recordTelemetry: 'bc79a4b2654cf306', buildTesterExport: '33dde012fd3a3c4e', exportTesterData: 'd3ee9ebe10c78f7a', exportTelemetry: '6748d853759a752e', isRemoteTelemetryActive: '1bdbee7cd0b0a04b', isStageAActive: '5bfdaf475e0b30da', storedTelemetryCount: '905d5655bd54bf28' };
  assert('(5.2) the schema and the gates are the ones of 4a5dc9c, byte for byte: recordTelemetry, buildTesterExport, exportTesterData, exportTelemetry, isRemoteTelemetryActive, isStageAActive, storedTelemetryCount',
    Object.entries(SAME).every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h));
}
assert('(5.3) nothing is sent: REMOTE_TELEMETRY_ENABLED is false, and none of the new functions or the new lines names a network call — the record goes to the device log only (the log leaves the device only when the tester presses the export button)',
  /\nconst REMOTE_TELEMETRY_ENABLED = false;/.test(raw) && !/fetch\(|sendBeacon/.test(UNDO.map(([nw]) => nw).join('\n')));
assert('(5.4) the three switches keep their values: ROUND_NOTES_ON false, STAGE_A_ENABLED true, STAGE_A_COACH_OFFER false (the record reports them; it changes none)',
  /\nconst ROUND_NOTES_ON = false;\n/.test(raw) && /\nconst STAGE_A_ENABLED = true;\n/.test(raw) && /\nconst STAGE_A_COACH_OFFER = false;\n/.test(raw));
{ const lit = new Function('return `' + raw.slice(_s, _e) + '`;')();
  assert('(5.5) the fixed prompt is 7e52268becda7360 (313386 characters), api/aura.js is 675564a7… byte for byte, and line 912 of src/App.jsx is the line of 4a5dc9c (287fb3ce5ee3c1fb)',
    sha(lit).slice(0, 16) === '7e52268becda7360' && lit.length === 313386 && sha(api) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077' && sha(raw.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb');
  const PROTECTED = ['rootPickSentences', 'rootPickView', 'stageAClosureFromCode', 'detectSafetySignal', 'detectsDangerFromOther', 'describeSafetyPathCtx', 'branchSessionSafe', 'stageAPreRootNotesHeld', 'describeRoundTypeCtx', 'describeSpeakRightCtx', 'speakRightDecision', 'describeRepeatedElementsCtx', 'repeatedElementsForRound'];
  assert('(5.6) the list Λ1, the code closing, the safety detectors, the Stage A rule and the functions of the notes are as they were, byte for byte (' + PROTECTED.filter(n => fnOf(raw, n) !== '' && fnOf(raw, n) === fnOf(OLD, n)).length + ' of ' + PROTECTED.length + ')',
    PROTECTED.every(n => fnOf(raw, n) !== '' && fnOf(raw, n) === fnOf(OLD, n)));
}
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) process.exitCode = 1;
