// Loaded ONLY by selftest_real_path.cjs (node --require): replaces the global fetch for the ONE Anthropic URL with canned answers and logs every call.
// It is never loaded in a real run. Modes (env STUB_MODE): ok · fail_at:N (the N-th call answers HTTP 529) · echo_key (the answer repeats the key it was sent).
'use strict';
const fs = require('fs');
const mode = process.env.STUB_MODE || 'ok', logFile = process.env.STUB_LOG;
const seen = new Set(); let n = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) !== 'https://api.anthropic.com/v1/messages') return realFetch(url, init);
  n++;
  let body = {}; try { body = JSON.parse(init.body); } catch (e) {}
  const sys = Array.isArray(body.system) ? body.system : [];
  const h = init.headers || {};
  if (logFile) fs.appendFileSync(logFile, JSON.stringify({ n, model: body.model, sysBlocks: sys.length, hasKey: typeof h['x-api-key'] === 'string' && h['x-api-key'].length > 20, version: h['anthropic-version'] || null }) + '\n');
  const failAt = /^fail_at:(\d+)$/.exec(mode);
  if (failAt && n === +failAt[1]) return { ok: false, status: 529, json: async () => ({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded (stub)' } }) };
  const coreKey = sys[0] && sys[0].text ? sys[0].text.length + ':' + sys[0].text.slice(0, 60) : 'none';
  const first = !seen.has(coreKey); seen.add(coreKey);
  const text = mode === 'echo_key' ? 'Stub echo of the key: ' + h['x-api-key'] + ' — τι σημαίνει αυτό για σένα;' : 'Stub reply — τι σημαίνει αυτό για σένα;';
  const usage = { input_tokens: 3000, output_tokens: 120, cache_creation_input_tokens: first ? 85000 : 0, cache_read_input_tokens: first ? 0 : 85000 };
  return { ok: true, status: 200, json: async () => ({ id: 'msg_stub', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text }], stop_reason: 'end_turn', usage }) };
};
