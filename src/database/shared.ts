import { decodeVocabularyFile, encodeVocabularyFile, vocabularyEndpoint } from "./vocabularyFile.ts";
import type { VocabularyData } from "./db.ts";

export interface SharedVocabulary {
  data: VocabularyData;
  revision: string;
}

async function decodeResponse(response: Response): Promise<SharedVocabulary> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? "共享词表暂时无法访问。");
  }
  const revision = response.headers.get("ETag");
  if (!revision) throw new Error("共享词表缺少版本。");
  return { data: decodeVocabularyFile(await response.text()), revision };
}

export async function readSharedVocabulary(revision?: string) {
  const response = await fetch(vocabularyEndpoint, {
    cache: "no-store",
    headers: revision ? { "If-None-Match": revision } : {},
    signal: AbortSignal.timeout(4000),
  });
  if (response.headers.get("X-Tolef-Storage") !== "file") return null;
  if (response.status === 304) return "unchanged";
  return decodeResponse(response);
}

export async function writeSharedVocabulary(data: VocabularyData, revision: string): Promise<SharedVocabulary> {
  const response = await fetch(vocabularyEndpoint, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-Match": revision },
    body: encodeVocabularyFile(data),
    signal: AbortSignal.timeout(4000),
  });
  return decodeResponse(response);
}

export function readSharedCache(key: string): SharedVocabulary | null {
  try {
    const text = localStorage.getItem(key);
    if (!text) return null;
    const { revision, file } = JSON.parse(text);
    if (typeof revision !== "string") return null;
    return { revision, data: decodeVocabularyFile(file) };
  } catch {
    return null;
  }
}

export function writeSharedCache(key: string, shared: SharedVocabulary) {
  try {
    localStorage.setItem(key, JSON.stringify({ revision: shared.revision, file: encodeVocabularyFile(shared.data) }));
  } catch {
    // The file is authoritative. A blocked offline cache does not affect saving.
  }
}
