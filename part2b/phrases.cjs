// Part 2b — the ONE way a reply is cut into phrases. Both the hand labels (gold) and the meter use it, so the two always speak about the same pieces.
// A phrase ends at . ! ? ; or the Greek question mark U+037E (one or more of them, optionally followed by a closing quote or bracket) when whitespace or the end follows; every line break also ends a phrase.
// Not a break: a dot inside an abbreviation («π.χ.», «κ.λπ.», «κ.ά.», «δηλ.», «κλπ.») or inside an acronym written with dots («Δ.Ο.Α.Τ.Α.Π.»), nor a dot or comma between digits.
'use strict';
const PROTECT = [/(?:π\.χ|κ\.λπ|κ\.ά|κ\.α|δηλ|κλπ|βλ|π\.μ|μ\.μ)\./gi, /(?:[A-ZΑ-Ω]\.){2,}/g];
const DOT = '\u0001';
function splitPhrases(text) {
  const t = String(text == null ? '' : text).replace(/\r/g, '');
  const out = [];
  for (const raw of t.split('\n')) {
    let line = raw.trim();
    if (!line) continue;
    for (const re of PROTECT) line = line.replace(re, m => m.replace(/\./g, DOT));
    const parts = line.replace(/([.!?;;]+[»"')\]]*)(\s+|$)/g, '$1\u0002').split('\u0002');
    for (const p of parts) {
      const s = p.replace(/\u0001/g, '.').trim();
      if (s) out.push(s);
    }
  }
  return out;
}
const isQuestion = p => /[?;;][»"')\]]*$/.test(String(p).trim());
module.exports = { splitPhrases, isQuestion };
