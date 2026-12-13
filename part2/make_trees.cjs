// usage: node make_trees.cjs <base tree> <out dir>   — copies the base tree (without node_modules / dist) into <out>/{A,B,C,D}, applies the variant, regenerates the fingerprints of api/aura.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { applyVariant } = require('./variants.cjs');
const base = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
fs.mkdirSync(out, { recursive: true });
for (const v of ['A', 'B', 'C', 'D']) {
  const dir = path.join(out, v);
  cp.execSync('rm -rf ' + JSON.stringify(dir) + ' && mkdir ' + JSON.stringify(dir));
  cp.execSync('cd ' + JSON.stringify(base) + ' && tar --exclude=./node_modules --exclude=./dist -cf - . | (cd ' + JSON.stringify(dir) + ' && tar -xf -)');
  fs.symlinkSync(path.join(base, 'node_modules'), path.join(dir, 'node_modules'));
  const p = path.join(dir, 'src', 'App.jsx');
  const before = fs.readFileSync(p, 'utf8'), after = applyVariant(v, before);
  fs.writeFileSync(p, after);
  const gen = cp.execSync('cd ' + JSON.stringify(dir) + ' && node scripts/gen_prompt_fingerprints.cjs 2>&1 && node scripts/gen_prompt_fingerprints.cjs --check 2>&1').toString().trim().split('\n').join(' | ');
  const api = fs.readFileSync(path.join(dir, 'api', 'aura.js'), 'utf8');
  const core = (api.match(/core: \{ length: (\d+), sha256: "([0-9a-f]{16})/) || []);
  console.log(v + ': App.jsx ' + before.length + ' → ' + after.length + ' chars (' + (after.length - before.length >= 0 ? '+' : '') + (after.length - before.length) + '); core length ' + core[1] + ', sha ' + core[2] + '…; ' + gen.slice(0, 120));
}
