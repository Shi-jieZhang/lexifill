import { Fragment, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "../components/Icon.tsx";
import type { Word } from "../models/vocabulary.ts";
import { gradeAnswer, makeQuestions, maskAnswer, type Grade, type Question } from "../services/review.ts";

interface Round {
  questions: Question[];
  index: number;
  results: Grade[];
}

const gradeLabels = { correct: "正确", wrong: "再记一次", skipped: "已跳过" };

export function Practice({ active, words }: { active: boolean; words: Word[] }) {
  const [round, setRound] = useState<Round>(() => ({ questions: makeQuestions(words), index: 0, results: [] }));
  const [letters, setLetters] = useState<string[]>([]);
  const letterInputs = useRef<Array<HTMLInputElement | null>>([]);
  const next = useRef<HTMLButtonElement>(null);
  const restart = useRef<HTMLButtonElement>(null);
  const { questions, index, results } = round;
  const question = questions[index];
  const mask = question ? maskAnswer(question.tail) : "";
  const [firstSeparator, ...afterEachLetter] = mask.split("_");
  const letterCount = afterEachLetter.length;
  const result = results[index];
  const correct = results.filter(grade => grade === "correct").length;
  const skipped = results.filter(grade => grade === "skipped").length;

  function focusLetter(slot: number) {
    letterInputs.current[slot]?.focus();
  }

  function writeLetters(slot: number, text: string) {
    // Read Unicode letters one at a time, even when the input is pasted as a group.
    const typed = text.normalize("NFC").match(/\p{L}/gu)?.slice(0, letterCount - slot) ?? [];
    if (text && !typed.length) return;

    setLetters(current => {
      const updated = [...current];
      if (!typed.length) updated[slot] = "";
      typed.forEach((letter, offset) => { updated[slot + offset] = letter; });
      return updated;
    });
    if (typed.length) focusLetter(Math.min(slot + typed.length, letterCount - 1));
  }

  function handleLetterKey(event: KeyboardEvent<HTMLInputElement>, slot: number) {
    if (event.key === "Backspace" && !letters[slot] && slot > 0) {
      event.preventDefault();
      writeLetters(slot - 1, "");
      focusLetter(slot - 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const target = slot + (event.key === "ArrowLeft" ? -1 : 1);
      if (target >= 0 && target < letterCount) {
        event.preventDefault();
        focusLetter(target);
      }
    }
  }

  function start(nextQuestions: Question[]) {
    setLetters([]);
    setRound({ questions: nextQuestions, index: 0, results: [] });
    requestAnimationFrame(() => focusLetter(0));
  }

  function grade(value: Grade) {
    if (result) return;
    setRound({ ...round, results: [...results, value] });
    requestAnimationFrame(() => next.current?.focus());
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = afterEachLetter.reduce((word, separator, slot) => word + (letters[slot] ?? "") + separator, firstSeparator);
    grade(gradeAnswer(text, question.tail));
  }

  function nextQuestion() {
    setRound({ ...round, index: index + 1 });
    setLetters([]);
    requestAnimationFrame(() => {
      if (index + 1 < questions.length) focusLetter(0);
      else restart.current?.focus();
    });
  }

  return (
    <section id="view-review" aria-labelledby="review-heading" hidden={!active}>
      <div className="page-heading">
        <h1 id="review-heading" tabIndex={-1}>填词复习</h1>
        <p>在横线上逐格填词，回车检查。未填完也会判错。</p>
      </div>
      <div className="card review-card">
        {!questions.length ? (
          <div id="review-empty" className="review-state">
            <span className="section-mark"><Icon name="pen" /></span>
            <h2>先添加一组搭配</h2>
            <p>为任意单词填入前文或后文，就可以用它练习。</p>
            <a className="button button-primary" href="#words">前往词表</a>
          </div>
        ) : question ? (
          <div id="review-question">
            <div className="review-progress">
              <div>
                <span id="review-progress-label">第 {index + 1} / {questions.length} 题</span>
                <span id="answer-length" className="answer-length">{letterCount} 个字母</span>
              </div>
              <progress max={questions.length} value={results.length} aria-labelledby="review-progress-label" />
            </div>
            <form id="answer-form" autoComplete="off" onSubmit={check}>
              <div id="review-prompt" className="review-prompt" lang="en">
                {question.before && `${question.before} `}
                <span className="prompt-word">
                  {question.head}{firstSeparator}
                  {afterEachLetter.map((separator, slot) => (
                    <Fragment key={slot}>
                      <input
                        ref={field => { letterInputs.current[slot] = field; }}
                        className="prompt-letter"
                        lang="en"
                        enterKeyHint="done"
                        aria-label={`词尾第 ${slot + 1} 个字母`}
                        aria-describedby="answer-length review-feedback"
                        spellCheck={false}
                        autoCapitalize="none"
                        autoCorrect="off"
                        disabled={Boolean(result)}
                        value={letters[slot] ?? ""}
                        onFocus={event => event.currentTarget.select()}
                        onClick={event => event.currentTarget.select()}
                        onChange={event => writeLetters(slot, event.currentTarget.value)}
                        onKeyDown={event => handleLetterKey(event, slot)}
                        onPaste={event => {
                          event.preventDefault();
                          writeLetters(slot, event.clipboardData.getData("text"));
                        }}
                      />
                      {separator}
                    </Fragment>
                  ))}
                </span>
                {question.after && ` ${question.after}`}
              </div>
              <p id="review-feedback" className="form-message" role="status"
                data-tone={result === "wrong" ? "error" : undefined}>
                {result ? `${gradeLabels[result]} · 完整单词是 ${question.head}${question.tail}（词尾 ${question.tail}）。` : null}
              </p>
              <div className="review-actions">
                {result ? (
                  <button ref={next} className="button button-primary" id="next-question" type="button" onClick={nextQuestion}>
                    {index + 1 === questions.length ? "查看结果" : "下一题"}
                  </button>
                ) : (
                  <>
                    <button className="button button-secondary" id="skip-question" type="button" onClick={() => grade("skipped")}>跳过</button>
                    <button className="button button-primary" id="check-answer" type="submit">检查答案</button>
                  </>
                )}
              </div>
            </form>
          </div>
        ) : (
          <div id="review-results" className="review-state">
            <span className="section-mark"><Icon name="check" /></span>
            <h2>本轮复习完成</h2>
            <p id="review-score">答对 {correct} / {questions.length} 题 · 答错 {questions.length - correct - skipped} 题 · 跳过 {skipped} 题</p>
            <div className="review-result-actions">
              {correct !== questions.length && (
                <button className="button button-secondary" id="retry-missed" type="button"
                  onClick={() => start(questions.filter((_, i) => results[i] !== "correct"))}>重练错题</button>
              )}
              <button ref={restart} className="button button-primary" id="restart-review" type="button"
                onClick={() => start(makeQuestions(words))}>再练一轮</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
