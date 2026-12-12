import { isRecord, normalizeWord, safeColors, wordKey } from "../models/vocabulary.ts";
import type { VocabularyData } from "./db.ts";

export const vocabularyEndpoint = "/api/vocabulary";

export function decodeVocabularyFile(text: string): VocabularyData {
  const file: unknown = JSON.parse(text);
  if (!isRecord(file) || file.format !== "tolef-words" || file.version !== 1 || !Array.isArray(file.words)) {
    throw new Error("词表文件须包含 format、version 和 words。");
  }

  const ids = new Set<string>();
  const words = file.words.map((entry: unknown, index) => {
    if (!isRecord(entry)) throw new Error(`第 ${index + 1} 项须为词条对象。`);
    const word = normalizeWord({ ...entry, contexts: entry.contexts ?? [] });
    const id = wordKey(word);
    if (ids.has(id)) throw new Error(`词头和词尾重复：${word.head} + ${word.tail}。`);
    ids.add(id);
    return { ...word, id, example: entry.example === true };
  });
  return { words, colors: safeColors(file.colors) };
}

export function encodeVocabularyFile({ words, colors }: VocabularyData): string {
  return JSON.stringify({
    format: "tolef-words",
    version: 1,
    colors,
    words: words.map(({ head, tail, contexts, example }) => ({
      head, tail, contexts, ...(example ? { example: true } : {}),
    })),
  }, null, 2) + "\n";
}
