import { useRef, useState, type FormEvent, type RefObject } from "react";
import { normalizeWord, type Word, type WordDraft } from "../models/vocabulary.ts";
import { Icon } from "./Icon.tsx";

export interface EditorFeedback {
  text: string;
  error?: boolean;
}

interface WordEditorProps {
  word: Word | null;
  headInput: RefObject<HTMLInputElement | null>;
  feedback: EditorFeedback | null;
  onSave: (draft: WordDraft) => Promise<void>;
  onError: (message: string) => void;
  onCancel: () => void;
}

export function WordEditor({ word, headInput, feedback, onSave, onError, onCancel }: WordEditorProps) {
  const [contexts, setContexts] = useState(() => {
    const initial = word?.contexts.length ? word.contexts : [{ before: "", after: "" }];
    return initial.map((context, id) => ({ ...context, id }));
  });
  const nextId = useRef(contexts.length);
  const [saving, setSaving] = useState(false);
  const addContextButton = useRef<HTMLButtonElement>(null);

  function addContext() {
    const id = nextId.current++;
    setContexts([...contexts, { before: "", after: "", id }]);
    requestAnimationFrame(() => document.getElementById(`context-before-${id}`)?.focus());
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await onSave(normalizeWord({
        head: fields.get("head"),
        tail: fields.get("tail"),
        contexts: contexts.map(({ id }) => ({
          before: fields.get(`before-${id}`),
          after: fields.get(`after-${id}`),
        })),
      }));
    } catch (error) {
      onError(error instanceof Error ? error.message : "无法保存这个词条。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card editor-card" id="editor" aria-labelledby="editor-heading">
      <div className="editor-heading">
        <span className="section-mark"><Icon name="plus" /></span>
        <h2 id="editor-heading">{word ? "编辑单词" : "添加单词"}</h2>
      </div>
      <form id="word-form" autoComplete="off" onSubmit={save}>
        <div className="field-grid">
          <label className="field">
            <span>词头</span>
            <input ref={headInput} name="head" id="word-head" placeholder="例如 environ"
              defaultValue={word?.head} required maxLength={80} spellCheck={false} autoCapitalize="none" />
            <small>题目已给出的部分</small>
          </label>
          <label className="field">
            <span>词尾</span>
            <input name="tail" id="word-tail" placeholder="例如 ment" defaultValue={word?.tail}
              required maxLength={80} spellCheck={false} autoCapitalize="none" />
            <small>需要填写的部分</small>
          </label>
        </div>
        <div className="context-editor">
          <h3>搭配 <span className="optional">选填</span></h3>
          <p className="muted">填入单词前面或后面的词，两侧都可以填。</p>
          <div id="context-fields">
            {contexts.map(({ before, after, id }) => (
              <div className="context-row" key={id}>
                <div className="field-grid">
                  <label className="field">
                    <span>前文</span>
                    <input data-context="before" id={`context-before-${id}`} name={`before-${id}`}
                      defaultValue={before} placeholder="例如 protect the" maxLength={200}
                      spellCheck={false} autoCapitalize="none" />
                  </label>
                  <label className="field">
                    <span>后文</span>
                    <input data-context="after" name={`after-${id}`} defaultValue={after}
                      placeholder="例如 of the region" maxLength={200} spellCheck={false} autoCapitalize="none" />
                  </label>
                </div>
                {contexts.length > 1 && (
                  <button className="icon-button remove-context" type="button" aria-label="移除这组搭配"
                    onClick={() => {
                      setContexts(contexts.filter(context => context.id !== id));
                      addContextButton.current?.focus();
                    }}>
                    <Icon name="close" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button className="text-button add-context" id="add-context" type="button"
            ref={addContextButton} onClick={addContext}>
            <Icon name="plus" /> 添加一组搭配
          </button>
        </div>
        <p id="editor-message" className="form-message" role="status" hidden={!feedback}
          data-tone={feedback?.error ? "error" : undefined}>{feedback?.text}</p>
        <div className="editor-actions">
          {word && <button className="button button-secondary" id="cancel-edit" type="button" onClick={onCancel}>取消</button>}
          <button className="button button-primary" id="save-word" type="submit" disabled={saving}>{word ? "保存修改" : "保存单词"}</button>
        </div>
      </form>
    </section>
  );
}
