import { useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { WordCard } from "../components/WordCard.tsx";
import { WordEditor, type EditorFeedback } from "../components/WordEditor.tsx";
import { normalizeText, normalizeWord, wordKey, type Word, type WordDraft } from "../models/vocabulary.ts";
import { sortWords } from "../services/sorting.ts";

interface VocabularyProps {
  active: boolean;
  words: Word[];
  personal: Word[];
  community: boolean;
  onCopy: (entry: WordDraft) => Promise<unknown>;
  onSave: (draft: WordDraft, original: Word | null) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRemoveExamples: () => Promise<void>;
}

export function Vocabulary({ active, words, personal, community, onCopy, onSave, onDelete, onRemoveExamples }: VocabularyProps) {
  const [privateSearch, setPrivateSearch] = useState("");
  const [publicSearch, setPublicSearch] = useState("");
  const [copyError, setCopyError] = useState("");
  const search = community ? publicSearch : privateSearch;
  const setSearch = community ? setPublicSearch : setPrivateSearch;
  const owned = new Map(personal.map(word => [wordKey(word), word]));

  async function copy(word: Word) {
    setCopyError("");
    try {
      await onCopy(normalizeWord(word));
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : "无法加入我的词表。");
    }
  }
  const [editor, setEditor] = useState<{ word: Word | null; revision: number }>({ word: null, revision: 0 });
  const [feedback, setFeedback] = useState<EditorFeedback | null>(null);
  const [deleting, setDeleting] = useState<Word | null>(null);
  const headInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const query = normalizeText(search);
  const visibleWords = sortWords(words).filter(word => {
    const fullWord = word.head + word.tail;
    return [word.head, word.tail, fullWord, ...word.contexts.map(({ before, after }) =>
      `${before} ${fullWord} ${after}`)].some(text => normalizeText(text).includes(query));
  });

  function resetEditor(word: Word | null = null, result: EditorFeedback | null = null) {
    setEditor(current => ({ word, revision: current.revision + 1 }));
    setFeedback(result);
    requestAnimationFrame(() => headInput.current?.focus());
  }

  async function save(draft: WordDraft) {
    await onSave(draft, editor.word);
    setPrivateSearch("");
    resetEditor(null, { text: `${editor.word ? "已更新" : "已添加"} ${draft.head}${draft.tail}。` });
  }

  function askToDelete(word: Word) {
    const modal = dialog.current;
    if (!modal) return;
    setDeleting(word);
    modal.returnValue = "cancel";
    modal.showModal();
  }

  async function finishDelete() {
    if (dialog.current?.returnValue !== "delete" || !deleting) return;
    try {
      await onDelete(deleting.id);
      if (editor.word?.id === deleting.id) {
        setEditor(current => ({ word: null, revision: current.revision + 1 }));
        setFeedback(null);
      }
      searchInput.current?.focus();
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "无法删除词条。", error: true });
    }
  }

  async function removeExamples() {
    try {
      await onRemoveExamples();
      if (editor.word?.example) resetEditor();
      else headInput.current?.focus();
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "无法移除示例。", error: true });
    }
  }

  return (
    <section id="view-words" aria-labelledby="words-heading" hidden={!active}>
      <div className="hero">
        <div className="hero-copy">
          <h1 id="words-heading" tabIndex={-1}>托福填词练习</h1>
          <p>{community ? `精选 ${words.length} 个学术词汇，可加入我的词表。` : "记录词头和词尾，用搭配练习拼写。"}</p>
          <a className="button button-light" href="#review">开始复习 <Icon name="arrow" /></a>
        </div>
        <div className="hero-art" aria-hidden="true" />
      </div>
      <div className={community ? "workspace public-library" : "workspace"}>
        <section className="card library-card" aria-labelledby="library-heading">
          <div className="card-header library-header">
            <div className="heading-group">
              <h2 id="library-heading">{community ? "公共词库" : "我的词表"}</h2>
              <span className="count" id="word-count">
                {query ? `${visibleWords.length} / ` : ""}{words.length} 个单词
              </span>
            </div>
            <label className="search">
              <Icon name="search" />
              <span className="visually-hidden">搜索单词或搭配</span>
              <input ref={searchInput} id="word-search" type="search" placeholder="搜索单词或搭配"
                autoComplete="off" value={search} onChange={event => setSearch(event.currentTarget.value)} />
            </label>
            <button hidden={community} className="text-button mobile-add" id="jump-to-editor" type="button"
              onClick={() => headInput.current?.focus()}>
              <Icon name="plus" /> 添加单词
            </button>
          </div>
          {community && copyError && <p className="form-message" role="alert" data-tone="error">{copyError}</p>}
          <table className="word-table" id="word-table" hidden={!visibleWords.length}>
            <thead><tr><th scope="col">单词</th><th scope="col">搭配</th><th scope="col"><span className="visually-hidden">操作</span></th></tr></thead>
            <tbody id="word-rows">
              {visibleWords.map(word => {
                const saved = owned.get(wordKey(word));
                const included = saved && word.contexts.every(c =>
                  saved.contexts.some(item => item.before === c.before && item.after === c.after));
                return community ? (
                  <WordCard key={word.id} word={word}>
                    <button className="text-button copy-word" disabled={included}
                      aria-label={`${included ? "已加入" : "加入我的词表"} ${word.head}${word.tail}`}
                      onClick={() => copy(word)}>{included ? "已加入" : "＋ 加入"}</button>
                  </WordCard>
                ) : <WordCard key={word.id} word={word} actions={{ edit: resetEditor, remove: askToDelete }} />;
              })}
            </tbody>
          </table>
          <p className="empty-state" id="word-empty" hidden={Boolean(visibleWords.length)}>
            {query ? "没有找到匹配的单词或搭配。" : "词表为空。添加一个单词开始。"}
          </p>
          {words.some(word => word.example) && (
            <div className="library-footer">
              <span>词表已预填示例</span>
              <button className="text-button" id="remove-examples" type="button" onClick={removeExamples}>移除示例</button>
            </div>
          )}
        </section>
        <div hidden={community}>
        <WordEditor key={editor.revision} word={editor.word} headInput={headInput} feedback={feedback}
          onSave={save} onError={text => setFeedback({ text, error: true })} onCancel={() => resetEditor()} />
        </div>
      </div>
      <dialog ref={dialog} id="delete-dialog" aria-labelledby="delete-heading" onClose={finishDelete}>
        <form method="dialog" className="delete-form">
          <h2 id="delete-heading">删除单词</h2>
          <p>{deleting && `确定删除 ${deleting.head}${deleting.tail} 及其搭配？`}</p>
          <div className="editor-actions">
            <button className="button button-secondary" value="cancel" autoFocus>取消</button>
            <button className="button button-danger" value="delete">删除</button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
