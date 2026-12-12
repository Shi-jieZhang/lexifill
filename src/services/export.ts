import { isRecord, normalizeWord, safeColors, type WordDraft } from "../models/vocabulary.ts";
import { sortWords } from "./sorting.ts";

const escapeCharacters: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function readBackup(text: string): WordDraft[] {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || data.format !== "tolef-words" || data.version !== 1 || !Array.isArray(data.words)) {
    throw new Error("请选择 Tolef 导出的 JSON 备份。");
  }
  return data.words.map((entry: unknown, index) => {
    try {
      return normalizeWord(entry);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      throw new Error(`备份中的第 ${index + 1} 个单词有误。${detail}`);
    }
  });
}

export function writeBackup(words: readonly WordDraft[]): string {
  return JSON.stringify({ format: "tolef-words", version: 1, words: sortWords(words).map(normalizeWord) }, null, 2);
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, character => escapeCharacters[character]);
}

export function exportHtml(words: readonly WordDraft[], colors: unknown) {
  const { head, tail } = safeColors(colors);
  const rows = sortWords(words).map(word => {
    const full = escapeHtml(word.head + word.tail);
    const examples = word.contexts.map(({ before, after }) =>
      `<li>${[escapeHtml(before), `<strong>${full}</strong>`, escapeHtml(after)].filter(Boolean).join(" ")}</li>`
    ).join("");
    return `<tr><td class="word"><span class="head">${escapeHtml(word.head)}</span><span class="tail">${escapeHtml(word.tail)}</span></td><td>${examples ? `<ul>${examples}</ul>` : "—"}</td></tr>`;
  });

  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tolef 词表</title>
<style>
  :root { color-scheme: light; print-color-adjust: exact; -webkit-print-color-adjust: exact }
  body { box-sizing: border-box; max-width: 840px; margin: 0 auto; padding: 32px 18px; color: #22362c; font: 16px/1.6 system-ui, sans-serif }
  h1 { margin: 0 0 8px }
  p { margin: 0 0 22px; color: #58695f }
  table { width: 100%; border-collapse: collapse; overflow-wrap: anywhere }
  th, td { padding: 9px 12px; border-bottom: 1px solid #dce7df; text-align: left; vertical-align: top }
  th { background: #f1f5ed }
  th:first-child { width: 35% }
  .word { font-weight: 700 }
  .head { color: ${head} }
  .tail { color: ${tail} }
  ul { padding: 0; margin: 0; list-style: none }
  tr { break-inside: avoid }
</style>
<body>
<h1>Tolef 词表</h1>
<p>${words.length} 个单词 · 按词头 A–Z 排序</p>
<table>
<thead><tr><th scope="col">单词</th><th scope="col">搭配</th></tr></thead>
<tbody lang="en">
${rows.join("\n")}
</tbody>
</table>
</body>
</html>`;
}

export function download(content: string, mime: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
