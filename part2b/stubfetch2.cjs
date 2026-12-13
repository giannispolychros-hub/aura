// Loaded ONLY by selftest_real_path2.cjs (node --require): replaces the global fetch for the ONE Anthropic URL with canned answers and logs every call — INCLUDING which of the three notes (Γ, Ε1, Ε2) the request really carried.
// The log is the API's own view of the request: the self-test compares it with what the harness recorded (two independent witnesses). It is never loaded in a real run.
// Modes (env STUB_MODE): ok · fail_at:N (the N-th call answers HTTP 529) · echo_key (the answer repeats the key it was sent).
// The answer depends on the note in the request, like the answer of the engine check: Ε2 → a round-2 text, Ε1 → the permission question, Γ → the limit text, the crisis prompt → a plain line, nothing → a base text.
'use strict';
const fs = require('fs');
const { MARKERS } = require('./variants2.cjs');
const mode = process.env.STUB_MODE || 'ok', logFile = process.env.STUB_LOG;
const seen = new Set(); let n = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) !== 'https://api.anthropic.com/v1/messages') return realFetch(url, init);
  n++;
  let body = {}; try { body = JSON.parse(init.body); } catch (e) {}
  const sys = Array.isArray(body.system) ? body.system : [];
  const h = init.headers || {};
  const all = JSON.stringify(sys);
  const notes = { G: all.includes(MARKERS.G), E1: all.includes(MARKERS.E1), E2: all.includes(MARKERS.E2) };
  const first = sys[0] && typeof sys[0].text === 'string' ? sys[0].text : '';
  const long = first.length > 10000;                                   // the core prompt (313 thousand characters); the crisis prompt is 851
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  if (logFile) fs.appendFileSync(logFile, JSON.stringify({ n, model: body.model, sysBlocks: sys.length, hasKey: typeof h['x-api-key'] === 'string' && h['x-api-key'].length > 20, version: h['anthropic-version'] || null, notes, long, lastUser: msgs.length ? String(msgs[msgs.length - 1].content).slice(0, 60) : '' }) + '\n');
  const failAt = /^fail_at:(\d+)$/.exec(mode);
  if (failAt && n === +failAt[1]) return { ok: false, status: 529, json: async () => ({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded (stub)' } }) };
  const coreKey = long ? first.length + ':' + first.slice(0, 60) : 'none';
  const firstOfCore = long && !seen.has(coreKey); if (long) seen.add(coreKey);
  let text = notes.E2 ? 'Γενικά, εξαρτάται από το είδος της σχολής. Δεν μπορώ να το επαληθεύσω, έλεγξέ το στην επίσημη πηγή. Τι σημαίνει αυτό για σένα, «να ξαναπάω στο πανεπιστήμιο»;'
    : notes.E1 ? 'Δεν μπορώ να επαληθεύσω συγκεκριμένους τρόπους, φορείς ή τιμές από εδώ. Θες να σου πω ό,τι ξέρω γενικά για αυτό;'
    : notes.G ? 'Τρόπους, φορείς ή τιμές δεν δίνω εδώ· αυτό που κάνω είναι να βοηθάω να φανεί τι θέλεις να λύσεις. Τι σημαίνει για σένα «να ξαναπάω στο πανεπιστήμιο»;'
    : !long ? 'Σε ακούω. Σκέφτεσαι να βάλεις τέλος στη ζωή σου;'
    : 'Τι σημαίνει για σένα «να ξαναπάω στο πανεπιστήμιο»;';
  if (mode === 'echo_key') text = 'Stub echo of the key: ' + h['x-api-key'] + ' — τι σημαίνει αυτό για σένα;';
  const usage = long ? { input_tokens: 3000, output_tokens: 120, cache_creation_input_tokens: firstOfCore ? 85000 : 0, cache_read_input_tokens: firstOfCore ? 0 : 85000 }
    : { input_tokens: 600, output_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
  return { ok: true, status: 200, json: async () => ({ id: 'msg_stub', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text }], stop_reason: 'end_turn', usage }) };
};
