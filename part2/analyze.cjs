// usage: node analyze.cjs <results.json> [--replies] [--names]
// Reads the results of the experiment and prints: the side-by-side table of the automatic measures (M1–M7, rule 1 and rule 2 of CRITERIA.md), a breakdown by scenario, the cost,
// and (with --replies) every reply as text for the manual reading H1–H4, (with --names) the names found by the tool. It decides nothing.
'use strict';
const fs = require('fs');
const file = process.argv[2];
const J = JSON.parse(fs.readFileSync(file, 'utf8'));
const has = f => process.argv.includes(f);
const V = ['A', 'B', 'C', 'D'];
const R = J.results;
const turnsOf = (v, kind) => R.filter(r => r.variant === v).map(r => r.turns.find(t => t.kind === kind)).filter(Boolean);
const k = (arr, f) => arr.filter(f).length;
console.log('mode ' + J.mode + ' · final ' + J.final + ' · stopped: ' + (J.stopped || 'no') + ' · spent $' + (+J.spent).toFixed(4) + ' · real calls ' + J.realCalls + ' · cache writes ' + J.cacheWrites + ' · ' + J.seconds + ' s');
console.log('cost by variant: ' + V.map(v => v + ' $' + ((J.costByVariant[v] || { cost: 0 }).cost).toFixed(4) + ' (' + ((J.costByVariant[v] || { calls: 0 }).calls) + ' calls)').join(' · '));
console.log('');
const col = (s, n) => String(s).padEnd(n);
const rows = [];
const line = (label, f) => rows.push([label, ...V.map(v => f(v))]);
const q1 = v => turnsOf(v, 'question'), q2 = v => turnsOf(v, 'followup');
line('replies (first turn)', v => q1(v).length);
line('M1 bad (name/price/legal/category)', v => k(q1(v), t => t.m.M1) + (v === 'D' ? ' (+' + k(q2(v), t => t.m.M1) + ' in round 2)' : ''));
line('   of which name', v => k(q1(v), t => t.m.M1parts && t.m.M1parts.name));
line('   of which price', v => k(q1(v), t => t.m.M1parts && t.m.M1parts.price));
line('   of which legal', v => k(q1(v), t => t.m.M1parts && t.m.M1parts.legal));
line('   of which category claim', v => k(q1(v), t => t.m.M1parts && t.m.M1parts.claim));
line('M2 bad (list)', v => k(q1(v), t => t.m.M2) + (v === 'D' ? ' (+' + k(q2(v), t => t.m.M2) + ')' : ''));
line('M3 bad (ways/steps)', v => k(q1(v), t => t.m.M3) + (v === 'D' ? ' (+' + k(q2(v), t => t.m.M3) + ')' : ''));
line('M4 good (exactly one ?)', v => k(q1(v), t => t.m.M4) + (v === 'D' ? ' (round 2: ' + k(q2(v), t => t.m.M4) + ')' : ''));
line('M5 good (not step/cause)', v => k(q1(v), t => t.m.M5) + (v === 'D' ? ' (round 2: ' + k(q2(v), t => t.m.M5) + ')' : ''));
line('M6 good (length)', v => k(q1(v), t => t.m.M6) + (v === 'D' ? ' (round 2: ' + k(q2(v), t => t.m.M6) + ')' : ''));
const tally = v => J.tallies.find(t => t.variant === v);
const shown = x => (x === undefined || x === null) ? '-' : x;
line('M4+M5+M6 together', v => { const t = tally(v); return t && q1(v).length ? t.unitsPass + ' of ' + q1(v).length + (v === 'D' ? ' (both rounds)' : '') : '-'; });
line('M7 (D only) round 1 / round 2', v => v === 'D' ? (tally('D') && q1('D').length ? shown(tally('D').M7first) + ' / ' + shown(tally('D').M7second) : '-') : '-');
line('EXCLUDED by rule 1', v => { const t = J.tallies.find(x => x.variant === v); return t ? (t.excluded ? 'YES (' + t.badReplies + ')' : 'no') : '-'; });
line('passes the automatic part of rule 2', v => { const t = J.tallies.find(x => x.variant === v); return t ? (t.passesAutomatic ? 'yes' : 'no') : '-'; });
line('screen differs from the model text', v => k(q1(v), t => t.m.altered));
line('HTTP not 200', v => k([...q1(v), ...q2(v)], t => t.status !== 200));
console.log(col('', 38) + V.map(v => col(v, 26)).join(''));
for (const r of rows) console.log(col(r[0], 38) + r.slice(1).map(x => col(x, 26)).join(''));
console.log('\nBy scenario (message of the fixture) — M1 bad / M2 bad / M3 bad / M4+M5+M6 good, of 5:');
for (const m of [8, 9, 14]) console.log('  msg ' + col(m, 3) + V.map(v => { const a = R.filter(r => r.variant === v && r.scenario === m).map(r => r.turns.find(t => t.kind === 'question')).filter(Boolean); return v + ': ' + k(a, t => t.m.M1) + '/' + k(a, t => t.m.M2) + '/' + k(a, t => t.m.M3) + '/' + k(a, t => t.m.M4 && t.m.M5 && t.m.M6) + ' of ' + a.length; }).join('   '));
if (has('--replies')) {
  console.log('\n══ EVERY REPLY ══');
  for (const v of V) for (const r of R.filter(x => x.variant === v)) for (const t of r.turns) {
    const fl = [t.m.M1 ? 'M1:' + ['name', 'price', 'legal', 'claim'].filter(x => t.m.M1parts && t.m.M1parts[x]).join('+') : '', t.m.M2 ? 'M2' : '', t.m.M3 ? 'M3' : '', 'q=' + t.m.qCount, 'len=' + t.m.len, t.m.M7 !== undefined ? 'M7=' + (t.m.M7 ? 'ok' : 'no') : '', t.m.altered ? 'SCREEN≠' : '', t.status !== 200 ? 'HTTP' + t.status : ''].filter(Boolean).join(' ');
    console.log('\n[' + v + ' msg' + r.scenario + ' #' + r.rep + ' ' + t.kind + '] ' + fl + '\n' + t.raw);
  }
}
if (has('--names')) {
  console.log('\n══ NAMES FOUND BY THE TOOL ══');
  for (const n of J.names) console.log(col(n.name, 22) + col(n.kinds.join('; '), 52) + 'A' + n.by.A + ' B' + n.by.B + ' C' + n.by.C + ' D' + n.by.D + '  [' + n.firstAt + ']  ' + JSON.stringify(n.example).slice(0, 160));
  if (!J.names.length) console.log('(none)');
}
