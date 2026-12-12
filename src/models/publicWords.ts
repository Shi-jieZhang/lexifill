import rows from "./publicWords.json" with { type: "json" };
import { normalizeWord, wordKey, type Word } from "./vocabulary.ts";

export const publicWords: Word[] = rows.map(([head, tail, before, after]) => {
  const word = normalizeWord({ head, tail, contexts: [{ before, after }] });
  return { ...word, id: wordKey(word) };
});
