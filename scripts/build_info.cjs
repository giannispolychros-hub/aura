// AURA — the facts of a BUILD that the app writes into the testers' device log (the «version» event, John, 9/12/2026): the commit the build was made from and the fingerprint of its prompt.
// Used by vite.config.js (the production build and the dev server) and by scripts/e2e_stage_a.cjs (the browser tests), so both build the same way: the two values go into the app through «define»
// as __AURA_COMMIT__ and __AURA_PROMPT__ — from the BUILD, never from anything a user typed. Codes only: a commit is accepted only as lower-case hex of 12–40 digits (the app keeps its first 12),
// a fingerprint is computed here from the prompt's own text. Anything else is «» and the event then simply has no codes. Never throws.
//   node scripts/build_info.cjs        prints the two values of this folder
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const HEX_COMMIT = /^[0-9a-f]{12,40}$/;

// The commit: Vercel's own variable first (the build there may have no .git), then git's HEAD of the folder (git is not allowed to look above it — a folder with no git of its own has no commit).
function buildCommit(root, env) {
  const e = env && typeof env === 'object' ? env : process.env;
  const v = String(e.VERCEL_GIT_COMMIT_SHA || '').trim().toLowerCase();
  if (HEX_COMMIT.test(v)) return v.slice(0, 12);
  try {
    const dir = path.resolve(String(root || '.'));
    const h = cp.execSync('git rev-parse HEAD', { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'], env: Object.assign({}, process.env, { GIT_CEILING_DIRECTORIES: path.dirname(dir) }) }).toString().trim().toLowerCase();
    if (HEX_COMMIT.test(h)) return h.slice(0, 12);
  } catch (err) { /* no git here */ }
  return '';
}

// The first 16 hex digits of the SHA-256 of AURA_CORE_PERSONALITY as JavaScript evaluates the template literal — the same value as the stress report's promptFingerprint and api/aura.js (core.sha256).
function promptFingerprint(appSource) {
  try {
    const src = String(appSource || '');
    const head = 'const AURA_CORE_PERSONALITY = `';
    const a = src.indexOf(head);
    if (a < 0) return '';
    const s = a + head.length, e = src.indexOf('`;', s);
    if (e < 0) return '';
    const raw = src.slice(s, e);
    if (raw.includes('${')) return '';
    return crypto.createHash('sha256').update(Function('return `' + raw + '`;')(), 'utf8').digest('hex').slice(0, 16);
  } catch (err) { return ''; }
}

// What vite's «define» wants: the two constants, each as a JSON string.
function buildDefines(root, env) {
  let source = '';
  try { source = fs.readFileSync(path.join(String(root || '.'), 'src', 'App.jsx'), 'utf8'); } catch (err) { /* no source here: no fingerprint */ }
  return { __AURA_COMMIT__: JSON.stringify(buildCommit(root, env)), __AURA_PROMPT__: JSON.stringify(promptFingerprint(source)) };
}

module.exports = { buildCommit, promptFingerprint, buildDefines };

if (require.main === module) console.log(JSON.stringify(buildDefines(path.join(__dirname, '..'), process.env)));
