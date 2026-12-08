import type { L } from "@/lib/i18n";
import type {
  Blank,
  BlanksQ,
  CardsBlock,
  CodeBlock,
  CodeTest,
  MatchQ,
  MultipleQ,
  NumberQ,
  OpenBlock,
  OrderQ,
  Question,
  QuizBlock,
  QuizSettings,
  SingleQ,
  TextBlock,
  TextQ,
  VideoBlock,
} from "../types";

// Короткие конструкторы для контента курсов. Идентификаторы вариантов — a, b, c… по порядку.

export const l = (ru: string, uz: string): L => ({ ru, uz });
/** Одинаковый текст на обоих языках (английские тексты, код). */
export const same = (s: string): L => ({ ru: s, uz: s });

const letters = "abcdefghijklmnop";
const opts = (xs: L[]) => xs.map((text, i) => ({ id: letters[i], text }));

type Extra = { explain?: L; points?: number };

export function text(id: string, body: L, title?: L): TextBlock {
  return title ? { kind: "text", id, title, body } : { kind: "text", id, body };
}

export function video(id: string, url: string, title: L, minutes?: number, note?: L): VideoBlock {
  return { kind: "video", id, url, title, ...(minutes ? { minutes } : {}), ...(note ? { note } : {}) };
}

export const DEFAULT_QUIZ: QuizSettings = { attempts: 3, passPct: 60, shuffle: true, showAnswers: "end" };

export function quiz(id: string, title: L, questions: Question[], settings: Partial<QuizSettings> = {}): QuizBlock {
  return { kind: "quiz", id, title, settings: { ...DEFAULT_QUIZ, ...settings }, questions };
}

export function open(id: string, title: L, prompt: L, criteria: L[], maxScore = 5, samples: string[] = []): OpenBlock {
  return { kind: "open", id, title, prompt, criteria, maxScore, samples };
}

export function cards(id: string, title: L, items: [L, L][]): CardsBlock {
  return { kind: "cards", id, title, cards: items.map(([front, back], i) => ({ id: `${id}-${i + 1}`, front, back })) };
}

export function code(id: string, title: L, prompt: L, starter: string, fn: string, tests: CodeTest[], points = 3): CodeBlock {
  return { kind: "code", id, title, prompt, starter, fn, tests, points, timeoutMs: 2000 };
}

export function single(id: string, prompt: L, options: L[], answer: number, x: Extra = {}): SingleQ {
  return { id, type: "single", prompt, options: opts(options), answer: letters[answer], points: x.points ?? 1, ...(x.explain ? { explain: x.explain } : {}) };
}

export function multiple(id: string, prompt: L, options: L[], answer: number[], x: Extra = {}): MultipleQ {
  return { id, type: "multiple", prompt, options: opts(options), answer: answer.map((i) => letters[i]), points: x.points ?? 1, ...(x.explain ? { explain: x.explain } : {}) };
}

export function textQ(id: string, prompt: L, accept: string[], x: Extra & { pattern?: string } = {}): TextQ {
  return { id, type: "text", prompt, accept, points: x.points ?? 1, ...(x.pattern ? { pattern: x.pattern } : {}), ...(x.explain ? { explain: x.explain } : {}) };
}

export function numberQ(id: string, prompt: L, answer: number, tolerance = 0, x: Extra & { unit?: L } = {}): NumberQ {
  return { id, type: "number", prompt, answer, tolerance, points: x.points ?? 1, ...(x.unit ? { unit: x.unit } : {}), ...(x.explain ? { explain: x.explain } : {}) };
}

/** items — в правильном порядке. */
export function orderQ(id: string, prompt: L, items: L[], x: Extra = {}): OrderQ {
  return { id, type: "order", prompt, items: opts(items), points: x.points ?? 1, ...(x.explain ? { explain: x.explain } : {}) };
}

export function matchQ(id: string, prompt: L, pairs: [L, L][], x: Extra = {}): MatchQ {
  return { id, type: "match", prompt, pairs: pairs.map(([left, right], i) => ({ id: letters[i], left, right })), points: x.points ?? pairs.length, ...(x.explain ? { explain: x.explain } : {}) };
}

/** text с метками [[1]], [[2]]…; blanks — принимаемые ответы (или { accept, pattern }). */
export function blanksQ(id: string, prompt: L, textWithBlanks: L, blanks: (string[] | Omit<Blank, "id">)[], x: Extra = {}): BlanksQ {
  return {
    id,
    type: "blanks",
    prompt,
    text: textWithBlanks,
    blanks: blanks.map((b, i) => (Array.isArray(b) ? { id: `b${i + 1}`, accept: b } : { id: `b${i + 1}`, ...b })),
    points: x.points ?? blanks.length,
    ...(x.explain ? { explain: x.explain } : {}),
  };
}
