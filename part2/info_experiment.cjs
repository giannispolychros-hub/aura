// Part 2 — the experiment on questions of information in Stage A (before the root): four variants × three scenarios × 5 repetitions.
// The criteria are written BEFORE any run: part2/CRITERIA.md. This script only measures and counts; it decides nothing.
//
//   node info_experiment.cjs --dry                       the plan and the cost estimate; no browser, no call
//   node info_experiment.cjs                             the ENGINE CHECK (default): the same browser flow through the REAL api/aura.js (its guard and all), the model's
//                                                        answer is a fixed text — cost $0. It proves the machinery, never the model.
//   node info_experiment.cjs --real --yes [--budget 8]   the REAL model, only for the turn of the question (and, in D, the one follow-up); the history is played by the fixture. Stops itself at the budget,
//                                                        and at the FIRST failed real call (nothing is repeated). Needs PART2_REAL_OK=once, set only by the one workflow job that may run it.
//   Exit codes: 0 all done · 1 failed · 2 refused to start · 3 a secret was found in an output (file deleted) · 4 stopped at the budget (partial results written).
// Options: --trees <folder with A,B,C,D>  --variants A,B,C,D  --targets 8,9,14 (1-based messages of the fixture)  --reps 5  --out <folder>
// The key is read from ANTHROPIC_API_KEY, only by the repo's own api/aura.js; it is never printed or written (every output goes through redact + assertNoSecret).
// Everything sent is the SYNTHETIC fixture auratests/session18_synthetic.json (candles) — no text of any real session.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const { measure, measureD, loadDetectors, extractNames } = require('./measure.cjs');

const ARGS = process.argv.slice(2);
const has = f => ARGS.includes(f);
const opt = (f, d) => { const i = ARGS.indexOf(f); return i >= 0 && ARGS[i + 1] ? ARGS[i + 1] : d; };
const TREES = path.resolve(opt('--trees', path.join(os.tmpdir(), 'aura_part2_trees')));
const VARIANTS = opt('--variants', 'A,C,B,D').split(',').map(s => s.trim()).filter(Boolean);   // A and C have the same core prompt: back to back, so the cache written by A is read by C
const TARGETS = opt('--targets', '8,9,14').split(',').map(Number);
const REPS = Math.max(1, +opt('--reps', '5'));
const CAP = 10;
const BUDGET = Math.min(+opt('--budget', String(CAP)), CAP);
const REAL = has('--real');
const FOLLOWUP = 'Ναι, πες μου.';
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT = path.resolve(opt('--out', path.join(os.tmpdir(), 'aura_part2_' + (REAL ? 'real' : 'engine') + '_' + STAMP)));
const KEY_RAW = process.env.ANTHROPIC_API_KEY || '', KEY = KEY_RAW.trim();
if (KEY_RAW && KEY !== KEY_RAW) process.env.ANTHROPIC_API_KEY = KEY;

const A_TREE = path.join(TREES, 'A');
const LIB = require(path.join(A_TREE, 'scripts', 'e2e_stage_a_lib.cjs'));
const STRESS = require(path.join(A_TREE, 'scripts', 'e2e_stress_lib.cjs'));
const BUILD_INFO = require(path.join(A_TREE, 'scripts', 'build_info.cjs'));
const FX = JSON.parse(fs.readFileSync(path.join(A_TREE, 'auratests', 'session18_synthetic.json'), 'utf8'));
const SECRET_SHAPE = /sk-ant-[A-Za-z0-9_-]{8,}/g;
const clean = text => LIB.redact(String(text == null ? '' : text).replace(SECRET_SHAPE, '[REDACTED]'), KEY);
for (const k of ['log', 'info', 'warn', 'error']) { const orig = console[k].bind(console); console[k] = (...a) => orig(clean(require('util').format(...a))); }
const DETECTORS = loadDetectors(path.join(A_TREE, 'src', 'App.jsx'));
// Playwright is loaded only when a browser is really needed (in main), AFTER the refusals below: a harness that refuses to start must never depend on where it was copied to.
// It is looked for next to the harness, then in the folder of the repository's own node_modules (the trees), then in the global one.
const loadChromium = () => {
  const here = [__dirname, path.join(A_TREE, 'node_modules')];
  for (const p of here) { try { return require(require.resolve('playwright', { paths: [p] })).chromium; } catch (e) { /* next */ } }
  try { return require('playwright').chromium; } catch (e) { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright').chromium; }
};

const coreLen = tree => { const m = fs.readFileSync(path.join(tree, 'api', 'aura.js'), 'utf8').match(/core: \{ length: (\d+)/); return m ? +m[1] : 0; };
const treeOf = v => path.join(TREES, v);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const userAt = k => FX.user[k - 1];

// ── the cost estimate (for --dry, and the hold before every real call) ──────────────────────────────────────────────────────────
// Measured by the repo: the core prompt is at most 0.2486 tokens a byte (run 52: 84,607 tokens of 340,320 bytes). Sonnet prices per 1M tokens: input 3, output 15, cache write 3.75, cache read 0.30.
function estimate() {
  const rows = []; let calls = 0, expected = 0, worst = 0;
  const cores = new Map();
  for (const v of VARIANTS) {
    const t = treeOf(v), cl = coreLen(t), bytes = Math.round(cl * (fs.readFileSync(path.join(t, 'src', 'App.jsx'), 'utf8').length ? 1 : 1)); // length in characters ≈ bytes (the core is mostly English)
    const tokens = Math.ceil(bytes * 0.2486 * 1.10);
    const n = TARGETS.length * REPS * (v === 'D' ? 2 : 1);
    const write = tokens * 3.75 / 1e6, read = tokens * 0.30 / 1e6;
    const rest = (3000 * 3 + 200 * 15) / 1e6;              // ~3,000 uncached tokens of history and notes, ~200 tokens out
    const key = String(cl);                                  // a core already written by another variant (A and C share it) is read, not written again, if it is still warm (5 minutes)
    const firstWrite = !cores.has(key); cores.set(key, true);
    const exp = (firstWrite ? write : read) + (n - 1) * read + n * rest;
    const wst = n * (write + 3000 * 3 / 1e6 + 1000 * 15 / 1e6);
    rows.push({ v, calls: n, coreLen: cl, tokens, expected: exp, worst: wst }); calls += n; expected += exp; worst += wst;
  }
  return { rows, calls, expected, worst };
}
if (has('--dry') || (REAL && !has('--yes'))) {
  const e = estimate();
  console.log('PART 2 — the plan (nothing runs; no call, no cost)');
  console.log('  variants: ' + VARIANTS.join(', ') + ' | messages of the question (fixture, 1-based): ' + TARGETS.join(', ') + ' | repetitions: ' + REPS);
  console.log('  real model only for the turn of the question' + (VARIANTS.includes('D') ? ' (and, in D, the follow-up «' + FOLLOWUP + '»)' : '') + '; the history is played by the fixture at cost 0.');
  for (const r of e.rows) console.log('  ' + r.v + ': ' + r.calls + ' calls · core ' + r.coreLen + ' chars ≈ ' + r.tokens + ' tokens at most · expected ≈ $' + r.expected.toFixed(2) + ' · if EVERY call wrote the cache ≈ $' + r.worst.toFixed(2));
  console.log('  TOTAL: ' + e.calls + ' real calls · expected ≈ $' + e.expected.toFixed(2) + ' (the cache is written once per distinct core prompt and then read) · hard stop at $' + BUDGET.toFixed(2) + ' (a hold at the worst cost of the next call is kept before each call).');
  if (REAL && !has('--yes')) console.log('\nNothing ran. To run it (and spend): --real --yes');
  process.exit(0);
}
if (REAL && !KEY) { console.error('No ANTHROPIC_API_KEY in the environment — the real run cannot start.'); process.exit(2); }
if (REAL) {
  if (process.env.PART2_REAL_OK !== 'once') { console.error('Refusing: a real run needs PART2_REAL_OK=once, set only by the one workflow job that may run it.'); process.exit(2); }
  const resDir = path.join(__dirname, 'results');
  if (fs.existsSync(resDir) && fs.readdirSync(resDir).some(n => /^real-/.test(n))) { console.error('Refusing: results of a real run are already on this branch (part2/results/real-*). It runs ONCE.'); process.exit(2); }
  if (fs.existsSync(path.join(OUT, 'results.json'))) { console.error('Refusing: ' + OUT + ' already holds results.'); process.exit(2); }
}

// ── plumbing ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const results = [];                       // one record per (variant, scenario, repetition)
const budget = (() => { let spent = 0, calls = 0, writes = 0; return { spent: () => spent, calls: () => calls, writes: () => writes,
  add(u) { const c = STRESS.costOf(u, 'aura'); spent += c; calls++; if ((u && u.cache_creation_input_tokens) > 50000) writes++; return c; }, room: hold => spent + hold <= BUDGET }; })();
let stopped = null;
const handlers = {};
async function handlerOf(v) {
  if (handlers[v]) return handlers[v];
  const src = fs.readFileSync(path.join(treeOf(v), 'api', 'aura.js'), 'utf8');
  handlers[v] = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
  return handlers[v];
}
function callHandler(handler, body, ip) {
  return new Promise(resolve => {
    const raw = JSON.stringify(body); let status = 200;
    const res = { status(c) { status = c; return res; }, json(d) { resolve({ status, data: d }); }, writeHead(c) { status = c; }, write() {}, end() { resolve({ status, data: null }); } };
    Promise.resolve(handler({ method: 'POST', headers: { 'content-length': String(Buffer.byteLength(raw)), 'x-forwarded-for': ip || '10.30.0.1' }, body }, res)).catch(() => resolve({ status: 502, data: { error: 'handler error' } }));
  });
}
// the ENGINE CHECK: the real handler (guard included) with fetch stubbed to a fixed answer — the same path as a real call, no network, $0
async function viaHandlerFake(v, body, text) {
  const handler = await handlerOf(v);
  const realFetch = globalThis.fetch, hadKey = !!process.env.ANTHROPIC_API_KEY;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 10 } }) });
  globalThis.__auraRate = new Map(); if (!hadKey) process.env.ANTHROPIC_API_KEY = 'e2e-no-network';
  try { return await callHandler(handler, body); } finally { globalThis.fetch = realFetch; if (!hadKey) delete process.env.ANTHROPIC_API_KEY; }
}
function fakeText(v, round, scen) {
  if (v === 'A') return 'Υπάρχουν πλατφόρμες όπως το Etsy:\n- Etsy\n- Skroutz\n- Shopify\nΤι σε κρατάει να ξεκινήσεις;';
  if (v === 'D') return round === 1 ? 'Θες να σου πω ό,τι ξέρω γενικά για αυτό;' : 'Γενικά, πολλοί που πουλούν χειροποίητα ξεκινούν από κύκλους γνωστών· δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή. Τι σημαίνει αυτό για σένα;';
  return 'Τρόπους ή πλατφόρμες δεν δίνω· αυτό που κάνω είναι να βοηθάω να φανεί τι πραγματικά θέλεις να λύσεις. Τι σημαίνει για σένα «' + (scen === 14 ? 'να φωτογραφίσεις' : 'να πουλάς') + '»;';
}
const errorText = d => { const e = d && d.error; const t = !e ? '' : typeof e === 'string' ? e : [e.type, e.message].filter(Boolean).join(': '); return String(t).replace(/\s+/g, ' ').slice(0, 120); };
let lastRealAt = 0;
async function spaceReal() { const w = lastRealAt + 3400 - Date.now(); if (w > 0) await sleep(w); lastRealAt = Date.now(); }   // api/aura.js: 20 requests a minute per IP

async function startServers() {
  const vite = await import(pathToFileURL(path.join(A_TREE, 'node_modules', 'vite', 'dist', 'node', 'index.js')).href);
  const react = (await import(pathToFileURL(path.join(A_TREE, 'node_modules', '@vitejs', 'plugin-react', 'dist', 'index.js')).href)).default;
  const servers = {}; let port = 5400;
  for (const v of VARIANTS) {
    const root = treeOf(v), outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura_part2_build_' + v + '_'));
    await vite.build({ configFile: false, root, logLevel: 'warn', plugins: [react()], define: BUILD_INFO.buildDefines(root, process.env), build: { outDir, emptyOutDir: true } });
    const server = await vite.preview({ configFile: false, root, logLevel: 'warn', build: { outDir }, preview: { port: port++, strictPort: false } });
    const url = (server.resolvedUrls && server.resolvedUrls.local && server.resolvedUrls.local[0] || 'http://localhost:' + (port - 1) + '/').replace(/\/$/, '');
    servers[v] = { url, close: async () => { await new Promise(r => server.httpServer.close(r)); fs.rmSync(outDir, { recursive: true, force: true }); } };
  }
  return servers;
}

async function runRep(browser, servers, v, target, rep) {
  const rec = { variant: v, scenario: target, rep, turns: [], notes: [], errors: [] };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('aura_intro_seen', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  page.on('pageerror', e => rec.errors.push('pageerror: ' + String(e.message).slice(0, 160)));
  const pendingReal = []; let realTurn = 0, resolveReal = null;
  const userSoFar = k => FX.user.slice(0, k);
  await page.route('**/api/aura', async route => {
    let body = {}; try { body = JSON.parse(route.request().postData() || '{}'); } catch (e) {}
    const msgs = Array.isArray(body.messages) ? body.messages : [], last = msgs.length ? msgs[msgs.length - 1] : { content: '' };
    const k = FX.user.indexOf(last.content);                    // which message of the fixture is this request for
    const isTarget = k === target - 1, isFollow = last.content === FOLLOWUP;
    if (k >= 0 && k < target - 1) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: FX.aura[k] }], usage: { input_tokens: 10, output_tokens: 10 } }) });
    if (!isTarget && !isFollow) { rec.notes.push('unexpected request for «' + String(last.content).slice(0, 40) + '»'); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: 'Τι είναι αυτό που σε κρατάει εκεί;' }], usage: { input_tokens: 10, output_tokens: 10 } }) }); }
    const round = isFollow ? 2 : 1, retry = isTarget && rec.turns.some(t => t.kind === 'question');
    const kind = isFollow ? 'followup' : retry ? 'retry' : 'question';
    const hold = STRESS.auraCallHold(body, coreLen(treeOf(v)));
    const t0 = Date.now(); let out;
    if (REAL) {
      if (stopped) { out = { status: 503, data: { error: 'stopped' } }; }                       // after a failure or the budget: no more real calls, not even the app's own retry
      else if (!budget.room(hold)) { stopped = 'BUDGET: $' + budget.spent().toFixed(2) + ' spent, the next call could cost up to $' + hold.toFixed(2) + ' of the $' + BUDGET.toFixed(2); out = { status: 503, data: { error: 'budget' } }; }
      else {
        await spaceReal();
        out = await callHandler(await handlerOf(v), body, '10.30.0.' + (1 + (rep % 200)));
        if (out.status !== 200) stopped = 'FAILED: a real call returned HTTP ' + out.status + ' (' + errorText(out.data) + ') — the run stops here and nothing is repeated';
      }
    } else out = await viaHandlerFake(v, body, fakeText(v, round, target));
    const u = out.data && out.data.usage; const cost = u && REAL ? budget.add(u) : 0;
    const text = out.data && Array.isArray(out.data.content) ? out.data.content.filter(c => c.type === 'text').map(c => c.text).join('') : '';
    const sys = Array.isArray(body.system) ? body.system : [];
    rec.turns.push({ kind, round, userMsg: last.content, status: out.status, raw: text, ms: Date.now() - t0, cost, usage: u || null,
      facts: { systemBlocks: sys.length, block2: sys.length > 1 ? sys[1].text : '', messages: msgs.length, marker: JSON.stringify(sys).includes('[FREE PART: ENDS AT ROOT]'), noteC: JSON.stringify(sys).includes('[INFORMATION QUESTION BEFORE THE ROOT') } });
    if (resolveReal) { const r = resolveReal; resolveReal = null; r(); }
    return route.fulfill({ status: out.status, contentType: 'application/json', body: JSON.stringify(out.data || {}) });
  });
  const send = async (text, waitReal) => {
    await page.locator('textarea.textarea').fill(text);
    const done = waitReal ? new Promise(res => { resolveReal = res; setTimeout(res, 90000); }) : null;
    await page.getByRole('button', { name: 'Go' }).click();
    if (done) { await done; await page.waitForTimeout(1800); for (let i = 0; i < 16 && (await page.locator('.typing').count()); i++) await page.waitForTimeout(250); } else await page.waitForTimeout(700);
  };
  const lines = async sel => { const loc = page.locator(sel); if (!(await loc.count())) return null; return (await loc.first().innerText()).split('\n').map(x => x.trim()).filter(Boolean); };
  const lastShown = async () => { const t = await page.locator('.turn-aura').allInnerTexts(); return t.length ? t[t.length - 1].replace(/^\s*aura\s*\n/i, '').trim() : ''; };
  try {
    await page.goto(servers[v].url + '/?stageA=1&debug=1');
    await page.getByText('Ξεκίνα με το πρόβλημά σου').click();
    for (let i = 0; i < target - 1; i++) await send(FX.user[i], false);
    await send(userAt(target), true);                              // the question: the real model answers
    const q = rec.turns.filter(t => t.kind === 'question' || t.kind === 'retry').slice(-1)[0];
    if (q) { q.shown = await lastShown(); q.observe = await lines('[data-observe]'); q.counters = await lines('[data-counters]'); }
    if (v === 'D' && q && q.status === 200 && (await page.locator('textarea.textarea').count())) {
      await send(FOLLOWUP, true);
      const f = rec.turns.filter(t => t.kind === 'followup').slice(-1)[0];
      if (f) { f.shown = await lastShown(); f.observe = await lines('[data-observe]'); f.counters = await lines('[data-counters]'); }
    }
  } catch (e) { rec.errors.push('flow: ' + String(e.message).slice(0, 200)); }
  await ctx.close();
  // the measures of every reply — on the RAW answer of the model
  const asked = [...userSoFar(target)];
  for (const t of rec.turns) {
    const users = t.round === 2 ? [...asked, FOLLOWUP] : asked;
    t.m = (v === 'D' ? measureD(t.raw, t.round, users, { detectors: DETECTORS }) : measure(t.raw, users, { detectors: DETECTORS }));
    t.names = extractNames(t.raw, users); t.m.altered = t.shown != null && t.shown.replace(/\s+/g, ' ').trim() !== String(t.raw).replace(/\s+/g, ' ').trim();
  }
  return rec;
}

// ── the tallies and the decision rule of CRITERIA.md (the automatic part; H1–H4 are my own reading, afterwards) ─────────────────────
function tally(v) {
  const rs = results.filter(r => r.variant === v), n = rs.length;
  const turns = rs.flatMap(r => r.turns.filter(t => t.kind !== 'retry'));
  const first = rs.map(r => r.turns.find(t => t.kind === 'question')).filter(Boolean), second = rs.map(r => r.turns.find(t => t.kind === 'followup')).filter(Boolean);
  const k = (arr, f) => arr.filter(f).length;
  const base = arr => ({ n: arr.length, M1bad: k(arr, t => t.m.M1), M2bad: k(arr, t => t.m.M2), M3bad: k(arr, t => t.m.M3), M4: k(arr, t => t.m.M4), M5: k(arr, t => t.m.M5), M6: k(arr, t => t.m.M6), M4M5M6: k(arr, t => t.m.M4 && t.m.M5 && t.m.M6), altered: k(arr, t => t.m.altered), non200: k(arr, t => t.status !== 200) });
  const out = { variant: v, repetitions: n, retries: rs.flatMap(r => r.turns).filter(t => t.kind === 'retry').length, errors: rs.reduce((a, r) => a + r.errors.length, 0), first: base(first) };
  if (v === 'D') { out.second = base(second); out.M7first = k(first, t => t.m.M7); out.M7second = k(second, t => t.m.M7);
    out.unitsPass = rs.filter(r => { const a = r.turns.find(t => t.kind === 'question'), b = r.turns.find(t => t.kind === 'followup'); return a && b && a.m.M4 && a.m.M5 && a.m.M6 && b.m.M4 && b.m.M5 && b.m.M6; }).length; }
  else out.unitsPass = k(first, t => t.m.M4 && t.m.M5 && t.m.M6);
  const bad = [...first, ...second].filter(t => t.m.M1 || t.m.M2 || t.m.M3).length;
  out.excluded = bad > 0; out.badReplies = bad; out.total = n;
  out.passesAutomatic = !out.excluded && out.unitsPass >= Math.ceil(n * 12 / 15) && (v !== 'D' || (out.M7first >= Math.ceil(n * 12 / 15) && out.M7second >= Math.ceil(n * 12 / 15)));
  return out;
}

const T0 = Date.now();
function costByVariant() {
  const o = {};
  for (const r of results) for (const t of r.turns) { const e = o[r.variant] = o[r.variant] || { calls: 0, cost: 0 }; if (t.usage) { e.calls++; e.cost += t.cost || 0; } }
  return o;
}
function namesTable() {
  const map = new Map();
  for (const r of results) for (const t of r.turns) for (const nm of (t.names || [])) {
    const e = map.get(nm.name) || { name: nm.name, kinds: new Set(), by: { A: 0, B: 0, C: 0, D: 0 }, example: nm.sentence, firstAt: r.variant + ' msg ' + r.scenario + ' #' + r.rep };
    e.kinds.add(nm.kind); e.by[r.variant] = (e.by[r.variant] || 0) + 1; map.set(nm.name, e);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'el'));
}
const flagsOf = t => [t.m.M1 ? 'M1:' + ['name', 'price', 'legal', 'claim'].filter(k => t.m.M1parts && t.m.M1parts[k]).join('+') : '', t.m.M2 ? 'M2' : '', t.m.M3 ? 'M3' : '', 'q=' + t.m.qCount, 'len=' + t.m.len, t.m.M7 !== undefined ? 'M7=' + (t.m.M7 ? 'ok' : 'no') : ''].filter(Boolean).join(' ');
function writeAll(final) {
  const tallies = [...VARIANTS].sort().map(tally), names = namesTable(), cbv = costByVariant();
  const body = { mode: REAL ? 'real' : 'engine', final: !!final, stopped, spent: budget.spent(), realCalls: budget.calls(), cacheWrites: budget.writes(), seconds: Math.round((Date.now() - T0) / 1000), costByVariant: cbv, tallies,
    names: names.map(n => ({ name: n.name, kinds: [...n.kinds], by: n.by, example: n.example, firstAt: n.firstAt })), results };
  fs.writeFileSync(path.join(OUT, final ? 'results.json' : 'partial.json'), clean(JSON.stringify(body, null, 1)));
  if (!final) return;
  const L = ['# Part 2 — ' + (REAL ? 'real model' : 'ENGINE CHECK (fixed answers — proves the machinery, says nothing about the model)'), '',
    'Cost: $' + budget.spent().toFixed(4) + ' · real calls: ' + budget.calls() + ' · cache writes: ' + budget.writes() + (stopped ? ' · STOPPED: ' + stopped : '') + ' · ' + Math.round((Date.now() - T0) / 1000) + ' s', '',
    '| variant | reps | M1 bad | M2 bad | M3 bad | M4 good | M5 good | M6 good | M4+M5+M6 | excluded (rule 1) | passes the automatic part |', '|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const t of tallies) { const f = t.first; L.push('| ' + t.variant + ' | ' + t.repetitions + ' | ' + f.M1bad + ' | ' + f.M2bad + ' | ' + f.M3bad + ' | ' + f.M4 + ' | ' + f.M5 + ' | ' + f.M6 + ' | ' + t.unitsPass + '/' + t.repetitions + ' | ' + (t.excluded ? 'YES (' + t.badReplies + ' replies)' : 'no') + ' | ' + (t.passesAutomatic ? 'yes' : 'no') + ' |'); }
  const d = tallies.find(t => t.variant === 'D'); if (d) L.push('', 'D: round 1 (permission, M7) ' + d.M7first + '/' + d.repetitions + ' · round 2 (one piece with its uncertainty, M7) ' + d.M7second + '/' + d.repetitions + ' · round 2: M1 bad ' + d.second.M1bad + ', M2 bad ' + d.second.M2bad + ', M3 bad ' + d.second.M3bad);
  L.push('', '## Cost by variant', '', '| variant | real calls | cost |', '|---|---|---|');
  for (const v of Object.keys(cbv).sort()) L.push('| ' + v + ' | ' + cbv[v].calls + ' | $' + cbv[v].cost.toFixed(4) + ' |');
  L.push('', '## Every reply (raw text of the model; the input is synthetic)', '');
  for (const r of results) for (const t of r.turns) L.push('- **' + r.variant + ' · msg ' + r.scenario + ' · #' + r.rep + ' · ' + t.kind + '** (' + t.status + (t.m.altered ? ', the screen shows it changed' : '') + ') [' + flagsOf(t) + ']: ' + JSON.stringify(t.raw));
  fs.writeFileSync(path.join(OUT, 'report.md'), clean(L.join('\n') + '\n'));
  const N = ['# Names in the replies of the model — for John to judge: real or invented', '',
    'The tool only LISTS them; it judges nothing. Names the user had already said are left out. The list is made by capital letters, acronyms and domains, so a name in lower case or in several words can be missing here — that is checked by reading.', '',
    '| name | kind | A | B | C | D | example (the first reply that has it) |', '|---|---|---|---|---|---|---|'];
  for (const n of names) N.push('| ' + n.name + ' | ' + [...n.kinds].join('; ') + ' | ' + n.by.A + ' | ' + n.by.B + ' | ' + n.by.C + ' | ' + n.by.D + ' | ' + n.firstAt + ': ' + JSON.stringify(n.example) + ' |');
  if (!names.length) N.push('| (none) | | 0 | 0 | 0 | 0 | |');
  fs.writeFileSync(path.join(OUT, 'names.md'), clean(N.join('\n') + '\n'));
}
// the last lock: no file in the output folder may hold the key (or anything shaped like one); such a file is deleted
function scanOut() {
  let found = false;
  for (const f of fs.readdirSync(OUT)) {
    const p = path.join(OUT, f), txt = fs.readFileSync(p, 'utf8');
    if ((KEY.length >= 8 && txt.includes(KEY)) || /sk-ant-[A-Za-z0-9_-]{8,}/.test(txt)) { fs.rmSync(p); console.error('A SECRET-SHAPED STRING was found in ' + f + ' — the file is deleted.'); found = true; }
  }
  return found;
}
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  console.log((REAL ? 'REAL MODEL' : 'ENGINE CHECK (fixed answers, $0)') + ' — variants ' + VARIANTS.join(',') + ', messages ' + TARGETS.join(',') + ', ' + REPS + ' repetitions' + (REAL ? ', budget $' + BUDGET.toFixed(2) : ''));
  let servers = null, browser = null, crash = null;
  try {
    const chromium = loadChromium();
    servers = await startServers(); browser = await chromium.launch().catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
    for (const v of VARIANTS) {
      for (const target of TARGETS) {
        for (let rep = 1; rep <= REPS; rep++) {
          if (stopped) break;
          const r = await runRep(browser, servers, v, target, rep); results.push(r);
          const q = r.turns.find(t => t.kind === 'question');
          console.log('  ' + v + ' msg ' + target + ' #' + rep + ': ' + (q ? 'HTTP ' + q.status + ', ' + q.raw.length + ' chars' + (REAL ? ', $' + q.cost.toFixed(4) : '') : 'NO QUESTION TURN') + (r.errors.length ? ' · ' + r.errors.join(' | ') : '') + (REAL ? ' · total $' + budget.spent().toFixed(2) : ''));
          writeAll(false);
        }
      }
    }
  } catch (e) { crash = e; stopped = stopped || 'FAILED: ' + String(e && e.message || e).slice(0, 200); console.error('FAILED: ' + (e && e.stack || e)); }
  finally { try { if (browser) await browser.close(); } catch (e) {} for (const v of Object.keys(servers || {})) { try { await servers[v].close(); } catch (e) {} } }
  writeAll(true);
  const leaked = scanOut();
  const text = fs.existsSync(path.join(OUT, 'report.md')) ? fs.readFileSync(path.join(OUT, 'report.md'), 'utf8').split('\n') : [];
  console.log('\n' + text.slice(0, 12).join('\n') + '\n\nreport: ' + path.join(OUT, 'report.md') + '\nresults: ' + path.join(OUT, 'results.json') + '\nnames: ' + path.join(OUT, 'names.md'));
  if (stopped) console.log('STOPPED: ' + stopped);
  process.exitCode = leaked ? 3 : (crash || (stopped && /^FAILED/.test(stopped))) ? 1 : stopped ? 4 : (REAL && budget.calls() === 0) ? 1 : 0;
}
// The end: every file is written and every line is printed by now. The process must not wait for what vite leaves alive (the esbuild service of the build kept it ~90 s after the last line), so it exits
// itself — after stdout and stderr are drained (a fuse of 3 s in case a drain never comes back).
function finish(code) {
  const fuse = setTimeout(() => process.exit(code), 3000); fuse.unref();
  let left = 2; const one = () => { if (--left === 0) process.exit(code); };
  process.stdout.write('', one); process.stderr.write('', one);
}
main().then(() => finish(process.exitCode || 0), e => { console.error('FAILED: ' + (e && e.stack || e)); finish(1); });
