import { InstallHelp } from "./components/InstallHelp.tsx";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./components/Icon.tsx";
import { newId } from "./database/db.ts";
import { useVocabulary } from "./database/useVocabulary.ts";
import { publicWords } from "./models/publicWords.ts";
import { mergeWords, safeColors, wordKey, type Colors, type Word, type WordDraft } from "./models/vocabulary.ts";
import { Practice } from "./pages/Practice.tsx";
import { Settings } from "./pages/Settings.tsx";
import { Vocabulary } from "./pages/Vocabulary.tsx";

const navigation = [
  { page: "words", label: "词表", icon: "list" },
  { page: "review", label: "填词复习", icon: "pen" },
  { page: "export", label: "导出", icon: "download" },
] as const;
const statusLabels = {
  saved: "保存在本机",
  "read-error": "本机词表读取失败",
  "write-error": "仅保留到本次关闭",
  connecting: "正在读取词表",
  shared: "共享文件 · vocabulary.json",
  "shared-error": "共享文件暂不可用",
};

function activePage() {
  return navigation.find(item => location.hash === `#${item.page}`)?.page ?? "words";
}

export function App() {
  const [page, setPage] = useState(activePage);
  const [community, setCommunity] = useState(() =>
    !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname));
  const previousPage = useRef(page);
  const { snapshot, listVersion, change } = useVocabulary();

  useEffect(() => {
    function onHashChange() {
      if (location.hash !== "#main-content") setPage(activePage());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (page === previousPage.current) return;
    previousPage.current = page;
    window.scrollTo(0, 0);
    document.getElementById(`${page}-heading`)?.focus({ preventScroll: true });
  }, [page]);

  function saveWord(draft: WordDraft, original: Word | null) {
    return change(data => {
      const id = original?.id;
      if (data.words.some(word => word.id !== id && wordKey(word) === wordKey(draft))) {
        throw new Error("同样的词头和词尾已经收录，可以编辑原词条。");
      }
      const latest = data.words.find(word => word.id === id);
      if (original && JSON.stringify(latest) !== JSON.stringify(original)) {
        throw new Error("这个词条已变更，请重新打开后再编辑。");
      }
      const saved = { ...draft, id: id ?? newId() };
      return { ...data, words: id ? data.words.map(word => word.id === id ? saved : word) : [...data.words, saved] };
    });
  }

  async function importWords(entries: WordDraft[]) {
    let counts = { added: 0, updated: 0 };
    await change(data => {
      const { words, added, updated } = mergeWords(data.words, entries, newId);
      counts = { added, updated };
      return added || updated ? { ...data, words } : data;
    });
    return counts;
  }

  function changeColor(part: keyof Colors, value: string) {
    return change(data => ({ ...data, colors: safeColors({ ...data.colors, [part]: value }) }));
  }

  const { data: { words, colors }, status, detail } = snapshot;
  const selected = community ? publicWords : words;
  return (
    <>
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#words" aria-label="Lexifill 词表">
            <span className="brand-mark"><Icon name="book" /></span>
            <span>Lexifill<span className="brand-dot">.</span></span>
          </a>
          <nav className="nav" aria-label="主要导航">
            {navigation.map(({ page: target, label, icon }) => (
              <a key={target} href={`#${target}`} data-page={target} aria-current={page === target ? "page" : undefined}>
                <Icon name={icon} /> {label}
              </a>
            ))}
          </nav>
          <span className="storage-status" role="status" title={detail} data-warning={status === "saved" || status === "shared" ? undefined : ""}>
            <span className="status-dot" aria-hidden="true" />{statusLabels[status]}
          </span>
        </div>
      </header>
      <main className="container main-content" id="main-content" tabIndex={-1}>
        <div className="library-switch" role="group" aria-label="选择词库">
          <button aria-pressed={community} onClick={() => setCommunity(true)}>公共词库</button>
          <button aria-pressed={!community} onClick={() => setCommunity(false)}>我的词表</button>
        </div>
        <div hidden={page !== "words"}><InstallHelp /></div>
        <Vocabulary active={page === "words"} words={selected} personal={words} community={community}
          onCopy={entry => importWords([entry])} onSave={saveWord}
          onDelete={id => change(data => ({ ...data, words: data.words.filter(word => word.id !== id) }))}
          onRemoveExamples={() => change(data => ({ ...data, words: data.words.filter(word => !word.example) }))} />
        <Practice key={community ? "public" : listVersion} active={page === "review"} words={selected} />
        <Settings active={page === "export"} words={selected} community={community} colors={colors} onColorChange={changeColor} onImport={importWords} />
      </main>
    </>
  );
}
