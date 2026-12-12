import { normalizeText, type Context, type WordDraft } from "../models/vocabulary.ts";

export type Question = Pick<WordDraft, "head" | "tail"> & Context;
export type Grade = "correct" | "wrong" | "skipped";

export function makeQuestions(words: readonly WordDraft[], random = Math.random): Question[] {
  const questions = words.flatMap(({ head, tail, contexts }) =>
    contexts.map(({ before, after }) => ({ head, tail, before, after }))
  );
  // Fisher–Yates 洗牌，每一步随机选出一个还未定位置的题目。
  for (let i = questions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}

export function gradeAnswer(answer: string, tail: string): Grade {
  return normalizeText(answer) === normalizeText(tail) ? "correct" : "wrong";
}

export function maskAnswer(tail: string): string {
  return tail.replace(/\p{L}/gu, "_");
}
