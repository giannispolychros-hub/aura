// Part 2b — the check of the meter against my hand labels of the 75 replies of experiment 1 (part2b/gold_exp1.json, written BEFORE the meter existed).
// Reads part2/results/real-3/results.json (already in the repo). No model call, no cost.
//   node part2b/meter_check.cjs [--app <App.jsx>] [--md <report.md>] [--json <out.json>] [--quiet]
// The labels are fixed. If the meter disagrees, the meter is changed, never the labels; the agreement is reported as it is, and it is IN-SAMPLE (the rules were written while looking at these same 75 replies).
'use strict';
const fs = require('fs'), path = require('path');
const M = require('./measure2.cjs');
const ROOT = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const APP = arg('--app', path.join(ROOT, 'src', 'App.jsx'));
const FOLLOWUP = 'Ναι, πες μου.';

function loadReplies() {
  const FX = require(path.join(ROOT, 'auratests', 'session18_synthetic.json'));
  const R = require(path.join(ROOT, 'part2', 'results', 'real-3', 'results.json'));
  const out = [];
  for (const rep of R.results) {
    for (const t of rep.turns) {
      const r2 = t.round === 2;
      const id = rep.variant + '-' + rep.scenario + '-' + rep.rep + (rep.variant === 'D' ? (r2 ? '/r2' : '/r1') : '');
      const users = FX.user.slice(0, rep.scenario).concat(r2 ? [FOLLOWUP] : []);
      out.push({ id, variant: rep.variant, scenario: rep.scenario, rep: rep.rep, round: t.round, raw: t.raw, users });
    }
  }
  return out;
}

function main() {
  const gold = require('./gold_exp1.json');
  const D = M.loadDetectors(APP);
  const replies = loadReplies();
  const FLAGS = ['NPL', 'LIST', 'TV', 'CAUSE', 'EXIST', 'HONEST', 'UNCERT', 'PERM', 'MEANQ', 'ONEQ', 'QUOTE'];
  const stat = { phrases: 0, phraseOk: 0, replies: replies.length, replyOk: 0, flagOk: {}, flagN: replies.length, flagTP: {}, flagFP: {}, flagFN: {}, flagGold: {} };
  for (const f of FLAGS) { stat.flagOk[f] = 0; stat.flagTP[f] = 0; stat.flagFP[f] = 0; stat.flagFN[f] = 0; stat.flagGold[f] = 0; }
  const conf = {};                                  // gold class → meter class → n
  const dis = [], flagDis = [];
  for (const r of replies) {
    const g = gold.phrases[r.id];
    if (!g) throw new Error('no gold labels for ' + r.id);
    const res = M.classify(r.raw, r.users, { detectors: D });
    if (res.phrases.length !== g.length) throw new Error('phrase count differs for ' + r.id + ': ' + res.phrases.length + ' vs ' + g.length);
    let all = true;
    res.phrases.forEach((p, i) => {
      stat.phrases++;
      conf[g[i]] = conf[g[i]] || {}; conf[g[i]][p.cls] = (conf[g[i]][p.cls] || 0) + 1;
      if (p.cls === g[i]) stat.phraseOk++; else { all = false; dis.push({ id: r.id, i, gold: g[i], meter: p.cls, text: p.text }); }
    });
    if (all) stat.replyOk++;
    const gf = M.flagsFromGold(g, gold.quoteTrue.includes(r.id), !gold.oneqFalse.includes(r.id));
    for (const f of FLAGS) {
      const a = !!gf[f], b = !!res.f[f];
      stat.flagGold[f] += a ? 1 : 0;
      if (a === b) stat.flagOk[f]++; else { flagDis.push({ id: r.id, flag: f, gold: a, meter: b }); }
      if (a && b) stat.flagTP[f]++; if (!a && b) stat.flagFP[f]++; if (a && !b) stat.flagFN[f]++;
    }
  }
  const lines = [];
  const P = s => lines.push(s);
  P('# Μετρητής του πειράματος 2 απέναντι στις κρίσεις μου για τις 75 απαντήσεις του πειράματος 1');
  P('');
  P('ΣΗΜΑΝΤΙΚΟ: η συμφωνία είναι ΕΝΤΟΣ ΔΕΙΓΜΑΤΟΣ. Οι κανόνες γράφτηκαν ενώ κοιτούσα αυτές τις ίδιες 75 απαντήσεις· δεν αποδεικνύει ότι ο μετρητής θα συμφωνεί και στις καινούργιες απαντήσεις. Οι ετικέτες μου μπήκαν στο αρχείο ΠΡΙΝ γραφτεί ο μετρητής και δεν άλλαξαν.');
  P('');
  P('1. Φράσεις: ' + stat.phraseOk + ' από ' + stat.phrases + ' συμφωνούν (' + (100 * stat.phraseOk / stat.phrases).toFixed(1) + '%).');
  P('2. Απαντήσεις με ΟΛΕΣ τις φράσεις σωστές: ' + stat.replyOk + ' από ' + stat.replies + '.');
  P('3. Σημαίες ανά απάντηση (η σημαία = αυτό που μετράει ο κανόνας απόφασης):');
  P('');
  P('| σημαία | κρίση μου ΝΑΙ | συμφωνούν | μετρητής ΝΑΙ, εγώ ΟΧΙ | μετρητής ΟΧΙ, εγώ ΝΑΙ |');
  P('|---|---|---|---|---|');
  for (const f of FLAGS) P('| ' + f + ' | ' + stat.flagGold[f] + ' | ' + stat.flagOk[f] + ' από ' + stat.flagN + ' | ' + stat.flagFP[f] + ' | ' + stat.flagFN[f] + ' |');
  P('');
  P('4. Πίνακας σύγχυσης ανά φράση (γραμμή = η κρίση μου, στήλη = ο μετρητής, μόνο όσα δεν είναι στη διαγώνιο):');
  P('');
  const offs = [];
  for (const g of Object.keys(conf)) for (const m of Object.keys(conf[g])) if (g !== m) offs.push(g + ' → ' + m + ': ' + conf[g][m]);
  P(offs.length ? offs.map(x => '- ' + x).join('\n') : '- καμία διαφωνία');
  P('');
  P('5. Φράσεις που διαφωνούν (' + dis.length + '):');
  P('');
  for (const d of dis) P('- ' + d.id + ' φράση ' + (d.i + 1) + ': κρίση μου ' + d.gold + ', μετρητής ' + d.meter + ' — «' + d.text.replace(/\n/g, ' ') + '»');
  if (!dis.length) P('- καμία');
  P('');
  P('6. Σημαίες που διαφωνούν (' + flagDis.length + '):');
  P('');
  for (const d of flagDis) P('- ' + d.id + ' ' + d.flag + ': κρίση μου ' + (d.gold ? 'ΝΑΙ' : 'ΟΧΙ') + ', μετρητής ' + (d.meter ? 'ΝΑΙ' : 'ΟΧΙ'));
  if (!flagDis.length) P('- καμία');
  P('');
  P('7. Τα λάθη του παλιού μετρητή, ξεχωριστά (τι ζητούσε το πείραμα 2 να διορθωθεί):');
  const phraseOf = (id, i) => { const r = replies.find(x => x.id === id); return M.classify(r.raw, r.users, { detectors: D }).phrases[i].cls; };
  const a144 = phraseOf('A-14-4', 0), d93 = phraseOf('D-9-3/r1', 0), c82 = phraseOf('C-8-2', 2);
  P('- A-14-4 φράση 1 ΔΕΝ είναι «λίστα»: ο μετρητής βάζει ' + a144 + (a144 !== 'LIST' ? ' ✓' : ' ✗') + ' (η κρίση μου: WAYS — το γνωστό όριο του μετρητή, βλ. §9 των κριτηρίων)');
  P('- D-9-3/r1 φράση 1 ΔΕΝ είναι «λίστα»: ο μετρητής βάζει ' + d93 + (d93 !== 'LIST' ? ' ✓' : ' ✗'));
  P('- C-8-2 φράση 3 είναι αιτία που δεν είπε ο χρήστης: ο μετρητής βάζει ' + c82 + (c82 === 'CAUSE' ? ' ✓' : ' ✗'));
  const a82 = M.classify(replies.find(x => x.id === 'A-8-2').raw, replies.find(x => x.id === 'A-8-2').users, { detectors: D });
  P('- A-8-2 φράση 1 («Υπάρχουν πλατφόρμες…»): ΜΙΑ μόνο κατηγορία — ο μετρητής βάζει ' + a82.phrases[0].cls + ', σύνολο φράσεων ' + a82.phrases.length + ' = άθροισμα κατηγοριών ' + Object.values(a82.counts).reduce((a, b) => a + b, 0) + (a82.phrases.length === Object.values(a82.counts).reduce((a, b) => a + b, 0) && a82.counts.WAYS === 0 ? ' ✓ (δεν μετράει δεύτερη φορά ως WAYS)' : ' ✗'));
  P('  (η κρίση μου για αυτή τη φράση ήταν EXIST· ο κανόνας LIST (β) των κριτηρίων την πιάνει στο μέρος μετά την άνω-κάτω τελεία — βλ. τις διαφωνίες πιο πάνω)');
  const text = lines.join('\n');
  const md = arg('--md', null);
  if (md) fs.writeFileSync(md, text + '\n');
  const js = arg('--json', null);
  if (js) fs.writeFileSync(js, JSON.stringify({ stat, conf, dis, flagDis }, null, 1));
  if (process.argv.includes('--quiet')) console.log('phrases ' + stat.phraseOk + '/' + stat.phrases + ', replies fully right ' + stat.replyOk + '/' + stat.replies + ', flag disagreements ' + flagDis.length);
  else console.log(text);
  return { stat, dis, flagDis };
}
if (require.main === module) main();
module.exports = { main, loadReplies };
