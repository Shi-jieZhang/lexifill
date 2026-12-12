import test from "node:test";
import assert from "node:assert/strict";
import { publicWords } from "../models/publicWords.ts";
import { mergeWords, normalizeWord } from "../models/vocabulary.ts";
import { makeQuestions } from "../services/review.ts";

test("public words have unique spellings and a usable prompt each", () => {
  assert.ok(publicWords.length >= 60);
  assert.equal(new Set(publicWords.map(w => w.head + w.tail)).size, publicWords.length);
  assert.equal(makeQuestions(publicWords).length, publicWords.length);
});

test("copying a public entry merges contexts once and leaves the source intact", () => {
  const source = publicWords[0];
  const draft = normalizeWord(source);
  const personal = [{ ...draft, id: "personal", contexts: [{ before: "also", after: "" }] }];
  const result = mergeWords(personal, [draft], () => "new");
  assert.equal(result.updated, 1);
  assert.equal(result.words[0].id, "personal");
  assert.equal(result.words[0].contexts.length, 2);
  assert.equal(source.contexts.length, 1);
  assert.equal(mergeWords(result.words, [draft], () => "new").updated, 0);
});
