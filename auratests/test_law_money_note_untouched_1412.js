// AURA — ⚑1 (John, 14/12/2026): what the note for «law, money, health before the root» must NOT touch. The values below are the values of root-list ff227e1 (the base of the branch law-money-note);
// the test is green on the base and has to stay green on every commit of the branch — if one fails, the change reached something John said stays untouched.
//  (1) the core prompt (AURA_CORE_PERSONALITY, fingerprint 7e52268becda7360), the crisis prompt, the closing prompt and the five per-mode texts: length and SHA-256, as api/aura.js holds them.
//  (2) api/aura.js itself, byte for byte (the build writes the fingerprints and the list of openings there; with this note it writes the same lines — the note begins with an opening the list already has).
//  (3) line 912 of src/App.jsx (STAGE A — FREE PART ENDS AT THE ROOT), whole.
//  (4) the safety code: detectSafetySignal, detectCrisisMode, perTurnSafety, describeSafetyPathCtx — each function's text, whole — and the neighbours the note stands next to (buildStageAMarker, stageAPreRootNotesHeld, informationModeNoteDue).
//  (5) node scripts/gen_prompt_fingerprints.cjs --check says api/aura.js is up to date.
// No ${…} and no new line is added to the fixed prompts: they are compared as the app would send them.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const apiRaw = fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8');
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const sha = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
const lit = name => { const h = 'const ' + name + ' = `'; const a = raw.indexOf(h); if (a < 0) return ''; const s = a + h.length; return Function('return `' + raw.slice(s, raw.indexOf('`;', s)) + '`;')(); };
const suffix = name => { const h = 'const ' + name + ' = AURA_CORE_PERSONALITY + `'; const a = raw.indexOf(h); if (a < 0) return ''; const s = a + h.length; return Function('return `' + raw.slice(s, raw.indexOf('`;', s)) + '`;')(); };

// ── (1) the fixed prompts ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const FIX = {
  AURA_CORE_PERSONALITY: [313386, '7e52268becda7360d060ac9448480616ada5a879f6c992e618d4c527977052c3'],
  SYSTEM_SUPPORTIVE: [851, 'c7815b96d83ebae85ab1dd6856ae343c7ba114f0e8ba20362d26ce853266b298'],
  SYSTEM_TERMINATION: [20032, 'd5a77ca926f9490b1d1a38c7164474c6935747964cac778a0f60754eef8e279a'],
};
for (const [name, [len, h]] of Object.entries(FIX)) {
  const t = lit(name);
  assert('(1) ' + name + ': ' + len + ' characters, SHA-256 ' + h.slice(0, 16) + '…', t.length === len && sha(t) === h);
}
const MODES = [['SYSTEM_LENS_SIMPLIFY', 1004, '5daccb02dfcea96d3501cd255fe9740673ec4ba37bd7d29423bd28335284e3ce'], ['SYSTEM_LENS_CHALLENGE', 931, '010b992227f558d976789e62daf2dcb1b1bf27bce098dbc2fb8e3c9962ebf50a'],
  ['SYSTEM_LENS_PERSPECTIVE', 865, '9f60117893e214c3458f39b562ae12c6cac7e62e171dfc386e3e3ad65e317af6'], ['SYSTEM_LENS_EXPLORE', 1011, '5117d2a8dc97b72dac02e2ac084da1f62d95eca9e842964967a668eebcbbb2f9'],
  ['SYSTEM_COMPRESSION', 1137, 'e2c9883ce005ce7bca746e1432b02e5c0407c631cd09993ad34baab035e8227b']];
assert('(1) the five per-mode texts after the core prompt: lengths and SHA-256 unchanged', MODES.every(([n, len, h]) => { const t = suffix(n); return t.length === len && sha(t) === h; }));
const core = lit('AURA_CORE_PERSONALITY');
assert('(1) the core prompt does not contain the note, in any form (the note lives in the per-turn part only)', core.length === 313386 && !core.includes('the free part has not reached a confirmed root') && !core.includes('AURA states no fact about law, money or health'));

// ── (2) api/aura.js ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(2) api/aura.js: byte for byte as on ff227e1 (SHA-256 675564a7985438c8…, ' + 'the fingerprints, the list of openings, the guard, the limits, the handler)', sha(apiRaw) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077');

// ── (3) line 912 ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const lines = raw.split('\n');
const L912 = lines.findIndex(l => l.startsWith('STAGE A — FREE PART ENDS AT THE ROOT'));
assert('(3) the paragraph «STAGE A — FREE PART ENDS AT THE ROOT» is on line 912, and the whole line is as it was (SHA-256 287fb3ce5ee3c1fb…, 3,241 characters)', L912 === 911 && lines[911].length === 3241 && sha(lines[911]).slice(0, 16) === '287fb3ce5ee3c1fb');
assert('(3) line 924 («CLAIMS ABOUT LAW AND MONEY ARE THE USER\'S, NOT FACTS …»), which John said does not change, is where it was and begins as it did', (lines[923] || '').startsWith('CLAIMS ABOUT LAW AND MONEY ARE THE USER\'S, NOT FACTS: a rule the user states about law or money'));

// ── (4) the safety code and the neighbours ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const FN = { detectSafetySignal: [17878, '3c81e4ade048a1b3'], detectCrisisMode: [238, '44ba0f6b27b8943b'], perTurnSafety: [230, '42c868d331e2229a'], describeSafetyPathCtx: [530, 'edb4d97939656976'],
  buildStageAMarker: [103, '0ef63f69e55acfde'], stageAPreRootNotesHeld: [157, '7b65f3bd71532cfc'], informationModeNoteDue: [129, 'd30dffdd6d827df3'] };
for (const [name, [len, h]] of Object.entries(FN)) {
  const t = fnOf(raw, name);
  assert('(4) ' + name + ': the whole function, ' + len + ' characters, SHA-256 ' + h + '…', t.length === len && sha(t).slice(0, 16) === h);
}

// ── (5) the generator ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
let genOk = false, genOut = '';
try { genOut = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_prompt_fingerprints.cjs'), '--check'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); genOk = true; } catch (e) { genOut = String(e.stdout || '') + String(e.stderr || ''); }
assert('(5) node scripts/gen_prompt_fingerprints.cjs --check: api/aura.js is up to date with src/App.jsx (no hand edit, no regeneration needed)' + (genOk ? '' : ' — ' + genOut.trim().slice(0, 120)), genOk);

// ── (6) the commit is a pure addition (added with the mechanical update of the older tests, 14/12/2026) ──────────────────────────────────────────────────────────────────────────────
// The three changes of the commit, new → old, are the data file auratests/law_money_note_undo.json (the block of two functions, the two lines of the call site, the one line of the array). Each is in the file once and replaces nothing;
// with them taken out src/App.jsx is the file of root-list ff227e1, byte for byte — so 15 lines were added and nothing else moved. The older tests that pin the whole file read this same list.
const LM_UNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
let lmBack = raw; for (const [nw, old] of LM_UNDO) lmBack = lmBack.split(nw).join(old);
assert('(6) the three changes of the note (auratests/law_money_note_undo.json) are each in src/App.jsx exactly once, and none of them replaces anything: a pure addition', LM_UNDO.length === 3 && LM_UNDO.every(([nw, old]) => raw.split(nw).length === 2 && old === ''));
assert('(6) … and with them taken out src/App.jsx is byte for byte the file of root-list ff227e1 (sha256 6a3536d3…): 15 lines added, none changed, none removed',
  sha(lmBack) === '6a3536d3f2d272f48f98c55f890c7b8809744e47497442f789c311e76d6330ea' && raw.split('\n').length - lmBack.split('\n').length === 15);

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
