import { defaultColors, exampleWords, isRecord, normalizeWord, safeColors, type Colors, type Word } from "../models/vocabulary.ts";

export interface VocabularyData {
  words: Word[];
  colors: Colors;
}

export type StorageStatus = "saved" | "read-error" | "write-error";

export function vocabularyKey(url: string): string {
  // Keep the original key so an upgrade at the same URL reads the existing list.
  return `tolef:v1:${new URL("./", url).pathname}`;
}

export function decodeVocabulary(text: string): VocabularyData {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || !Array.isArray(data.words)) throw new Error("缺少词表。");
  const words = data.words.map((word: unknown): Word => {
    if (!isRecord(word) || typeof word.id !== "string") throw new Error("缺少词条 ID。");
    return { ...normalizeWord(word), id: word.id, example: word.example === true };
  });
  return { words, colors: safeColors(data.colors) };
}

export function loadVocabulary(key: string): { data: VocabularyData; status: StorageStatus } {
  const defaults = { words: exampleWords, colors: defaultColors };
  try {
    const saved = localStorage.getItem(key);
    return { data: saved ? decodeVocabulary(saved) : defaults, status: "saved" };
  } catch {
    return { data: defaults, status: "read-error" };
  }
}

export function saveVocabulary(key: string, data: VocabularyData): StorageStatus {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return "saved";
  } catch {
    return "write-error";
  }
}

export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16)).join("-");
}
