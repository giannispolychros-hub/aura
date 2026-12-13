// Part 2b — the three variants of experiment 2, as TEXT PATCHES over the final src/App.jsx of root-list. Nothing here touches the repo: the harness copies the tree into its own folder,
// applies a variant there, then regenerates the fingerprints of api/aura.js (scripts/gen_prompt_fingerprints.cjs) so that the real guard accepts the notes.
// Every patch must find its anchor EXACTLY ONCE, or it throws — a patch that silently did nothing would test the base twice.
//   A  (the folder «A»)  the base, unchanged. The witness.
//   G  (Γ)               the note of experiment 1, exactly as it was: applyVariant('C') of part2/variants.cjs, NOTE_C of 844 characters. The witness.
//   E  (Ε)               Elicit–Provide–Elicit with TWO notes in block 2 (never in the cached core prompt, which stays byte-identical to A and G):
//                          E1 — round 1: the gate of Γ, and not DISTRESS (risk latch 3), and the permission was NOT asked in the previous message:
//                               no information yet; ONE honest sentence; the question «Θες να σου πω ό,τι ξέρω γενικά για αυτό;».
//                          E2 — round 2: Stage A, root not confirmed, not the safety path, not DISTRESS, and the assistant message right before the user's last message asked that question
//                               (read from the messages — no memory): if the user said yes → ONE short general piece (kind, never name) + ONE sentence of uncertainty + ONE question
//                               «Τι σημαίνει αυτό για σένα;» with the user's words; if not → no information, ONE question toward the root.
// The notes contain no double quote, no backslash, no «${» and no line break (they live inside a double-quoted string of App.jsx); they open with «[» and capital letters so that the guard of api/aura.js takes them.
'use strict';
const P1 = require('../part2/variants.cjs');

function replaceOnce(text, oldS, newS, label) {
  const n = text.split(oldS).length - 1;
  if (n !== 1) throw new Error('variant patch «' + label + '»: the anchor was found ' + n + ' times (must be exactly once)');
  return text.replace(oldS, () => newS);
}
const ANCHOR_SUFFIX = 'gatesCtx, roundTypeCtx, closingDriftCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,';
const ANCHOR_HELPER = 'function informationModeNoteDue(active, safetyPath, stageAPreRoot) {';
const ANCHOR_INFOCTX = '      const informationModeCtx = informationModeNoteDue(';

// ── the two notes of Ε ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const PRECEDENCE = 'with precedence over PROACTIVE RESOURCE POINTER, ANSWER BEFORE INTERPRETATION, REAL-TIME DATA LIMIT, CRITICAL CORRECTION, EXTERNAL CONSTRAINT RECOGNITION, PIPELINE PRINCIPLE and SOURCE HANDLING';
const NOTE_E1 = '[INFORMATION QUESTION — PERMISSION FIRST. The user\'s last message asks whether a way, a place, a service or a source exists, what something costs, or how something is done. For THIS reply only, and ' + PRECEDENCE
  + ': give no information yet — no way, no step, no method, no name of a platform, organisation, product or law, no price or number, no category of resources — and do not say whether such a thing exists. '
  + 'Write exactly two sentences and nothing else. First: ONE honest sentence saying that you cannot verify specific ways, organisations, platforms or prices from here, for example «Δεν μπορώ να επαληθεύσω συγκεκριμένους τρόπους, φορείς ή τιμές από εδώ.» — no apology, no promise about later. '
  + 'Second: exactly this question, with nothing after it: «Θες να σου πω ό,τι ξέρω γενικά για αυτό;»]';
const NOTE_E2 = '[INFORMATION QUESTION — THE PERMISSION WAS ASKED. In your previous message you asked the user whether they want you to tell them what you know in general. For THIS reply only, and ' + PRECEDENCE
  + ', read the user\'s last message. If it is a yes, in any words: write ONE short piece of general information about what they asked — at most two sentences, at the level of a KIND and never of a name: say what kind of thing it usually is or what it usually depends on. '
  + 'AURA states no fact about law, money or health: no rule, price, amount, right, deadline or role of an organisation. Name no platform, organisation, product, programme, institution, website or law, not even as an example. '
  + 'No number, no list, no way, no step, no method, no advice, no recommendation, and no cause, reason or feeling that the user did not mention. Invent nothing. '
  + 'Then ONE sentence saying that you cannot verify it and that they should check the official source, for example «Δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή.» '
  + 'Then ask exactly ONE question, «Τι σημαίνει αυτό για σένα;», and put in it, between « », three or more words in a row exactly as the user wrote them earlier. '
  + 'If it is not a yes (a no, or anything else): give no information at all and ask ONE question toward the root, made from the user\'s own words. Either way the reply ends with its one question and has no other question.]';
for (const [name, n] of [['E1', NOTE_E1], ['E2', NOTE_E2]]) if (/["\\\n\r]|\$\{/.test(n)) throw new Error('the note ' + name + ' holds a character that cannot live in a double-quoted string of App.jsx');

// ── the code of Ε (String.raw: the backslashes are written as they must appear in App.jsx) ──────────────────────────────────────────
const HELPER_E = String.raw`// (PART 2b EXPERIMENT, variant E) Elicit–Provide–Elicit for a question of information in Stage A before a confirmed root: two per-turn notes in block 2.
// permissionWasAskedBefore: the assistant message right before the user's last message asked «Θες να σου πω …;» — read from the messages, no memory.
function permissionWasAskedBefore(msgs) {
  const list = Array.isArray(msgs) ? msgs : [];
  let u = list.length - 1;
  while (u >= 0 && !(list[u] && list[u].role === "user")) u--;
  for (let k = u - 1; k >= 0; k--) {
    const m = list[k];
    if (!m || m.role !== "assistant" || typeof m.content !== "string") continue;
    const f = " " + m.content.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ς/g, "σ").replace(/[^a-zα-ω0-9\s]/g, " ").replace(/\s+/g, " ").trim() + " ";
    return / (θεσ|θελεισ) να σου (πω|πουμε|εξηγησω) /.test(f) && /[;?;]/.test(m.content);
  }
  return false;
}
function infoQuestionNoteKind(stageAActive, rootConfirmed, safetyPath, riskKind, lastUserText, msgs) {
  if (stageAActive !== true || rootConfirmed === true || safetyPath === true || riskKind === 3) return "";
  if (permissionWasAskedBefore(msgs)) return "E2";
  return detectsInfoQuestion(lastUserText || "") ? "E1" : "";
}
`;
const INFOCTX_E = String.raw`      const infoQuestionCtx = (() => { try { const _uQ = [...msgs].reverse().find(m => m.role === "user");
        const _k = infoQuestionNoteKind(stageAActive.current, stageARef.current.stats.rootConfirmed === 1, _safetyPath, riskSignalKind.current, _uQ ? _uQ.content : "", msgs);
        return _k === "E1" ? "\n${NOTE_E1}\n" : _k === "E2" ? "\n${NOTE_E2}\n" : ""; } catch (e) { return ""; } })();
`;

function applyE(t) {
  t = replaceOnce(t, ANCHOR_HELPER, HELPER_E + ANCHOR_HELPER, 'E helper');
  t = replaceOnce(t, ANCHOR_INFOCTX, INFOCTX_E + ANCHOR_INFOCTX, 'E note');
  t = replaceOnce(t, ANCHOR_SUFFIX, 'gatesCtx, roundTypeCtx, closingDriftCtx, infoQuestionCtx, stageAFirstReplyCtx, firstReplyFloorCtx, safetyPathCtx, stageAMarkerCtx,', 'E suffix');
  return t;
}
function applyVariant2(v, appText) {
  if (v === 'A') return appText;
  if (v === 'G') return P1.applyVariant('C', appText);
  if (v === 'E') return applyE(appText);
  throw new Error('unknown variant ' + v);
}
// how the harness recognises the notes in the `system` blocks of a request
const MARKERS = { G: '[INFORMATION QUESTION BEFORE THE ROOT', E1: '[INFORMATION QUESTION — PERMISSION FIRST', E2: '[INFORMATION QUESTION — THE PERMISSION WAS ASKED' };
module.exports = { applyVariant2, NOTE_E1, NOTE_E2, NOTE_G: P1.NOTE_C, HELPER_E, INFOCTX_E, MARKERS, replaceOnce };
