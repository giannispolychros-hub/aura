// AURA — ⚑1 (John, 14/12/2026): the note for «law, money, health before the root» — WHEN it is sent and WHERE it sits. The text is in test_law_money_note_text_1412.js.
// John's decision: Stage A only, before the root, on every turn; no regex trigger («the model reads the message, the code does not»); never on the safety path; the old flow and Stage A after the root are not touched.
//  (1) lawMoneyNoteDue(stageAActive, rootConfirmed, safetyPath): true for exactly one case — Stage A, the root not confirmed, off the safety path. It is strict (fail closed): anything unknown is «no note».
//  (2) NO TEXT TRIGGER: the function takes no message; its source holds no regular expression, no search of a string, no reading of the conversation; and the one line in generateResponse that uses it reads nothing but the three states.
//  (3) the real line of generateResponse, run on every flow: the old flow, Stage A before the root, Stage A after the root, each on and off the safety path — the note comes only in Stage A before the root, off the safety path.
//  (4) where it sits in the per-turn part: at the start of the hard-constraint tier, right before the gates note — where, in the request, it stands right before the first-reply notes (the three notes between are empty whenever it is sent); the tail of the list and the Stage A marker, the last block, do not move; it is not one of the «families» that the collision logger counts (so lastFiredFamily, the coverage report and the escalation notes see no change).
//  (5) it is sent from one place only: not in the crisis prompt, not in the closing prompt, not in the First-WHY prompt, not in the misfire-recovery prompt.
//  (6) the tools that read the request: the stress tool labels it LAW_MONEY (background, not a strategy note), and the browser section LW is registered (whole series and --only LW).
// The browser side (a real session, the request the model gets): scripts/e2e_stage_a.cjs, section LW.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const _i = raw.indexOf('const AURA_CORE_PERSONALITY');
const _s = raw.indexOf('`', _i) + 1;
const _e = raw.indexOf('`;', _s);
const CODE = raw.slice(0, _i) + raw.slice(_e);
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
const fn = name => { try { const s = fnOf(raw, name); return s ? new Function(s + '\nreturn ' + name + ';')() : undefined; } catch (e) { return undefined; } };
const count = (t, s) => t.split(s).length - 1;

const due = fn('lawMoneyNoteDue'), describe = fn('describeLawMoneyNote');

// ── (1) lawMoneyNoteDue ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) lawMoneyNoteDue exists in src/App.jsx, takes three arguments (stageAActive, rootConfirmed, safetyPath), and loads alone', typeof due === 'function' && due.length === 3);
const T = [true, false];
const table = [];
for (const a of T) for (const r of T) for (const s of T) table.push([a, r, s, a === true && r === false && s === false]);
assert('(1.2) the whole table, 8 cases: true only for (Stage A on, root not confirmed, safety path off)', typeof due === 'function' && table.every(([a, r, s, want]) => due(a, r, s) === want) && table.filter(x => x[3]).length === 1);
assert('(1.3) fail closed: anything that is not exactly the expected boolean is «no note» — 1, «true», undefined, null, {} in any of the three places (and a missing argument)',
  typeof due === 'function' && [1, 'true', undefined, null, {}].every(x => due(x, false, false) === false && due(true, x, false) === false && due(true, false, x) === false) && due(true, false) === false && due(true) === false && due() === false);
assert('(1.4) it returns a boolean and never throws', typeof due === 'function' && [[true, false, false], [undefined, undefined, undefined], [null, null, null], [{}, {}, {}]].every(a => { try { return typeof due(...a) === 'boolean'; } catch (e) { return false; } }));
assert('(1.5) describeLawMoneyNote(due) is called with that boolean: not due → no text', typeof describe === 'function' && describe(false) === '' && describe(true).length > 0);

// ── (2) no text trigger ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DUESRC = fnOf(raw, 'lawMoneyNoteDue');
assert('(2.1) the function body is only a comparison of the three states: no regular expression, no .test( .match( .search( .replace( .includes( .indexOf( .split( .slice( — nothing is read from a string',
  DUESRC.length > 0 && DUESRC.length < 400 && !/RegExp|\.test\(|\.match\(|\.search\(|\.replace\(|\.includes\(|\.indexOf\(|\.split\(|\.slice\(|\.toLowerCase|\/[^/\n*][^/\n]*\/[gimsuy]*[.),;]/.test(DUESRC.replace(/\/\/[^\n]*/g, '')));
assert('(2.2) its three parameters are states, not messages: no parameter named msgs, text, content, message, input, user…', DUESRC.length > 0 && !/\(\s*[^)]*\b(msgs?|text|content|message|input|user\w*|last\w*)\b[^)]*\)\s*\{/i.test(DUESRC.split('\n')[0]));
const gs = CODE.indexOf('const generateResponse = useCallback(async');
const li = CODE.indexOf('      const lawMoneyCtx = ', gs);
const lineEnd = li < 0 ? -1 : CODE.indexOf('\n', li);
const LINE = li > 0 && lineEnd > li ? CODE.slice(li, lineEnd) : '';
assert('(2.3) exactly one statement «const lawMoneyCtx = …;» in the whole of App.jsx, inside generateResponse, on one line', gs > 0 && count(CODE, 'const lawMoneyCtx =') === 1 && LINE.length > 40 && LINE.length < 400 && /;\s*(\/\/.*)?$/.test(LINE));
const IDS = (LINE.replace(/^\s*const lawMoneyCtx =/, '').replace(/\/\/.*$/, '').match(/[A-Za-z_$][\w$]*/g) || []);
const ALLOWED = new Set(['describeLawMoneyNote', 'lawMoneyNoteDue', 'stageAActive', 'current', 'stageARef', 'stats', 'rootConfirmed', '_safetyPath']);
assert('(2.4) the line uses nothing but the three states (stageAActive.current, stageARef.current.stats.rootConfirmed, _safetyPath) and the two functions — no message, no detector, no regular expression: ' + [...new Set(IDS)].join(' '),
  LINE.length > 0 && IDS.length > 0 && IDS.every(x => ALLOWED.has(x)) && ['stageAActive', 'stageARef', 'rootConfirmed', '_safetyPath', 'lawMoneyNoteDue', 'describeLawMoneyNote'].every(x => IDS.includes(x)) && !/\/[^/\n]+\/[gimsuy]*\./.test(LINE));
assert('(2.5) the safety path it reads is the same variable the INFORMATION MODE note reads, declared before it (_safetyPath = _turnSafety.safetyPath, from perTurnSafety)',
  li > 0 && CODE.indexOf('_safetyPath = _turnSafety.safetyPath', gs) > 0 && CODE.indexOf('_safetyPath = _turnSafety.safetyPath', gs) < li && CODE.includes('const informationModeCtx = informationModeNoteDue(informationModeActive.current, _safetyPath,'));

// ── (3) the real line, on every flow ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
let mk = null;
try { mk = new Function('stageAActive', 'stageARef', '_safetyPath', 'lawMoneyNoteDue', 'describeLawMoneyNote', LINE.trim().replace(/^const lawMoneyCtx =\s*/, 'return ').replace(/;\s*(\/\/.*)?$/, ';')); } catch (e) { mk = null; }
const ctx = (flow, safety) => {
  const stageAActive = { current: flow !== 'old' }, stageARef = { current: { stats: { rootConfirmed: flow === 'post' ? 1 : 0 } } };
  try { return mk(stageAActive, stageARef, safety, due, describe); } catch (e) { return 'THREW ' + e.message; }
};
const NOTE = typeof describe === 'function' ? describe(true) : '';
assert('(3.1) the line can be run on its own (it needs the three states and the two functions, nothing else)', typeof mk === 'function' && typeof due === 'function' && typeof describe === 'function' && NOTE.length > 0);
assert('(3.2) Stage A, root not confirmed, off the safety path → the note, exactly the text of describeLawMoneyNote', typeof mk === 'function' && ctx('pre', false) === NOTE && NOTE.length > 0);
assert('(3.3) Stage A, root not confirmed, ON the safety path (the crisis turn, every turn after the crisis line, danger from another person all arrive here as _safetyPath = true) → nothing', typeof mk === 'function' && ctx('pre', true) === '');
assert('(3.4) Stage A AFTER the root (rootConfirmed === 1), on and off the safety path → nothing', typeof mk === 'function' && ctx('post', false) === '' && ctx('post', true) === '');
assert('(3.5) the old flow (?stageA=0), on and off the safety path → nothing: the old flow sends what it sent', typeof mk === 'function' && ctx('old', false) === '' && ctx('old', true) === '');
assert('(3.6) a state that is not known is no note: _safetyPath undefined (or null) → nothing, even in Stage A before the root', typeof mk === 'function' && ctx('pre', undefined) === '' && ctx('pre', null) === '');

// ── (4) where it sits ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ds = CODE.indexOf('      const dynamicSuffix = [', gs);
const de = ds < 0 ? -1 : CODE.indexOf('].filter(Boolean).join(\'\\n\');', ds);
const DS = ds > 0 && de > ds ? CODE.slice(ds, de) : '';
const items = DS.split(',').map(x => x.trim()).filter(Boolean);
assert('(4.1) dynamicSuffix lists lawMoneyCtx exactly once', DS.length > 0 && count(DS, 'lawMoneyCtx') === 1);
const ixLaw = items.findIndex(x => x.endsWith('lawMoneyCtx')), ixGates = items.findIndex(x => x.endsWith('gatesCtx'));
const TAIL = 'gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx';
assert('(4.2) at the start of the hard-constraint tier, right before the gates note: …, lawMoneyCtx, gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx — the tail of the list from gatesCtx on is exactly as it was (the tests that pin that tail stay as they are)',
  ixLaw >= 0 && ixGates === ixLaw + 1 && items.slice(ixGates).join(', ') === TAIL);
// UPDATED (14/12/2026, before the implementation): the note was first placed right before the marker; it goes here instead, with the same effect in the request — see (4.2b) — and without moving the tail that eight tests pin.
const ISHELD = CODE.includes("if (_saNotesHeld) { gatesHeldInStageA = due.length > 0; return ''; }") && CODE.includes('if (closingNoteHeldBeforeRoot(stageAActive.current, stageARef.current.stats.rootConfirmed === 1)) return \'\';') && /\nconst ROUND_NOTES_ON = false;/.test(CODE);
assert('(4.2b) …and it stands, in the request, exactly where the experiment of 13/12 measured it (right before the first-reply notes): whenever the note is sent — Stage A, root not confirmed, off the safety path — the three notes between it and them are EMPTY: the gates note is held there (_saNotesHeld), the closing-drift note is held before the root (closingNoteHeldBeforeRoot), the ROUND TYPE note is off (ROUND_NOTES_ON = false)', ISHELD && ixLaw >= 0);
assert('(4.3) the Stage A marker is still the LAST block of the per-turn part (the hard-constraint tier ends with it)', items.length > 3 && items[items.length - 1].endsWith('stageAMarkerCtx'));
const fire = CODE.indexOf('const fired = Object.entries({', gs);
const fireEnd = fire < 0 ? -1 : CODE.indexOf('}).filter(([, v]) => v)', fire);
assert('(4.4) it is not one of the «families» of the collision logger (the object of Object.entries): lastFiredFamily, familiesUsed, the coverage report and the escalation level do not see it', fire > 0 && fireEnd > fire && !CODE.slice(fire, fireEnd).includes('lawMoneyCtx'));
assert('(4.5) lawMoneyCtx appears exactly twice in the whole app: where it is made and where it is listed — nowhere else reads it', count(CODE, 'lawMoneyCtx') === 2);

// ── (5) one place only ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(5.1) describeLawMoneyNote( is called once (and defined once): not in the crisis prompt, the closing prompt, the First-WHY prompt, the misfire-recovery prompt, the lens prompts', count(CODE, 'describeLawMoneyNote(') === 2 && count(CODE, 'function describeLawMoneyNote(') === 1);
assert('(5.2) lawMoneyNoteDue( is called once (and defined once)', count(CODE, 'lawMoneyNoteDue(') === 2 && count(CODE, 'function lawMoneyNoteDue(') === 1);
assert('(5.3) the text of the note is not in any of the fixed prompts: the core prompt, the crisis prompt and the closing prompt do not contain its opening sentence',
  typeof describe === 'function' && NOTE.length > 0 && ![raw.slice(_s, _e), raw.slice(raw.indexOf('const SYSTEM_SUPPORTIVE'), raw.indexOf('`;', raw.indexOf('const SYSTEM_SUPPORTIVE') + 30)), raw.slice(raw.indexOf('const SYSTEM_TERMINATION'), raw.indexOf('`;', raw.indexOf('const SYSTEM_TERMINATION') + 30))].some(p => p.includes('the free part has not reached a confirmed root, and the safety path is not active')));

// ── (6) the tools that read the request: the stress tool names the note, and the browser section that proves it is wired in ──────────────────────────────────────────────
// UPDATED (14/12/2026, before the implementation): added with the placement check (4.2) — test_e2e_stress_harness asserts that every note the app writes has a label; this asserts WHICH label, and that the note is background, never a strategy note.
const SL = require(path.join(ROOT, 'scripts', 'e2e_stress_lib.cjs'));
assert('(6.1) the stress tool labels the note LAW_MONEY (one label, read from the note\'s own opening), and a request that carries it names it — it does not fall to «?»',
  NOTE.length > 0 && JSON.stringify(SL.noteLabels([{ type: 'text', text: 'PROMPT …', cache_control: { type: 'ephemeral' } }, { type: 'text', text: '\n' + NOTE + '\n[FREE PART: ENDS AT ROOT]\n' }])) === JSON.stringify(['LAW_MONEY', 'STAGE_A_MARKER']));
assert('(6.2) LAW_MONEY is a background note: not a strategy note, not a suppressed one — a session that carries it on every round is not a «clash» for the stress report',
  !SL.STRATEGY_NOTES.includes('LAW_MONEY') && !SL.SUPPRESSED_NOTES.includes('LAW_MONEY'));
const E2E = fs.readFileSync(path.join(ROOT, 'scripts', 'e2e_stage_a.cjs'), 'utf8');
assert('(6.3) the browser section LW is written, runs in the whole series and alone: «async function runMockLW()», «await runMockLW();» in the default sequence, «--only LW» in the dispatch, and the section list in the header',
  count(E2E, 'async function runMockLW()') === 1 && count(E2E, '\n  await runMockLW(); //') === 1 && count(E2E, "opt('--only', '') === 'LW') await runMockLW();") === 1 && /--only [^\n]*\| LW\b/.test(E2E.split('\n').slice(0, 30).join('\n')));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
