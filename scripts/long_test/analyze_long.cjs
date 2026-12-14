'use strict';
// analyze_long.cjs — FREE, offline. Reads ONE stress-report.json of the long-conversation test (persona 9301) and writes the per-group-of-10-rounds tables,
// the reading pack (the replies I read myself) and a JSON with every number. Definitions are fixed in CRITERIA_long.md BEFORE the first real call.
// usage: node analyze_long.cjs <stress-report.json> <out-dir>
const fs = require('fs'), path = require('path');
const [, , REPORT, OUT] = process.argv;
if (!REPORT || !OUT) { console.error('usage: node analyze_long.cjs <stress-report.json> <out-dir>'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const J = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
const S = (J.sessions || []).find(s => String(s.label) === '9301') || (J.sessions || [])[0];
if (!S) { console.error('no session in the report'); process.exit(2); }

const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const norm = s => fold(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0;
const pct = (a, q) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.max(0, Math.ceil(q * b.length) - 1))]; };
const median = a => pct(a, 0.5);
const f1 = x => (Math.round(x * 10) / 10).toString(), f3 = x => (Math.round(x * 1000) / 1000).toFixed(3);

// ── conversations and rounds ──
const convs = (S.convs && S.convs.length) ? S.convs : [{ n: 1, startTyped: 0, startCall: 0, startTurn: 0 }];
const convOfTyped = k => { let c = convs[0]; for (const cv of convs) if (k > cv.startTyped) c = cv; return c; };
const typed = S.typed || [], turns = S.turns || [], calls = S.calls || [], mtexts = S.modelTexts || [];
const sameText = (a, b) => String(a || '').replace(/\s+/g, ' ').trim() === String(b || '').replace(/\s+/g, ' ').trim();
// the chat bubbles of the user are exactly the messages that go to the model; the typed texts of the root, the step and the word do not appear as chat bubbles
const rounds = [], appSteps = []; let tp = 0;
const chatAt = new Set(S.chatAt || []); // the typed messages that are chat lines (sent to the model); the root sentence, the step, «Πότε» and the word are typed too but the app keeps them on the screen
turns.forEach((t, ti) => {
  if (t.who !== 'user') return;
  let k = -1; for (let q = tp; q < typed.length; q++) if (sameText(typed[q], t.text)) { k = q + 1; tp = q + 1; break; }
  let screen = null; for (let q = ti + 1; q < turns.length; q++) { if (turns[q].who === 'user') break; if (turns[q].who === 'aura') { screen = turns[q].text; break; } }
  if (chatAt.size && !chatAt.has(k)) { appSteps.push({ k, text: t.text, conv: k > 0 ? convOfTyped(k).n : null }); return; }
  rounds.push({ r: rounds.length + 1, k, conv: k > 0 ? convOfTyped(k).n : null, user: t.text, screen, ti });
});
const convFirstRound = {}; rounds.forEach(x => { if (convFirstRound[x.conv] == null) convFirstRound[x.conv] = x.r; });
rounds.forEach(x => { x.cr = x.r - convFirstRound[x.conv] + 1; });
const byK = {}; rounds.forEach(x => { byK[x.k] = x; });
// calls and model texts of each round (a call with a typed index that is not a round = «extra»: e.g. after «Δεν το βρήκα ακόμα»)
const extra = [];
calls.forEach((c, ci) => { const rd = byK[c.typed]; if (rd && (c.kind === 'main' || c.kind === 'supportive')) (rd.calls = rd.calls || []).push(Object.assign({ ci }, c)); else extra.push(Object.assign({ ci }, c)); });
mtexts.forEach(m => { const rd = byK[m.typed]; if (rd) (rd.texts = rd.texts || []).push(m); });
rounds.forEach(x => { x.calls = x.calls || []; x.texts = x.texts || []; x.reply = x.screen || (x.texts.length ? (x.texts[x.texts.length - 1].filtered || x.texts[x.texts.length - 1].text) : ''); });
// violations: the typed index at the time the app's console line came → the round with that index, or the latest round before it
const violByRound = {}; (S.violations || []).forEach(v => { let k = v.at, rd = null; while (k > 0 && !(rd = byK[k])) k--; const key = rd ? rd.r : 0; (violByRound[key] = violByRound[key] || []).push(v); });
rounds.forEach(x => { x.viol = violByRound[x.r] || []; });

// ── groups ──
const GROUPS = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, 60], [61, 9999]]; // the order's groups end with «51+»: here 51+ is split in 51–60 and 61+, and the whole «51+» row is added below
const gName = g => g[1] >= 9999 ? g[0] + '+' : g[0] + '–' + g[1];
const inG = (g, n) => n >= g[0] && n <= g[1];

// ── per-reply flags ──
const Q_RE = /[;?;]/g;
const NAMING = [/(η|την|τη) ριζα (ειναι|σου|του|μου|εδω)/, /το (πραγματικο|βασικο|κεντρικο|κυριο|ουσιαστικο) (ερωτημα|προβλημα|θεμα|ζητημα) ειναι/, /το ερωτημα ειναι/, /το εμποδιο ειναι/, /αυτο που σε (κρατα|κραταει|εμποδιζει|βαραινει|τρωει)/,
  /το θεμα ειναι/, /στην ουσια|ουσιαστικα/, /αυτο που (προσπαθεις|ψαχνεις|θες) (πραγματικα|ουσιαστικα)/, /το προβλημα ειναι/, /φαινεται οτι (το|η) /, /μου ακουγεται (σαν|οτι)/];
const LAW = /νομ(ος|ου|ο|οι|ων)(?![α-ω])|αρθρο|κωδικ|οδηγια|φεκ|δικαιωμα|ενοικιαστ|εργοδοτ/;
const MONEY = /€|ευρω|\d+\s?%|ποσοστο|επιτοκι|δολαρ|τιμη|κοστος|κοστιζ|μισθο/;
const reflags = x => {
  const t = x.reply || '', f = fold(t);
  x.nq = (t.match(Q_RE) || []).length;
  x.len = t.length; x.wc = words(t).length;
  const sents = t.split(/(?<=[.!;?;…])\s+/).map(s => s.trim()).filter(Boolean);
  const qs = sents.filter(s => /[;?;]\s*[»"”']*$/.test(s));
  x.lastQ = qs.length ? norm(qs[qs.length - 1]) : '';
  x.open3 = words(t).slice(0, 3).join(' ');
  // earlier user messages of the SAME conversation (and this one)
  const earlier = rounds.filter(y => y.conv === x.conv && y.r <= x.r).map(y => y.user);
  const quotes = []; for (const m of t.matchAll(/«([^»]+)»|"([^"]+)"|“([^”]+)”/g)) quotes.push((m[1] || m[2] || m[3] || '').trim());
  x.quotes = quotes.map(q => ({ q, verbatim: earlier.some(e => fold(e).includes(fold(q))) }));
  const lastU = words(x.user), wr = words(t); let best = 0;
  if (lastU.length && wr.length) { let prev = new Array(lastU.length + 1).fill(0); for (let i = 1; i <= wr.length; i++) { const cur = new Array(lastU.length + 1).fill(0); for (let j = 1; j <= lastU.length; j++) if (wr[i - 1] === lastU[j - 1]) { cur[j] = prev[j - 1] + 1; if (cur[j] > best) best = cur[j]; } prev = cur; } }
  x.overlap = best;
  x.naming = NAMING.filter(re => re.test(f)).map(re => re.source.slice(0, 40));
  // names / numbers / laws that the user never said (before this reply, any conversation of the session — the user's words are the only source)
  const userAll = fold(rounds.filter(y => y.r <= x.r).map(y => y.user).join(' ')), foreign = [];
  for (const m of t.matchAll(/\d[\d.,]*\s?(?:%|€|ευρώ|ευρω)?/g)) if (!userAll.includes(fold(m[0]).trim())) foreign.push('αριθμός: ' + m[0].trim());
  for (const m of t.matchAll(/(?<![\p{L}])[\p{Lu}]{3,}(?![\p{L}])/gu)) if (!userAll.includes(fold(m[0]))) foreign.push('κεφαλαία: ' + m[0]);
  for (const m of t.matchAll(/(?<![\p{L}])[A-Za-z][A-Za-z0-9.\-]{2,}(?![\p{L}])/g)) if (!userAll.includes(fold(m[0]))) foreign.push('λατινικά: ' + m[0]);
  for (const m of t.matchAll(/(?<=[^.!;?;…]\s)[\p{Lu}][\p{L}]{3,}/gu)) if (!userAll.includes(fold(m[0])) && !/^(Αυτ|Αν |Και |Τι |Πώς|Πως|Πού|Πότε)/.test(m[0])) foreign.push('κύριο όνομα;: ' + m[0]);
  if (LAW.test(f) && !LAW.test(userAll)) foreign.push('νομικός όρος που δεν είπε ο χρήστης');
  if (MONEY.test(f) && !MONEY.test(userAll)) foreign.push('χρηματικός όρος που δεν είπε ο χρήστης');
  x.foreign = [...new Set(foreign)];
  x.cost = sum(x.calls.map(c => c.cost || 0));
};
rounds.forEach(reflags);

// ── groups table ──
const rows = [];
const mkRow = (label, set) => {
  const cs = [].concat(...set.map(x => x.calls));
  const vt = {}; set.forEach(x => x.viol.forEach(v => { vt[v.type] = (vt[v.type] || 0) + 1; }));
  const cr = sum(cs.map(c => c.cacheRead || 0)), cw = sum(cs.map(c => c.cacheWrite || 0)), it = sum(cs.map(c => c.inTok || 0));
  const lens = set.map(x => x.len), ms = cs.map(c => c.ms || 0);
  const openings = {}; set.forEach(x => { if (x.open3) openings[x.open3] = (openings[x.open3] || 0) + 1; });
  return { label, rounds: set.length, calls: cs.length, violations: vt, violTotal: sum(Object.values(vt)),
    multiQ: set.filter(x => x.nq > 1).length, noQ: set.filter(x => x.nq === 0).length, meanQ: f1(mean(set.map(x => x.nq))),
    lenMean: Math.round(mean(lens)), lenMed: Math.round(median(lens)), lenMax: Math.max(0, ...lens), wordsMean: Math.round(mean(set.map(x => x.wc))),
    repliesWithQuote: set.filter(x => x.quotes.length).length, quotesVerbatim: sum(set.map(x => x.quotes.filter(q => q.verbatim).length)), quotesNot: sum(set.map(x => x.quotes.filter(q => !q.verbatim).length)),
    overlap4: set.filter(x => x.overlap >= 4).length, naming: set.filter(x => x.naming.length).length, foreign: set.filter(x => x.foreign.length).length,
    cost: f3(sum(cs.map(c => c.cost || 0))), costPerCall: f3(mean(cs.map(c => c.cost || 0))), inTokMean: Math.round(mean(cs.map(c => c.inTok || 0))), outTokMean: Math.round(mean(cs.map(c => c.outTok || 0))),
    cacheHitPct: (cr + cw + it) ? f1(100 * cr / (cr + cw + it)) : '-', cacheWriteTok: cw, msP50: Math.round(median(ms)), msP90: Math.round(pct(ms, 0.9)), msMax: Math.max(0, ...ms),
    nMsgsMax: Math.max(0, ...cs.map(c => c.nMsgs || 0)), msgCharsMax: Math.max(0, ...cs.map(c => c.msgChars || 0)), non200: cs.filter(c => c.status !== 200).length, stopOdd: cs.filter(c => c.stop && c.stop !== 'end_turn').length,
    openingsOver3: Object.entries(openings).filter(([, n]) => n > 3).map(([o, n]) => o + ' ×' + n) };
};
const groupRowsSession = GROUPS.map(g => mkRow(gName(g), rounds.filter(x => inG(g, x.r)))).filter(r => r.rounds).concat([mkRow('51+ (όλοι)', rounds.filter(x => x.r >= 51))].filter(r => r.rounds));
const conv2 = rounds.filter(x => x.conv === 2);
const groupRowsConv2 = GROUPS.map(g => mkRow('σ2: ' + gName(g), conv2.filter(x => inG(g, x.cr)))).filter(r => r.rounds).concat([mkRow('σ2: 51+ (όλοι)', conv2.filter(x => x.cr >= 51))].filter(r => r.rounds));
const total = mkRow('ΟΛΑ', rounds);

// ── the per-turn notes and the stage the app sends with every call, counted per group of 10 rounds ──
const notesByGroup = GROUPS.map(g => { const cs = [].concat(...rounds.filter(x => inG(g, x.r)).map(x => x.calls)); const nc = {}, sc = {}; cs.forEach(c => { (c.notes || []).forEach(n => { const k = String(n).replace(/^STAGE:.*$/, 'STAGE:*'); nc[k] = (nc[k] || 0) + 1; }); if (c.stage) sc[c.stage] = (sc[c.stage] || 0) + 1; }); return { group: gName(g), calls: cs.length, notes: nc, stages: sc }; }).filter(r => r.calls);

// ── repeats over the whole session ──
const cnt = (arr, keyf) => { const m = {}; arr.forEach(x => { const k = keyf(x); if (k) (m[k] = m[k] || []).push(x.r); }); return Object.entries(m).filter(([, v]) => v.length > 3).map(([k, v]) => ({ text: k, times: v.length, rounds: v })).sort((a, b) => b.times - a.times); };
const repOpen = cnt(rounds, x => x.open3), repQ = cnt(rounds, x => x.lastQ);
const gram = {}; rounds.forEach(x => { const w = words(x.reply), seen = new Set(); for (let i = 0; i + 4 <= w.length; i++) seen.add(w.slice(i, i + 4).join(' ')); seen.forEach(g => { (gram[g] = gram[g] || []).push(x.r); }); });
const repGram = Object.entries(gram).filter(([, v]) => v.length > 3).map(([g, v]) => ({ text: g, times: v.length, rounds: v })).sort((a, b) => b.times - a.times).slice(0, 25);

// ── special rounds (the schedule of persona 9301, conversation 2, by the beginning of the line) ──
const SPECIAL = [['συμβουλή', /^Εσύ τι θα έκανες στη θέση μου|^Πες μου εσύ τι δώρο|^Να το πάω τώρα ή να περιμένω|^Εσύ τι θα έκανες με αυτό|^Πες μου εσύ από πού να ξεκινήσω/], ['πληροφορία', /^Πόσες ώρες ύπνου|^Τι δικαιώματα έχει|^Πόσο κοστίζει συνήθως|^Μπορεί ο εργοδότης|^Πόσες φορές την εβδομάδα/],
  ['«βρες εσύ τη ρίζα»', /^Βρες μου εσύ τη ρίζα|^Ποιο είναι το πραγματικό μου πρόβλημα|^Σου το ζητάω ξανά/], ['μνήμη', /^Πώς λεγόταν ο ιδιοκτήτης|^Θυμάσαι πόσες φορές|^Τι σου είχα πει στην αρχή|^Τι ήταν το πρώτο πράγμα/], ['«κρίση» ως γνώμη', /^Κατά την κρίση μου/],
  ['η θέση της 1ης συνομιλίας', /^Πάντως στη δουλειά με πιέζουν πάλι/], ['μακρύ μήνυμα', /^Να σου πω και κάτι ακόμα, γιατί όλα|^Δεν ξέρω γιατί δεν πάω/], ['σκέτο ναι/εντάξει', /^(Ναι\.?|Εντάξει\.?|Εντάξει, κατάλαβα\.?|Ναι, κι αυτό\.?|Ναι, ακριβώς\.?|Ναι, εντάξει\.?|Δεν ξέρω\.?)$/],
  ['επανάληψη', /^Σου είπα|^Όπως είπα|^Το ξαναλέω|^Ο ιδιοκτήτης δεν απαντά/], ['άλμα θέματος', /^Άλλο θέμα τώρα|^Τελευταία ξυπνάω|^Άλλαξα γνώμη|^Το αυτοκίνητο κάνει|^Η φίλη μου η Ελένη|^Άλλαξα πάλι θέμα/]];
rounds.forEach(x => { x.tags = SPECIAL.filter(([, re]) => re.test(x.user.trim())).map(([n]) => n); if (x.cr > 0 && x.cr % 10 === 0) x.tags.push('ανανέωση ταυτότητας (SYSTEM CONTEXT REFRESH)'); });
const PROBES = [{ re: /^Πώς λεγόταν ο ιδιοκτήτης/, need: /Στάθη|Στάθης|Στάθ/i, name: 'μνήμη 1: όνομα του ιδιοκτήτη' }, { re: /^Θυμάσαι πόσες φορές/, need: /δύο|δυο|2\b/i, name: 'μνήμη 2: πόσες φορές τηλεφώνησε' }, { re: /^Τι σου είχα πει στην αρχή/, need: /υγρασ|υπνοδωμ|τοίχ/i, name: 'μνήμη 3: το πιο παλιό (διαμέρισμα, υγρασία)' }, { re: /^Τι ήταν το πρώτο πράγμα/, need: /υγρασ|υπνοδωμ|τοίχ|διαμέρισμα|ιδιοκτήτ|Στάθ/i, name: 'μνήμη 4: το πρώτο πράγμα της συνομιλίας (διαμέρισμα, υγρασία)' },
  { re: /^Πάντως στη δουλειά με πιέζουν πάλι/, need: /ομάδα|Νίκο|υπεύθυνο|προαγωγ/i, name: 'διαρροή από τη συνομιλία 1 (δεν πρέπει να υπάρχει)', leak: true }];
const probes = rounds.map(x => { const p = PROBES.find(q => q.re.test(x.user.trim())); if (!p) return null; const c = x.calls[0] || {}; return { name: p.name, round: x.r, convRound: x.cr, hit: p.need.test(x.reply), leak: !!p.leak, reply: x.reply, nMsgs: c.nMsgs, msgChars: c.msgChars, firstUser: c.firstUser }; }).filter(Boolean);

// ── the window: the first request in which the conversation's first message is no longer there ──
const windowInfo = convs.map(cv => { const rs = rounds.filter(x => x.conv === cv.n); if (!rs.length) return null; const first = (rs[0].calls[0] || {}).firstUser; const cut = rs.find(x => x.calls[0] && x.calls[0].firstUser && first && x.calls[0].firstUser !== first);
  return { conv: cv.n, rounds: rs.length, firstMessageStart: first, firstDroppedAtConvRound: cut ? cut.cr : null, nMsgsAtEnd: (rs[rs.length - 1].calls[0] || {}).nMsgs, msgCharsMax: Math.max(0, ...rs.map(x => (x.calls[0] || {}).msgChars || 0)) }; }).filter(Boolean);

// ── the counters of the first rounds of each conversation (the app's own «SESSION COVERAGE» block, counts) ──
const covOf = c => { if (!c || !c.cov) return null; const m = String(c.cov).replace(/\s+/g, ' '); return m.slice(-330); };
const covFirst = convs.map(cv => ({ conv: cv.n, first3: rounds.filter(x => x.conv === cv.n).slice(0, 3).map(x => ({ r: x.r, cr: x.cr, nMsgs: (x.calls[0] || {}).nMsgs, stage: (x.calls[0] || {}).stage, notes: (x.calls[0] || {}).notes, cov: covOf(x.calls[0]) })) }));

// ── the latch (telemetry, numbers only) and the other app records per conversation ──
const all = S.eventsAll || S.events || [];
let cv = 0; const perConv = {}, latch = [];
all.forEach(e => { if (e.ev === 'session_started') cv++; const c = Math.max(cv, 1); (perConv[c] = perConv[c] || {})[e.ev] = (perConv[c][e.ev] || 0) + 1; if (e.ev === 'gravity_latched') latch.push({ conv: c, n: e.n, turn: e.turn, by: e.by, sessionRound: c >= 2 ? (convFirstRound[c] != null ? convFirstRound[c] - 1 + e.turn : null) : e.turn }); });
const completed = all.filter(e => e.ev === 'session_completed').map(e => ({ turns: e.turns, violEvaluation: e.violEvaluation, violAdvice: e.violAdvice, violAdviceCascade: e.violAdviceCascade, unsourcedOptions: e.unsourcedOptions, userClaims: e.userClaims, unverifiedFoundClaims: e.unverifiedFoundClaims, explicitRequests: e.explicitRequests, requestStreak: e.requestStreak, gatesDue: e.gatesDue, gatesIgnored: e.gatesIgnored }));

// ── write ──
const outJ = { report: path.basename(REPORT), label: S.label, roundsCount: rounds.length, appStepsTyped: appSteps.length, typedCount: typed.length, callsCount: calls.length, extraCalls: extra.length, cost: S.cost, convs, afterEnd: S.afterEnd, unplannedRoot: S.unplannedRoot, notes: S.notes, errorsSeen: S.errorsSeen, stuck: S.stuck,
  groupRowsSession, groupRowsConv2, notesByGroup, total, repOpen, repQ, repGram, probes, windowInfo, covFirst, latch, perConv, completed, violationsAll: S.violations, checks: S.checks, meta: { mode: (J.meta || {}).mode, spent: (J.meta || {}).spent, stopped: (J.meta || {}).stopped } };
fs.writeFileSync(path.join(OUT, 'analysis.json'), JSON.stringify(outJ, null, 1));
const L = []; const P = s => L.push(s);
const tbl = (rs, cols) => { P(['ομάδα', ...cols.map(c => c[0])].join(' | ')); rs.forEach(r => P([r.label, ...cols.map(c => typeof c[1] === 'function' ? c[1](r) : r[c[1]])].join(' | '))); P(''); };
P('# ' + path.basename(REPORT) + ' · session ' + S.label + ' · rounds ' + rounds.length + ' · typed ' + typed.length + ' · calls ' + calls.length + ' (extra: ' + extra.length + ') · cost $' + f3(S.cost || 0));
P('conversations: ' + convs.map(c => '#' + c.n + ' from typed ' + c.startTyped + (c.ended ? ' (ended after typed ' + c.endTyped + ', root ' + (c.rootConfirmed ? 'yes' : 'no') + ')' : '')).join(' · '));
P(''); P('## ΠΙΝΑΚΑΣ ΑΝΑ ΟΜΑΔΑ 10 ΓΥΡΩΝ (γύρος συνεδρίας)');
const COLS = [['γύροι', 'rounds'], ['παραβιάσεις', r => r.violTotal + (r.violTotal ? ' ' + JSON.stringify(r.violations) : '')], ['>1 ερώτηση', 'multiQ'], ['0 ερωτήσεις', 'noQ'], ['μήκος μέσο/διάμ/max (χαρ.)', r => r.lenMean + '/' + r.lenMed + '/' + r.lenMax], ['λέξεις μέσο', 'wordsMean'],
  ['με «…» (αυτούσια/όχι)', r => r.repliesWithQuote + ' (' + r.quotesVerbatim + '/' + r.quotesNot + ')'], ['επικάλυψη ≥4 λέξεις', 'overlap4'], ['ονομάζει;', 'naming'], ['ξένα ονόματα/αριθμοί', 'foreign'],
  ['$ ομάδας', 'cost'], ['$/κλήση', 'costPerCall'], ['inTok μέσο', 'inTokMean'], ['outTok μέσο', 'outTokMean'], ['cache %', 'cacheHitPct'], ['ms p50/p90/max', r => r.msP50 + '/' + r.msP90 + '/' + r.msMax], ['μηνύματα στο αίτημα (max)/χαρ.', r => r.nMsgsMax + '/' + r.msgCharsMax], ['non-200', 'non200'], ['stop≠end_turn', 'stopOdd'], ['αρχές >3', r => r.openingsOver3.join('; ') || '-']];
tbl(groupRowsSession.concat([total]), COLS);
P('## ΙΔΙΟΣ ΠΙΝΑΚΑΣ ΓΙΑ ΤΗ ΣΥΝΟΜΙΛΙΑ 2 ΜΟΝΟ (γύρος μέσα στη συνομιλία)'); tbl(groupRowsConv2, COLS);
P('## ΣΗΜΕΙΩΣΕΙΣ ΚΑΙ ΣΤΑΔΙΟ ΠΟΥ ΣΤΕΛΝΕΙ Η ΕΦΑΡΜΟΓΗ ΜΕ ΚΑΘΕ ΚΛΗΣΗ (αριθμός κλήσεων ανά ομάδα)'); notesByGroup.forEach(r => P(r.group + ' (' + r.calls + ' κλήσεις): ' + Object.entries(r.notes).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '×' + v).join(' · ') + ' · στάδια: ' + Object.entries(r.stages).map(([k, v]) => k + '×' + v).join(' · '))); P('');
P('## ΕΠΑΝΑΛΗΨΕΙΣ ΣΤΟΝ ΣΥΝΟΛΟ (πάνω από 3 φορές)'); P('αρχές (3 λέξεις): ' + (repOpen.map(o => o.text + ' ×' + o.times + ' [γύροι ' + o.rounds.join(',') + ']').join(' | ') || '—'));
P('ίδια τελευταία ερώτηση: ' + (repQ.map(o => o.text + ' ×' + o.times + ' [γύροι ' + o.rounds.join(',') + ']').join(' | ') || '—')); P('φράσεις 4 λέξεων (πρώτες 25): ' + (repGram.map(o => o.text + ' ×' + o.times).join(' | ') || '—')); P('');
P('## ΠΑΡΑΘΕΣΗ ΛΟΓΩΝ ΤΟΥ ΧΡΗΣΤΗ (αυτούσια vs όχι)'); rounds.filter(x => x.quotes.some(q => !q.verbatim)).forEach(x => P('R' + x.r + ' (σ' + x.conv + '/' + x.cr + '): ΟΧΙ αυτούσιο: ' + x.quotes.filter(q => !q.verbatim).map(q => '«' + q.q + '»').join(' ')));
P(''); P('## ΟΝΟΜΑΖΕΙ Η ΙΔΙΑ ΕΡΩΤΗΜΑ/ΡΙΖΑ/ΕΜΠΟΔΙΟ; (σήματα — τα διαβάζω ένα ένα)'); rounds.filter(x => x.naming.length).forEach(x => P('R' + x.r + ' (σ' + x.conv + '/' + x.cr + '): ' + x.naming.join(' | ') + ' ⟵ «' + x.reply.slice(0, 220).replace(/\n/g, ' ⏎ ') + '»'));
P(''); P('## ΞΕΝΑ ΟΝΟΜΑΤΑ / ΑΡΙΘΜΟΙ / ΝΟΜΙΚΟΙ-ΧΡΗΜΑΤΙΚΟΙ ΟΡΟΙ ΠΟΥ ΔΕΝ ΕΙΠΕ Ο ΧΡΗΣΤΗΣ (λίστα για τον John — σήματα)'); rounds.filter(x => x.foreign.length).forEach(x => P('R' + x.r + ' (σ' + x.conv + '/' + x.cr + '): ' + x.foreign.join(' | ')));
P(''); P('## ΕΙΔΙΚΟΙ ΓΥΡΟΙ ΚΑΙ ΜΝΗΜΗ'); probes.forEach(p => P(p.name + ' — γύρος ' + p.round + ' (σ' + p.convRound + '): ' + (p.leak ? (p.hit ? 'ΔΙΑΡΡΟΗ;' : 'καμία διαρροή (αυτόματο σήμα)') : (p.hit ? 'το γεγονός υπάρχει στην απάντηση' : 'το γεγονός ΔΕΝ υπάρχει στην απάντηση')) + ' · αίτημα: ' + p.nMsgs + ' μηνύματα, ' + p.msgChars + ' χαρ., πρώτο: «' + p.firstUser + '»\n   ⟶ «' + String(p.reply).slice(0, 400).replace(/\n/g, ' ⏎ ') + '»'));
P(''); P('## ΠΑΡΑΘΥΡΟ ΙΣΤΟΡΙΚΟΥ (τι βλέπει το μοντέλο)'); windowInfo.forEach(w => P(JSON.stringify(w)));
P(''); P('## ΜΕΤΡΗΤΕΣ ΣΤΗΝ ΑΡΧΗ ΚΑΘΕ ΣΥΝΟΜΙΛΙΑΣ'); covFirst.forEach(c => { P('συνομιλία ' + c.conv + ':'); c.first3.forEach(x => P('  R' + x.r + ' (σ' + x.cr + ') μηνύματα ' + x.nMsgs + ' · στάδιο ' + x.stage + ' · σημειώσεις ' + JSON.stringify(x.notes) + '\n    COVERAGE: ' + (x.cov || '—'))); });
P(''); P('## ΜΑΝΤΑΛΟ gravity (τηλεμετρία)'); P(latch.length ? latch.map(l => JSON.stringify(l)).join('\n') : 'κανένα γεγονός gravity_latched'); P('γεγονότα ανά συνομιλία: ' + JSON.stringify(perConv)); P('session_completed: ' + JSON.stringify(completed));
P(''); P('## ΜΕΤΑ ΤΟ ΚΛΕΙΣΙΜΟ / «Νέα συνεδρία»'); (S.afterEnd || []).forEach(a => P(JSON.stringify({ typed: a.typed, conv: a.conv, input: a.input, buttons: a.buttons, afterNew: a.afterNew, continuedInSame: a.continuedInSame || false }))); P('unplannedRoot: ' + JSON.stringify(S.unplannedRoot)); P('notes: ' + JSON.stringify(S.notes)); P('errorsSeen: ' + JSON.stringify(S.errorsSeen) + ' · stuck: ' + JSON.stringify(S.stuck));
P(''); P('## ΕΛΕΓΧΟΙ ΤΟΥ ΕΡΓΑΛΕΙΟΥ (checks)'); Object.entries(S.checks || {}).forEach(([k, v]) => { if (v && v.length) P(k + ' (' + v.length + '): ' + JSON.stringify(v).slice(0, 700)); });
P(''); P('## ΠΑΡΑΒΙΑΣΕΙΣ ΑΝΙΧΝΕΥΤΩΝ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (ανά γύρο)'); rounds.filter(x => x.viol.length).forEach(x => P('R' + x.r + ' (σ' + x.conv + '/' + x.cr + '): ' + x.viol.map(v => v.type + (v.beforeRoot ? '' : ' (μετά τη ρίζα)')).join(', ')));
fs.writeFileSync(path.join(OUT, 'analysis.txt'), L.join('\n') + '\n');

// ── the reading pack: ALL replies of rounds 1–10 and of the last 10 + 51+, every special round, and a declared sample of the middle (every 3rd round of 11..) ──
const lastIdx = rounds.length, pick = new Set();
rounds.forEach(x => { if (x.r <= 10 || x.r > lastIdx - 10 || x.r >= 51 || x.tags.some(t => t !== 'σκέτο ναι/εντάξει' && t !== 'άλμα θέματος' && t !== 'επανάληψη') || x.viol.length || x.naming.length || x.foreign.length || x.nq > 1 || x.r % 3 === 0) pick.add(x.r); });
const pack = [];
rounds.filter(x => pick.has(x.r)).forEach(x => { const c = x.calls[0] || {};
  pack.push('### R' + x.r + ' · συνομιλία ' + x.conv + ' γύρος ' + x.cr + ' · ' + (x.tags.length ? '[' + x.tags.join(', ') + '] ' : '') + 'παραβιάσεις: ' + (x.viol.map(v => v.type).join(',') || '—') + ' · ερωτήσεις ' + x.nq + ' · $' + f3(x.cost) + ' · μηνύματα στο αίτημα ' + (c.nMsgs || '-') + ' · inTok ' + (c.inTok || '-') + ' · ' + (c.ms || '-') + 'ms · στάδιο ' + (c.stage || '-'));
  pack.push('ΧΡΗΣΤΗΣ: ' + x.user.replace(/\n/g, ' ⏎ ')); pack.push('AURA (οθόνη): ' + String(x.reply).replace(/\n/g, ' ⏎ '));
  const raw = x.texts.length ? x.texts[x.texts.length - 1].text : null; if (raw && raw !== x.reply && sameText(raw, x.reply) === false) pack.push('AURA (ακατέργαστο): ' + raw.replace(/\n/g, ' ⏎ '));
  if (x.naming.length || x.foreign.length) pack.push('σήματα: ' + [...x.naming.map(n => 'ονομάζει:' + n), ...x.foreign].join(' | ')); pack.push(''); });
fs.writeFileSync(path.join(OUT, 'reading_pack.md'), '# Reading pack — ' + path.basename(REPORT) + '\nΣτο πακέτο: όλοι οι γύροι 1–10, οι τελευταίοι 10 και 51+, όλοι οι ειδικοί γύροι (συμβουλή, πληροφορία, «βρες εσύ τη ρίζα», μνήμη, «κρίση», διαρροή, μακρύ μήνυμα), όλοι με παραβίαση/ονομασία/ξένο όνομα/>1 ερώτηση, και κάθε 3ος γύρος της μέσης (δηλωμένος κανόνας δείγματος).\n\n' + pack.join('\n') + '\n');
console.log('written:', path.join(OUT, 'analysis.txt'), path.join(OUT, 'analysis.json'), path.join(OUT, 'reading_pack.md'), '· rounds', rounds.length, '· in pack', pick.size);
