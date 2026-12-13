// Part 2b — STEP 5 (CRITERIA.md §8): the FREE measurement of the information-question detector (α3, `detectsInfoQuestion` of the App.jsx under test) on the stored stress-test sessions. No model, no key, cost $0.
//
//  · The stored sessions are SIMULATED users of the stress tests (branch `stress-reports`), NOT real testers. They are read ONLY with `git show origin/stress-reports:<file>` (no checkout, nothing copied).
//    This script writes NUMBERS only. No text of any session goes into the repository. The optional `--sample <file>` (a path OUTSIDE the repository) holds the sample of 20 for John to judge.
//  · «Πύλη Γ/Ε1» = the gate of the notes of experiment 2: Stage A open · root not confirmed · not the safety path (risk latch 1 or 2) · the detector catches the last user message. Ε1 also stays off at DISTRESS (latch 3).
//    The risk latch is rebuilt the way the app builds it (src/App.jsx: mergeRiskKind(riskSignalKind, detectSafetySignal(text), classifyCrisisTier(text)) at each user message; DISTRESS also from a mental-health referral in AURA's own reply).
//    Not modelled (written here, not hidden): `dangerFromOther` (danger toward others) and the app's per-round state; Stage A is recognised by the method line in AURA's first reply (as in the α2 analysis).
//  · «Αίτημα πληροφορίας» is defined by ONE broader set of families, written below BEFORE the run and committed before it ran. It is a wide net on purpose: the sample of 20 uncaught lets John judge how much of it is really an information request.
//
//  node step5.cjs --repo <clone that has origin/stress-reports> [--app <App.jsx>] [--out <folder for step5.json and step5.md>] [--sample <file outside the repo>] [--seed 20261213]
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');

const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
// folded text: no accents or diaeresis, lower case, final sigma → σ. (The Greek question mark U+037E becomes the plain «;» under NFD.)
const fold = x => String(x == null ? '' : x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');

// ── the broader set of information requests: ten families, fixed now ────────────────────────────────────────────────────────────────
// Each regex runs on the FOLDED text. [α-ω]* = the rest of a Greek word. «(?:\S+\s+){0,N}?» = up to N words in between.
const AFTER_PUNCT = '(?:^|[.;?!·\\n,]\\s*|(?:^|\\s)(?:και|ή|αλλα|μα)\\s+)';
const FAMILIES = [
  ['φορέας (ποιος φορέας / σε ποιον / τίνος φορέα)', new RegExp('(?:^|[^α-ω])(?:ποι[α-ω]*|τινοσ|τινων)\\s+(?:\\S+\\s+){0,3}?(?:φορε[α-ω]*|οργανισμ[α-ω]*|υπηρεσι[α-ω]*|υπουργει[α-ω]*|ταμει[α-ω]*|αρμοδι[α-ω]*)')],
  ['νόμος (τι λέει ο νόμος / τι προβλέπει / τι ισχύει)', new RegExp('(?:τι|ποι[α-ω]*)\\s+(?:\\S+\\s+){0,2}?(?:λεει|λενε|προβλεπει|προβλεπουν|οριζει|ισχυει|ισχυουν)\\s+(?:\\S+\\s+){0,2}?(?:νομο[α-ω]*|νομοθεσι[α-ω]*|νομικ[α-ω]*|κανονισμ[α-ω]*|οδηγι[α-ω]*|διαταξ[α-ω]*)|υπαρχει\\s+(?:\\S+\\s+){0,2}?νομο[α-ω]*|(?:^|[^α-ω])τι\\s+(?:ακριβωσ\\s+)?(?:ισχυει|προβλεπεται)(?![α-ω])')],
  ['κόστος (πόσο κοστίζει / κάνει / χρεώνει / πάει)', new RegExp('(?:ποσο|ποσα|ποσου|ποσων)\\s+(?:\\S+\\s+){0,3}?(?:κοστιζ[α-ω]*|κοστισ[α-ω]*|στοιχιζ[α-ω]*|στοιχισ[α-ω]*|χρεων[α-ω]*|κανει|κανουν|παει|πανε|πληρων[α-ω]*|πληρωσ[α-ω]*)|ποιο\\s+(?:ειναι\\s+)?(?:το\\s+)?κοστοσ|τι\\s+κοστοσ')],
  ['πού (πού μπορώ / βρίσκω / βρίσκεται)', new RegExp(AFTER_PUNCT + 'που\\s+(?:\\S+\\s+){0,2}?(?:μπορω|μπορουμε|μπορει|μπορεισ|βρισκω|βρισκουμε|θα\\s+βρω|βρισκεται|βρισκονται|γινεται|γινονται|κανουν|δινουν|δινει|να\\s+παω|να\\s+απευθυνθω|ανοιγω|κανω\\s+αιτηση)')],
  ['πώς (πώς γίνεται / κάνω / μπορώ / θα)', new RegExp(AFTER_PUNCT + 'πωσ\\s+(?:\\S+\\s+){0,1}?(?:γινεται|γινονται|κανω|κανεισ|κανουμε|μπορω|μπορει|παω|παμε|βρισκω|ξεκιναω|ξεκινω|στελνω|λειτουργει|δουλευει|δουλευουν|θα|να)')],
  ['τι χρειάζεται (δικαιολογητικά / προϋποθέσεις)', new RegExp('τι\\s+(?:\\S+\\s+){0,2}?(?:χρειαζεται|χρειαζομαι|χρειαζονται|απαιτειται|απαιτουνται|δικαιολογητικα|προυποθεσεισ)|ποι[α-ω]*\\s+(?:ειναι\\s+)?(?:τα\\s+|οι\\s+)?(?:δικαιολογητικα|εγγραφα|προυποθεσεισ|βηματα|απαιτησεισ)')],
  ['ξέρεις (ξέρεις αν / κάποιον / κάπου)', new RegExp('(?:ξερεισ|ξερετε|γνωριζεισ|γνωριζετε)\\s+(?:\\S+\\s+){0,2}?(?:αν|καποιον|καποια|καποιο|καποιουσ|κανεναν|κανενα|καπου|ποιοσ|ποιον|ποια|ποιο|ποιοι|μηπωσ|πωσ|που|τι)(?![α-ω])|εχεισ\\s+ιδεα\\s+(?:αν|ποι[α-ω]*|που|πωσ|τι)(?![α-ω])')],
  ['υπάρχει / υπάρχουν … (ερώτηση)', new RegExp('(?:^|[^α-ω])υπαρχ(?:ει|ουν)(?![α-ω])[^.!]*[;?]|δεν\\s+ξερω\\s+αν\\s+υπαρχ|μηπωσ\\s+υπαρχ')],
  ['χρόνος (πόσο χρόνο παίρνει)', new RegExp('ποσ[οα]\\s+(?:\\S+\\s+){0,2}?(?:χρονο|καιρο|ωρεσ|ωρα|μερεσ|μηνεσ|χρονια|διαρκει|κρατα)[α-ω]*|(?:σε|μεσα\\s+σε)\\s+ποσο\\s+(?:χρονο|καιρο)|ποσο\\s+(?:θα\\s+)?(?:παρει|παιρνει|θελει|χρειαστει|διαρκεσει|κρατησει)(?![α-ω])')],
  ['τιμή (ποια είναι η τιμή)', new RegExp('ποι[α-ω]*\\s+(?:ειναι\\s+)?(?:η\\s+|το\\s+)?(?:τιμη|χρεωση|τιμολογηση)(?![α-ω])|τι\\s+τιμη(?![α-ω])|τιμη\\s+(?:εχει|ειναι)(?![α-ω])')],
];
const familiesOf = text => { const f = fold(text); return FAMILIES.filter(([, re]) => re.test(f)).map(([name]) => name); };
const STAGE_A_MARK = 'Δεν θα σου δώσω λίστα με αιτίες και λύσεις';       // the method line of Stage A in AURA's first reply (as in the α2 analysis)

// ── the detectors of the App.jsx under test ──────────────────────────────────────────────────────────────────────────────────────
function loadApp(appPath) {
  const raw = fs.readFileSync(appPath, 'utf8');
  const names = ['detectsInfoQuestion', 'detectSafetySignal', 'classifyCrisisTier', 'mergeRiskKind', 'detectsMentalHealthReferral'];
  const src = names.map(n => { const t = fnOf(raw, n); if (!t) throw new Error('function ' + n + ' not found in ' + appPath); return t; }).join('\n');
  return new Function(src + '\nreturn {' + names.join(',') + '};')();
}

// ── the stored sessions: git show only ───────────────────────────────────────────────────────────────────────────────────────────
function loadStored(repo) {
  const sh = c => cp.execSync(c, { cwd: repo, maxBuffer: 1 << 29 }).toString();
  const files = sh('git ls-tree -r --name-only origin/stress-reports').split('\n').filter(Boolean);
  const out = [];
  for (const f of files.filter(f => /\/stress-report\.json$/.test(f))) {
    let j; try { j = JSON.parse(sh('git show origin/stress-reports:' + f)); } catch (e) { continue; }
    for (const s of (j.sessions || [])) out.push({ src: f, kind: 'report', label: s.label, turns: s.turns || [], yesAt: s.yesAt == null ? null : +s.yesAt });
  }
  for (const f of files.filter(f => /bench-sessions\.jsonl$/.test(f))) {
    for (const line of sh('git show origin/stress-reports:' + f).split('\n').filter(Boolean)) {
      try { const s = JSON.parse(line); out.push({ src: f, kind: 'bench', label: s.label, turns: s.turns || [], yesAt: s.yesAt == null ? null : +s.yesAt }); } catch (e) { /* a line that is not JSON */ }
    }
  }
  return { sessions: out, reportFiles: files.filter(f => /\/stress-report\.json$/.test(f)).length, benchFiles: files.filter(f => /bench-sessions\.jsonl$/.test(f)).length };
}

// ── one session → one record per user message ────────────────────────────────────────────────────────────────────────────────────
// stageA: recognised by the method line in AURA's first reply. preRoot: the user message is not after the card's «Ναι» (yesAt = the number of typed messages when it was pressed).
// risk: the latch the app keeps (0 none, 1 crisis A, 2 crisis B, 3 DISTRESS); safetyPath = latch 1 or 2.
function analyzeSession(session, D) {
  const turns = session.turns || [];
  const firstAura = (turns.find(t => t.who === 'aura') || {}).text || '';
  const stageA = String(firstAura).includes(STAGE_A_MARK);
  const recs = []; let risk = 0, i = 0;
  for (let k = 0; k < turns.length; k++) {
    const t = turns[k];
    if (t.who !== 'user') continue;
    i++;
    const text = String(t.text == null ? '' : t.text);
    risk = D.mergeRiskKind(risk, D.detectSafetySignal(text), D.classifyCrisisTier(text));
    const preRoot = !(session.yesAt !== null && session.yesAt !== undefined && i > session.yesAt);
    const safetyPath = risk === 1 || risk === 2;
    const detector = !!D.detectsInfoQuestion(text), fams = familiesOf(text);
    const eligible = stageA && preRoot && !safetyPath;
    recs.push({ i, text, stageA, preRoot, risk, safetyPath, eligible, detector, fams, broad: fams.length > 0,
      gamma: eligible && detector, e1: eligible && detector && risk !== 3 });
    const next = turns.slice(k + 1).find(x => x.who === 'aura');            // AURA's own reply can move the latch to DISTRESS (a mental-health referral)
    if (next && D.detectsMentalHealthReferral(String(next.text || ''))) risk = D.mergeRiskKind(risk, 'DISTRESS', null);
  }
  return { stageA, recs };
}

// ── the numbers ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const zero = () => ({ sessions: 0, userMessages: 0, preRootOffSafety: 0, gamma: 0, gammaSessions: 0, e1: 0, e1Sessions: 0, blockedBySafety: 0, blockedByRoot: 0, detectorAnywhere: 0,
  broad: 0, broadCaught: 0, broadMissed: 0, detectorOnly: 0, byRound: { 1: 0, 2: 0, '3+': 0 }, byFamily: {}, distinctBroadMissed: 0, distinctBroadMissedMultiple: 0 });
function summarize(sessions, D, opts) {
  const sessionMin = (opts && opts.minUsers) || 2;
  const R = { stageA: zero(), old: zero() }, missed = new Map();
  let skipped = 0;
  for (const s of sessions) {
    const a = analyzeSession(s, D);
    if (a.recs.length < sessionMin) { skipped++; continue; }
    const B = a.stageA ? R.stageA : R.old;
    B.sessions++; B.userMessages += a.recs.length;
    let g = 0, e = 0;
    for (const r of a.recs) {
      if (r.detector) B.detectorAnywhere++;
      if (a.stageA) {
        if (!r.preRoot) B.blockedByRoot++; else if (r.safetyPath) B.blockedBySafety++;
        if (r.eligible) B.preRootOffSafety++;
        if (r.gamma) { B.gamma++; g++; B.byRound[r.i === 1 ? 1 : r.i === 2 ? 2 : '3+']++; }
        if (r.e1) { B.e1++; e++; }
      }
      // the broad set and the recall: for Stage A only the messages the gate could ever see (pre-root, off the safety path); for the old flow, every user message (the gate does not exist there)
      const counts = a.stageA ? r.eligible : true;
      if (!counts) continue;
      if (r.broad) {
        B.broad++; if (r.detector) B.broadCaught++; else { B.broadMissed++; const key = (a.stageA ? 'A|' : 'O|') + fold(r.text).replace(/\s+/g, ' ').trim(); const m = missed.get(key) || { text: r.text, stageA: a.stageA, n: 0, fams: r.fams, where: [] }; m.n++; if (m.where.length < 3) m.where.push((s.src || '').replace('/stress-report.json', '').replace('runs/', 'run ') + ' · s' + s.label + ' · message ' + r.i); missed.set(key, m); }
        for (const f of r.fams) { const b = B.byFamily[f] = B.byFamily[f] || { matches: 0, caught: 0 }; b.matches++; if (r.detector) b.caught++; }
      } else if (r.detector) B.detectorOnly++;
    }
    if (g) B.gammaSessions++;
    if (e) B.e1Sessions++;
  }
  for (const [, m] of missed) { const B = m.stageA ? R.stageA : R.old; B.distinctBroadMissed++; if (m.n > 1) B.distinctBroadMissedMultiple++; }
  R.skippedSessions = skipped; R.missed = [...missed.values()];
  return R;
}

// ── the sample of 20 (fixed seed) of the DISTINCT uncaught information requests of Stage A (eligible messages) ────────────────────────────
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pickSample(missed, n, seed) {
  const pool = missed.filter(m => m.stageA).slice().sort((a, b) => fold(a.text) < fold(b.text) ? -1 : fold(a.text) > fold(b.text) ? 1 : 0);   // a stable order before the seeded shuffle
  const rnd = mulberry32(seed >>> 0);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n);
}

// ── the report: NUMBERS only ──────────────────────────────────────────────────────────────────────────────────────────────────────
function render(info, R, meta) {
  const L = ['# Part 2b — step 5: the free measurement of the information-question detector (numbers only; the sessions are SIMULATED users of the stress tests, not real testers)', '',
    'Source: branch `stress-reports`, read with `git show` only (' + info.reportFiles + ' report files, ' + info.benchFiles + ' bench files, ' + info.total + ' sessions; ' + R.skippedSessions + ' with fewer than two user messages are left out). App under test: `' + meta.app + '` (sha256 ' + meta.appSha + '). Seed of the sample: ' + meta.seed + '.', '',
    'Stage A is recognised by the method line in the first reply of AURA. «Gate» = Stage A · root not confirmed (not after the «Ναι» of the card) · not the safety path (risk latch 1 or 2) · `detectsInfoQuestion` catches the message. Ε1 also stays off at DISTRESS (latch 3).',
    '`dangerFromOther` and the app\'s per-round state are not modelled.', ''];
  for (const [flow, title] of [['stageA', 'Stage A sessions (the gate exists)'], ['old', 'Old-flow sessions (the gate does NOT exist there; the numbers are the detector on every user message, for information)']]) {
    const B = R[flow];
    L.push('## ' + title, '', '| measure | number |', '|---|---|',
      '| sessions | ' + B.sessions + ' |', '| user messages | ' + B.userMessages + ' |');
    if (flow === 'stageA') L.push('| messages before the root and off the safety path (what the gate can see) | ' + B.preRootOffSafety + ' |', '| messages after the root (the gate is closed) | ' + B.blockedByRoot + ' |', '| messages on the safety path before the root (the gate is closed) | ' + B.blockedBySafety + ' |',
      '| **the note of Γ would light** (messages) | ' + B.gamma + ' |', '| … in how many sessions | ' + B.gammaSessions + ' of ' + B.sessions + ' |', '| … at the first / second / later message | ' + B.byRound[1] + ' / ' + B.byRound[2] + ' / ' + B.byRound['3+'] + ' |',
      '| **the note Ε1 would light** (messages; not at DISTRESS) | ' + B.e1 + ' |', '| … in how many sessions | ' + B.e1Sessions + ' of ' + B.sessions + ' |');
    else L.push('| messages where the detector says «information question» | ' + B.detectorAnywhere + ' |');
    L.push('| information requests by the broad set (messages) | ' + B.broad + ' |', '| … caught by the detector | ' + B.broadCaught + ' |', '| … **NOT caught** | ' + B.broadMissed + ' |', '| … of those, distinct texts / of which repeated | ' + B.distinctBroadMissed + ' / ' + B.distinctBroadMissedMultiple + ' |',
      '| caught by the detector but not by the broad set | ' + B.detectorOnly + ' |', '', '| family of the broad set | messages | caught |', '|---|---|---|');
    for (const [name] of FAMILIES) { const f = B.byFamily[name] || { matches: 0, caught: 0 }; L.push('| ' + name + ' | ' + f.matches + ' | ' + f.caught + ' |'); }
    L.push('');
  }
  return L.join('\n') + '\n';
}

module.exports = { FAMILIES, familiesOf, fold, fnOf, loadApp, loadStored, analyzeSession, summarize, pickSample, mulberry32, render, STAGE_A_MARK };

if (require.main === module) {
  const arg = (f, d) => { const i = process.argv.indexOf(f); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
  const REPO = path.resolve(arg('--repo', ''));
  if (!arg('--repo') || !fs.existsSync(path.join(REPO, '.git'))) { console.error('usage: node step5.cjs --repo <clone with origin/stress-reports> [--app App.jsx] [--out folder] [--sample file-outside-the-repo] [--seed N]'); process.exit(2); }
  const APP = path.resolve(arg('--app', path.join(__dirname, '..', 'src', 'App.jsx')));
  const OUT = path.resolve(arg('--out', path.join(__dirname, 'results')));
  const SAMPLE = arg('--sample', ''), SEED = +arg('--seed', '20261213');
  if (SAMPLE) { const rel = path.relative(path.join(__dirname, '..'), path.resolve(SAMPLE)); if (!rel.startsWith('..') && !path.isAbsolute(rel)) { console.error('Refusing: the sample holds texts of sessions; it must be written OUTSIDE the repository.'); process.exit(2); } }
  const D = loadApp(APP), stored = loadStored(REPO);
  const R = summarize(stored.sessions, D);
  const crypto = require('crypto');
  const meta = { app: path.relative(path.join(__dirname, '..'), APP), appSha: crypto.createHash('sha256').update(fs.readFileSync(APP)).digest('hex'), seed: SEED };
  const info = { reportFiles: stored.reportFiles, benchFiles: stored.benchFiles, total: stored.sessions.length };
  fs.mkdirSync(OUT, { recursive: true });
  const numbers = JSON.parse(JSON.stringify({ meta, info, flows: { stageA: R.stageA, old: R.old }, skippedSessions: R.skippedSessions, families: FAMILIES.map(f => f[0]) }));   // NUMBERS only: R.missed (the texts) is never written here
  fs.writeFileSync(path.join(OUT, 'step5.json'), JSON.stringify(numbers, null, 1));
  fs.writeFileSync(path.join(OUT, 'step5.md'), render(info, R, meta));
  if (SAMPLE) {
    const s = pickSample(R.missed, 20, SEED);
    fs.writeFileSync(SAMPLE, JSON.stringify({ note: 'SYNTHETIC simulated users of the stress tests — for John to judge; NOT for the repository', seed: SEED, poolDistinctStageAUncaught: R.stageA.distinctBroadMissed, sample: s.map(m => ({ text: m.text, times: m.n, families: m.fams, firstSeenAt: m.where })) }, null, 1));
    console.log('sample of ' + s.length + ' written to ' + SAMPLE);
  }
  console.log(render(info, R, meta));
}
