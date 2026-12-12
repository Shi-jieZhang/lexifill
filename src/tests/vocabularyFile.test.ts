import assert from "node:assert/strict";
import test from "node:test";
import { decodeVocabularyFile, encodeVocabularyFile } from "../database/vocabularyFile.ts";
import { readBackup } from "../services/export.ts";

test("accepts hand-edited entries without browser IDs and round trips their colors", () => {
  const input = {
    format: "tolef-words",
    version: 1,
    colors: { head: "#ff0011", tail: "#334455" },
    words: [
      { head: "ab", tail: "normal" },
      { head: "environ", tail: "ment", contexts: [{ before: "protect the", after: "" }] },
    ],
  };
  const loaded = decodeVocabularyFile(JSON.stringify(input));
  assert.deepEqual(loaded.words[0].contexts, []);
  assert.deepEqual(loaded.colors, input.colors);
  const saved = encodeVocabularyFile(loaded);
  assert.deepEqual(decodeVocabularyFile(saved), loaded);
  assert.deepEqual(readBackup(saved), [
    { ...input.words[0], contexts: [] },
    input.words[1],
  ]);
  assert.doesNotMatch(saved, /"id"/);
});

test("rejects invalid files and duplicate splits before replacing the displayed vocabulary", () => {
  assert.throws(() => decodeVocabularyFile("{"), SyntaxError);
  assert.throws(() => decodeVocabularyFile(JSON.stringify({
    format: "tolef-words", version: 1,
    words: [{ head: "an", tail: "alysis" }, { head: "AN", tail: "alysis", contexts: [] }],
  })), /重复/);
});
