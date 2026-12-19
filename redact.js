"use strict";

// Keeps two kinds of content out of anything shown to the user:
//
//   1. Verbatim stretches of the model's own system instructions, so the model cannot be coaxed
//      into printing its configuration back to the user. A reply is withheld when it copies a long
//      run of words straight from a system message: RUN overlapping windows of WIDTH words in a row,
//      about 16 consecutive words. A single shared 8-word phrase is not enough on its own, because
//      ordinary answers share common phrases with long instructions. A few phrases that only ever
//      appear in the instructions (set with setPinned) are withheld on sight.
//
//   2. Model internals the operator chooses to keep private (added with setPrivate). These are
//      matched as whole words and replaced inline, so only the term is hidden, not the whole reply.
//
// The default private set is empty; the server configures it at startup.

const WIDTH = 8;
const RUN = 9;   // 9 overlapping 8-word windows = 16 consecutive words
const REPLACEMENT = "[withheld]";

const words = value => (String(value).normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

let privateTerms = [];
let pinned = new Set();
let privateRe = null;

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildPrivateRe() {
  return privateTerms.length
    ? new RegExp("\\b(?:" + privateTerms.map(escape).join("|") + ")\\b[\\w./-]*", "gi")
    : null;
}

function setPrivate(terms) {
  privateTerms = [...new Set((terms || [])
    .filter(t => typeof t === "string" && t.length > 2)
    .map(t => t.toLowerCase()))];
  privateRe = buildPrivateRe();
}

// phrases (WIDTH words each) withheld wherever they appear; configured by the server, empty here
function setPinned(phrases) {
  pinned = new Set((phrases || []).map(p => words(p).join(" ")).filter(p => p.split(" ").length === WIDTH));
}

const scrub = str => (privateRe ? str.replace(privateRe, "our model") : str);

function redactor(messages) {
  const phrases = new Set();
  for (const message of messages) {
    if (message.role !== "system" || typeof message.content !== "string") continue;
    const tokens = words(message.content);
    for (let i = 0; i + WIDTH <= tokens.length; i++) {
      phrases.add(tokens.slice(i, i + WIDTH).join(" "));
    }
  }

  return function filter(value) {
    if (typeof value === "string") {
      value = scrub(value);
      const tokens = words(value);
      let run = 0;
      for (let i = 0; i + WIDTH <= tokens.length; i++) {
        const w = tokens.slice(i, i + WIDTH).join(" ");
        if (pinned.has(w)) return REPLACEMENT;
        if (phrases.has(w)) { if (++run >= RUN) return REPLACEMENT; } else run = 0;
      }
      return value;
    }
    if (Array.isArray(value)) return value.map(filter);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, filter(v)]));
    }
    return value;
  };
}

module.exports = { redactor, setPrivate, setPinned };
