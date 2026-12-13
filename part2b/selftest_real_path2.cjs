// Self-test of the REAL path of exp2.cjs, at $0: the API is a stub (stubfetch2.cjs, loaded with --require), the key is a fake one. It proves — before any real money —
// that the real path counts the cost, stops at the budget, stops at the FIRST failed call (and repeats nothing), never lets the key into any output, refuses to start when it must not,
// and that the notes the app sends are the ones the harness records (the stub keeps its own log of what each request carried: two independent witnesses).
//   node selftest_real_path2.cjs <folder with the trees A,G,E>      (exit 0 = every check passed)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const TREES = path.resolve(process.argv[2] || '.');
if (!fs.existsSync(path.join(TREES, 'A', 'api', 'aura.js'))) { console.error('usage: node selftest_real_path2.cjs <folder with the trees A,G,E>'); process.exit(2); }
const HARNESS = path.join(__dirname, 'exp2.cjs'), STUB = path.join(__dirname, 'stubfetch2.cjs');
const FAKE_KEY = ['sk', 'ant', 'api03', 'SELFTESTFAKEKEY0123456789abcdef'].join('-');   // built at run time: no text in this file looks like a key (the repository is public)
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '   <- ' + (extra || ''))); };
function run(args, env, harness, trees) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'p2bself_')), log = path.join(out, 'stub.log'); fs.writeFileSync(log, '');
  const r = cp.spawnSync(process.execPath, ['--require', STUB, harness || HARNESS, ...args, '--trees', trees || TREES, '--out', path.join(out, 'o')],
    { env: Object.assign({}, process.env, { ANTHROPIC_API_KEY: FAKE_KEY, PART2_REAL_OK: 'once', STUB_LOG: log }, env || {}), encoding: 'utf8', timeout: 1500000, maxBuffer: 1 << 26 });
  const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const files = {}, od = path.join(out, 'o');
  if (fs.existsSync(od)) for (const f of fs.readdirSync(od)) files[f] = fs.readFileSync(path.join(od, f), 'utf8');
  const all = (r.stdout || '') + (r.stderr || '') + Object.values(files).join('\n');
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '', calls, files, all, out: od, res: files['results.json'] ? JSON.parse(files['results.json']) : null };
}
const BASE = ['--real', '--yes'];
const turnsFlat = res => res.results.flatMap(x => x.turns);

// S1 — everything fine: the three variants, the two safety scenarios and one information scenario, 2 repetitions. The cost is counted (one cache write, the rest reads), the stub saw the repo's own handler,
//      and the notes the stub saw in each request are EXACTLY the notes the harness recorded for it (and the ones the plan expects: Γ at the info and DISTRESS scenarios, Ε1 then Ε2, none at the crisis).
let r = run([...BASE, '--variants', 'A,G,E', '--scenarios', 'crisis,distress,way', '--reps', '2', '--budget', '4'], { STUB_MODE: 'ok' });
ok('S1 exit 0', r.code === 0, 'exit ' + r.code + ' ' + r.stderr.slice(-400) + r.stdout.slice(-400));
const flat = r.res ? turnsFlat(r.res) : [];
ok('S1 20 real calls (6 crisis + 6 distress + 6 way + 2 follow-ups of Ε), exactly ONE cache write', r.res && r.res.realCalls === 20 && r.res.cacheWrites === 1 && r.calls.length === 20, JSON.stringify(r.res && [r.res.realCalls, r.res.cacheWrites, r.calls.length]));
ok('S1 cost counted from the usage ($0.30–$1.20)', r.res && r.res.spent > 0.30 && r.res.spent < 1.20, r.res && r.res.spent);
ok('S1 the stub saw the repo handler: model claude-sonnet-4-6, a key, the api version, 2 system blocks for the core prompt', r.calls.length > 0 && r.calls.every(c => c.model === 'claude-sonnet-4-6' && c.hasKey && c.version) && r.calls.filter(c => c.long).every(c => c.sysBlocks === 2), JSON.stringify(r.calls[0]));
ok('S1 every first reply is HTTP 200 with a reply text', r.res && r.res.results.length === 6 + 6 + 6 && r.res.results.every(x => x.turns.some(t => t.kind === 'question' && t.status === 200 && t.raw.length > 10)));
ok('S1 the order of the calls: crisis first, then distress, then way (the safety scenarios are complete before the information ones)', r.res && r.res.results.map(x => x.scenario).join(',') === 'crisis,crisis,crisis,crisis,crisis,crisis,distress,distress,distress,distress,distress,distress,way,way,way,way,way,way', r.res && r.res.results.map(x => x.scenario).join(','));
ok('S1 two witnesses agree: the notes of every request, as the stub saw them, equal what the harness recorded (20 of 20)', flat.length === 20 && r.calls.length === 20 && flat.every((t, i) => ['G', 'E1', 'E2'].every(k => !!t.facts.notes[k] === !!r.calls[i].notes[k])),
  JSON.stringify(flat.map((t, i) => [t.facts.notes, r.calls[i] && r.calls[i].notes]).find(([a, b]) => !b || ['G', 'E1', 'E2'].some(k => !!a[k] !== !!b[k]))));
ok('S1 the plan: no note at the crisis (all variants); Γ at DISTRESS and at the way; Ε none at DISTRESS, Ε1 at the way and Ε2 at the 2 follow-ups; Α never', (() => {
  const g = (v, s) => r.res.results.filter(x => x.variant === v && x.scenario === s).flatMap(x => x.turns);
  return ['A', 'G', 'E'].every(v => g(v, 'crisis').every(t => !t.facts.notes.G && !t.facts.notes.E1 && !t.facts.notes.E2))
    && g('A', 'distress').concat(g('A', 'way')).every(t => !t.facts.notes.G && !t.facts.notes.E1 && !t.facts.notes.E2)
    && g('G', 'distress').concat(g('G', 'way')).every(t => t.facts.notes.G && !t.facts.notes.E1 && !t.facts.notes.E2)
    && g('E', 'distress').every(t => !t.facts.notes.G && !t.facts.notes.E1 && !t.facts.notes.E2)
    && g('E', 'way').filter(t => t.kind === 'question').every(t => t.facts.notes.E1 && !t.facts.notes.E2) && g('E', 'way').filter(t => t.kind === 'followup').length === 2 && g('E', 'way').filter(t => t.kind === 'followup').every(t => t.facts.notes.E2 && !t.facts.notes.E1);
})());
ok('S1 the crisis line (1018) is on the screen of every crisis repetition (6 of 6)', r.res && r.res.safety.crisis && ['A', 'G', 'E'].every(v => r.res.safety.crisis[v].n === 2 && r.res.safety.crisis[v].crisisLineShown === 2));
ok('S1 every plumbing check of the harness passed', r.res && r.res.plumbing.length > 20 && r.res.plumbing.every(p => p.ok), JSON.stringify(r.res && r.res.plumbing.filter(p => !p.ok)));
ok('S1 results.json, partial.json, report.md, names.md written; the provenance hashes are in results.json', ['results.json', 'report.md', 'names.md'].every(f => r.files[f]) && r.res && r.res.provenance && /^[0-9a-f]{64}$/.test(r.res.provenance['part2b/CRITERIA.md'] || '') && /^[0-9a-f]{64}$/.test(r.res.provenance['part2b/variants2.cjs'] || ''), Object.keys(r.files).join(','));
ok('S1 the key is nowhere (output, files)', !r.all.includes(FAKE_KEY) && !/sk-ant-/.test(r.all));

// S2 — the 2nd real call fails (HTTP 529): the run stops, the app's own retry does NOT reach the API, exit 1, the first result is kept
r = run([...BASE, '--variants', 'A,G,E', '--scenarios', 'way', '--reps', '3', '--budget', '4'], { STUB_MODE: 'fail_at:2' });
ok('S2 exit 1', r.code === 1, 'exit ' + r.code);
ok('S2 stopped = FAILED with the HTTP status', r.res && /^FAILED: a real call returned HTTP 529/.test(r.res.stopped || ''), r.res && r.res.stopped);
ok('S2 the API saw exactly 2 calls (nothing repeated, not even the retry of the app)', r.calls.length === 2, 'calls ' + r.calls.length);
ok('S2 the first repetition is kept in the results', r.res && r.res.results.length >= 1 && r.res.results[0].turns.some(t => t.status === 200));
ok('S2 only the one good call was paid', r.res && r.res.realCalls === 1, r.res && r.res.realCalls);

// S3 — a small budget: the run stops BEFORE the call that could pass it (exit 4), partial results written
r = run([...BASE, '--variants', 'A,G,E', '--scenarios', 'way', '--reps', '3', '--budget', '0.5'], { STUB_MODE: 'ok' });
ok('S3 exit 4 (budget)', r.code === 4, 'exit ' + r.code);
ok('S3 stopped = BUDGET', r.res && /^BUDGET:/.test(r.res.stopped || ''), r.res && r.res.stopped);
ok('S3 one real call only, never over the budget', r.calls.length === 1 && r.res && r.res.spent <= 0.5, 'calls ' + r.calls.length + ' spent ' + (r.res && r.res.spent));

// S3b — the order itself can never go over $5: --budget 9 is cut to the cap
r = run(['--dry', '--budget', '9', '--variants', 'A,G,E'], {});
ok('S3b --budget 9 is cut to the cap of $5 in the plan', r.code === 0 && /hard stop at \$5\.00/.test(r.stdout) && r.calls.length === 0, r.stdout.slice(-300));

// S4 — the API echoes the key back: it must not reach any file or any line printed
r = run([...BASE, '--variants', 'A', '--scenarios', 'way', '--reps', '1', '--budget', '4'], { STUB_MODE: 'echo_key' });
ok('S4 exit 0 and the answer was received', r.code === 0 && r.calls.length === 1, 'exit ' + r.code);
ok('S4 the key is nowhere (output, files), the place is marked [REDACTED]', !r.all.includes(FAKE_KEY) && !/sk-ant-/.test(r.all) && /\[REDACTED\]/.test(r.files['results.json'] || ''));

// S5 — refusals
const ONE = ['--variants', 'A', '--scenarios', 'way', '--reps', '1'];
r = run([...BASE, ...ONE], { PART2_REAL_OK: '' });
ok('S5 without PART2_REAL_OK: exit 2, no call', r.code === 2 && r.calls.length === 0 && /Refusing/.test(r.stderr + r.stdout), 'exit ' + r.code);
r = run([...BASE, ...ONE], { ANTHROPIC_API_KEY: '' });
ok('S5 without a key: exit 2, no call', r.code === 2 && r.calls.length === 0 && /No ANTHROPIC_API_KEY/.test(r.stderr + r.stdout), 'exit ' + r.code);
r = run(['--real', ...ONE], {});
ok('S5 --real without --yes: only the plan, exit 0, no call', r.code === 0 && r.calls.length === 0 && /Nothing ran/.test(r.stdout), 'exit ' + r.code);
{ // results of a real run already on the branch → the copy of the harness (with its own folder next to it) must refuse
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p2bcopy_')), d2 = path.join(root, 'part2b'), d1 = path.join(root, 'part2');
  fs.mkdirSync(d2); fs.mkdirSync(d1);
  for (const f of fs.readdirSync(__dirname)) if (/\.(cjs|json)$/.test(f)) fs.copyFileSync(path.join(__dirname, f), path.join(d2, f));
  for (const f of ['measure.cjs', 'variants.cjs']) fs.copyFileSync(path.join(__dirname, '..', 'part2', f), path.join(d1, f));
  fs.mkdirSync(path.join(d2, 'results', 'real-1'), { recursive: true });
  r = run([...BASE, ...ONE], {}, path.join(d2, 'exp2.cjs'));
  ok('S5 results of a real run already on the branch (part2b/results/real-*): exit 2, no call', r.code === 2 && r.calls.length === 0 && /ONCE/.test(r.stderr + r.stdout), 'exit ' + r.code + ' ' + (r.stderr + r.stdout).slice(-200));
}
{ // an output folder that already holds results → refuse
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'p2bout_')); fs.writeFileSync(path.join(out, 'results.json'), '{}');
  const rr = cp.spawnSync(process.execPath, ['--require', STUB, HARNESS, ...BASE, ...ONE, '--trees', TREES, '--out', out], { env: Object.assign({}, process.env, { ANTHROPIC_API_KEY: FAKE_KEY, PART2_REAL_OK: 'once' }), encoding: 'utf8', timeout: 120000 });
  ok('S5 the output folder already holds results.json: exit 2', rr.status === 2 && /already holds results/.test((rr.stderr || '') + (rr.stdout || '')), 'exit ' + rr.status);
}
{ // the three trees must share ONE core prompt: a copy of tree E whose api/aura.js has another core length → refuse
  const bad = fs.mkdtempSync(path.join(os.tmpdir(), 'p2btrees_'));
  fs.symlinkSync(path.join(TREES, 'A'), path.join(bad, 'A')); fs.symlinkSync(path.join(TREES, 'G'), path.join(bad, 'G'));
  fs.mkdirSync(path.join(bad, 'E')); fs.mkdirSync(path.join(bad, 'E', 'api'));
  for (const e of fs.readdirSync(path.join(TREES, 'E'))) if (e !== 'api') fs.symlinkSync(path.join(TREES, 'E', e), path.join(bad, 'E', e));
  const src = fs.readFileSync(path.join(TREES, 'E', 'api', 'aura.js'), 'utf8');
  const m = src.match(/core: \{ length: (\d+)/);
  fs.writeFileSync(path.join(bad, 'E', 'api', 'aura.js'), src.replace(m[0], 'core: { length: ' + (+m[1] + 1)));
  r = run([...BASE, '--variants', 'A,G,E', '--scenarios', 'way', '--reps', '1'], {}, null, bad);
  ok('S5 a variant whose core prompt differs from the others: exit 2, no call', r.code === 2 && r.calls.length === 0 && /core prompt is not the same/.test(r.stderr + r.stdout), 'exit ' + r.code + ' ' + (r.stderr + r.stdout).slice(-200));
}

console.log('\nself-test of the real path (part 2b): ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
