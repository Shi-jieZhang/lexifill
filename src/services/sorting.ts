import type { WordDraft } from "../models/vocabulary.ts";

const alphabet = new Intl.Collator("en", { sensitivity: "base" });

export function sortWords<T extends Pick<WordDraft, "head" | "tail">>(words: readonly T[]): T[] {
  return [...words].sort((a, b) =>
    alphabet.compare(a.head, b.head) || alphabet.compare(a.tail, b.tail)
  );
}
