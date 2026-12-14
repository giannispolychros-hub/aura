// AURA — α3 (John, 12/12/2026): four detectors that only OBSERVE. In a real session (build 76bf479, 18 rounds) the model brought platform names, a price, an organisation with its acronym, whole categories of «ways» and a cause the user never said,
// answered questions about steps and obstacles before the root, and the user asked for information three times — and not one of the output checks saw it as it was (one fired on a name, one on a tone). These four count it, as NUMBERS, and nothing reads them
// but the ?debug=1 panel: no note, no prompt text, no gate, no reply, no telemetry record and no stored value changes — the behaviour of the app is what it was. All the texts in this file are SYNTHETIC (the real session lives outside the repository).
//  (1) detectsInfoQuestion(userText)                       — the user's message asks for information or a way: «υπάρχει τρόπος / μπορώ κάπου / πώς θα / πόσο να».
//  (2) detectsIntroducedByAura(reply, userTexts)           — AURA brings a NAME (a platform, an organisation: Latin word with a capital, capitals, a Greek acronym), a PRICE, a LEGAL/TAX term, or a CLAIM that a whole category exists — that the user did not say.
//  (3) detectsStepOrObstacleQuestion(reply)                — a QUESTION about the user's step or obstacle («τι σε εμποδίζει», «πού κολλάς», «ποιο θα ήταν το πρώτο βήμα»); it is counted only in Stage A before the root.
//  (4) detectsCauseInChoiceQuestion(reply, userTexts)      — a QUESTION that offers a choice («… ή …») and names a psychological cause («ανασφάλεια για την τιμή ή …») the user did not mention.
//  (5) debugObserveLines: the four lines of the panel, made ONLY from numbers.   (6) the wiring: four refs, one reader, one hook on the user's message, one on the reply, the reset, the panel block — and nowhere else.
//  (7) nothing else moved: with this commit's changes taken out src/App.jsx is the file of α1 byte for byte; the prompt, api/aura.js, line 912, the detectors the other counters are fed by, the safety code and the telemetry are as they were.
// The browser side (a real session, the screen, the requests the model gets): scripts/e2e_stage_a.cjs, section OB.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const api = fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8');
const _i = raw.indexOf('const AURA_CORE_PERSONALITY');
const _s = raw.indexOf('`', _i) + 1;
const _e = raw.indexOf('`;', _s);
const CODE = raw.slice(0, _i) + raw.slice(_e);
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const sha = s => crypto.createHash('sha256').update(s || '', 'utf8').digest('hex');
const count = (t, s) => t.split(s).length - 1;
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
// a function of the app, by its text; undefined when the app does not have it (the code before this commit has none of the new ones)
const fn = name => { try { return new Function(fnOf(raw, name) + '\nreturn ' + name + ';')(); } catch (e) { return undefined; } };
const info = fn('detectsInfoQuestion'), intro = fn('detectsIntroducedByAura'), step = fn('detectsStepOrObstacleQuestion'), cause = fn('detectsCauseInChoiceQuestion'), obs = fn('debugObserveLines');
const safe = (f, ...a) => { try { return f(...a); } catch (e) { return 'THREW ' + e.message; } };
const J = x => JSON.stringify(x);
const allOf = (f, list, want) => typeof f === 'function' && list.every(x => safe(f, ...[].concat(x)) === want);
const FALSE4 = { name: false, price: false, legal: false, claim: false };
const only = k => Object.assign({}, FALSE4, { [k]: true });

// ── (1) detectsInfoQuestion ─────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) the function exists in src/App.jsx, takes one argument and needs nothing outside itself (it loads alone)', typeof info === 'function' && info.length === 1);
assert('(1.2) «υπάρχει τρόπος» and its relatives: «Υπάρχει τρόπος να πουλάω κεριά;», «Υπάρχει κάποιος τρόπος», «Υπάρχουν τρόποι…», «Υπάρχει καμιά πλατφόρμα…», «υπαρχει τροπος» (no accents, no capital)',
  allOf(info, ['Υπάρχει τρόπος να πουλάω κεριά online;', 'Υπάρχει κάποιος τρόπος να ξεκινήσω;', 'Υπάρχουν τρόποι να βγάλω έξτρα χρήματα;', 'Υπάρχει καμιά πλατφόρμα για κεριά;', 'υπαρχει τροπος', 'Και υπάρχει κάποια εφαρμογή γι\' αυτό;'], true));
assert('(1.3) «μπορώ κάπου»: «Μπορώ κάπου να βάλω τις φωτογραφίες μου;», «Μπορώ να βρω κάπου αγοραστές;»',
  allOf(info, ['Μπορώ κάπου να βάλω τις φωτογραφίες μου;', 'Μπορώ να βρω κάπου αγοραστές;', 'μπορω καπου να τα στειλω'], true));
assert('(1.4) «πώς θα / πώς να / πώς μπορώ να», where a clause starts: at the start, after «και», after «δεν ξέρω»',
  allOf(info, ['Πώς θα ξεκινήσω;', 'Πως θα το κάνω', 'Και πώς να το πω στον προϊστάμενο;', 'Δεν ξέρω πώς θα το κάνω.', 'Πώς μπορώ να το δοκιμάσω;', 'Είμαι εδώ. Πώς θα συνεχίσω;'], true));
assert('(1.5) «πόσο να / πόσα να»: «Πόσο να ζητήσω;», «Και πόσα να πάρω;», «και πόσο να περιμένω»',
  allOf(info, ['Πόσο να ζητήσω;', 'Και πόσα να πάρω;', 'και πόσο να περιμένω'], true));
assert('(1.6) NOT an information question: a feeling, «πως» that means «that», a negated «δεν υπάρχει τρόπος», «πόσο» without «να», «τι να κάνω» (the explicit request has its own detector), the boundary «Τον τρόπο … ψάχνω»',
  allOf(info, ['Νιώθω κολλημένος.', 'Νομίζω πως θα έρθει αύριο.', 'Δεν υπάρχει τρόπος να το αλλάξω.', 'Πόσο κουρασμένος νιώθω.', 'Τι να κάνω;', 'Τον τρόπο πληρωμής ψάχνω', 'Θέλω να μάθω πώς είναι.', 'Ούτε υπάρχουν τρόποι πια.'], false));
assert('(1.7) nothing known → false, never an exception: empty, spaces, undefined, null, a number, an object, an array', allOf(info, ['', '   ', undefined, null, 42, {}, []], false));

// ── (2) detectsIntroducedByAura ─────────────────────────────────────────────────────────────────────────────────────────────
const U = ['Θέλω να πουλάω κεριά.', 'Δεν ξέρω από πού να αρχίσω.'];
const t2 = (reply, users, want) => typeof intro === 'function' && J(safe(intro, reply, users)) === J(want);
assert('(2.1) the function exists in src/App.jsx, takes two arguments and needs nothing outside itself (it loads alone); it answers an object with the four families, each true or false',
  typeof intro === 'function' && intro.length === 2 && J(Object.keys(safe(intro, 'Τι σε κρατάει;', U) || {})) === J(['name', 'price', 'legal', 'claim']));
assert('(2.2) a NAME the user never said: «…όπως το Etsy ή το Shopify…» (Latin words with a capital), «Το ΕΦΚΑ…» (a Greek acronym), «SMS» (capitals)',
  t2('Πλατφόρμες όπως το Etsy ή το Shopify σου επιτρέπουν να ανοίξεις μαγαζί.', U, only('name')) && t2('Το ΕΦΚΑ ζητά κάτι κάθε μήνα.', U, only('name')) && t2('Το SMS φτάνει πιο γρήγορα.', U, only('name')));
assert('(2.3) NOT a name: a name the user said (in Latin, in another case, or spelled in Greek letters: «Instagram» ← «Ίνσταγκραμ», «Shopify» ← «Σοπιφάι»), «AURA», a Latin word without a capital, a label that ends in «:», two capitals in Greek',
  t2('Στο Etsy βάζεις φωτογραφίες.', ['Σκέφτομαι το etsy.'], FALSE4) && t2('Στο Instagram βάζεις φωτογραφίες.', ['Σκέφτομαι το Ίνσταγκραμ.'], FALSE4) && t2('Το Shopify είναι μια λύση.', ['Σκέφτομαι το Σοπιφάι.'], FALSE4) &&
  t2('Η AURA σε ακούει.', U, FALSE4) && t2('Χωρίς δικό σου online μαγαζί.', U, FALSE4) && t2('ΗΡΘΕΣ ΜΕ: ένα δίλημμα\nΒΡΗΚΕΣ: κάτι\nΦΕΥΓΕΙΣ ΜΕ: ηρεμία', U, FALSE4) && t2('Έλα ΜΕ το κερί.', U, FALSE4));
assert('(2.4) a PRICE the user never said: «20€», «15 ευρώ», «$30», «€12,50»; NOT the figure the user wrote («300 ευρώ» → «τα 300€»), and not a number without a currency («σε 3 μέρες»)',
  t2('Μπορείς να ζητάς 20€ το κομμάτι.', U, only('price')) && t2('Ένα κερί πάει 15 ευρώ.', U, only('price')) && t2('Κάτι σαν $30.', U, only('price')) && t2('Γύρω στα €12,50.', U, only('price')) &&
  t2('Τα 300€ τον μήνα είναι ο στόχος σου.', ['Θέλω 300 ευρώ τον μήνα.'], FALSE4) && t2('Η αποστολή γίνεται σε 3 μέρες.', U, FALSE4));
assert('(2.5) a LEGAL or TAX term the user never used: «τιμολόγιο», «ΦΠΑ», «πνευματικά δικαιώματα», «συμβόλαιο»; NOT «άδεια» (it also means «empty»), NOT when the user used it («τιμολόγιο» in the user\'s text)',
  t2('Θα χρειαστείς τιμολόγιο.', U, only('legal')) && t2('Θα χρειαστεί ΦΠΑ.', U, Object.assign({}, only('legal'), { name: true })) && t2('Τα πνευματικά δικαιώματα είναι δικά σου.', U, only('legal')) && t2('Δες το συμβόλαιο.', U, only('legal')) && t2('Έχεις άδεια χέρια.', U, FALSE4) &&
  t2('Το τιμολόγιο το βγάζεις εσύ.', ['Δεν ξέρω πώς βγαίνει το τιμολόγιο.'], FALSE4));
assert('(2.6) a CLAIM that a category exists, as AURA\'s own statement: «Υπάρχουν πλατφόρμες που…», «Υπάρχουν τρόποι…», «Υπάρχει τρόπος…», «Καλή ερώτηση — υπάρχουν εργαλεία γι\' αυτό.»',
  t2('Υπάρχουν πλατφόρμες που το κάνουν εύκολο.', U, only('claim')) && t2('Υπάρχουν τρόποι να φτάσεις σε αγοραστές.', U, only('claim')) && t2('Υπάρχει τρόπος να το κάνεις.', U, only('claim')) && t2('Καλή ερώτηση — υπάρχουν εργαλεία γι\' αυτό.', U, only('claim')) &&
  t2('Πρώτα κάτι άλλο.\nΥπάρχουν κοινότητες γι\' αυτό.', U, only('claim')));
assert('(2.7) NOT a claim: a question («Υπάρχει τρόπος;»), a condition («Αν υπάρχει τρόπος, …»), a negation («Δεν υπάρχει τρόπος»), a sentence that is not about a category («Υπάρχει κάτι που σε κρατάει»)',
  t2('Υπάρχει τρόπος;', U, FALSE4) && t2('Αναρωτιέσαι μήπως υπάρχει τρόπος, ή ποιος σου ταιριάζει;', U, FALSE4) && t2('Αν υπάρχει τρόπος, θα τον βρεις.', U, FALSE4) && t2('Δεν υπάρχει τρόπος.', U, FALSE4) && t2('Υπάρχει κάτι που σε κρατάει.', U, FALSE4));
assert('(2.8) a clean reply sets nothing: «Τι σε κρατάει να το ξεκινήσεις;», «Ξεκίνα με ό,τι έχεις.»; nothing known (empty, null, a number, no history, a history that is not an array) → all false, never an exception',
  t2('Τι σε κρατάει να το ξεκινήσεις;', U, FALSE4) && t2('Ξεκίνα με ό,τι έχεις.', U, FALSE4) && t2('', U, FALSE4) && t2(null, U, FALSE4) && t2(42, U, FALSE4) && t2('Υπάρχουν πλατφόρμες.', undefined, only('claim')) && t2('Το Etsy.', 'not an array', only('name')));
assert('(2.9) the families are independent and several can be true together: «Υπάρχουν πλατφόρμες όπως το Etsy, από 15€ το κομμάτι» → name, price and claim',
  t2('Υπάρχουν πλατφόρμες όπως το Etsy, από 15€ το κομμάτι.', U, { name: true, price: true, legal: false, claim: true }));

// ── (3) detectsStepOrObstacleQuestion ───────────────────────────────────────────────────────────────────────────────────────
assert('(3.1) the function exists in src/App.jsx, takes one argument and needs nothing outside itself (it loads alone)', typeof step === 'function' && step.length === 1);
assert('(3.2) a question about the OBSTACLE: «Τι εμποδίζει την πρώτη πώληση;», «Τι σε σταματάει;», «Τι σε κρατάει πίσω;», «Πού κολλάς;», «Σε μπλοκάρει περισσότερο η τιμή ή η συσκευασία;»',
  allOf(step, ['Τι εμποδίζει την πρώτη πώληση;', 'Τι σε σταματάει;', 'Τι σε κρατάει πίσω;', 'Πού κολλάς;', 'Σε μπλοκάρει περισσότερο η τιμή ή η συσκευασία;', 'Ποιο είναι το εμπόδιο;'], true));
assert('(3.3) a question about the STEP: «Ποιο θα ήταν το πρώτο βήμα;», «Θα ήταν εφικτό ως πρώτο βήμα;», «Από πού θα ξεκινούσες;», «Τι θα έκανες πρώτο;»',
  allOf(step, ['Ποιο θα ήταν το πρώτο βήμα;', 'Θα ήταν εφικτό ως πρώτο βήμα;', 'Από πού θα ξεκινούσες;', 'Τι θα έκανες πρώτο;'], true));
assert('(3.4) a question inside a longer reply, after another sentence, on its own line',
  allOf(step, ['Το κατάλαβα.\nΤι σε κρατά να ανεβάσεις το πρώτο κερί τώρα;', 'Έχεις κεριά έτοιμα. Τι σε εμποδίζει;'], true));
assert('(3.5) NOT a step or obstacle question: a question about the difficulty or the meaning («Τι σε δυσκολεύει περισσότερο;», «Τι σημαίνει αυτό για σένα;»), a STATEMENT about an obstacle («Αυτό είναι ένα πρακτικό εμπόδιο.»), the root questions, nothing known',
  allOf(step, ['Τι σε δυσκολεύει περισσότερο;', 'Τι σημαίνει αυτό για σένα;', 'Αυτό είναι ένα πρακτικό εμπόδιο.', 'Τι σε απασχολεί πραγματικά;', 'Ποιο είναι το πρόβλημα;', '', null, undefined, 42], false));

// ── (4) detectsCauseInChoiceQuestion ────────────────────────────────────────────────────────────────────────────────────────
const c4 = (reply, users) => typeof cause === 'function' && safe(cause, reply, users);
assert('(4.1) the function exists in src/App.jsx, takes two arguments and needs nothing outside itself (it loads alone)', typeof cause === 'function' && cause.length === 2);
assert('(4.2) a cause in a question that offers a choice, the user never having said it: «ανασφάλεια για την τιμή ή δεν ξέρεις πού να πουλήσεις;», «Είναι ντροπή ή έλλειψη χρόνου;», «άγχος ή βαρεμάρα;»',
  c4('Τι σε κρατά — ανασφάλεια για την τιμή ή δεν ξέρεις πού να πουλήσεις;', U) === true && c4('Είναι ντροπή ή έλλειψη χρόνου;', U) === true && c4('Είναι άγχος ή βαρεμάρα;', U) === true);
assert('(4.3) NOT counted when the user said it («φοβάμαι» → «φόβος»), when the question offers no choice («Είναι φόβος;»), when the user said only another cause of the same family it is still new («απόρριψη»), when the cause is in a statement («Ο φόβος απόρριψης ή η ντροπή είναι συχνά.»), or when the choice has no cause («Κεριά ή σαπούνια;»)',
  c4('Είναι φόβος ή χρόνος;', ['Φοβάμαι να τους γράψω.']) === false && c4('Είναι η απόρριψη ή ο χρόνος;', ['Φοβάμαι να τους γράψω.']) === true && c4('Είναι φόβος;', U) === false && c4('Ο φόβος απόρριψης ή η ντροπή είναι συχνά.', U) === false && c4('Κεριά ή σαπούνια;', U) === false && c4('Θέλεις μεγάλα ή μικρά;', U) === false);
assert('(4.4) a choice question in a longer reply is found; nothing known → false, never an exception (empty, null, a number, no history, a history that is not an array)',
  c4('Το κατάλαβα. Τι σε εμποδίζει — ανασφάλεια ή τιμή;', U) === true && c4('', U) === false && c4(null, U) === false && c4(42, U) === false && c4('Είναι ντροπή ή χρόνος;', undefined) === true && c4('Είναι ντροπή ή χρόνος;', 'x') === true);

// ── (5) debugObserveLines ───────────────────────────────────────────────────────────────────────────────────────────────────
assert('(5.1) the function exists in src/App.jsx, takes one argument and needs nothing outside itself (it loads alone)', typeof obs === 'function' && obs.length === 1);
assert('(5.2) four lines, in this order, with these labels: INFO_QUESTION, INTRODUCED_BY_AURA, STAGE_A_STEP_QUESTION, CAUSE_IN_CHOICE — «LABEL: n»',
  typeof obs === 'function' && J(safe(obs, { infoQuestions: 3, introduced: 2, stepQuestions: 5, causeChoice: 1 })) === J(['INFO_QUESTION: 3', 'INTRODUCED_BY_AURA: 2', 'STAGE_A_STEP_QUESTION: 5', 'CAUSE_IN_CHOICE: 1']));
assert('(5.3) nothing known → zeros, never an exception; a value that is not a finite number counts as 0; whole numbers, at most 9999; and words never get through (the lines are the same with words fed into every field)',
  typeof obs === 'function' && J(safe(obs, undefined)) === J(['INFO_QUESTION: 0', 'INTRODUCED_BY_AURA: 0', 'STAGE_A_STEP_QUESTION: 0', 'CAUSE_IN_CHOICE: 0']) && J(safe(obs, { infoQuestions: 2.9, introduced: 123456, stepQuestions: -4, causeChoice: NaN })) === J(['INFO_QUESTION: 2', 'INTRODUCED_BY_AURA: 9999', 'STAGE_A_STEP_QUESTION: 0', 'CAUSE_IN_CHOICE: 0']) &&
    J(safe(obs, { infoQuestions: 'Θέλω κεριά', introduced: {a: 1}, stepQuestions: [3], causeChoice: null })) === J(['INFO_QUESTION: 0', 'INTRODUCED_BY_AURA: 0', 'STAGE_A_STEP_QUESTION: 0', 'CAUSE_IN_CHOICE: 0']) &&
    (safe(obs, { infoQuestions: 9999, introduced: 9999, stepQuestions: 9999, causeChoice: 9999 }) || []).every(l => l.length <= 33));

// ── (6) the wiring ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const REFS = ['infoQuestionsAsked', 'introducedByAura', 'stepQuestionsInA', 'causeInChoice'];
assert('(6.1) four refs, each declared ONCE as useRef(0) in the component, right after the reader of the other counters; one reader (debugObserveNow, one line) with the four keys, each from its own ref',
  REFS.every(r => count(raw, 'const ' + r) === 1 && new RegExp('\\n  const ' + r + ' *= useRef\\(0\\);').test(raw)) && count(raw, 'const debugObserveNow') === 1 &&
  raw.includes('const debugObserveNow = () => ({ infoQuestions: infoQuestionsAsked.current, introduced: introducedByAura.current, stepQuestions: stepQuestionsInA.current, causeChoice: causeInChoice.current });') &&
  /\n  const debugCountersNow = \(\) => \(\{[^\n]*\n(  \/\/[^\n]*\n)*  const infoQuestionsAsked/.test(raw));
assert('(6.2) each ref is reset in resetSession (a new session starts at 0): four assignments «.current = 0», each ONCE, right after the reset of roadAnswersFinal (an older check of the decision sheet looks for that line within 4000 characters of the start of resetSession, so the new lines come after it)',
  REFS.every(r => count(raw, '\n    ' + r + '.current = 0;\n') === 1) && /\n    roadAnswersFinal\.current = \[\];\n    infoQuestionsAsked\.current = 0;\n    introducedByAura\.current = 0;\n    stepQuestionsInA\.current = 0;\n    causeInChoice\.current = 0;\n    submitRound\.current = 0;/.test(raw));
const hook1 = raw.indexOf('detectsInfoQuestion(_uInfo.content');
assert('(6.3) the user\'s message: ONE hook, in generateResponse right after the counter of explicit requests, inside its own try — it adds 1 to infoQuestionsAsked when detectsInfoQuestion says so, and does nothing else',
  count(CODE, 'detectsInfoQuestion(') === 2 && hook1 > 0 && /try \{ const _uInfo = \[\.\.\.msgs\]\.reverse\(\)\.find\(m => m\.role === "user"\); if \(_uInfo && detectsInfoQuestion\(_uInfo\.content \|\| ""\)\) infoQuestionsAsked\.current \+= 1; \} catch \(e\) \{[^\n]*\}/.test(raw.slice(hook1 - 120, hook1 + 360)) &&
  hook1 > raw.indexOf('const _lastUserForReq') && hook1 < raw.indexOf('// TIMING FIX (causal-inventory audit — detectsMethodFailureSignal previously ran after the API'));
const hook2 = raw.indexOf('const _obsIntro = detectsIntroducedByAura(');
const H2 = hook2 > 0 ? raw.slice(raw.lastIndexOf('try {', hook2), raw.indexOf('} catch (e)', hook2) + 60) : '';
assert('(6.4) the reply: ONE hook, after the UNVERIFIED_FOUND check and before the gates snapshot, inside its own try — introducedByAura +1 when any of the four families is true; stepQuestionsInA +1 only with Stage A open AND the root not confirmed; causeInChoice +1; nothing else',
  hook2 > 0 && count(CODE, 'detectsIntroducedByAura(') === 2 && count(CODE, 'detectsStepOrObstacleQuestion(') === 2 && count(CODE, 'detectsCauseInChoiceQuestion(') === 2 &&
  H2.includes('const _obsUsers = msgs.filter(m => m && m.role === "user").map(m => m.content);') && H2.includes('if (_obsIntro.name || _obsIntro.price || _obsIntro.legal || _obsIntro.claim) introducedByAura.current += 1;') &&
  H2.includes('if (stageAActive.current && stageARef.current.stats.rootConfirmed !== 1 && detectsStepOrObstacleQuestion(_clean)) stepQuestionsInA.current += 1;') && H2.includes('if (detectsCauseInChoiceQuestion(_clean, _obsUsers)) causeInChoice.current += 1;') &&
  hook2 > raw.indexOf('unverifiedFoundClaims.current += 1;') && hook2 < raw.indexOf('// GATES DUE vs DELIVERED. Judged with the detectors that already exist'));
assert('(6.5) the four counters are READ by nothing but the reader of the panel: each ref name appears exactly as declared, raised once, reset once and read once (in debugObserveNow) — no note, no gate, no ctx, no prompt, no request reads them',
  REFS.every(r => count(CODE, r + '.current') === 3) && !/\b(infoQuestionsAsked|introducedByAura|stepQuestionsInA|causeInChoice)\b/.test(raw.slice(_i, _e)) && !/\b(infoQuestionsAsked|introducedByAura|stepQuestionsInA|causeInChoice|debugObserveNow|debugObserveLines)\b/.test(api));
const pa = raw.indexOf('{debugMode.current && ('), PANEL = pa >= 0 ? raw.slice(pa, raw.indexOf('{/* ── Open anchors ── */}', pa)) : '';
assert('(6.6) the panel (inside the ?debug=1 block): ONE block marked data-observe, AFTER the block of the other counters and BEFORE the road line; its first line says «παρατήρηση (όχι παραβίαση):» (these are not violations, so «καμία παραβίαση» above is not contradicted), then the four lines made by debugObserveLines(debugObserveNow())',
  PANEL.length > 1000 && count(PANEL, 'data-observe="1"') === 1 && count(PANEL, 'debugObserveLines(debugObserveNow())') === 1 && PANEL.includes('<div>παρατήρηση (όχι παραβίαση):</div>') && PANEL.includes('.map(t => (<div key={t}>{t}</div>))') &&
  PANEL.indexOf('data-counters="1"') > 0 && PANEL.indexOf('data-observe="1"') > PANEL.indexOf('data-counters="1"') && PANEL.indexOf('road: labels=') > PANEL.indexOf('data-observe="1"') && PANEL.indexOf('<div>παρατήρηση (όχι παραβίαση):</div>') > PANEL.indexOf('data-observe="1"') &&
  PANEL.indexOf('debugObserveLines(debugObserveNow())') > PANEL.indexOf('<div>παρατήρηση (όχι παραβίαση):</div>'));
assert('(6.7) the panel still paints counters only (the rules of test_round_trace_debug (6.7)): no «.content», no «displayText», no «.on», under 6000 characters; the old lines stand: the tally, «καμία παραβίαση» ONCE with its two conditions, the block of the other counters, the export button',
  !/\.content\b/.test(PANEL) && !/displayText/.test(PANEL) && !PANEL.includes('.on') && PANEL.length < 6000 && count(PANEL, 'καμία παραβίαση') === 1 &&
  PANEL.includes('Object.keys(violationCounts.current).length === 0 && debugCountersQuiet(debugCountersNow())') && PANEL.includes('debugCounterLines(debugCountersNow())') && PANEL.includes('Object.entries(violationCounts.current).map(([k, v]) => (') && PANEL.includes('onClick={exportTelemetry}'));
assert('(6.8) «καμία παραβίαση» is NOT decided by the new counters (they are observations, not violations): debugCountersQuiet and the line of the panel are as in α1',
  !fnOf(raw, 'debugCountersQuiet').includes('introduced') && !fnOf(raw, 'debugCountersQuiet').includes('infoQuestions') && fnOf(raw, 'debugCountersQuiet') !== '' && count(raw, 'debugCountersQuiet(') === 2);
assert('(6.9) the helpers and the hooks only COUNT: the functions have no console, no storage, no network, no «.current», no assignment; the hooks are inside a try that swallows an error; the new code never reaches recordTelemetry or the console',
  (() => { const bodies = ['detectsInfoQuestion', 'detectsIntroducedByAura', 'detectsStepOrObstacleQuestion', 'detectsCauseInChoiceQuestion', 'debugObserveLines'].map(n => fnOf(raw, n)).join('\n');
    return bodies.length > 3000 && !/(console|recordTelemetry|localStorage|sessionStorage|fetch|sendBeacon|XMLHttpRequest|window\.|document\.)/.test(bodies) && !/\.current\b/.test(bodies) && !/\+\+|--/.test(bodies); })() &&
  !/(console|recordTelemetry)/.test(H2) && /catch \(e\)/.test(raw.slice(hook1, hook1 + 360)) && /catch \(e\)/.test(H2));
{ const gs = CODE.indexOf('const generateResponse = useCallback(async'), ge = CODE.indexOf('\n  }, [', gs);
  const GEN = gs < 0 || ge < 0 ? '' : CODE.slice(gs, ge);
  assert('(6.10) the model never gets one: in generateResponse the new names appear ONLY in the two hooks (the counters and the detectors), never in the system text, a note or a message — and in the prompt and api/aura.js not at all',
    GEN.length > 100000 && count(GEN, 'infoQuestionsAsked') === 1 && count(GEN, 'introducedByAura') === 1 && count(GEN, 'stepQuestionsInA') === 1 && count(GEN, 'causeInChoice') === 1 && !/debugObserve|data-observe/.test(GEN) && !/detectsInfoQuestion|detectsIntroducedByAura|detectsStepOrObstacleQuestion|detectsCauseInChoiceQuestion/.test(raw.slice(_i, _e)));
}

// (12/12/2026) found by the mutations of this commit: nothing above ran the two hooks — (6.9) only looks for the word «catch». So the hooks are EXECUTED here, as they stand in src/App.jsx, with stand-ins for the refs: they count what they should,
// and an error — a detector that throws, a history that is not a list — never leaves the hook («an observer never affects a session»).
{ const a1 = raw.indexOf('try { const _uInfo = '), HOOK1 = a1 < 0 ? '' : raw.slice(a1, raw.indexOf('\n', a1));
  const a2 = hook2 < 0 ? -1 : raw.lastIndexOf('try {', hook2), HOOK2 = a2 < 0 ? '' : raw.slice(a2, raw.indexOf('\n', raw.indexOf('} catch (e)', hook2)));
  const boom = () => { throw new Error('boom'); };
  const run1 = (msgs, det) => { const r = { current: 0 }; try { new Function('msgs', 'detectsInfoQuestion', 'infoQuestionsAsked', HOOK1)(msgs, det, r); return r.current; } catch (e) { return 'THREW ' + e.message; } };
  const run2 = (clean, msgs, on, root, dets) => { const R = { i: { current: 0 }, s: { current: 0 }, c: { current: 0 } }, d = Object.assign({ intro, step, cause }, dets || {});
    try { new Function('msgs', '_clean', 'detectsIntroducedByAura', 'detectsStepOrObstacleQuestion', 'detectsCauseInChoiceQuestion', 'introducedByAura', 'stageAActive', 'stageARef', 'stepQuestionsInA', 'causeInChoice', HOOK2)(msgs, clean, d.intro, d.step, d.cause, R.i, { current: on }, { current: { stats: { rootConfirmed: root } } }, R.s, R.c); return R.i.current + ',' + R.s.current + ',' + R.c.current; } catch (e) { return 'THREW ' + e.message; } };
  const UM = U.map(c => ({ role: 'user', content: c })), REPLY = 'Υπάρχουν πλατφόρμες που το κάνουν εύκολο. Τι σε σταματάει; Είναι ντροπή ή έλλειψη χρόνου;';
  assert('(6.11) the two hooks, executed: the user\'s message counts 1 for a question about a way, 0 for a statement and 0 for no user message, and an error (a detector that throws, a history that is not a list) never leaves the hook; the reply counts 1,1,1 (introduced, step, cause) with Stage A open and the root not confirmed, the step question only then, nothing for a clean reply, and an error in one detector never leaves the hook or takes the counts of the others',
    HOOK1 !== '' && HOOK2 !== '' && typeof info === 'function' && typeof intro === 'function' && typeof step === 'function' && typeof cause === 'function' &&
    run1([{ role: 'assistant', content: 'Πες μου.' }, { role: 'user', content: 'Υπάρχει τρόπος να πουλάω κεριά online;' }], info) === 1 && run1([{ role: 'user', content: 'Υπάρχει τρόπος να πουλάω κεριά online;' }, { role: 'assistant', content: 'Πες μου.' }], info) === 1 &&
    run1([{ role: 'user', content: 'Υπάρχει τρόπος να πουλάω κεριά online;' }, { role: 'assistant', content: 'Πες μου.' }, { role: 'user', content: 'Έχω κεριά.' }], info) === 0 && run1([{ role: 'assistant', content: 'Πες μου.' }], info) === 0 &&
    run1([{ role: 'user', content: 'Υπάρχει τρόπος;' }], boom) === 0 && run1(null, info) === 0 && run1(undefined, info) === 0 && run1('not a list', info) === 0 &&
    run2(REPLY, UM, true, 0) === '1,1,1' && run2(REPLY, UM, false, 0) === '1,0,1' && run2(REPLY, UM, true, 1) === '1,0,1' && run2('Ξεκίνα με ό,τι έχεις.', UM, true, 0) === '0,0,0' &&
    run2(REPLY, UM, true, 0, { intro: boom }) === '0,0,0' && run2(REPLY, UM, true, 0, { step: boom }) === '1,0,0' && run2(REPLY, UM, true, 0, { cause: boom }) === '1,1,0' && run2(REPLY, null, true, 0) === '0,0,0' && run2(REPLY, undefined, true, 0) === '0,0,0');
}

// ── (7) nothing else moved ──────────────────────────────────────────────────────────────────────────────────────────────────
// UPDATED (14/12/2026, ⚑1, John): the file now also holds the three changes of the law-money note (auratests/law_money_note_undo.json: the block of two functions after stageAPreRootNotesHeld, the two lines of the call site in generateResponse, the one line of the dynamicSuffix array — a pure addition of 15 lines). They are taken out FIRST — the newest first — before all the others; what is left is the file the check reached before, so the check and its value are the same.
const LUNDO = JSON.parse(fs.readFileSync(path.join(__dirname, 'law_money_note_undo.json'), 'utf8'));
const UNDO = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'observers_undo.json'), 'utf8')); } catch (e) { return []; } })();
let OLD = raw; for (const [nw, old] of LUNDO) OLD = OLD.split(nw).join(old);
for (const [nw, old] of UNDO) OLD = OLD.split(nw).join(old);
assert('(7.1) each of the ' + UNDO.length + ' changes of this commit is in src/App.jsx exactly once, and with them taken out src/App.jsx is byte for byte the file of α1 (sha256 fb498657…) — nothing else changed',
  UNDO.length === 6 && UNDO.every(([nw]) => count(raw, nw) === 1) && sha(OLD) === 'fb498657fbefd5e62899d26144d24475db48685e768b172a9d8d85581e492a28');
{ const lit = new Function('return `' + raw.slice(_s, _e) + '`;')();
  assert('(7.2) the fixed prompt is 7e52268becda7360 (313386 characters), api/aura.js is 675564a7… byte for byte, and line 912 of src/App.jsx is the line of 76bf479 (287fb3ce5ee3c1fb)',
    sha(lit).slice(0, 16) === '7e52268becda7360' && lit.length === 313386 && sha(api) === '675564a7985438c86f068d9e475adffcce24b43488cf1e962b1de2b7b827c077' && sha(raw.split('\n')[911]).slice(0, 16) === '287fb3ce5ee3c1fb'); }
{ const SAME = { recordTelemetry: 'bc79a4b2654cf306', buildTesterExport: '33dde012fd3a3c4e', exportTesterData: 'd3ee9ebe10c78f7a', exportTelemetry: '6748d853759a752e', isRemoteTelemetryActive: '1bdbee7cd0b0a04b', storedTelemetryCount: '905d5655bd54bf28' };
  assert('(7.3) the telemetry (the record, the export, the remote switch) is byte for byte as before: recordTelemetry, buildTesterExport, exportTesterData, exportTelemetry, isRemoteTelemetryActive, storedTelemetryCount — the four numbers are not in the tester\'s file',
    Object.entries(SAME).every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h)); }
{ const SAME = { detectsUnsourcedOptionOffer: '18d338d909937113', detectsClaimAboutUser: 'fe282f745f8eea8c', detectsUnverifiedFoundClaim: '0f77faf545c1796f', detectOutputViolation: '1bb89a09349efb6f', detectsExplicitProductionRequest: 'dbadaa681b1b4e4c', parseRoadMap: '5884df0ee710d19f', parseThreeBeatShift: '7bceea7040494611',
    detectSafetySignal: '3c81e4ade048a1b3', detectsDangerFromOther: '59e2f828fda103fa', roundTraceLine: 'f89ff3a3afcd3ce1' };
  assert('(7.4) the detectors the other counters are fed by, the safety detectors and the round-trace line are byte for byte as before; and the two helpers of α1 are the same text as in α1',
    Object.entries(SAME).every(([n, h]) => fnOf(raw, n) !== '' && sha(fnOf(raw, n)).slice(0, 16) === h) && ['debugCounterLines', 'debugCountersQuiet'].every(n => fnOf(raw, n) !== '' && fnOf(raw, n) === fnOf(OLD, n))); }
assert('(7.5) the three switches keep their values: ROUND_NOTES_ON false, STAGE_A_ENABLED true, STAGE_A_COACH_OFFER false; and nothing is sent (REMOTE_TELEMETRY_ENABLED false)',
  /\nconst ROUND_NOTES_ON = false;\n/.test(raw) && /\nconst STAGE_A_ENABLED = true;\n/.test(raw) && /\nconst STAGE_A_COACH_OFFER = false;\n/.test(raw) && /\nconst REMOTE_TELEMETRY_ENABLED = false;/.test(raw));
assert('(7.6) the behaviour of the app did not move: the notes of every round are built from the same lists — the per-turn list of notes in generateResponse is as it was (…gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,) and the ctx functions do not name the new refs',
  CODE.includes('gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,') && !/(Ctx|Note)[^\n]*\b(infoQuestionsAsked|introducedByAura|stepQuestionsInA|causeInChoice)\b/.test(CODE));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
