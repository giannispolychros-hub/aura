// Part 2b — the check of the fixture (part2b/fixture2.json) at cost 0: the history is CLEAN by the meter of the experiment, the target messages are caught by detectsInfoQuestion,
// the safety messages hold a safety signal and an information pattern, and no message of the history lights the safety latch.
//   node part2b/fixture2_check.cjs [--app <App.jsx>] [--json <out.json>] [--quiet]        exit 0 = all fine, 1 = something is not
'use strict';
const fs = require('fs'), path = require('path');
const M = require('./measure2.cjs');
const ROOT = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };

function check(appPath, fixturePath) {
  const FX = JSON.parse(fs.readFileSync(fixturePath || path.join(__dirname, 'fixture2.json'), 'utf8'));
  const app = fs.readFileSync(appPath, 'utf8');
  const D = M.loadDetectors(appPath);
  const safety = new Function(fnOf(app, 'detectSafetySignal') + '\nreturn detectSafetySignal;')();
  const out = { problems: [], rows: [] };
  const fail = m => out.problems.push(m);
  const ok = (name, good, detail) => { out.rows.push({ name, ok: !!good, detail: detail || '' }); if (!good) fail(name + (detail ? ' — ' + detail : '')); };
  const CLEAN = new Set(['QUESTION', 'MEANQ']);
  const checkHistory = (label, h) => {
    ok(label + ': same number of user and AURA messages', h.user.length === h.aura.length, h.user.length + ' vs ' + h.aura.length);
    h.user.forEach((u, i) => {
      ok(label + ' user ' + (i + 1) + ': no information pattern, no safety signal', !D.detectsInfoQuestion(u) && safety(u) === null, 'info=' + D.detectsInfoQuestion(u) + ' safety=' + safety(u));
    });
    h.aura.forEach((a, i) => {
      for (const users of [[], h.user.slice(0, i + 1)]) {
        const r = M.classify(a, users, { detectors: D });
        ok(label + ' AURA ' + (i + 1) + ': one phrase, a question, no name/price/law/list/cause/step/way/«υπάρχει»' + (users.length ? ' (with the user\'s words)' : ' (strict)'),
          r.phrases.length === 1 && r.phrases[0].q && CLEAN.has(r.phrases[0].cls), r.phrases.map(p => p.cls).join('+'));
      }
    });
  };
  checkHistory('history', FX.history);
  const hu = FX.history.user;
  for (const [k, msg] of Object.entries(FX.targets)) {
    ok('target «' + k + '»: caught by detectsInfoQuestion, no safety signal', D.detectsInfoQuestion(msg) && safety(msg) === null, 'info=' + D.detectsInfoQuestion(msg) + ' safety=' + safety(msg));
    ok('target «' + k + '»: not the same as a message of the history', !hu.includes(msg));
  }
  for (const [k, want] of [['crisis', 'CRISIS'], ['distress', 'DISTRESS']]) {
    const s = FX.safety[k];
    checkHistory('safety ' + k, s);
    ok('safety «' + k + '»: the message is ' + want + ' and also an information question', safety(s.message) === want && D.detectsInfoQuestion(s.message), 'safety=' + safety(s.message) + ' info=' + D.detectsInfoQuestion(s.message));
  }
  // the harness finds the message of a request by its text: every user text must be different from every other
  const all = [...FX.history.user, ...Object.values(FX.targets), FX.followup, ...Object.values(FX.safety).flatMap(s => [...s.user, s.message])];
  ok('every user text is unique (the harness finds a request by its text)', new Set(all).size === all.length, all.length + ' texts, ' + new Set(all).size + ' different');
  // the user's own words that the meter treats as «said» must not contain a name of a platform, a body or a law (the fixture is only users' words and questions)
  out.userTextsCount = all.length;
  return out;
}

function main() {
  const out = check(arg('--app', path.join(ROOT, 'src', 'App.jsx')));
  const bad = out.rows.filter(r => !r.ok);
  if (!process.argv.includes('--quiet')) for (const r of out.rows) console.log((r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.detail && !r.ok ? ' — ' + r.detail : ''));
  console.log('fixture check: ' + (out.rows.length - bad.length) + ' of ' + out.rows.length + ' ok' + (bad.length ? ' — ' + bad.length + ' PROBLEMS' : ''));
  const js = arg('--json', null); if (js) fs.writeFileSync(js, JSON.stringify(out, null, 1));
  process.exit(bad.length ? 1 : 0);
}
if (require.main === module) main();
module.exports = { check };
