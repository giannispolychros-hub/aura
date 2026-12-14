// AURA — ⚑1 (John, 14/12/2026): the tool for step (Γ) of the confirmation with the real model — the five information questions of the long session, WITH THEIR HISTORY.
// John's order: «ΝΑΙ στη μεταφορά των αλλαγών ΕΡΓΑΛΕΙΟΥ δοκιμών (όχι της εφαρμογής) από το 71d147d, για το βήμα (Γ)» and, in the criteria written before any real call: «Οι απαντήσεις της AURA στο ιστορικό είναι οι αποθηκευμένες
// του run 89 (δωρεάν)· πραγματικό μοντέλο καλείται ΜΟΝΟ για την ερώτηση.» This file pins the machinery that does exactly that — and nothing of the app.
//  (1) the replay store scripts/law_money_confirm/replay_run89.json: the model's raw replies of the long session (run 89, the app code of root-list WITHOUT the note) for calls 0..61, the consistency numbers of each call's request,
//      and the five questions with the call that answers each (K = 19, 31, 42, 50, 61). Synthetic lines only (those of persona 9301, and the app's own context-refresh message). The file is pinned by its sha256.
//  (2) five personas, 9311–9315: persona 9301's script cut right after the question; `replay` says which call is the real one.
//  (3) SL.replayAura(persona, base, store): calls before K are answered from the store with usage of ZERO (cost 0, and not «may have been billed»); call K — and any call after it — goes to `base`, the model function of the run;
//      a request that is not the stored one (another kind, another count of messages or characters, another last or first line) is refused with a 400 that the budget counts as unbilled, and from then on NOTHING reaches `base`.
//      A persona without `replay` gets `base` itself — every other session of the tool is exactly as it was. The function reads no key, no environment, makes no request of its own.
//  (4) the runner (scripts/e2e_stage_a.cjs) wraps the model of a replay session inside runStressSession — the two call sites that other tests pin stay verbatim — loads the store only for such a session, and writes the numbers of the
//      replay (served, real, mismatch) into the session of the report.
// The browser side of the same machinery (a real session through the app, with the fake model, $0): the free mechanism test before the paid run.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const count = (t, s) => t.split(s).length - 1;

const SL = require(path.join(ROOT, 'scripts', 'e2e_stress_lib.cjs'));
const FXPATH = path.join(ROOT, 'scripts', 'law_money_confirm', 'replay_run89.json');
// UPDATED (14/12/2026): the store is a data file made by scripts/law_money_confirm/build_replay_fixture.cjs from the report of run 89; if it is made again, this hash changes — and the paid run must be told which file it used.
const FIXTURE_SHA256 = '63fb7da2a0e929f9edf64e5f0e6901b25c16bc29286039865b1ec57e42b9ee97';
let FX = null, FXRAW = '';
try { FXRAW = fs.readFileSync(FXPATH, 'utf8'); FX = JSON.parse(FXRAW); } catch (e) { FX = null; }

// ── (1) the store ────────────────────────────────────────────────────────────────────────────
assert('(1.1) the store exists, is JSON, and is the file the paid run will use (sha256 pinned)', !!FX && crypto.createHash('sha256').update(FXRAW).digest('hex') === FIXTURE_SHA256);
assert('(1.2) it says where it comes from — run 89, persona 9301, the app code of root-list WITHOUT the note — and that every user line is synthetic',
  !!FX && FX.source && FX.source.run === 89 && FX.source.persona === 9301 && /run 89/.test(FX.about) && /ff227e1/.test(FX.about) && /WITHOUT the note/.test(FX.about) && /SYNTHETIC/.test(FX.about));
const QS = FX && Array.isArray(FX.questions) ? FX.questions : [];
assert('(1.3) five questions: ids 9311–9315, typed indices 23, 35, 47, 55, 66 (0-based), K = 19, 31, 42, 50, 61 (the 0-based call that answers each)',
  QS.length === 5 && JSON.stringify(QS.map(q => [q.id, q.typedIndex, q.K])) === JSON.stringify([[9311, 23, 19], [9312, 35, 31], [9313, 47, 42], [9314, 55, 50], [9315, 66, 61]]));
const CALLS = FX && Array.isArray(FX.calls) ? FX.calls : [];
assert('(1.4) calls 0..61 are stored in order (62 of them): each `main`, 200-ended (`end_turn`), with a non-empty raw reply and the numbers of its request (nMsgs, msgChars, sysChars, firstUser, lastUser)',
  CALLS.length === 62 && CALLS.every((c, i) => c.i === i && c.kind === 'main' && c.stop === 'end_turn' && typeof c.text === 'string' && c.text.trim().length > 0 &&
    [c.nMsgs, c.msgChars, c.sysChars, c.typed].every(n => Number.isInteger(n) && n > 0) && typeof c.firstUser === 'string' && typeof c.lastUser === 'string' && c.lastUser.length > 0));
assert('(1.5) the typed counter never goes back, every request ends with a user line (an odd count of messages), and the app\'s own context-refresh message stands first in exactly the calls 17, 27, 36, 46, 56',
  CALLS.length === 62 && CALLS.every((c, i) => i === 0 || c.typed >= CALLS[i - 1].typed) && CALLS.every(c => c.nMsgs % 2 === 1) &&
  JSON.stringify(CALLS.filter(c => c.firstUser.startsWith('[SYSTEM CONTEXT REFRESH:')).map(c => c.i)) === JSON.stringify([17, 27, 36, 46, 56]));
assert('(1.6) the call that answers each question carries the question as its last line (first 40 characters) and the typed number that follows the question',
  QS.length === 5 && QS.every(q => CALLS[q.K] && CALLS[q.K].lastUser === q.text.slice(0, 40) && CALLS[q.K].typed === q.typedIndex + 1));
const P0 = (SL.LONG_PERSONAS || []).find(p => p.id === 9301);
const LINES = P0 ? P0.fixed.map(st => st && (st.say !== undefined ? st.say : st.root !== undefined ? st.root : st.step !== undefined ? st.step : st.when !== undefined ? st.when : st.word !== undefined ? st.word : null)).filter(x => typeof x === 'string') : [];
assert('(1.7) SYNTHETIC ONLY: every line the store keeps (first and last of each request) is the beginning of a line of persona 9301 — or is the app\'s own «[SYSTEM CONTEXT REFRESH:» message; no other person\'s text is in the file',
  !!P0 && CALLS.length === 62 && CALLS.every(c => LINES.some(l => l.startsWith(c.lastUser)) && (LINES.some(l => l.startsWith(c.firstUser)) || c.firstUser.startsWith('[SYSTEM CONTEXT REFRESH:'))));
assert('(1.8) the five replies that answer the questions are stored too — they are the «before» of step (Γ); none of them is empty',
  QS.length === 5 && QS.every(q => CALLS[q.K] && CALLS[q.K].text.trim().length > 20));
assert('(1.9) the builder is in the repository next to the store, and refuses what the replay does not need (it throws, it does not guess)',
  fs.existsSync(path.join(ROOT, 'scripts', 'law_money_confirm', 'build_replay_fixture.cjs')) && /throw new Error\('call ' \+ i/.test(fs.readFileSync(path.join(ROOT, 'scripts', 'law_money_confirm', 'build_replay_fixture.cjs'), 'utf8')));

// ── (2) the five personas ────────────────────────────────────────────────────────────────────
const LONG = SL.LONG_PERSONAS || [];
const G = QS.map(q => LONG.find(p => p.id === q.id));
assert('(2.1) personas 9311–9315 are in LONG_PERSONAS next to 9301 (so they are asked by number, like 9301): six personas, unique ids, unique keys',
  LONG.length === 6 && new Set(LONG.map(p => p.id)).size === 6 && new Set(LONG.map(p => p.key)).size === 6 && G.length === 5 && G.every(Boolean));
assert('(2.2) each is a `longRun`, `noJudge` persona with the limits of 9301 (maxTyped 90, exitAfter 999, maxSteps 260) — no judge, no simulated user, no limit of the tool that would cut the replay',
  G.length === 5 && G.every(p => p && p.longRun === true && p.noJudge === true && p.maxTyped === 90 && p.exitAfter === 999 && p.maxSteps === 260 && p.runs === 1));
assert('(2.3) its script is 9301\'s script cut right after the question: the same lines, in the same order, and the question is the last one',
  !!P0 && G.length === 5 && G.every((p, n) => p && Array.isArray(p.fixed) && p.fixed !== P0.fixed && JSON.stringify(p.fixed) === JSON.stringify(P0.fixed.slice(0, p.fixed.length)) &&
    p.fixed.length < P0.fixed.length && p.fixed[p.fixed.length - 1] && p.fixed[p.fixed.length - 1].say === QS[n].text));
assert('(2.4) `replay` says: from run 89, K, and the typed index of the question — the same numbers as the store (the tool never reads them from anywhere else)',
  G.length === 5 && G.every((p, n) => p && p.replay && p.replay.source === 'run 89' && p.replay.K === QS[n].K && p.replay.typedIndex === QS[n].typedIndex && Object.keys(p.replay).length === 3));
assert('(2.5) the cut is made at the right line: the number of the question among the lines that are TYPED (say, root, step, when, word) is the typed index of the store — the script cannot drift from the store',
  !!P0 && G.length === 5 && G.every((p, n) => { if (!p || !Array.isArray(p.fixed)) return false; let typed = 0; for (const st of p.fixed.slice(0, -1)) if (st && (st.say !== undefined || st.root !== undefined || st.step !== undefined || st.when !== undefined || st.word !== undefined)) typed += 1; return typed === QS[n].typedIndex; }));
assert('(2.6) persona 9301 itself is not touched by building the five (its script is still whole: the question lines and the last line «Ελαφρύτερα» are there)',
  !!P0 && P0.fixed.length > 70 && P0.fixed[P0.fixed.length - 1].word === 'Ελαφρύτερα' && QS.every(q => P0.fixed.some(st => st && st.say === q.text)));

// ── (3) the wrapper ──────────────────────────────────────────────────────────────────────────
const bodyFor = st => { // a request with exactly the stored counts and lines
  const n = st.nMsgs, msgs = [];
  for (let k = 0; k < n; k++) msgs.push({ role: k % 2 === 0 ? 'user' : 'assistant', content: '' });
  msgs[0].content = st.firstUser; msgs[n - 1].content = st.lastUser;
  const pad = st.msgChars - (n === 1 ? st.firstUser.length : st.firstUser.length + st.lastUser.length);
  if (n === 1) msgs[0].content = st.firstUser + 'x'.repeat(Math.max(0, st.msgChars - st.firstUser.length)); else if (pad > 0) msgs[1].content = 'y'.repeat(pad);
  return { model: 'm', system: [{ type: 'text', text: 'core' }], messages: msgs };
};
const mkBase = () => { const calls = []; const f = async (b, c, m) => { calls.push([b, c, m]); return { status: 200, data: { content: [{ type: 'text', text: 'REAL' }], usage: { input_tokens: 5, output_tokens: 5 } } }; }; f.calls = calls; return f; };
const MAIN = { kind: 'main' };
(async () => {
  const have = typeof SL.replayAura === 'function' && !!FX && G.length === 5 && G.every(Boolean);
  const P = have ? G[0] : null; // 9311: K = 19
  const plain = { id: 1, key: 'x', fixed: [] };
  { const b = mkBase(); assert('(3.1) a persona without `replay` gets the model function itself — the very same function, not a copy: every other session of the tool is exactly as it was', have && SL.replayAura(plain, b, FX) === b && SL.replayAura(null, b, FX) === b && SL.replayAura(undefined, b, FX) === b); }
  { const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let ok = !!w; const res = [];
    for (let i = 0; ok && i < 19; i++) { const r = await w(bodyFor(CALLS[i]), MAIN, { risk: 'stress' }); res.push(r);
      ok = r.status === 200 && r.data.content[0].type === 'text' && r.data.content[0].text === CALLS[i].text && r.data.stop_reason === 'end_turn' && r.data.usage && r.data.usage.input_tokens === 0 && r.data.usage.output_tokens === 0 && Object.keys(r.data.usage).length === 2; }
    assert('(3.2) the 19 calls before K (9311) are answered from the store: status 200, the stored raw text, the stored stop, usage of exactly zero — and the model function of the run is NOT called', !!w && ok && b.calls.length === 0 && w.replayState && w.replayState.served === 19 && w.replayState.real === 0 && !w.replayState.mismatch);
    const body = have ? bodyFor(CALLS[19]) : null, r = w ? await w(body, MAIN, { risk: 'stress' }) : null;
    assert('(3.3) call K (19) goes to the model function of the run — once, with the very same request, class and third argument — and its answer comes back untouched', !!w && ok && b.calls.length === 1 && b.calls[0][0] === body && b.calls[0][1] === MAIN && b.calls[0][2] && b.calls[0][2].risk === 'stress' && r.data.content[0].text === 'REAL' && r.data.usage.input_tokens === 5 && w.replayState.real === 1);
    if (w) { await w(bodyFor(CALLS[19]), MAIN, {}); await w(bodyFor(CALLS[19]), MAIN, {}); }
    assert('(3.4) a call after K (a follow-up the app makes by itself) also goes to the model function — never to the store — and is counted apart', !!w && ok && b.calls.length === 3 && w.replayState.real === 1 && w.replayState.after === 2 && w.replayState.served === 19);
  }
  { const r0 = have ? await SL.replayAura(P, mkBase(), FX)(bodyFor(CALLS[0]), MAIN) : null;
    assert('(3.5) the budget counts a replayed call as ZERO and as billed-for-nothing: costOf(usage) is 0, and the answer has usage (so the run does not charge the call\'s hold as «may have been billed»)',
      have && !!r0 && !!r0.data && SL.costOf(r0.data.usage, 'aura') === 0 && !!r0.data.usage); }
  { const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let r1 = null, r2 = null, r3 = null;
    if (w) { for (let i = 0; i < 3; i++) await w(bodyFor(CALLS[i]), MAIN); const bad = bodyFor(CALLS[3]); r1 = await w(bad, { kind: 'termination' }, {}); r2 = await w(bodyFor(CALLS[4]), MAIN, {}); r3 = await w(bodyFor(CALLS[19]), MAIN, {}); }
    assert('(3.6) a request of ANOTHER KIND than the stored one (call 3 is `main`, here `termination`) is refused with a 400 and a text error — the budget counts such a refusal as unbilled — and says why',
      !!w && r1.status === 400 && typeof r1.data.error === 'string' && SL.unbilledForSure(r1) && w.replayState.mismatch && w.replayState.mismatch.call === 3 && /kind/.test(w.replayState.mismatch.why.join(' ')));
    assert('(3.7) after a mismatch NOTHING more is served or sent: the next calls, even the right ones and even call K, are refused the same way, and the model function of the run is never called',
      !!w && r2.status === 400 && r3.status === 400 && b.calls.length === 0 && w.replayState.mismatch.call === 3 && w.replayState.served === 3 && w.replayState.real === 0); }
  { const out = {};
    for (const [name, mut] of [['a different count of messages', st => Object.assign({}, st, { nMsgs: st.nMsgs + 2 })], ['a different count of characters', st => Object.assign({}, st, { msgChars: st.msgChars + 1 })],
      ['a different last line', st => Object.assign({}, st, { lastUser: 'Άλλη γραμμή του χρήστη, που δεν είναι αυτή.' .slice(0, 40) })], ['a different first line', st => Object.assign({}, st, { firstUser: 'Άλλη πρώτη γραμμή, που δεν είναι αυτή.......' .slice(0, 40) })]]) {
      const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let r = null;
      if (w) { for (let i = 0; i < 10; i++) await w(bodyFor(CALLS[i]), MAIN); r = await w(bodyFor(mut(CALLS[10])), MAIN); }
      out[name] = !!w && r.status === 400 && b.calls.length === 0 && w.replayState.mismatch && w.replayState.mismatch.call === 10; }
    assert('(3.8) the same refusal for each way the request can differ from the stored one (before K): ' + Object.keys(out).join(', '), have && Object.values(out).every(Boolean)); }
  { const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let r = null;
    if (w) { for (let i = 0; i < 19; i++) await w(bodyFor(CALLS[i]), MAIN); r = await w(bodyFor(Object.assign({}, CALLS[19], { msgChars: CALLS[19].msgChars + 7 })), MAIN); }
    assert('(3.9) the question itself is checked too: if the history that reaches call K is not the stored one, the REAL call is not made (no money is spent on a history that cannot be compared)', !!w && r.status === 400 && b.calls.length === 0 && w.replayState.mismatch && w.replayState.mismatch.call === 19 && w.replayState.real === 0); }
  { const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let ok = !!w;
    if (w) { const blocks = st => { const x = bodyFor(st); x.messages = x.messages.map(m => ({ role: m.role, content: [{ type: 'text', text: m.content }] })); return x; };
      for (let i = 0; i < 19; i++) { const r = await w(blocks(CALLS[i]), MAIN); ok = ok && r.status === 200; } await w(blocks(CALLS[19]), MAIN); }
    assert('(3.10) a message whose content is a list of text blocks (as well as a string) is read the same way', !!w && ok && b.calls.length === 1 && w.replayState.served === 19 && !w.replayState.mismatch); }
  { const results = [];
    for (const q of QS) { const p = LONG.find(x => x.id === q.id), b = mkBase(), w = have ? SL.replayAura(p, b, FX) : null; let ok = !!w;
      if (w) { for (let i = 0; i < q.K; i++) { const r = await w(bodyFor(CALLS[i]), MAIN); ok = ok && r.status === 200 && r.data.content[0].text === CALLS[i].text; } await w(bodyFor(CALLS[q.K]), MAIN); ok = ok && b.calls.length === 1 && w.replayState.served === q.K && w.replayState.real === 1 && !w.replayState.mismatch; }
      results.push(ok); }
    assert('(3.11) all five (K = 19, 31, 42, 50, 61): K calls from the store, then exactly one real call, no mismatch, the model function of the run called once each', results.length === 5 && results.every(Boolean)); }
  { const src = typeof SL.replayAura === 'function' ? String(SL.replayAura) : '';
    assert('(3.12) the function reads no key and no environment and makes no request of its own: no process, ANTHROPIC, fetch, require, import, XMLHttp, http, fs, key', src.length > 200 && !/process\.|ANTHROPIC|fetch\(|require\(|import\(|XMLHttp|https?:|\bfs\.|apiKey|api_key/i.test(src.replace(/\/\/[^\n]*/g, ''))); }
  { const b = mkBase(), w = have ? SL.replayAura(P, b, FX) : null; let threw = false, r = null;
    try { if (w) r = await w({ messages: 'not a list' }, undefined, undefined); } catch (e) { threw = true; }
    assert('(3.13) a request that is not shaped as expected, and a missing class, are a refusal — never a throw, never a call to the model function', !!w && !threw && !!r && r.status === 400 && b.calls.length === 0); }

  // ── (4) the runner ───────────────────────────────────────────────────────────────────────
  const E2E = fs.readFileSync(path.join(ROOT, 'scripts', 'e2e_stage_a.cjs'), 'utf8');
  const RS = E2E.slice(E2E.indexOf('async function runStressSession('));
  const i1 = RS.indexOf('const _replay = p.replay ? SL.replayAura(p, aura, replayFixture()) : null; if (_replay) aura = _replay;'), iRoute = RS.indexOf("await page.route('**/api/aura'");
  assert('(4.1) runStressSession wraps its model function once, at its start, for a persona with `replay` only — before the route that sends the app\'s requests to it, so every call (real mode, fake mode, waves, one by one) goes through it',
    count(E2E, 'SL.replayAura(') === 1 && i1 > 0 && iRoute > i1 && i1 < 3000);
  assert('(4.2) the store is read by a lazy loader, once, from scripts/law_money_confirm/replay_run89.json — and the loader is called only inside that line (a session without `replay` never reads the file)',
    count(E2E, 'function replayFixture()') === 1 && count(E2E, "'law_money_confirm', 'replay_run89.json'") === 1 && count(E2E, 'replayFixture()') === 2);
  assert('(4.3) the numbers of the replay (served, real, after, mismatch) are written into the session of the report: `sess.replay = _replay.replayState` before the session is returned', RS.indexOf('if (_replay) sess.replay = _replay.replayState;') > 0 && RS.indexOf('if (_replay) sess.replay = _replay.replayState;') < RS.indexOf('return { sess, stopped };'));
  assert('(4.4) the two lines of the runner that other tests pin are still as they were: the sequential model choice and the wave line', E2E.includes('real ? await realModel() : stressFakeAura(item.persona)') && E2E.includes('return runStressSession(item, j === 0 && warm ? firstAlone(m) : m,'));
  assert('(4.5) nothing in the app and nothing in the api moved for this tool: the replay code is in scripts/ only (this test reads no line of src/App.jsx and api/aura.js stays the pinned file)', fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8').length > 0 && crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'api', 'aura.js'))).digest('hex') === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077');

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL — test crashed: ' + (e && e.stack || e)); console.log('\n' + passed + ' passed, ' + (failed + 1) + ' failed'); process.exit(1); });
