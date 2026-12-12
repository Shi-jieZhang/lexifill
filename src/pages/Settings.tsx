import { useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { ColorPicker } from "../components/ColorPicker.tsx";
import { Icon } from "../components/Icon.tsx";
import { WordCard } from "../components/WordCard.tsx";
import type { Colors, Word, WordDraft } from "../models/vocabulary.ts";
import { download, exportHtml, readBackup, writeBackup } from "../services/export.ts";
import { sortWords } from "../services/sorting.ts";

interface SettingsProps {
  active: boolean;
  community: boolean;
  words: Word[];
  colors: Colors;
  onColorChange: (part: keyof Colors, value: string) => Promise<void>;
  onImport: (entries: WordDraft[]) => Promise<{ added: number; updated: number }>;
}

export function Settings({ active, community, words, colors, onColorChange, onImport }: SettingsProps) {
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [colorError, setColorError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const orderedWords = sortWords(words);
  const empty = words.length === 0;

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { added, updated } = await onImport(readBackup(await file.text()));
      setFeedback({ text: added || updated ? `已导入 ${added} 个新单词，合并 ${updated} 个已有词条。` : "备份没有新增或需要合并的词条。" });
    } catch (error) {
      const detail = error instanceof SyntaxError ? "文件不是有效的 JSON。" : error instanceof Error ? error.message : "";
      setFeedback({ text: `导入失败。${detail}`, error: true });
    } finally {
      input.value = "";
    }
  }

  async function changeColor(part: keyof Colors, value: string) {
    try {
      await onColorChange(part, value);
      setColorError("");
    } catch (error) {
      setColorError(error instanceof Error ? error.message : "无法保存颜色。");
    }
  }

  return (
    <section id="view-export" aria-labelledby="export-heading" hidden={!active}>
      <div className="page-heading">
        <h1 id="export-heading" tabIndex={-1}>导出词表</h1>
        <p>按词头 A–Z 排序，可分别调整词头和词尾的颜色。</p>
      </div>
      <div className="workspace export-workspace">
        <section className="card export-preview" aria-labelledby="preview-heading">
          <div className="card-header">
            <h2 id="preview-heading">{community ? "公共词库" : "我的词表"}</h2>
            <span className="count" id="export-count">{words.length} 个单词</span>
          </div>
          <table className="word-table" id="preview-table" hidden={empty}
            style={{ "--head-color": colors.head, "--tail-color": colors.tail } as CSSProperties}>
            <thead><tr><th scope="col">单词</th><th scope="col">搭配</th></tr></thead>
            <tbody id="preview-rows">
              {orderedWords.map(word => <WordCard key={word.id} word={word} />)}
            </tbody>
          </table>
          <p className="empty-state" hidden={!empty}>词表为空。先添加单词，再预览或导出。</p>
        </section>
        <section className="card export-settings" aria-labelledby="settings-heading">
          <div className="editor-heading">
            <span className="section-mark"><Icon name="palette" /></span>
            <h2 id="settings-heading">导出设置</h2>
          </div>
          <div className="field-grid color-fields">
            <ColorPicker part="head" value={colors.head} onChange={changeColor} />
            <ColorPicker part="tail" value={colors.tail} onChange={changeColor} />
          </div>
          <p className="form-message" role="status" data-tone="error" hidden={!colorError}>{colorError}</p>
          <div className="export-actions">
            <button className="button button-primary" id="download-list" type="button" disabled={empty}
              onClick={() => download(exportHtml(words, colors), "text/html;charset=utf-8", "tolef-word-list.html")}>
              <Icon name="download" /> 下载彩色 HTML
            </button>
            <button className="button button-secondary" id="print-list" type="button" disabled={empty} onClick={() => window.print()}>
              <Icon name="printer" /> 打印 / 保存为 PDF
            </button>
          </div>
          {community && <p className="muted">切换到「我的词表」可备份或导入个人词条。</p>}
          <div className="backup" hidden={community}>
            <h3>跨设备迁移</h3>
            <p className="muted">保存 JSON 备份，再在另一台设备导入。</p>
            <div className="backup-actions">
              <button className="text-button" id="download-backup" type="button" disabled={empty}
                onClick={() => download(writeBackup(words), "application/json;charset=utf-8", "tolef-backup.json")}>下载备份</button>
              <button className="text-button" type="button" onClick={() => fileInput.current?.click()}>导入备份</button>
              <input ref={fileInput} type="file" id="backup-file" accept=".json,application/json" hidden onChange={importBackup} />
            </div>
            <p id="backup-message" className="form-message" role="status" hidden={!feedback}
              data-tone={feedback?.error ? "error" : undefined}>{feedback?.text}</p>
          </div>
        </section>
      </div>
    </section>
  );
}
