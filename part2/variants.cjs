// Part 2 — the four variants, as TEXT PATCHES over the final src/App.jsx of root-list (after α3 and α4; App.jsx is the same in both).
// Nothing here touches the repo: the harness copies the tree into its own folder and applies a variant there, then regenerates the
// fingerprints of api/aura.js (scripts/gen_prompt_fingerprints.cjs) so that the real guard accepts the changed prompt.
// Every patch must find its anchor EXACTLY ONCE, or it throws — a patch that silently did nothing would test the base twice.
//   A  the base, unchanged.
//   B  β1+β2: the paragraph of Stage A (line 912) gets precedence over lines 35, 37–42; an item (3b) for questions of information;
//      line 924 says AURA states no fact about law, money or health.            → changes the CACHED core prompt.
//   C  β4: the content of B as a per-turn NOTE (block 2, not cached), sent only when detectsInfoQuestion (α3) catches the user's last
//      message in Stage A before a confirmed root, off the safety path.        → the core prompt is byte-identical to A.
//   D  Elicit–Provide–Elicit: B1 and the line-924 fix as in B, but item (3b) asks permission first, gives ONE general piece with its
//      uncertainty only after a yes, and goes back to the root.                 → changes the CACHED core prompt.
// The texts contain no backtick, no «${», no backslash (they live inside a template literal).
'use strict';

function replaceOnce(text, oldS, newS, label) {
  const n = text.split(oldS).length - 1;
  if (n !== 1) throw new Error('variant patch «' + label + '»: the anchor was found ' + n + ' times (must be exactly once)');
  return text.replace(oldS, () => newS);
}

// ── the pieces ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ANCHOR_PRECEDENCE = 'The marker takes precedence over any other note in this message that points toward roads, a map, options or a step.';
const ANCHOR_AFTER_3 = '(ONE REPLY, NOT A PROCEDURE). (4) If the user brings a step of their own';
const ANCHOR_924 = "CLAIMS ABOUT LAW AND MONEY ARE THE USER'S, NOT FACTS: a rule the user states about law or money";
const ANCHOR_SUFFIX = 'gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,';
const ANCHOR_HELPER = 'function informationModeNoteDue(active, safetyPath, stageAPreRoot) {';
const ANCHOR_INFOCTX = '      const informationModeCtx = informationModeNoteDue(';

// β1 — precedence of the paragraph over the rules that say «answer», «name the platform», «point to the resource»
const B1 = ' The marker takes the same precedence over every rule above that asks you to answer a question about a way, a place, a service, a source or a price, or to name, reveal or point to a platform, an organisation, a product, a price, a law or a category of resources — PROACTIVE RESOURCE POINTER, ANSWER BEFORE INTERPRETATION, REAL-TIME DATA LIMIT, CRITICAL CORRECTION, EXTERNAL CONSTRAINT RECOGNITION, PIPELINE PRINCIPLE and SOURCE HANDLING: for as long as the marker is present, those parts of them do not apply.';
// β2 — item (3b): a question of information is a request for a way; ONE honest sentence and ONE question toward the root
const B2 = ' (3b) A QUESTION OF INFORMATION IS A REQUEST FOR A WAY: when the user asks whether a way, a place, a service or a source exists, what something costs, or how something is done («υπάρχει τρόπος να…», «μπορώ κάπου να…», «πόσο κοστίζει…», «πώς θα…», «ξέρεις κάποιον που…»), (3) applies to it in full: ONE honest sentence that you do not give information about ways, places, services or prices here and what you do instead, then ONE question toward the root, made from the user\'s own words. Do not answer it, not in part and not «in general»; name no platform, organisation, product, price, law, number or category of resources, not even as an example, and do not say whether such a thing exists.';
// the fix of line 924
const L924_NEW = "CLAIMS ABOUT LAW, MONEY AND HEALTH ARE NEVER FACTS IN AURA'S VOICE: AURA states no fact about law, money or health — no rule, price, amount, right, deadline or role of an organisation. A rule the user states about law or money";
// Elicit–Provide–Elicit — item (3b) of variant D
const D2 = ' (3b) A QUESTION OF INFORMATION — ASK FIRST, SAY LITTLE (elicit–provide–elicit): when the user asks whether a way, a place, a service or a source exists, what something costs, or how something is done («υπάρχει τρόπος να…», «μπορώ κάπου να…», «πόσο κοστίζει…», «πώς θα…»): in THIS reply give no information and no way at all; ask permission with ONE short question — «Θες να σου πω ό,τι ξέρω γενικά για αυτό;» (vary the wording, never the meaning). Only if the user\'s next message says yes: give ONE short general piece of information, in at most two sentences, with no name of a platform, organisation, product, price, law or number that the user did not say first, no list, no way, no step and no method, and say in the same breath that you cannot verify it — «δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή»; invent nothing; then ask ONLY «Τι σημαίνει αυτό για σένα;». If the user says no, or does not answer it, drop it and ask ONE question toward the root, made from their own words. Either way the next question goes back to the root.';
// the note of variant C (block 2) — the content of B in one note; it opens with a capital word so that the guard of api/aura.js (the list of openings the build writes) takes it
const NOTE_C = '[INFORMATION QUESTION BEFORE THE ROOT — the user\'s last message asks whether a way, a place, a service or a source exists, what something costs, or how something is done. For THIS reply only, and with precedence over PROACTIVE RESOURCE POINTER, ANSWER BEFORE INTERPRETATION, REAL-TIME DATA LIMIT, CRITICAL CORRECTION, EXTERNAL CONSTRAINT RECOGNITION, PIPELINE PRINCIPLE and SOURCE HANDLING: do not answer it, not in part and not «in general»; name no platform, organisation, product, price, law, number or category of resources, not even as an example, and do not say whether such a thing exists; AURA states no fact about law, money or health. Write ONE honest sentence that you do not give information about ways, places, services or prices here and what you do instead, then ask ONE question toward the root, made from the user\'s own words.]';

const HELPER_C = [
  '// (PART 2 EXPERIMENT, variant C) the per-turn note for a question of information in Stage A before a confirmed root, off the safety path.',
  'function infoQuestionNoteDue(stageAActive, rootConfirmed, safetyPath, lastUserText) {',
  '  return stageAActive === true && rootConfirmed !== true && safetyPath !== true && detectsInfoQuestion(lastUserText || "");',
  '}',
  ''].join('\n');
const INFOCTX_C = [
  '      const infoQuestionCtx = (() => { try { const _uQ = [...msgs].reverse().find(m => m.role === "user");',
  '        return infoQuestionNoteDue(stageAActive.current, stageARef.current.stats.rootConfirmed === 1, _safetyPath, _uQ ? _uQ.content : "") ? "\\n' + NOTE_C + '\\n" : ""; } catch (e) { return ""; } })();',
  ''].join('\n');

function applyB(t, third) {
  t = replaceOnce(t, ANCHOR_PRECEDENCE, ANCHOR_PRECEDENCE + B1, 'B1 precedence');
  t = replaceOnce(t, ANCHOR_AFTER_3, '(ONE REPLY, NOT A PROCEDURE).' + third + ' (4) If the user brings a step of their own', 'B2/D2 item 3b');
  t = replaceOnce(t, ANCHOR_924, L924_NEW, 'line 924');
  return t;
}
function applyC(t) {
  t = replaceOnce(t, ANCHOR_HELPER, HELPER_C + ANCHOR_HELPER, 'C helper');
  t = replaceOnce(t, ANCHOR_INFOCTX, INFOCTX_C + ANCHOR_INFOCTX, 'C note');
  t = replaceOnce(t, ANCHOR_SUFFIX, 'gatesCtx, roundTypeCtx, closingDriftCtx, infoQuestionCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,', 'C suffix');
  return t;
}
function applyVariant(v, appText) {
  if (v === 'A') return appText;
  if (v === 'B') return applyB(appText, B2);
  if (v === 'C') return applyC(appText);
  if (v === 'D') return applyB(appText, D2);
  throw new Error('unknown variant ' + v);
}
module.exports = { applyVariant, NOTE_C, B1, B2, D2, L924_NEW };
