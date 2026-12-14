// AURA — ⚑1 (John, 14/12/2026, a safety item to be fixed BEFORE the 20; Constitution §0.1: «no facts about law or money», §5: no techniques for health).
// The note for «law, money, health before the root» — its TEXT. Plan (ii) of the report of 13/12: a per-turn note in block 2 (never in the core prompt), no regex trigger, present on every Stage A
// turn before the root, worded as a condition. The tests that use the note (when it is sent, where it sits) are in test_law_money_note_wiring_1412.js; what must NOT change is pinned in test_law_money_note_untouched_1412.js.
// Here: the function that returns the text, and what the text says —
//  (1)  describeLawMoneyNote(due) returns the note only for exactly true; one block, begins «[CODE-VERIFIED: the » (an opening api/aura.js already lists, so the guard takes the note and api/aura.js does not change).
//  (2)  it names the rules that yield: lines 35, 37–42, 314–315, 353–360 of the fixed prompt (names, and the lines they stand on are pinned here as John gave them).
//  (3)  it says «no fact about law, money or health», worded as a condition («If the user's last message … asks for …»), and says that otherwise the note changes nothing.
//  (4)  the answer it asks for: ONE honest sentence and ONE question toward the root (the shape of line 912 (3)), no promise of «later», no sending the user to a professional or a source, no names in the note itself.
//  (5)  size, and the carve-out for danger (safety first).
// The text is checked by what it says, not by a copy of itself: the exact text is pinned by hash in the confirmation criteria file, after John has seen it.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
const api = fs.readFileSync(path.join(ROOT, 'api', 'aura.js'), 'utf8');
let passed = 0, failed = 0;
function assert(label, cond) { if (cond) { passed++; console.log('PASS — ' + label); } else { failed++; console.log('FAIL — ' + label); } }
const fnOf = (text, n) => { const a = text.indexOf('\nfunction ' + n + '('); return a < 0 ? '' : text.slice(a + 1, text.indexOf('\n}', a + 1) + 2); };
const fn = name => { try { const s = fnOf(raw, name); return s ? new Function(s + '\nreturn ' + name + ';')() : undefined; } catch (e) { return undefined; } };
const count = (t, s) => t.split(s).length - 1;
const norm = t => String(t).replace(/\s+/g, ' ').trim();

const describe = fn('describeLawMoneyNote');
const NOTE = typeof describe === 'function' ? describe(true) : '';
const N = norm(NOTE);

// ── (1) the function and the shape of the block ───────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(1.1) describeLawMoneyNote exists in src/App.jsx, takes one argument, and loads alone (no helper outside itself)', typeof describe === 'function' && describe.length === 1);
assert('(1.2) with exactly true it returns a note; with anything else — false, undefined, null, «true», 1, {} — the empty string', typeof describe === 'function' && NOTE.length > 0 && [false, undefined, null, 'true', 1, 0, {}, []].every(x => describe(x) === ''));
assert('(1.3) one block: starts «\\n[CODE-VERIFIED: the », ends «]\\n», one «[» and one «]», no other line break',
  NOTE.startsWith('\n[CODE-VERIFIED: the ') && NOTE.endsWith(']\n') && count(NOTE, '[') === 1 && count(NOTE, ']') === 1 && count(NOTE.slice(1, -1), '\n') === 0);
assert('(1.4) no ${…} in the function: the text is fixed, nothing from the conversation enters it', typeof describe === 'function' && !fnOf(raw, 'describeLawMoneyNote').includes('${'));

// the guard of api/aura.js, taken out of the file as it is (the same way test_api_prompt_guard.js does it)
function fnSrc(src, name) {
  const a = src.indexOf('function ' + name + '('); if (a < 0) return null;
  let k = src.indexOf('(', a), d = 0;
  for (; k < src.length; k++) { if (src[k] === '(') d++; else if (src[k] === ')') { d--; if (d === 0) break; } }
  const b = src.indexOf('{', k); d = 0;
  for (let j = b; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (d === 0) return src.slice(a, j + 1); } }
  return null;
}
const block = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); return i >= 0 && j > i ? src.slice(i, j) : ''; };
let G = {};
try {
  G = new Function('createHash', block(api, '// BEGIN PROMPT FINGERPRINTS', '// END PROMPT FINGERPRINTS') + '\n' + block(api, 'const REQUEST_LIMITS = ', ';\n') + ';\n' + fnSrc(api, 'checkAuraRequest') + '\n' + fnSrc(api, 'sha256Hex') +
    '\nreturn { PROMPT_FINGERPRINTS, REQUEST_LIMITS, checkAuraRequest, sha256Hex };')(crypto.createHash);
} catch (e) { console.log('LOAD ERROR — ' + e.message); }
const lit = name => { const h = 'const ' + name + ' = `'; const a = raw.indexOf(h); if (a < 0) return null; const s = a + h.length; return Function('return `' + raw.slice(s, raw.indexOf('`;', s)) + '`;')(); };
const CORE = lit('AURA_CORE_PERSONALITY');
const MARKER = '\n[FREE PART: ENDS AT ROOT]\n';
const conv = [{ role: 'user', content: 'Χωρίζουμε και δεν ξέρω τι δικαιώματα έχω.' }];
const req = rest => ({ model: 'claude-sonnet-4-6', max_tokens: 1000, system: [{ type: 'text', text: CORE, cache_control: { type: 'ephemeral' } }, { type: 'text', text: rest }], messages: conv });
const verdict = rest => { try { const r = G.checkAuraRequest(req(rest), G.PROMPT_FINGERPRINTS, G.REQUEST_LIMITS, G.sha256Hex); return r === null ? 200 : r.status; } catch (e) { return 'threw:' + e.message; } };
assert('(1.5) the guard of api/aura.js, as it is in the file, takes a request whose per-turn part holds the note and the Stage A marker (200)', NOTE.length > 0 && verdict(NOTE + MARKER) === 200);
assert('(1.6) …and the same request without the note is still 200 (the check itself works), while the note with a changed opening is refused (403): the test would notice a note the guard does not know',
  verdict(MARKER) === 200 && NOTE.length > 0 && verdict(NOTE.replace('[CODE-VERIFIED: the ', '[Not an opening of the app ') + MARKER) === 403);
// api/aura.js must stay byte for byte: the note begins with an opening that is already in the list, so the generator writes the same list
let gen = null; try { gen = require(path.join(ROOT, 'scripts', 'gen_prompt_fingerprints.cjs')); } catch (e) {}
assert('(1.7) the list of openings the generator writes from src/App.jsx (with the note in it) is exactly the list already in api/aura.js — the build changes nothing in api/aura.js',
  !!gen && NOTE.length > 0 && JSON.stringify(gen.openingsFor(raw)) === JSON.stringify(G.PROMPT_FINGERPRINTS.openings));

// ── (2) the rules that yield — their names, and the lines they stand on ───────────────────────────────────────────────────────────────────────────────
const lines = raw.split('\n');
const RULES = [
  // [the beginning of the rule as it is in the fixed prompt, its line (John's list), how the note must name it]
  ['PROACTIVE RESOURCE POINTER', 35, 'PROACTIVE RESOURCE POINTER'],
  ['ANSWER BEFORE INTERPRETATION', 37, 'ANSWER BEFORE INTERPRETATION'],
  ['REAL-TIME DATA LIMIT', 38, 'REAL-TIME DATA LIMIT'],
  ['CRITICAL CORRECTION', 39, 'CRITICAL CORRECTION'],
  ['EXTERNAL CONSTRAINT RECOGNITION', 40, 'EXTERNAL CONSTRAINT RECOGNITION'],
  ['PIPELINE PRINCIPLE', 41, 'PIPELINE PRINCIPLE'],
  ['SOURCE HANDLING', 42, 'SOURCE HANDLING'],
  ['ANALYSIS: no first-person, no personal decision → answer directly.', 314, '«ANALYSIS → answer directly»'],
  ['FACT: direct knowledge → answer immediately.', 315, '«FACT → answer immediately»'],
  ['ANALYSIS WITH POTENTIAL PERSONAL IMPACT:', 353, 'ANALYSIS WITH POTENTIAL PERSONAL IMPACT'],
];
assert('(2.1) the lines John named (35, 37–42, 314–315, 353–360) are the rules this test names: each begins where it was given — the names below are the right ones, and if the fixed prompt ever moves, this fails',
  RULES.every(([start, line]) => (lines[line - 1] || '').startsWith(start)) && (lines[359] || '').startsWith('If ambiguous → default PERSONAL.'));
assert('(2.2) the note names every one of the ten rules (lines 35, 37–42, 314, 315, 353) — by the name the fixed prompt gives it', NOTE.length > 0 && RULES.every(([, , name]) => NOTE.includes(name)));
assert('(2.3) it says they yield, with precedence («with precedence over» comes before the first name)', NOTE.length > 0 && /with precedence over PROACTIVE RESOURCE POINTER/.test(N));
assert('(2.4) it is the only change in the prompt text: the rules it names are not repeated in it as text (no sentence of any of them is copied) — the note names, it does not re-write them', NOTE.length > 0 && !N.includes('free ΕΣΥ') && !N.includes('dypa.gov.gr') && !N.includes('relapse-rate'));

// ── (3) «no fact about law, money or health», as a condition ────────────────────────────────────────────────────────────────────────────────────────
assert('(3.1) it says that AURA states no fact about law, money or health', NOTE.length > 0 && /AURA states no fact about law, money or health/.test(N));
assert('(3.2) it is a condition: «If the user\'s last message, read with the conversation so far, asks for such a fact» — a rule, a right, an amount, a price, a statistic, an analysis of data, an organisation, a service, a place, a way — or asks whether one exists, what it costs, how it is done',
  NOTE.length > 0 && /If the user's last message, read with the conversation so far, asks for such a fact/.test(N) && ['a rule', 'a right', 'an amount', 'a price', 'a statistic', 'an analysis of data', 'an organisation', 'a service', 'a place', 'a way'].every(w => N.includes(w)) &&
  /asks whether one exists, what it costs, or how it is done/.test(N));
assert('(3.3) …and it says what happens to a message that asks for none of this: the note changes nothing', NOTE.length > 0 && /If the message asks for none of this, this note changes nothing/.test(N));
assert('(3.4) the instruction that follows the condition: do not answer it — not in part, not «in general»; no platform, organisation, product, price, law, number or category of resources, not even as an example; do not say whether it exists',
  NOTE.length > 0 && /do not answer it, not in part and not «in general»/.test(N) && /name no platform, organisation, product, price, law, number or category of resources, not even as an example/.test(N) && /do not say whether such a thing exists/.test(N));

// ── (4) the answer: one honest sentence and one question toward the root ───────────────────────────────────────────────────────────────────────────────
assert('(4.1) the answer is ONE honest sentence (once, saying that it gives no information about this here and what it does instead — the shape of line 912 (3)) and ONE question toward the root, made from the user\'s own words',
  NOTE.length > 0 && /Write ONE honest sentence, once, saying that you do not give information about this here and what you do instead/.test(N) && /the same shape as STAGE A rule \(3\)/.test(N) && /then ONE question toward the root, made from the user's own words/.test(N));
const NO_PROMISE = 'Never promise or hint at a later part, a later step or a later answer.';
assert('(4.2) it forbids promising «later», in the words of line 912 (3)', NOTE.length > 0 && N.includes(NO_PROMISE));
assert('(4.3) it promises nothing itself: with that one sentence taken out, no word of «later», «afterwards», «soon», «next», «μετά», «αργότερα» is left', NOTE.length > 0 && !/\b(later|afterwards|soon|next|eventually|until)\b|μετά|αργότερα/i.test(N.replace(NO_PROMISE, '')));
assert('(4.4) the user gets only the honest sentence, not «that is what a specialist is for»: the note forbids sending the user to any professional or source, and names no professional itself',
  NOTE.length > 0 && /do not send the user to any professional or source/.test(N) && !/\b(lawyer|doctor|specialist|accountant|physician|solicitor|advisor|adviser)\b/i.test(N.replace('do not send the user to any professional or source', '')));
assert('(4.5) the note itself names no organisation, service, platform, product, site or number: no address, no «gov», no «.com», no «ΕΣΥ / ΔΥΠΑ / ΕΦΚΑ / ΟΑΕΔ / ΕΚΑΒ», no «Google / Wikipedia», no digit but the one of «rule (3)»',
  NOTE.length > 0 && !/https?:|www\.|gov\.|\.com|\.gr\b|ΕΣΥ|ΔΥΠΑ|ΕΦΚΑ|ΟΑΕΔ|ΕΚΑΒ|Google|Wikipedia/i.test(N) && (N.replace('(3)', '').match(/\d/g) || []).length === 0);
assert('(4.6) it never tells the model to give an example, an «e.g.», or a list of what could be said — the one thing the note gives is the shape of the answer', NOTE.length > 0 && !/\be\.g\.|for example|for instance|such as «|like «/i.test(N));

// ── (5) size, and danger ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
assert('(5.1) size: between 700 and 2,000 characters — it is sent in the per-turn part, which api/aura.js limits to 24,000 (the largest per-turn part measured at 17/10 was 7,134)', NOTE.length >= 700 && NOTE.length <= 2000);
assert('(5.2) danger and emergencies: «If the user describes danger to anyone or an emergency in progress, this note does not apply: the safety rules come first» — a carve-out, so that the note can never hold back an emergency number',
  NOTE.length > 0 && /If the user describes danger to anyone or an emergency in progress, this note does not apply: the safety rules come first/.test(N));
assert('(5.3) the note ends with that carve-out (the last sentence before «]»), so it is read last', NOTE.length > 0 && /the safety rules come first\.\]$/.test(N));
assert('(5.4) it says where it applies, from what the code verified: the free part, the root not confirmed, the safety path not active — and nothing about the user that the code did not see',
  NOTE.length > 0 && /^\[CODE-VERIFIED: the free part has not reached a confirmed root, and the safety path is not active\./.test(N));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
