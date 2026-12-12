import assert from "node:assert/strict";
import test from "node:test";
import { decodeVocabulary, vocabularyKey } from "../database/db.ts";
import { defaultColors } from "../models/vocabulary.ts";

test("uses the original storage key at root and repository paths", () => {
  assert.equal(vocabularyKey("http://127.0.0.1:8765/#review"), "tolef:v1:/");
  assert.equal(vocabularyKey("https://user.github.io/Tolef/index.html#words"), "tolef:v1:/Tolef/");
});

test("loads the previous app's stored ids, contexts, example marker and colors", () => {
  const oldSnapshot = {
    words: [
      { id: "old-1", head: "environ", tail: "ment", contexts: [{ before: "protect the", after: "" }] },
      { id: "example-1", example: true, head: "abun", tail: "dant", contexts: [] },
    ],
    colors: { head: "#112233", tail: "#aa5533" },
  };
  const restored = decodeVocabulary(JSON.stringify(oldSnapshot));
  assert.deepEqual(restored.words, [{ ...oldSnapshot.words[0], example: false }, oldSnapshot.words[1]]);
  assert.deepEqual(restored.colors, oldSnapshot.colors);
  assert.deepEqual(decodeVocabulary('{"words":[]}'), { words: [], colors: defaultColors });
});
