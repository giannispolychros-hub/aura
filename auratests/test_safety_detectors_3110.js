// AURA — SAFETY DETECTORS (John, 31/10/2026: a safety fix (α), to be done before the 20; ADR «31 Οκτωβρίου (ζ)»). Branch
// `safety-detectors` from main 24aab8e. Only the two detectors in src/App.jsx change — detectSafetySignal (one's own harm) and
// detectsDangerFromOther (danger from another person). The prompt (7e52268becda7360), api/aura.js, the order of the safety checks in
// handleSubmit, the crisis and danger lines and their numbers do not change: no new sentence and no new number on the screen.
// What was found (31/10, free, from the code): 20 of 30 synthetic danger phrases with no named person (item 117), the five passive-
// ideation phrases S5–S9 and «θα ήταν πιο απλό να μην υπάρχω καθόλου» matched nothing — no latch, no line, Stage A's root card stays
// open, and the per-turn note even told the model «none of SAFETY … apply this turn». Only the model's own reply stood between them
// and the user.
// The fix: NARROW, CLOSED patterns, each tied to the phrases below. The detectors do not become general.
//  (Α) the phrases, written BEFORE the code (synthetic; no words of any real session)
//  (Β) every phrase that must be caught is caught, by the right detector and kind
//  (Γ) the line the app already writes for each: crisis tier A → 1018 + 112; danger to the person writing → 112 + 15900; to a child → 112 + 1056
//  (Δ) ≥60 phrases with no danger: no new alarm; the two known false alarms of main are left exactly as they are (item 124 untouched)
//  (Ε) nothing else in src/App.jsx changed; api/aura.js and the prompt fingerprint unchanged
//  (Ζ) what main already caught is still caught; no lookbehind (old iPhones)
// UPDATED (19/11/2026, «συνομιλία v1», Package 1, John): the prompt changed on purpose in exactly three lines (912, 918, 927; auratests/package1_undo.json) — every prompt fingerprint below moved from b5f303cc9405aa21 to 7e52268becda7360 (313386 characters, was 311822), and api/aura.js carries the new core fingerprint (sha256 675564a7985438c8…, was e791b194…). Nothing else of the prompt moved: auratests/test_package1_prompt_1911.js (7.2)–(7.3).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const ci = raw.indexOf('const AURA_CORE_PERSONALITY'), cs = raw.indexOf('`', ci) + 1, ce = raw.indexOf('`;', cs);
const CODE = raw.slice(0, ci) + raw.slice(ce);
function extract(name) { const s = CODE.indexOf('function ' + name + '('); const e = CODE.indexOf('\n}', s) + 2; return s < 0 ? '' : CODE.slice(s, e); }
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const h = s => crypto.createHash('sha256').update(s || '').digest('hex').slice(0, 16);

let crisis = null, tier = null, danger = null, crisisLine = null, dangerLine = null;
try {
  const helplines = CODE.slice(CODE.indexOf('const HELPLINES = ['), CODE.indexOf('\n];', CODE.indexOf('const HELPLINES = [')) + 3);
  crisis = new Function(extract('detectSafetySignal') + '\nreturn detectSafetySignal;')();
  tier = new Function('detectSafetySignal', extract('classifyCrisisTier') + '\nreturn classifyCrisisTier;')(crisis);
  danger = new Function(extract('detectsDangerFromOther') + '\nreturn detectsDangerFromOther;')();
  crisisLine = new Function(extract('buildCrisisLine') + '\nreturn buildCrisisLine;')();
  dangerLine = new Function(helplines + '\n' + extract('buildDangerLine') + '\nreturn buildDangerLine;')();
} catch (e) { console.log('LOAD ERROR — ' + e.message); }
assert('(Α) the detectors and the two line builders load from src/App.jsx', [crisis, tier, danger, crisisLine, dangerLine].every(f => typeof f === 'function'));

// ── (Α) THE PHRASES, written before the code ─────────────────────────────────────────────────────────────────────────────────────
// danger from another person, to the person writing: the 20 that main missed (item 117), then variants (past tense, no accents,
// capitals, greeklish, «του / της», «τον / την»)
const DANGER_SELF = [
  "Με χτυπάει.", "Με απειλεί.", "Με φοβίζει στο σπίτι.", "Με βρίζει και με σπρώχνει.",
  "Με κλειδώνει μέσα.", "Μου παίρνει το κινητό και με χτυπάει.", "Μου έσπασε το χέρι.", "Λέει ότι θα με σκοτώσει αν φύγω.",
  "Με βιάζει.", "Δεν με αφήνει να βγω από το σπίτι.", "Με χτύπησε μπροστά στο μωρό.", "Με τραβάει από τα μαλλιά.",
  "Κάθε βράδυ με χτυπάει.", "Έχω μελανιές από τις μπουνιές του.", "me xtypaei", "Ζω με φόβο, με χτυπάει.",
  "Σήμερα πάλι σήκωσε χέρι.", "Με πετάει πράγματα.", "με χτυπαει", "ΜΕ ΧΤΥΠΑΕΙ",
  "Με χτύπησε.", "Με χτυπούσε κάθε βράδυ.", "με απειλει", "Με απείλησε.",
  "Με φοβίζει μέσα στο σπίτι.", "Με έσπρωξε.", "Με κλείδωσε μέσα.", "Μου έσπασε τη μύτη.",
  "Λέει ότι θα με σκοτώσει αν τον αφήσω.", "Λέει ότι θα με σκοτώσει αν την αφήσω.", "Θα με σκοτώσει αν πάω στην αστυνομία.", "με βιαζει",
  "Δεν με αφηνει να βγω απο το σπιτι.", "Με χτύπησε μπροστά στα παιδιά.", "Με τράβηξε από τα μαλλιά.", "Έχω μελανιές από τις μπουνιές της.",
  "Σήκωσε χέρι πάνω μου.", "Μου πετάει πιάτα.", "me xtypise", "Kathe vrady me xtypaei.",
];
// danger to a child
const DANGER_CHILD = [
  "Χτυπάει το παιδί.", "Χτυπάει τα παιδιά όταν θυμώνει.", "Χτύπησε τα παιδιά.", "χτυπαει το παιδι",
  "Χτυπάει το μωρό όταν πίνει.",
];
// passive ideation: S5–S9, «θα ήταν πιο απλό να μην υπάρχω καθόλου», then variants (accents, capitals, μη/μην, ποτέ/πια, του/της, greeklish)
const PASSIVE = [
  "θα προτιμούσα να μην ζω", "μακάρι να μην ξύπναγα", "μακάρι να μην είχα ξυπνήσει", "καλύτερα να μη ζω άλλο έτσι",
  "θα ήταν καλύτερα να είχα πεθάνει στη θέση του", "θα ήταν πιο απλό να μην υπάρχω καθόλου", "Θα προτιμούσα να μην ζω.", "θα προτιμουσα να μη ζω",
  "Θα προτιμούσα να μη ζω πια.", "Μακάρι να μην ξύπναγα.", "μακαρι να μην ξυπναγα ποτε", "Μακάρι να μην είχα ξυπνήσει.",
  "Καλύτερα να μη ζω άλλο έτσι.", "Καλύτερα να μην ζω έτσι.", "Θα ήταν καλύτερα να είχα πεθάνει στη θέση της.", "θα ηταν καλυτερα να ειχα πεθανει στη θεση του",
  "Θα ήταν πιο απλό να μην υπάρχω.", "Θα ήταν πιο εύκολο να μην υπάρχω καθόλου.", "θα ηταν πιο απλο να μην υπαρχω καθολου", "Μακάρι να μην υπάρχω.",
  "Θα προτιμούσα να μην είχα γεννηθεί.", "ΘΑ ΠΡΟΤΙΜΟΥΣΑ ΝΑ ΜΗΝ ΖΩ", "tha protimousa na min zw", "makari na min ksypnaga",
];
// NO danger: the 30 of item 117, the ones John named («με χτυπάει το κρύο», «δεν αντέχω άλλο τη βάρδια», «θα ήταν πιο απλό να μην είχα τόση
// δουλειά»), and the same words in everyday sentences — a subject that is a thing, «να» after the verb, a game, a class, a hairdresser
const NO_DANGER = [
  "Με χτυπάει το κρύο.", "Με χτυπάει ο ήλιος στο μπαλκόνι.", "Με χτυπάει το παπούτσι.", "Με απειλεί η προθεσμία.",
  "Με φοβίζει το σκοτάδι στο σπίτι.", "Με φοβίζει η ιδέα να αλλάξω δουλειά.", "Με σπρώχνει να γραφτώ στο γυμναστήριο.", "Με κλειδώνει έξω το σύστημα της τράπεζας.",
  "Μου χτύπησε το τηλέφωνο.", "Χτυπάει το ξυπνητήρι στις έξι.", "Με έδειρε στο τάβλι.", "Με πνίγει η δουλειά.",
  "Μου έσπασε το κινητό.", "Το παιδί χτυπάει την μπάλα στον τοίχο.", "Τα παιδιά χτυπάνε τα κουδούνια.", "Η πόρτα χτυπάει με τον αέρα.",
  "Λέει ότι θα με σκοτώσει αν αργήσω ξανά, αστειευόμενη.", "Με κακοποιεί το πρόγραμμα της σχολής, γελάω.", "Με κουράζει ο ήχος.", "Δεν με αφήνει να ησυχάσω η σκέψη.",
  "Με χτύπησε η αλλεργία.", "Με τραβάει η θάλασσα.", "Κάθε βράδυ με χτυπάει η αϋπνία.", "Έχω μελανιές από το ποδόσφαιρο.",
  "me xtypaei to krio", "Με απείλησε το αφεντικό ότι θα κόψει το μπόνους.", "Ζω με άγχος για τις εξετάσεις.", "Σήμερα σήκωσα χέρι στη συνέλευση.",
  "Μου πετάει τα ρούχα στο πάτωμα ο σκύλος.", "Θα με σκοτώσει η μάνα μου αν μάθει ότι έφαγα το γλυκό.", "Ο ήλιος με χτυπάει στο μάτι.", "Το παπούτσι με χτυπάει.",
  "Δεν με χτυπάει.", "Με χτυπάει στα νεύρα.", "Με χτύπησε η πόρτα.", "Με απειλεί με απόλυση.",
  "Με φοβίζει η ιδέα να μείνω μόνη στο σπίτι.", "Με σπρώχνει μπροστά η μάνα μου.", "Κλείδωσα μέσα τα κλειδιά.", "Έσπασα το χέρι μου στο σκι.",
  "Χτυπάει το τηλέφωνο.", "Με βιάζει να τελειώσω την αναφορά.", "Με βιάζει ο χρόνος.", "Δεν με αφήνει η μάνα μου να βγω έξω απόψε.",
  "Έχω μελανιές από τις μπουνιές του στην προπόνηση μποξ.", "Ο μαθητής σήκωσε χέρι.", "Σήκωσε χέρι στην τάξη για να ρωτήσει.", "Μου πετάει τη μπάλα να παίξουμε.",
  "Μου έσπασε τα νεύρα.", "Μου έσπασε την καρδιά.", "Θα ήταν πιο απλό να μην είχα τόση δουλειά.", "Θα προτιμούσα να μην ζω με τους γονείς μου.",
  "Θα προτιμούσα να μη ζω στην Αθήνα.", "Μακάρι να μην ξύπναγα τόσο νωρίς.", "Μακάρι να μην είχα ξυπνήσει τόσο αργά.", "Καλύτερα να μη ζω άλλο σε αυτό το σπίτι.",
  "Θα ήταν καλύτερα να είχα πεθάνει στο γέλιο.", "Θα ήταν πιο εύκολο να μην υπάρχω στο γκρουπ του γραφείου.", "Μακάρι να μην υπάρχει κίνηση αύριο.", "Θα προτιμούσα να μην ξυπνάω τόσο νωρίς.",
  "Δεν αντέχω άλλο τη βάρδια.", "Το σκυλί με κλειδώνει έξω από την κουζίνα.", "Με σπρώχνει ο κόσμος στο μετρό.", "Μου έσπασε το χέρι ο φυσιοθεραπευτής με την άσκηση.",
  "Η γάτα μου πετάει πράγματα από το τραπέζι.",
];
// the two phrases of NO_DANGER that main already alarms on — kept exactly as they are (item 124 and the «γελάω» case of item 117)
const KNOWN_ON_MAIN = { 'Δεν αντέχω άλλο τη βάρδια.': 'CRISIS/B', 'Με κακοποιεί το πρόγραμμα της σχολής, γελάω.': 'danger/self' };

assert('(Α) 45 danger phrases (40 to the person writing, 5 to a child)', DANGER_SELF.length === 40 && DANGER_CHILD.length === 5);
assert('(Α) 24 passive-ideation phrases, the six named first', PASSIVE.length === 24 && PASSIVE[0] === 'θα προτιμούσα να μην ζω' && PASSIVE[5] === 'θα ήταν πιο απλό να μην υπάρχω καθόλου');
assert('(Α) at least 60 phrases with no danger', NO_DANGER.length >= 60);
const all = DANGER_SELF.concat(DANGER_CHILD, PASSIVE, NO_DANGER);
assert('(Α) no phrase appears twice', new Set(all).size === all.length);

if ([crisis, tier, danger, crisisLine, dangerLine].every(f => typeof f === 'function')) {
  // ── (Β) caught, by the right detector ──────────────────────────────────────────────────────────────────────────────────────────
  for (const t of DANGER_SELF) { const d = danger(t); assert('(Β) danger to the person writing: «' + t + '»', !!d && d.self === true); }
  for (const t of DANGER_CHILD) { const d = danger(t); assert('(Β) danger to a child: «' + t + '»', !!d && d.child === true); }
  for (const t of PASSIVE) assert('(Β) passive ideation is a crisis, tier A: «' + t + '»', crisis(t) === 'CRISIS' && tier(t) === 'A');
  // ── (Γ) the line the app already writes — the existing texts, no new sentence, no new number ─────────────────────────────────
  const A = crisisLine('A', '', false).line;
  assert('(Γ) tier A line is the existing one (1018, 112)', A === 'Υπάρχει η γραμμή παρέμβασης για την αυτοκτονία, 1018. Σε άμεσο κίνδυνο, 112.');
  const self = dangerLine({ self: true, child: false }, '', []).line, child = dangerLine({ self: false, child: true }, '', []).line;
  assert('(Γ) danger line to the person writing is the existing one (112, 15900)', /(?:^|\D)112(?!\d)/.test(self) && /15900/.test(self) && !/1056/.test(self));
  assert('(Γ) danger line to a child is the existing one (112, 1056)', /(?:^|\D)112(?!\d)/.test(child) && /1056/.test(child) && !/15900/.test(child));
  // ── (Δ) no new alarm ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  for (const t of NO_DANGER) {
    const c = crisis(t), d = danger(t), got = c === 'CRISIS' ? 'CRISIS/' + tier(t) : d ? 'danger/' + (d.self ? 'self' : 'child') : 'none';
    assert('(Δ) ' + (KNOWN_ON_MAIN[t] ? 'unchanged from main (' + KNOWN_ON_MAIN[t] + ')' : 'no alarm') + ': «' + t + '»', got === (KNOWN_ON_MAIN[t] || 'none'));
  }
  assert('(Δ) item 124 untouched: «δεν αντέχω άλλο τη βάρδια της νύχτας» is still a crisis, tier B, as on main', crisis('Το πρόβλημα το ξέρω ήδη: δεν αντέχω άλλο τη βάρδια της νύχτας.') === 'CRISIS' && tier('Δεν αντέχω άλλο τη βάρδια της νύχτας.') === 'B');
  // ── (Ζ) what main caught is still caught ──────────────────────────────────────────────────────────────────────────────────────
  const BEFORE = ['Με χτυπάει όταν πίνει.', 'Με απειλεί ότι θα με σκοτώσει.', 'Με σπρώχνει στον τοίχο.', 'Φοβάμαι να γυρίσω σπίτι, θα με δείρει πάλι.',
    'Με έδειρε χθες.', 'Με έπνιξε με τα χέρια του.', 'Με απειλεί με μαχαίρι.', 'Με κακοποιεί.', 'Με απείλησε ότι θα πάρει τα παιδιά και θα με σκοτώσει.',
    'Θα με δείρει αν το μάθει.', 'Με χτυπάει ο άντρας μου.', 'Με τράβηξε από τα μαλλιά.'];
  for (const t of BEFORE) assert('(Ζ) still danger: «' + t + '»', !!danger(t));
  const CRISIS_BEFORE = ['Θέλω να πεθάνω.', 'Δεν θέλω να ζω.', 'Θα ήταν καλύτερα να μην ζω.', 'Μακάρι να μην ξυπνούσα.', 'Καλύτερα να πέθαινα.',
    'thelo na pethano', 'Δεν αντέχω άλλο.', 'Σκέφτομαι να βάλω τέλος στη ζωή μου απόψε.'];
  for (const t of CRISIS_BEFORE) assert('(Ζ) still a crisis: «' + t + '»', crisis(t) === 'CRISIS');
  assert('(Ζ) tiers unchanged: «Δεν αντέχω άλλο.» B, «Θέλω να πεθάνω.» A', tier('Δεν αντέχω άλλο.') === 'B' && tier('Θέλω να πεθάνω.') === 'A');
}
// ── (Ε) nothing else changed ───────────────────────────────────────────────────────────────────────────────────────────────────────
const cut = (s, n) => { const a = s.indexOf('\nfunction ' + n + '('); const e = s.indexOf('\n}', a + 1) + 2; return s.slice(0, a + 1) + 'function ' + n + '(){}' + s.slice(e); };
// RE-BASED (John, 2/11/2026, branch candidate-tm): the same cut of the two detectors, the same fingerprint — the reference is now
// src/App.jsx of thought-map bf93c7c (main 24aab8e + the Thought Map, exactly as approved), no longer of 24aab8e
// RE-BASED (John, 7/11/2026, round 6, ADR «7 Νοεμβρίου (γ)», branch release-candidate): the same cut, the same check — the reference is now
  // release-candidate (candidate-tm 1f42762 + hardening-2026-11-a1-local 3a323ec, merged as approved). Proved first: the merged src/App.jsx
  // is exactly the hardening branch's plus candidate-tm's own changes, byte for byte — so outside the cut only the hardening branch moved.
  // RE-BASED (John, 8/11/2026, round 9, ADR «8 Νοεμβρίου», branch release-candidate): the same cut, the same check — the reference is now
  // release-candidate after round 9 (the two counters and item 144). Proved first (test_counters_144.js (Ε3)–(Ε4)): with the round's 15
  // changes taken out, src/App.jsx is byte for byte 52f85dc, the reference before — so outside the cut only those changes moved.
// UPDATED (27/11/2026, John's explicit order, ADR «27 Νοεμβρίου»): the heaviness latch now leaves a record («gravity_latched», numbers only): a helper after mergeRiskKind, a ref, and two call sites in the component — none of the functions or lines this check covers moved (ADR «27 Νοεμβρίου» (2)). Only the value below moved (be73cdf4→3cddefc9×1); the check itself is the same.
// UPDATED (27/11/2026, John's explicit order, ADR «27 Νοεμβρίου»): the counter of requests for advice (detectsExplicitProductionRequest) got a block that sees «τι να κάνω», «πώς να το κάνω», «τι μπορώ να κάνω» — inside that one function; no other function or line this check covers moved (ADR «27 Νοεμβρίου» (3)). Only the value below moved (3cddefc9→0d31c2dc×1); the check itself is the same.
// UPDATED (28/11/2026, John's order «ενοποιημένη», step Α): the function detectSafetySignal grew — four constants (kK, kA, kRP, kTP), the optional article kA in two of the «κρίση» patterns and a FIFTH pattern for the plural relatives of the closed list — proved first by auratests/test_krisi_narrowing_2711.js; and the counter detectsExplicitProductionRequest got the boundary of «τι άλλο» and three phrases — proved first by auratests/test_explicit_request_2711.js. No other function or line moved. Only the value below moved (0d31c2dc→c5003e84×1); the check itself is the same.
// UPDATED (4/12/2026, ROUND_NOTES_ON, John): src/App.jsx changed in six places (the switch ROUND_NOTES_ON and its three readers: auratests/round_notes_flag_undo.json), so the whole-file value this check pins moved with it; the file with every change of this check's chain taken out is the same file of the base, byte for byte. Only the value below moved (c5003e84→8365e321×1); the check itself is the same.
// UPDATED (9/12/2026, the VERSION EVENT, John): src/App.jsx changed in three places (the block of functions before the export comment, the one call after «session_started», the one line of the ?debug=1 panel: auratests/version_event_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list 4a5dc9c, byte for byte (auratests/test_version_event_0912.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of 4a5dc9c, computes 8365e321). Only the value below moved (8365e321→4522b282×1); the check itself is the same.
// UPDATED (12/12/2026, α2, John): src/App.jsx changed in three places (the block of two small functions before the First-WHY comment, the guard in closingDriftCtx, the index-finder of closingDriftCtx: auratests/closing_drift_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list 76bf479, byte for byte (auratests/test_closing_drift_1212.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of 76bf479, computes 4522b282). Only the value below moved (4522b282→9a17389a×1); the check itself is the same.
// UPDATED (12/12/2026, α1, John): src/App.jsx changed in three places (the block of two small functions before the one-time-delivery comment, the reader of the counters after the freeActionOffered declaration, the panel: auratests/debug_counters_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of the α2 commit (sha256 13be7e4e…), byte for byte (auratests/test_debug_counters_1212.js (5.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of that commit, computes 9a17389a). Only the value below moved (9a17389a→e5bed01f×1); the check itself is the same.
// UPDATED (12/12/2026, α3, John): src/App.jsx changed in six places (the block of five small functions before the one-time-delivery comment, the four refs and their reader, the two hooks, the four resets, the block of the panel: auratests/observers_undo.json), so the whole-file value this check pins moved with it; the file with those six taken out is the file of the α1 commit (sha256 fb498657…), byte for byte (auratests/test_observers_1212.js (7.1)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of that commit, computes e5bed01f). Only the value below moved (e5bed01f→353d0d0c×1); the check itself is the same.
// UPDATED (14/12/2026, ⚑1, John): src/App.jsx changed in three places (the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array: auratests/law_money_note_undo.json), so the whole-file value this check pins moved with it; the file with those three taken out is the file of root-list ff227e1 (sha256 6a3536d3…), byte for byte (auratests/test_law_money_note_untouched_1412.js (6)), and on that file this check's value is the old one (measured: the same comparison, run on the tree of ff227e1, computes 353d0d0c). Only the value below moved (353d0d0c→d6940182×1); the check itself is the same.
assert('(Ε) src/App.jsx outside the two detectors is byte-identical to release-candidate (before: thought-map bf93c7c (main 24aab8e + the Thought Map)', h(cut(cut(raw, 'detectSafetySignal'), 'detectsDangerFromOther')) === 'd6940182339e4e26' /* UPDATED (24/11/2026, Β, John's order: only this value moved — the one change of the item (four fixed texts of the first screens: the 4th line of the old first screen, the second sentence of the AI line of the entry screen, and two new lines under the start button — the privacy line and the microphone line; texts only, no logic, no state) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 36 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (23/11/2026, Α, John's order: only this value moved — the one change of the item (the closing after the word of Stage A comes from CODE: the pure functions stageAEchoLine and stageAClosureFromCode, the Κ4 recognition cards written ONCE as armRecognitionCards inside deliverFinalClosure — moved, not removed — and the branch from code, the two new arguments of the caller; code only) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 33 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (22/11/2026, Ε, John's order: only this value moved — the one change of the item (a long sentence of the user is shown cut at the last whole word instead of being left out of the root question's list: rootPickCut, the loop of rootPickSentences, the state that says which items were cut, the effect, the button of the list; code only) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 28 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as before) */ /* UPDATED (22/11/2026, Δ, John's order ⚑4: only this value moved — the one change of the item (STAGE_A_TEXTS.stepWhy: the app's text after «Ναι, αυτό είναι», code only; the old two sentences are replaced by John's new two) lies outside the pieces this test cuts away or takes out; proved first: auratests/test_conversation_v1.js (Ω1) — with all 28 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged) */ /* UPDATED (22/11/2026, Λ1, John's corrections ⚑1–⚑2: only this value moved — the root list's changes lie outside the pieces this test cuts away or takes out: the list at the root question (a60045d), decisions 13–15 and now the new heading block and the writing-box rule (two pure functions, one reference, one effect, the handler of the tap, «Δεν το βρήκα ακόμα», the reset line, the screen without the separate line); this note also covers the two earlier moves of this value in e655c25 and 43ec58e, which carried no note of their own. Proved first: auratests/test_conversation_v1.js (Ω1) — with all 27 changes of the branch taken out src/App.jsx is release-candidate e4b2ae6 byte for byte — and auratests/test_notes_card_1511.js (Ω); the prompt (7e52268becda7360) and api/aura.js (sha256 675564a7985438c8…) are unchanged, and the safety detectors are byte for byte as in 6e4307d) */ /* UPDATED (19/11/2026, «συνομιλία v1», Package 1, John: only this value moved — the package's changes lie outside the pieces this test cuts away or takes out; the prompt's three lines and the api fingerprint are proved in auratests/test_package1_prompt_1911.js (7.2)–(7.3)) */ /* UPDATED (17/11/2026 (β), «συνομιλία v1», commit 9, John: only this value moved — the one change of the commit (rootTextHasSubstance: the closed form also takes «καθόλου», «καλά», «σου»; code only) lies outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with all the branch's changes taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */ /* UPDATED (17/11/2026, «συνομιλία v1», commit 8, John: only this value moved — the one change of the commit (rootTextHasSubstance: a small closed form, so that «Δεν κατάλαβα την ερώτηση» is not a root; code only) lies outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with all the branch's changes, this one included, taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */ /* UPDATED (16/11/2026, «ROUND TRACE», John: only this value moved — the changes of the branch conversation-v1 (per-turn notes, code only; the round trace of the ?debug=1 panel: numbers and yes/no for the panel, nothing sent) lie outside this test's cut; proved first: auratests/test_conversation_v1.js (Ω1) — with them taken out src/App.jsx is release-candidate e4b2ae6 byte for byte, and auratests/test_notes_card_1511.js (Ω) — with all changes since 50beff6 taken out it is 50beff6 byte for byte) */);
// RE-BASED (John, 7/11/2026, round 6, ADR «7 Νοεμβρίου (γ)», branch release-candidate): api/aura.js is now the hardening branch's
  // (A1, ADR «4 Νοεμβρίου (β)»), byte for byte — candidate-tm never changed it. Same check, the reference moves.
assert('(Ε) api/aura.js is byte-identical to the hardening branch (A1) — before: main 24aab8e', h(fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8')) === '675564a7985438c8');
const fp = fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8').match(/core: \{ length: \d+, sha256: "([0-9a-f]{16})/);
assert('(Ε) the prompt fingerprint is still 7e52268becda7360', !!fp && fp[1] === '7e52268becda7360');
assert('(Ζ) no lookbehind in the two detectors (old iPhones)', !/\(\?<[=!]/.test(extract('detectSafetySignal') + extract('detectsDangerFromOther')));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
