import assert from "node:assert/strict";
import test from "node:test";
import { mergeWords, normalizeWord } from "../models/vocabulary.ts";
import { exportHtml, readBackup, writeBackup } from "../services/export.ts";
import { gradeAnswer, makeQuestions, maskAnswer } from "../services/review.ts";
import { sortWords } from "../services/sorting.ts";

test("sorts by the visible head before considering the tail", () => {
  const words = [
    { head: "abc", tail: "d" },
    { head: "Ab", tail: "z" },
    { head: "ab", tail: "a" },
  ];
  assert.deepEqual(sortWords(words).map(word => word.head + word.tail), ["aba", "Abz", "abcd"]);
  assert.equal(words[0].head, "abc");
});

test("normalizes both fragments and keeps either side of a context", () => {
  const word = normalizeWord({
    head: " environ  ",
    tail: " ment ",
    contexts: [
      { before: "  protect    the  ", after: "" },
      { before: "", after: "of the region" },
      { before: "", after: " " },
      { before: "protect the", after: "" },
    ],
  });
  assert.deepEqual(word, {
    head: "environ",
    tail: "ment",
    contexts: [
      { before: "protect the", after: "" },
      { before: "", after: "of the region" },
    ],
  });
  assert.throws(() => normalizeWord({ head: "two words", tail: "x", contexts: [] }), /每部分须含字母/);
  assert.equal(gradeAnswer("  MENT ", word.tail), "correct");
  assert.equal(gradeAnswer("", word.tail), "wrong");
  assert.equal(gradeAnswer("men", word.tail), "wrong");
  assert.equal(gradeAnswer("environment", word.tail), "wrong");
});

test("creates one question per context and omits words without one", () => {
  const words = [
    { head: "evi", tail: "dence", contexts: [{ before: "strong", after: "" }, { before: "", after: "for the theory" }] },
    { head: "pho", tail: "to", contexts: [] },
  ];
  assert.deepEqual(makeQuestions(words, () => 0), [
    { head: "evi", tail: "dence", before: "", after: "for the theory" },
    { head: "evi", tail: "dence", before: "strong", after: "" },
  ]);
});

test("shows one blank per letter and preserves separators", () => {
  assert.equal(maskAnswer("a"), "_");
  assert.equal(maskAnswer("international"), "_____________");
  assert.equal(maskAnswer("é-a’𐐀"), "_-_’_");
});

test("round trips a backup, combining contexts for an existing split", () => {
  const existing = { id: "first", head: "evi", tail: "dence", contexts: [{ before: "strong", after: "" }] };
  const imported = [
    { head: "EVI", tail: "dence", contexts: [{ before: "", after: "for the theory" }] },
    { head: "sus", tail: "tain", contexts: [] },
    { head: "sus", tail: "tain", contexts: [{ before: "", after: "life" }] },
  ];
  const restored = readBackup(writeBackup(imported));
  const merge = mergeWords([existing], restored, () => "new");
  assert.equal(merge.words.length, 2);
  assert.equal(merge.words[0].id, "first");
  assert.equal(merge.words[0].contexts.length, 2);
  assert.equal(merge.words[1].contexts.length, 1);
  assert.equal(merge.added, 1);
  assert.equal(merge.updated, 1);
  assert.throws(() => readBackup('{"format":"tolef-words","version":2,"words":[]}'), /备份/);
  const malformed = JSON.stringify({ format: "tolef-words", version: 1, words: [null] });
  assert.throws(() => readBackup(malformed), /第 1 个单词/);
});

test("exports sorted, colored HTML and treats contexts as text", () => {
  const words = [
    { head: "sus", tail: "tain", contexts: [] },
    { head: "evi", tail: "dence", contexts: [{ before: "<strong>proof</strong>", after: "A & B" }] },
  ];
  const html = exportHtml(words, { head: "#173b30", tail: "#b15a31" });
  assert.match(html, /\.head \{ color: #173b30/);
  assert.match(html, /\.tail \{ color: #b15a31/);
  assert.ok(html.indexOf(">evi</span>") < html.indexOf(">sus</span>"));
  assert.match(html, /&lt;strong&gt;proof&lt;\/strong&gt; <strong>evidence<\/strong> A &amp; B/);
  assert.doesNotMatch(exportHtml(words, { head: "red;overflow:hidden" }), /overflow:hidden/);
});
