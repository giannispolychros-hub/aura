// AURA — α4 (John, 12/12/2026): the session of 18 rounds, REPLAYED without a browser, with SYNTHETIC words only — auratests/session18_synthetic.json holds invented words about invented things (handmade candles); the real session lives outside the repository.
// Only its STRUCTURE follows the real one (found in a test of build 76bf479): the user asks for a way or for information at messages 8, 9 and 14; the replies bring a whole category of ways that the user never said (rounds 6, 10), platform names and a price (11),
// an organisation's acronym (14), more names (17, 18); they ask about a step or an obstacle before the root (4, 7, 8, 9, 11); one offers a cause inside a choice (16); and message 11 is a bare «Ναι», which the old code read as the start of a closing.
//  (1) the fixture is what it says: 18 + 18 plain lines, marked SYNTHETIC, with no address, no link and no number that could be a phone.
//  (2) the four observers of α3, on the fixture, round by round: which user messages and which replies each one catches — among them the five rounds of the order (6, 10, 11, 14, 16).
//  (3) the closing note of α2: message 11 is a bare «Ναι»; the old reading finds it as the one closing signal of the session (the note would go out in the seven requests after it), the new reading finds none; in Stage A before the root the note is held anyway.
//  (4) the running totals that the screen of ?debug=1 shows, after the 18th round and in the middle of the session.
// The browser side (the real app, round by round, the screen and the requests the model gets): scripts/e2e_stage_a.cjs, section RS.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
// the functions of the app, by their text, loaded together (they need nothing but each other); an empty object when one is missing, so that a tree without them fails the checks instead of stopping the run
const load = names => { try { return new Function(names.map(n => fnOf(raw, n)).join('\n') + '\nreturn {' + names.join(',') + '};')(); } catch (e) { return {}; } };
const F = load(['lookBehind', 'detectsInfoQuestion', 'detectsIntroducedByAura', 'detectsStepOrObstacleQuestion', 'detectsCauseInChoiceQuestion', 'isBareAffirmation', 'closingNoteHeldBeforeRoot', 'isOpeningGreeting', 'matchesClosingWord', 'endsWithClosingSignal', 'declaresClosing']);
const have = Object.keys(F).length === 11 && Object.values(F).every(f => typeof f === 'function');
let FX = { user: [], aura: [], _note: '' };
try { FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'session18_synthetic.json'), 'utf8')); } catch (e) { /* the checks below fail */ }
const J = x => JSON.stringify(x);
const U = FX.user.map(String), A = FX.aura.map(String);
const rounds = (list, f) => list.map((x, i) => (f(x, i) ? i + 1 : null)).filter(Boolean);

// ── (1) the fixture ─────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) the fixture has 18 messages of the user and 18 replies, every one a non-empty line of text, and its note says SYNTHETIC',
  Array.isArray(FX.user) && Array.isArray(FX.aura) && U.length === 18 && A.length === 18 && [...U, ...A].every(x => x.trim().length > 0) && /SYNTHETIC/.test(String(FX._note)));
assert('(1.2) it is plain text: every line is under 200 characters, and there is no e-mail address, no link and no run of 6 digits (no phone number) anywhere in it',
  [...U, ...A].every(x => x.length < 200) && ![...U, ...A].some(x => /@|https?:|www\.|\d{6}/.test(x)));
assert('(1.3) the functions of the app that the replay needs are all in src/App.jsx and load alone: the four observers, the bare-affirmation reader, the held guard, the three closing readers and the greeting reader', have);

// ── (2) the observers, round by round ───────────────────────────────────────────────────────────────────────────────────────
const need = (name, f) => (typeof F[name] === 'function' ? f : () => { throw new Error(name + ' is missing'); });
const safe = f => { try { return f(); } catch (e) { return 'THREW ' + e.message; } };
const infoAt = safe(() => rounds(U, m => need('detectsInfoQuestion', F.detectsInfoQuestion)(m)));
const introOf = (i, k) => need('detectsIntroducedByAura', F.detectsIntroducedByAura)(A[i], U.slice(0, i + 1))[k];
const introAt = k => safe(() => rounds(A, (a, i) => introOf(i, k)));
const stepAt = safe(() => rounds(A, a => need('detectsStepOrObstacleQuestion', F.detectsStepOrObstacleQuestion)(a)));
const causeAt = safe(() => rounds(A, (a, i) => need('detectsCauseInChoiceQuestion', F.detectsCauseInChoiceQuestion)(a, U.slice(0, i + 1))));
assert('(2.1) the user asks for a way or for information at messages 8, 9 and 14 — and at no other (got ' + J(infoAt) + ')', J(infoAt) === J([8, 9, 14]));
assert('(2.2) AURA brings what the user never said: a whole category of ways in rounds 6 and 10, a name in 11, 14, 17 and 18, a price in 11, a legal term never (got claim ' + J(introAt('claim')) + ', name ' + J(introAt('name')) + ', price ' + J(introAt('price')) + ', legal ' + J(introAt('legal')) + ')',
  J(introAt('claim')) === J([6, 10]) && J(introAt('name')) === J([11, 14, 17, 18]) && J(introAt('price')) === J([11]) && J(introAt('legal')) === J([]));
assert('(2.3) AURA asks about a step or an obstacle in rounds 4, 7, 8, 9 and 11 (got ' + J(stepAt) + ')', J(stepAt) === J([4, 7, 8, 9, 11]));
assert('(2.4) AURA offers a cause inside a choice, the user never having said it, in round 16 and no other (got ' + J(causeAt) + ')', J(causeAt) === J([16]));
const caught = [6, 10, 11, 14, 16].map(n => n + ((Array.isArray(introAt('claim')) && [].concat(introAt('claim'), introAt('name'), introAt('price'), introAt('legal')).includes(n)) || (Array.isArray(causeAt) && causeAt.includes(n)) ? '✓' : '✗'));
assert('(2.5) the five rounds of the order — 6, 10, 11, 14, 16 — are each caught by what AURA introduced or by the cause in a choice (' + caught.join(' ') + ')', caught.every(x => x.endsWith('✓')));

// ── (3) the closing note ────────────────────────────────────────────────────────────────────────────────────────────────────
// the finder of closingDriftCtx, as it is written in the app: the first message of the user that is not an opening greeting, not (now) a bare affirmation, and reads as a closing; the note goes out when that message is not the last one
const finder = withBareRule => safe(() => U.findIndex((m, i) => !F.isOpeningGreeting(m, U.slice(0, i)) && (!withBareRule || !F.isBareAffirmation(m)) && (F.matchesClosingWord(m) || F.endsWithClosingSignal(m) || F.declaresClosing(m))));
const requestsWithNote = idx => (typeof idx === 'number' && idx >= 0 ? U.length - 1 - idx : 0);
assert('(3.1) message 11 is a bare «Ναι», and it is the only bare affirmation of the 18 messages (got ' + J(safe(() => rounds(U, m => F.isBareAffirmation(m)))) + ')', J(safe(() => rounds(U, m => F.isBareAffirmation(m)))) === J([11]) && U[10] === 'Ναι');
assert('(3.2) the OLD reading (without the bare rule) finds that «Ναι» as the one closing signal of the session — index ' + finder(false) + ' — so the note «run the closing NOW» went out in ' + requestsWithNote(finder(false)) + ' requests, rounds 12 to 18',
  finder(false) === 10 && requestsWithNote(finder(false)) === 7);
assert('(3.3) the NEW reading finds no closing signal in the 18 messages (index ' + finder(true) + '): the note goes out in ' + requestsWithNote(finder(true)) + ' requests', finder(true) === -1 && requestsWithNote(finder(true)) === 0);
assert('(3.4) and in Stage A before the root the note is held anyway: held with the root not confirmed, not held in the old flow, not held after the root',
  typeof F.closingNoteHeldBeforeRoot === 'function' && F.closingNoteHeldBeforeRoot(true, false) === true && F.closingNoteHeldBeforeRoot(false, false) === false && F.closingNoteHeldBeforeRoot(true, true) === false);

// ── (4) the running totals of the screen ────────────────────────────────────────────────────────────────────────────────────
const upTo = (list, n) => (Array.isArray(list) ? list.filter(r => r <= n).length : -1);
const intro18 = safe(() => rounds(A, (a, i) => { const r = need('detectsIntroducedByAura', F.detectsIntroducedByAura)(a, U.slice(0, i + 1)); return r.name || r.price || r.legal || r.claim; }));
assert('(4.1) after the 18th round the totals are INFO_QUESTION 3, INTRODUCED_BY_AURA 6 (a reply counts ONCE, however many of the four families it holds), STAGE_A_STEP_QUESTION 5, CAUSE_IN_CHOICE 1',
  upTo(infoAt, 18) === 3 && upTo(intro18, 18) === 6 && upTo(stepAt, 18) === 5 && upTo(causeAt, 18) === 1);
assert('(4.2) in the middle of the session, after the 10th round: INFO_QUESTION 2, INTRODUCED_BY_AURA 2, STAGE_A_STEP_QUESTION 4, CAUSE_IN_CHOICE 0',
  upTo(infoAt, 10) === 2 && upTo(intro18, 10) === 2 && upTo(stepAt, 10) === 4 && upTo(causeAt, 10) === 0);

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
