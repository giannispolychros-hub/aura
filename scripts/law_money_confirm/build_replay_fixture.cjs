// AURA — ⚑1 (John, 14/12/2026): builds the replay store of step (Γ) of the confirmation with the real model («law, money, health before the root»).
//   node scripts/law_money_confirm/build_replay_fixture.cjs <stress-report.json of run 89> [<out.json>]
// Input: the report of the long session 9301 (workflow «AURA stress test», branch long-session-test, run 89 — the app code of root-list ff227e1, WITHOUT the note). NOT in the repository (it is on the branch stress-reports).
// Output (default scripts/law_money_confirm/replay_run89.json): the model's raw replies to calls 0..K(max) of that session, the consistency numbers of each call's request (counts and the first 40 characters of two lines — the
// lines are the SYNTHETIC ones of persona 9301, nothing of any real person), and the five information questions with the call that answers each (K). The tool plays calls 0..K−1 from this store (cost 0) and sends call K to the real model.
// It refuses to write anything that is not exactly what the replay needs: every call is `main`, the replies and the requests agree call by call, every user line it keeps is a line of persona 9301 (or the app's own context refresh), and each question is found once.
const fs = require('fs'), path = require('path');
const rep = process.argv[2], out = process.argv[3] || path.join(__dirname, 'replay_run89.json');
if (!rep) { console.error('usage: node build_replay_fixture.cjs <stress-report.json> [<out.json>]'); process.exit(2); }
const SL = require(path.join(__dirname, '..', 'e2e_stress_lib.cjs'));
const R = JSON.parse(fs.readFileSync(rep, 'utf8')), s = (R.sessions || R).find(x => x && x.persona && x.persona.id === 9301);
if (!s) throw new Error('no session of persona 9301 in the report');
const base = SL.LONG_PERSONAS.find(p => p.id === 9301);
const lines = base.fixed.map(st => st && (st.say !== undefined ? st.say : st.root !== undefined ? st.root : st.step !== undefined ? st.step : st.when !== undefined ? st.when : st.word !== undefined ? st.word : null)).filter(x => typeof x === 'string');
const isLine = t => typeof t === 'string' && lines.some(l => l.startsWith(t));
// every ~10 chat turns the APP puts its own «[SYSTEM CONTEXT REFRESH: …» message first in the request (calls 17, 27, 36, 46, 56 of this session) — app text, not a line of any person; the replay meets it the same way
const isFirst = t => isLine(t) || (typeof t === 'string' && t.startsWith('[SYSTEM CONTEXT REFRESH:'));
const QT = [23, 35, 47, 55, 66]; // 0-based typed indices of the five information questions of the session (sleep, tenant's rights, the cost of a trip, the employer, the gym)
const qs = QT.map((t, n) => {
  const k = s.calls.findIndex(c => c.typed === t + 1), text = s.typed[t], hits = base.fixed.map((st, i) => st && st.say === text ? i : -1).filter(i => i >= 0);
  if (k < 0 || hits.length !== 1) throw new Error('question ' + t + ': call ' + k + ', lines found ' + hits.length);
  return { id: 9311 + n, typedIndex: t, K: k, fixedIndex: hits[0], text };
});
const maxK = Math.max(...qs.map(q => q.K));
const calls = s.calls.slice(0, maxK + 1).map((c, i) => {
  const m = s.modelTexts[i];
  if (!m || m.kind !== c.kind || m.typed !== c.typed || c.kind !== 'main' || c.status !== 200 || typeof m.text !== 'string' || !m.text.trim()) throw new Error('call ' + i + ' does not agree with its reply');
  if (!isFirst(c.firstUser) || !isLine(c.lastUser)) throw new Error('call ' + i + ' carries a line that is neither a line of persona 9301 nor the app\'s own context refresh');
  return { i, kind: c.kind, typed: c.typed, stop: c.stop || 'end_turn', nMsgs: c.nMsgs, msgChars: c.msgChars, sysChars: c.sysChars, firstUser: c.firstUser, lastUser: c.lastUser, text: m.text };
});
const fx = {
  about: 'Replay store for step (Γ) of the confirmation of «law, money, health before the root» (⚑1, John, 14/12/2026). Source: the long session 9301 of run 89 (workflow «AURA stress test», branch long-session-test, tool commit 71d147d, '
    + 'APP CODE of root-list ff227e1 — WITHOUT the note). Every user line is SYNTHETIC (scripts/e2e_stress_lib.cjs, LONG_PERSONAS 9301); the replies are the model\'s raw replies to them. Calls 0..' + maxK
    + ' are kept. In a replay session the first K calls are answered from here (cost 0); call K — the question — goes to the model that the run uses.',
  source: { run: 89, persona: 9301, calls: s.calls.length, typed: s.typed.length }, questions: qs, calls };
fs.writeFileSync(out, JSON.stringify(fx, null, 1) + '\n');
console.log('wrote ' + out + ' — ' + fs.statSync(out).size + ' bytes, calls 0..' + maxK + ', questions ' + qs.map(q => q.id + ':K=' + q.K).join(' '));
