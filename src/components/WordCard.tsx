import type { Word } from "../models/vocabulary.ts";
import { Icon } from "./Icon.tsx";

interface WordCardProps {
  word: Word;
  children?: React.ReactNode;
  actions?: {
    edit: (word: Word) => void;
    remove: (word: Word) => void;
  };
}

export function WordCard({ word, actions, children }: WordCardProps) {
  const fullWord = word.head + word.tail;
  return (
    <tr>
      <td className="word-cell" lang="en">
        <span className="word-head">{word.head}</span><span className="word-tail">{word.tail}</span>
      </td>
      <td className="context-cell">
        {word.contexts.length ? (
          <ul lang="en">
            {word.contexts.map(({ before, after }) => (
              <li key={JSON.stringify([before, after])}>
                {before && `${before} `}
                <span className="context-target">{fullWord}</span>
                {after && ` ${after}`}
              </li>
            ))}
          </ul>
        ) : "—"}
      </td>
      {children && <td>{children}</td>}
      {actions && (
        <td>
          <div className="row-actions">
            <button type="button" className="icon-button edit-word" title="编辑"
              aria-label={`编辑 ${fullWord}`} onClick={() => actions.edit(word)}>
              <Icon name="pen" />
            </button>
            <button type="button" className="icon-button delete-word" title="删除"
              aria-label={`删除 ${fullWord}`} onClick={() => actions.remove(word)}>
              <Icon name="trash" />
            </button>
          </div>
        </td>
      )}
    </tr>
  );
}
