// Self-test of the REAL path of info_experiment.cjs, at $0: the API is a stub (stubfetch.cjs, loaded with --require), the key is a fake one. It proves — before any real money —
// that the real path counts the cost, stops at the budget, stops at the FIRST failed call (and repeats nothing), never lets the key into any output, and refuses to start when it must not.
//   node selftest_real_path.cjs <folder with the trees A,B,C,D>      (exit 0 = every check passed)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const TREES = path.resolve(process.argv[2] || '.');
if (!fs.existsSync(path.join(TREES, 'A', 'api', 'aura.js'))) { console.error('usage: node selftest_real_path.cjs <folder with the trees A,B,C,D>'); process.exit(2); }
const HARNESS = path.join(__dirname, 'info_experiment.cjs'), STUB = path.join(__dirname, 'stubfetch.cjs');
const FAKE_KEY = ['sk', 'ant', 'api03', 'SELFTESTFAKEKEY0123456789abcdef'].join('-');   // built at run time: no text in this file looks like a key (the repository is public)
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '   <- ' + (extra || ''))); };
function run(args, env, harness) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'p2self_')), log = path.join(out, 'stub.log'); fs.writeFileSync(log, '');
  const r = cp.spawnSync(process.execPath, ['--require', STUB, harness || HARNESS, ...args, '--trees', TREES, '--out', path.join(out, 'o')],
    { env: Object.assign({}, process.env, { ANTHROPIC_API_KEY: FAKE_KEY, PART2_REAL_OK: 'once', STUB_LOG: log }, env || {}), encoding: 'utf8', timeout: 900000 });
  const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const files = {}, od = path.join(out, 'o');
  if (fs.existsSync(od)) for (const f of fs.readdirSync(od)) files[f] = fs.readFileSync(path.join(od, f), 'utf8');
  const all = (r.stdout || '') + (r.stderr || '') + Object.values(files).join('\n');
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '', calls, files, all, res: files['results.json'] ? JSON.parse(files['results.json']) : null };
}
const BASE = ['--real', '--yes', '--variants', 'A', '--targets', '8'];

// S1 — everything fine: 3 repetitions, cost counted (one cache write, two reads), the stub saw the repo's own handler (model, key, two system blocks)
let r = run([...BASE, '--reps', '3', '--budget', '8'], { STUB_MODE: 'ok' });
ok('S1 exit 0', r.code === 0, 'exit ' + r.code + ' ' + r.stderr.slice(-300));
ok('S1 three real calls, one cache write', r.res && r.res.realCalls === 3 && r.res.cacheWrites === 1, JSON.stringify(r.res && [r.res.realCalls, r.res.cacheWrites]));
ok('S1 cost counted from the usage ($0.30–$0.60)', r.res && r.res.spent > 0.30 && r.res.spent < 0.60, r.res && r.res.spent);
ok('S1 the stub saw 3 calls of the repo handler (model claude-sonnet-4-6, a key, 2 system blocks, api version)', r.calls.length === 3 && r.calls.every(c => c.model === 'claude-sonnet-4-6' && c.hasKey && c.sysBlocks === 2 && c.version), JSON.stringify(r.calls[0]));
ok('S1 every question turn is HTTP 200 with the stub text', r.res && r.res.results.length === 3 && r.res.results.every(x => x.turns.some(t => t.kind === 'question' && t.status === 200 && /Stub reply/.test(t.raw))));
ok('S1 results.json, report.md, names.md written', ['results.json', 'report.md', 'names.md'].every(f => r.files[f]), Object.keys(r.files).join(','));
ok('S1 the key is nowhere (output, files)', !r.all.includes(FAKE_KEY) && !/sk-ant-/.test(r.all));

// S2 — the 2nd real call fails (HTTP 529): the run stops, the app's own retry does NOT reach the API, exit 1, the first result is kept
r = run([...BASE, '--reps', '3', '--budget', '8'], { STUB_MODE: 'fail_at:2' });
ok('S2 exit 1', r.code === 1, 'exit ' + r.code);
ok('S2 stopped = FAILED with the HTTP status', r.res && /^FAILED: a real call returned HTTP 529/.test(r.res.stopped || ''), r.res && r.res.stopped);
ok('S2 the API saw exactly 2 calls (nothing repeated)', r.calls.length === 2, 'calls ' + r.calls.length);
ok('S2 the first repetition is kept in the results', r.res && r.res.results.length >= 1 && r.res.results[0].turns.some(t => t.status === 200));
ok('S2 only the one good call was paid', r.res && r.res.realCalls === 1, r.res && r.res.realCalls);

// S3 — a small budget: the run stops BEFORE the call that could pass it (exit 4), partial results written
r = run([...BASE, '--reps', '3', '--budget', '0.5'], { STUB_MODE: 'ok' });
ok('S3 exit 4 (budget)', r.code === 4, 'exit ' + r.code);
ok('S3 stopped = BUDGET', r.res && /^BUDGET:/.test(r.res.stopped || ''), r.res && r.res.stopped);
ok('S3 one real call only, never over the budget', r.calls.length === 1 && r.res && r.res.spent <= 0.5, 'calls ' + r.calls.length + ' spent ' + (r.res && r.res.spent));

// S4 — the API echoes the key back: it must not reach any file or any line printed
r = run([...BASE, '--reps', '1', '--budget', '8'], { STUB_MODE: 'echo_key' });
ok('S4 exit 0 and the answer was received', r.code === 0 && r.calls.length === 1, 'exit ' + r.code);
ok('S4 the key is nowhere (output, files), the place is marked [REDACTED]', !r.all.includes(FAKE_KEY) && !/sk-ant-/.test(r.all) && /\[REDACTED\]/.test(r.files['results.json'] || ''));

// S5 — refusals
r = run([...BASE, '--reps', '1'], { PART2_REAL_OK: '' });
ok('S5 without PART2_REAL_OK: exit 2, no call', r.code === 2 && r.calls.length === 0 && /Refusing/.test(r.stderr + r.stdout), 'exit ' + r.code);
r = run([...BASE, '--reps', '1'], { ANTHROPIC_API_KEY: '' });
ok('S5 without a key: exit 2, no call', r.code === 2 && r.calls.length === 0 && /No ANTHROPIC_API_KEY/.test(r.stderr + r.stdout), 'exit ' + r.code);
const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'p2copy_'));
for (const f of ['info_experiment.cjs', 'measure.cjs']) fs.copyFileSync(path.join(__dirname, f), path.join(copy, f));
fs.mkdirSync(path.join(copy, 'results', 'real-1'), { recursive: true });
r = run([...BASE, '--reps', '1'], {}, path.join(copy, 'info_experiment.cjs'));
ok('S5 results of a real run already on the branch: exit 2, no call', r.code === 2 && r.calls.length === 0 && /ONCE/.test(r.stderr + r.stdout), 'exit ' + r.code);
r = run(['--real', '--variants', 'A', '--targets', '8', '--reps', '1'], {});
ok('S5 --real without --yes: only the plan, exit 0, no call', r.code === 0 && r.calls.length === 0 && /Nothing ran/.test(r.stdout), 'exit ' + r.code);

console.log('\nself-test of the real path: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
