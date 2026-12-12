export interface Context {
  before: string;
  after: string;
}

export interface WordDraft {
  head: string;
  tail: string;
  contexts: Context[];
}

export interface Word extends WordDraft {
  id: string;
  example?: boolean;
}

export interface Colors {
  head: string;
  tail: string;
}

export const defaultColors: Colors = { head: "#214d3d", tail: "#a45a35" };

const examples = [
  ["abun", "dant", "an", "supply of food"],
  ["conse", "quence", "a direct", "of climate change"],
  ["environ", "ment", "protect the", ""],
  ["evi", "dence", "strong", "for the theory"],
  ["photosyn", "thesis", "", ""],
  ["sustain", "able", "promote", "development"],
] as const;

export const exampleWords: Word[] = examples.map(([head, tail, before, after], index) => ({
  id: `example-${index + 1}`,
  example: true,
  head,
  tail,
  contexts: before || after ? [{ before, after }] : [],
}));

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clean(text: unknown, limit: number): string {
  if (typeof text !== "string") throw new Error("词条或搭配必须是文本。");
  const result = text.normalize("NFC").trim().replace(/\s+/g, " ");
  if (result.length > limit) throw new Error(`请将每项文字控制在 ${limit} 个字符内。`);
  return result;
}

export function normalizeText(text: string): string {
  return text.trim().normalize("NFC").toLocaleLowerCase("en");
}

export function wordKey({ head, tail }: Pick<WordDraft, "head" | "tail">): string {
  return JSON.stringify([normalizeText(head), normalizeText(tail)]);
}

export function normalizeWord(input: unknown): WordDraft {
  if (!isRecord(input) || !Array.isArray(input.contexts)) throw new Error("缺少搭配字段。");
  const head = clean(input.head, 80);
  const tail = clean(input.tail, 80);
  const part = /^(?=.*\p{L})[\p{L}'’-]+$/u;
  if (!part.test(head) || !part.test(tail)) {
    throw new Error("请分别填写词头和词尾，每部分须含字母，可使用连字符和撇号。");
  }

  const unique = new Map<string, Context>();
  for (const context of input.contexts) {
    if (!isRecord(context)) throw new Error("搭配格式有误。");
    const before = clean(context.before, 200);
    const after = clean(context.after, 200);
    if (before || after) unique.set(JSON.stringify([before, after]), { before, after });
  }
  return { head, tail, contexts: [...unique.values()] };
}

export function safeColors(value: unknown): Colors {
  const colors = isRecord(value) ? value : {};
  const valid = (color: unknown): color is string => typeof color === "string" && /^#[a-f\d]{6}$/i.test(color);
  return {
    head: valid(colors.head) ? colors.head : defaultColors.head,
    tail: valid(colors.tail) ? colors.tail : defaultColors.tail,
  };
}

export function mergeWords(words: readonly Word[], importedWords: readonly WordDraft[], createId: () => string) {
  const entries = new Map(words.map(word => [wordKey(word), word]));
  const currentKeys = new Set(entries.keys());
  let added = 0;
  const updated = new Set<string>();
  for (const word of importedWords) {
    const key = wordKey(word);
    const existing = entries.get(key);
    if (!existing) {
      entries.set(key, { ...word, id: createId() });
      added += 1;
      continue;
    }
    const merged = normalizeWord({ ...existing, contexts: [...existing.contexts, ...word.contexts] });
    if (merged.contexts.length > existing.contexts.length || existing.example) {
      entries.set(key, { ...merged, id: existing.id });
      if (currentKeys.has(key)) updated.add(key);
    }
  }
  return { words: [...entries.values()], added, updated: updated.size };
}
