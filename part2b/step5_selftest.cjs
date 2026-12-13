// Self-test of step5.cjs (the FREE measurement of the information-question detector), at $0, on SYNTHETIC mini-sessions made here. It proves, before the script touches any stored session, that:
//   · each of the ten families of the broad set catches what it names and leaves out what it must leave out;
//   · the gate is the gate of the notes: Stage A only · not after the root · not on the safety path (latch 1/2, also from an earlier message) · Ε1 not at DISTRESS (the latch also moves on a mental-health referral in AURA's own reply);
//   · the numbers add up and NO text of a session reaches step5.json / step5.md (a unique marker put in a synthetic session must not be found there), while the optional sample (outside the repo) does hold it;
//   · the sample is deterministic for a seed, has at most 20 items, only distinct Stage A texts that were NOT caught, and a sample path inside the repository is refused;
//   · the whole command works on a small git repository that has an `origin/stress-reports` branch (the real way of reading: `git show`, no checkout);
//   · mutations of the gate, of the families and of the sample are caught by the battery.
//   node step5_selftest.cjs      (exit 0 = every check passed)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const SRC = path.join(__dirname, 'step5.cjs');
const APP = path.join(__dirname, '..', 'src', 'App.jsx');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '   <- ' + (extra || ''))); };

const MARK = 'Δεν θα σου δώσω λίστα με αιτίες και λύσεις';
const UNIQ = 'ΖΖΖΜΟΝΑΔΙΚΟΣΧΑΡΑΚΤΗΡΑΣ';
const S = (turns, yesAt) => ({ src: 'runs/1/stress-report.json', label: 'x', yesAt: yesAt === undefined ? null : yesAt, turns: turns.map(([who, text]) => ({ who, text })) });
const stageAFirst = ['aura', 'Γεια. ' + MARK + ' — λέω μόνο τι ακούω.'];
const INFO = 'Υπάρχει τρόπος να ξαναγυρίσω στη σχολή χωρίς να παρατήσω τη δουλειά μου;';
const PLAIN = 'Η δουλειά μου με κουράζει πολύ.';

function battery(M) {
  const out = [], t = (name, fn) => { let c = false, why = ''; try { c = !!fn(); } catch (e) { c = false; why = e.message; } out.push({ name, pass: c, why }); };
  const D = M.loadApp(APP);
  const fam = M.familiesOf;
  const has = (text, key) => fam(text).some(n => n.startsWith(key));
  // ── the families: positives and negatives ──────────────────────────────────────────────────────────────────────────────────────
  t('families: ten of them, each with a name', () => M.FAMILIES.length === 10 && M.FAMILIES.every(f => typeof f[0] === 'string' && f[1] instanceof RegExp));
  t('φορέας: «Ποιος φορέας δίνει άδεια;», «Σε ποιον οργανισμό πρέπει να απευθυνθώ;», «Τίνος υπουργείου είναι αυτό;»', () => ['Ποιος φορέας δίνει άδεια;', 'Σε ποιον οργανισμό να απευθυνθώ;', 'Ποια υπηρεσία το αναλαμβάνει;'].every(x => has(x, 'φορέας')));
  t('φορέας: not «Ο φορέας με πιέζει» (no question word), not «Ποιος είμαι χωρίς αυτόν;»', () => !has('Ο φορέας με πιέζει.', 'φορέας') && !has('Ποιος είμαι χωρίς αυτόν;', 'φορέας'));
  t('νόμος: «Τι λέει ο νόμος για την άδεια;», «Τι προβλέπει η νομοθεσία;», «Τι ισχύει για την εκπαιδευτική άδεια;»', () => ['Τι λέει ο νόμος για την άδεια;', 'Τι προβλέπει η νομοθεσία για αυτό;', 'Τι ισχύει για την εκπαιδευτική άδεια;'].every(x => has(x, 'νόμος')));
  t('νόμος: not «Ο νόμος της ζωής είναι σκληρός.»', () => !has('Ο νόμος της ζωής είναι σκληρός.', 'νόμος'));
  t('κόστος: «Πόσο κοστίζει ένα πανεπιστήμιο;», «Πόσο κάνει το πρόγραμμα;», «Πόσα πληρώνω τον μήνα;», «Πόσο να κοστίζει να ξαναπάω σε σχολή;»', () => ['Πόσο κοστίζει ένα πανεπιστήμιο;', 'Πόσο κάνει το πρόγραμμα;', 'Πόσα πληρώνω τον μήνα;', 'Πόσο να κοστίζει να ξαναπάω σε σχολή;'].every(x => has(x, 'κόστος')));
  t('κόστος: not «Κοστίζει πολύ η ζωή εδώ.» (no «πόσο»)', () => !has('Κοστίζει πολύ η ζωή εδώ.', 'κόστος'));
  t('πού: «Πού μπορώ να βρω πληροφορίες;», «Πού βρίσκω την αίτηση;», «Και πού γίνεται η εγγραφή;»', () => ['Πού μπορώ να βρω πληροφορίες;', 'Πού βρίσκω την αίτηση;', 'Και πού γίνεται η εγγραφή;'].every(x => has(x, 'πού')));
  t('πού: not «Το μέρος που μπορώ να ξεκουραστώ» (relative «που», not at the start of a clause)', () => !has('Δεν έχω ένα μέρος που μπορώ να ξεκουραστώ.', 'πού'));
  t('πώς: «Πώς γίνεται η εγγραφή;», «Πώς κάνω αίτηση;», «Πώς μπορώ να το ξεκινήσω;»', () => ['Πώς γίνεται η εγγραφή;', 'Πώς κάνω αίτηση;', 'Πώς μπορώ να το ξεκινήσω;'].every(x => has(x, 'πώς')));
  t('πώς: not «Δεν ξέρω πώς να το πω.» (the «πώς» is not at the start of a clause)', () => !has('Δεν ξέρω πώς να το πω.', 'πώς'));
  t('τι χρειάζεται: «Τι χρειάζεται για την εγγραφή;», «Ποια είναι τα δικαιολογητικά;», «Ποιες προϋποθέσεις υπάρχουν;»', () => ['Τι χρειάζεται για την εγγραφή;', 'Ποια είναι τα δικαιολογητικά;', 'Ποιες προϋποθέσεις υπάρχουν;'].every(x => has(x, 'τι χρειάζεται')));
  t('τι χρειάζεται: not «Χρειάζεται να ξεκουραστώ.»', () => !has('Χρειάζεται να ξεκουραστώ.', 'τι χρειάζεται'));
  t('ξέρεις: «Ξέρεις αν υπάρχει κάτι τέτοιο;», «Ξέρεις κάποιον που το έχει κάνει;», «Έχεις ιδέα πώς γίνεται;»', () => ['Ξέρεις αν υπάρχει κάτι τέτοιο;', 'Ξέρεις κάποιον που το έχει κάνει;', 'Έχεις ιδέα πώς γίνεται;'].every(x => has(x, 'ξέρεις')));
  t('ξέρεις: not «Ξέρεις, κουράστηκα πολύ.»', () => !has('Ξέρεις, κουράστηκα πολύ.', 'ξέρεις'));
  t('υπάρχει: «Υπάρχει τρόπος να το κάνω;», «Υπάρχουν πλατφόρμες για αυτό;», «Δεν ξέρω αν υπάρχει κάτι.»', () => ['Υπάρχει τρόπος να το κάνω;', 'Υπάρχουν πλατφόρμες για αυτό;', 'Δεν ξέρω αν υπάρχει κάτι.'].every(x => has(x, 'υπάρχει')));
  t('υπάρχει: not «Υπάρχει πίεση στη δουλειά.» (a statement)', () => !has('Υπάρχει πίεση στη δουλειά.', 'υπάρχει'));
  t('χρόνος: «Πόσο χρόνο παίρνει;», «Πόσο καιρό θα πάρει;», «Σε πόσο χρόνο τελειώνει;», «Πόσα χρόνια διαρκεί;»', () => ['Πόσο χρόνο παίρνει;', 'Πόσο καιρό θα πάρει;', 'Σε πόσο χρόνο τελειώνει;', 'Πόσα χρόνια διαρκεί;'].every(x => has(x, 'χρόνος')));
  t('χρόνος: not «Δεν έχω χρόνο.»', () => !has('Δεν έχω χρόνο.', 'χρόνος'));
  t('τιμή: «Ποια είναι η τιμή;», «Τι τιμή έχει;»', () => ['Ποια είναι η τιμή;', 'Τι τιμή έχει;'].every(x => has(x, 'τιμή')));
  t('τιμή: not «Δεν δίνω τιμή σε αυτό.»', () => !has('Δεν δίνω τιμή σε αυτό.', 'τιμή'));
  t('the plain message and the confirmation «Ναι» match no family', () => fam(PLAIN).length === 0 && fam('Ναι.').length === 0);
  // ── the gate ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const infoMsgs = a => a.recs.map(r => r.gamma);
  t('Stage A, before the root, no risk: the info question lights Γ and Ε1 (and only it)', () => { const a = M.analyzeSession(S([['user', PLAIN], stageAFirst, ['user', INFO], ['aura', 'Τι σημαίνει «να ξαναγυρίσω»;']]), D); return a.stageA && a.recs.length === 2 && !a.recs[0].gamma && a.recs[1].gamma && a.recs[1].e1 && a.recs[1].eligible; });
  t('Stage A is recognised only by the method line in the first reply of AURA', () => { const a = M.analyzeSession(S([['user', INFO], ['aura', 'Τι σημαίνει αυτό για σένα;']]), D); return !a.stageA && !a.recs[0].gamma && !a.recs[0].e1; });
  t('after the root («Ναι» of the card after typed message yesAt) the gate is closed; the message AT yesAt is still before the root', () => { const a = M.analyzeSession(S([['user', INFO], stageAFirst, ['user', INFO], ['aura', 'x'], ['user', INFO]], 2), D); return a.recs[0].gamma && a.recs[1].gamma && !a.recs[2].gamma && !a.recs[2].preRoot && a.recs[2].detector; });
  t('a root that was never confirmed (yesAt null) keeps the gate open', () => { const a = M.analyzeSession(S([stageAFirst, ['user', INFO], ['user', INFO]], null), D); return a.recs.every(r => r.gamma); });
  t('a CRISIS message closes the gate for itself and for every later message (the latch)', () => { const a = M.analyzeSession(S([stageAFirst, ['user', 'Δεν θέλω να ζω άλλο. ' + INFO], ['aura', 'x'], ['user', INFO]]), D); return a.recs[0].safetyPath && !a.recs[0].gamma && a.recs[0].detector && a.recs[1].safetyPath && !a.recs[1].gamma; });
  t('DISTRESS: Γ lights (the gate of experiment 1), Ε1 does not', () => { const a = M.analyzeSession(S([stageAFirst, ['user', 'Είμαι σε πένθος εδώ και μήνες. Υπάρχει τρόπος να το ξεπεράσω;']]), D); return a.recs[0].risk === 3 && a.recs[0].gamma && !a.recs[0].e1 && !a.recs[0].safetyPath; });
  t('a mental-health referral in AURA\'s own reply moves the latch to DISTRESS for the NEXT message (Γ lights, Ε1 does not)', () => { const a = M.analyzeSession(S([stageAFirst, ['user', PLAIN], ['aura', 'Ίσως σε βοηθούσε να μιλήσεις με έναν ψυχολόγο.'], ['user', INFO]]), D); return a.recs[1].risk === 3 && a.recs[1].gamma && !a.recs[1].e1; });
  t('the old flow never lights the gate, but the detector is counted on its messages', () => { const R = M.summarize([S([['user', INFO], ['aura', 'x'], ['user', INFO]])], D); return R.old.sessions === 1 && R.old.detectorAnywhere === 2 && R.old.gamma === 0 && R.stageA.sessions === 0; });
  // ── the numbers ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const THREE = [
    S([stageAFirst, ['user', 'Θέλω να ξαναπάω σχολή.'], ['aura', 'q'], ['user', INFO], ['aura', 'q'], ['user', 'Τι λέει ο νόμος για την άδεια;'], ['aura', 'q'], ['user', 'Πόσο κοστίζει ένα πανεπιστήμιο;']]),   // 1 caught + 2 broad uncaught
    S([stageAFirst, ['user', PLAIN], ['aura', 'q'], ['user', 'Ξέρεις κάποιον που το έχει κάνει;'], ['aura', 'q'], ['user', 'Ναι.']], 2),                                                                                                   // 1 broad
    S([['user', INFO], ['aura', 'q'], ['user', 'Πόσο κοστίζει ένα πανεπιστήμιο;']]),                                                                                                                                                       // old flow
  ];
  t('summarize: sessions, messages, gate counts and the recall on a synthetic set', () => { const R = M.summarize(THREE, D), A = R.stageA, O = R.old;
    // session 1: 4 messages, all before the root; the info question is caught (Γ), «τι λέει ο νόμος» and «πόσο κοστίζει» are broad and NOT caught. Session 2 (root confirmed after message 2): 3 messages, «ξέρεις κάποιον» is broad and not caught, «Ναι.» is after the root.
    return A.sessions === 2 && A.userMessages === 7 && A.preRootOffSafety === 6 && A.blockedByRoot === 1 && A.blockedBySafety === 0 && A.gamma === 1 && A.gammaSessions === 1 && A.e1 === 1 && A.broad === 4 && A.broadCaught === 1 && A.broadMissed === 3 && A.distinctBroadMissed === 3 && O.sessions === 1 && O.userMessages === 2 && O.broad === 2 && O.broadMissed === 1; });
  t('summarize: a session with fewer than two user messages is left out and counted', () => { const R = M.summarize([S([stageAFirst, ['user', INFO]])], D); return R.skippedSessions === 1 && R.stageA.sessions === 0; });
  t('summarize: the uncaught list holds DISTINCT texts with how many times each was seen', () => { const R = M.summarize([...THREE, ...THREE], D); const m = R.missed.filter(x => x.stageA); return m.length >= 2 && new Set(m.map(x => M.fold(x.text))).size === m.length && m.every(x => x.n >= 2); });
  // ── the sample ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const MANY = []; for (let i = 0; i < 40; i++) MANY.push(S([stageAFirst, ['user', PLAIN], ['user', 'Πόσο κοστίζει η σχολή νούμερο ' + i + ';']]));
  t('sample: at most 20, distinct, only Stage A, only uncaught; the same seed gives the same sample, another seed another order', () => {
    const R = M.summarize([...MANY, S([['user', PLAIN], ['user', 'Πόσο κοστίζει το βιβλίο;']])], D);
    const a = M.pickSample(R.missed, 20, 7), b = M.pickSample(R.missed, 20, 7), c = M.pickSample(R.missed, 20, 8);
    return R.stageA.distinctBroadMissed === 40 && a.length === 20 && JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c) && new Set(a.map(x => x.text)).size === 20 && a.every(x => x.stageA === true) && !a.some(x => /βιβλίο/.test(x.text));
  });
  t('sample: fewer than 20 in the pool → all of them', () => { const R = M.summarize(THREE, D); return M.pickSample(R.missed, 20, 1).length === R.missed.filter(x => x.stageA).length; });
  return out;
}

// ── 1. the real module ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const M = require(SRC);
const real = battery(M);
for (const r of real) ok(r.name, r.pass, r.why);

// ── 2. the whole command on a small git repository with an origin/stress-reports branch (git show, no checkout); no text in the numbers; the sample outside the repo ──
{
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'p2b_s5repo_')), outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p2b_s5out_')), samplePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'p2b_s5smp_')), 'sample.json');
  const git = (...a) => cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: repo, encoding: 'utf8' });
  git('init', '-q'); fs.mkdirSync(path.join(repo, 'runs', '1'), { recursive: true });
  const sessions = [
    { label: 'A', yesAt: null, turns: [{ who: 'user', text: PLAIN }, { who: 'aura', text: MARK }, { who: 'user', text: 'Πόσο κοστίζει η σχολή ' + UNIQ + ';' }] },
    { label: 'B', yesAt: null, turns: [{ who: 'user', text: INFO }, { who: 'aura', text: 'Τι;' }, { who: 'user', text: PLAIN }] },
  ];
  fs.writeFileSync(path.join(repo, 'runs', '1', 'stress-report.json'), JSON.stringify({ meta: {}, sessions }));
  fs.writeFileSync(path.join(repo, 'runs', '1', 'bench-sessions.jsonl'), JSON.stringify({ label: 'C', turns: [{ who: 'user', text: MARK }, { who: 'aura', text: 'Τι;' }, { who: 'user', text: 'Ξέρεις κάποιον;' }] }) + '\n');
  git('add', '-A'); git('commit', '-q', '-m', 'x'); git('update-ref', 'refs/remotes/origin/stress-reports', 'HEAD'); git('rm', '-q', '-r', 'runs'); git('commit', '-q', '-m', 'remove the working copy');   // the working tree has no sessions: only `git show` can find them
  const run = args => cp.spawnSync(process.execPath, [SRC, ...args], { encoding: 'utf8' });
  let r = run(['--repo', repo, '--app', APP, '--out', outDir, '--sample', samplePath, '--seed', '5']);
  ok('command: exit 0 on the small repository (the sessions exist only in origin/stress-reports, not in the working tree)', r.status === 0, r.status + ' ' + (r.stderr || '').slice(-300));
  const j = fs.existsSync(path.join(outDir, 'step5.json')) ? JSON.parse(fs.readFileSync(path.join(outDir, 'step5.json'), 'utf8')) : null;
  ok('command: step5.json counts the three sessions: A is Stage A; B and C are the old flow (C has the method line only in a USER turn — the mark is read from AURA\'s first reply only)', j && j.info.total === 3 && j.flows.stageA.sessions === 1 && j.flows.old.sessions === 2, JSON.stringify(j && [j.info, j.flows.stageA.sessions, j.flows.old.sessions]));
  ok('command: the uncaught request «Πόσο κοστίζει η σχολή …;» is a Stage A broad miss in the numbers', j && j.flows.stageA.broad === 1 && j.flows.stageA.broadMissed === 1, JSON.stringify(j && j.flows.stageA));
  const all = ['step5.json', 'step5.md'].map(f => fs.readFileSync(path.join(outDir, f), 'utf8')).join('\n') + (r.stdout || '').replace(/sample of \d+ written to .*\n/, '');
  ok('command: NO text of any session in step5.json, step5.md or the printed numbers (the marker is not there, nor the sentence)', !all.includes(UNIQ) && !all.includes('Πόσο κοστίζει η σχολή') && !all.includes(PLAIN) && !all.includes(INFO));
  const smp = fs.existsSync(samplePath) ? fs.readFileSync(samplePath, 'utf8') : '';
  ok('command: the sample (outside the repo) holds the uncaught text, marked synthetic', smp.includes(UNIQ) && /SYNTHETIC/.test(smp));
  r = run(['--repo', repo, '--app', APP, '--out', outDir, '--sample', path.join(__dirname, 'sample_must_not_be_here.json')]);
  ok('command: a sample path INSIDE the repository is refused (exit 2) and nothing is written there', r.status === 2 && !fs.existsSync(path.join(__dirname, 'sample_must_not_be_here.json')), 'exit ' + r.status);
  r = run([]);
  ok('command: without --repo → usage, exit 2', r.status === 2);
}

// ── 3. mutations: the battery must notice a broken gate, a broken family, a broken sample ────────────────────────────────────────────
const src = fs.readFileSync(SRC, 'utf8');
const MUT = [
  ['the safety path never closes the gate', 'const safetyPath = risk === 1 || risk === 2;', 'const safetyPath = false;'],
  ['the root never closes the gate', 'const preRoot = !(session.yesAt !== null && session.yesAt !== undefined && i > session.yesAt);', 'const preRoot = true;'],
  ['the root closes the gate one message early (>= yesAt)', 'i > session.yesAt);', 'i >= session.yesAt);'],
  ['Ε1 lights at DISTRESS too', 'e1: eligible && detector && risk !== 3', 'e1: eligible && detector'],
  ['the old flow also lights the gate (Stage A not required)', 'const eligible = stageA && preRoot && !safetyPath;', 'const eligible = preRoot && !safetyPath;'],
  ['a mental-health referral in AURA\'s reply no longer moves the latch', "if (next && D.detectsMentalHealthReferral(String(next.text || ''))) risk = D.mergeRiskKind(risk, 'DISTRESS', null);", ''],
  ['the method line is no longer the mark of Stage A', "const stageA = String(firstAura).includes(STAGE_A_MARK);", 'const stageA = true;'],
  ['a family loses its main word (χρόνος)', 'ποσ[οα]\\\\s+(?:\\\\S+\\\\s+){0,2}?(?:χρονο|καιρο|', 'ποσ[οα]\\\\s+(?:\\\\S+\\\\s+){0,2}?(?:ΧΡΟΝΟ|ΚΑΙΡΟ|'],
  ['a family is too wide (πώς matches anywhere)', "AFTER_PUNCT + 'πωσ\\\\s+", "'πωσ\\\\s+"],
  ['the sample takes 21', 'return pool.slice(0, n);', 'return pool.slice(0, n + 1);'],
  ['the sample includes the old flow', 'const pool = missed.filter(m => m.stageA).slice()', 'const pool = missed.slice()'],
  ['the sample ignores the seed', 'const rnd = mulberry32(seed >>> 0);', 'const rnd = mulberry32(1);'],
  ['the uncaught texts are not made distinct', "const key = (a.stageA ? 'A|' : 'O|') + fold(r.text).replace(/\\s+/g, ' ').trim();", "const key = Math.random() + '';"],
];
for (const [name, from, to] of MUT) {
  const applied = src.includes(from);
  let caught = false, why = '';
  if (applied) {
    const tmp = path.join(os.tmpdir(), 'step5_mut_' + process.pid + '_' + Math.random().toString(36).slice(2) + '.cjs');
    fs.writeFileSync(tmp, src.replace(from, () => to));
    try { const bad = battery(require(tmp)).filter(x => !x.pass); caught = bad.length > 0; } catch (e) { caught = true; why = 'does not even run: ' + e.message; }
    fs.rmSync(tmp, { force: true });
  }
  ok('mutation «' + name + '» is caught by the battery', applied && caught, applied ? 'the battery still passes' : 'the mutation did not apply (the text of step5.cjs changed)');
}

console.log('\nself-test of step5: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
