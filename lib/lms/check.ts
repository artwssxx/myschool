import type { L } from "@/lib/i18n";
import { shuffled, shuffledNotIdentity } from "./hash";
import type {
  Answer,
  Block,
  Lesson,
  MatchQ,
  Option,
  OrderQ,
  PublicBlock,
  PublicLesson,
  PublicQuestion,
  QResult,
  Question,
  QuizBlock,
  QuizResult,
  Reveal,
} from "./types";

// Проверка ответов и публичные версии вопросов. Чистые функции: на сервере (POST /api/lms/check)
// для встроенных курсов и в браузере — для предпросмотра черновика в редакторе.
//
// seed — «вариант» ученика: от него зависит порядок вариантов и элементов. Сервер добавляет к нему
// свою соль, поэтому по публичной версии нельзя восстановить правильный порядок.

const MAX_INPUT = 500;

/** Нормализация текстового ответа: регистр, ё, апострофы узбекского, кавычки, пробелы, точка в конце. */
export function normText(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ʻʼ‘’`´]/g, "'")
    .replace(/ё/g, "е")
    .replace(/[«»"“”„]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!;]+$/, "")
    .trim();
}

/** Число из ввода: «3,5», «−2», «1 000 000», «3/4». null — не число. */
export function parseNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string" || v.length > 64) return null;
  const s = v.replace(/[\s  ]/g, "").replace(/−/g, "-").replace(",", ".").replace(/^\+/, "");
  if (/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return Number(s);
  const m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (m && Number(m[2]) !== 0) return Number(m[1]) / Number(m[2]);
  return null;
}

/** Текст совпадает с одним из ответов или с шаблоном (регулярное выражение на всю строку, без учёта регистра). */
export function matchText(input: string, accept: string[], pattern?: string): boolean {
  if (typeof input !== "string" || input.length > MAX_INPUT) return false;
  const n = normText(input);
  if (!n) return false;
  if (accept.some((a) => normText(a) === n)) return true;
  if (pattern) {
    try {
      const re = new RegExp(`^(?:${pattern})$`, "iu");
      return re.test(input.trim()) || re.test(n);
    } catch {
      return false;
    }
  }
  return false;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

// ── Варианты (перемешивание) ──────────────────────────────────────────────────────────────

function orderVariant(q: OrderQ, seed: string) {
  const sh = shuffledNotIdentity(q.items, `${seed}:${q.id}:order`);
  const items: Option[] = sh.map((it, i) => ({ id: `i${i}`, text: it.text }));
  const pubOf = new Map(sh.map((it, i) => [it.id, `i${i}`]));
  const origOf = new Map(sh.map((it, i) => [`i${i}`, it.id]));
  return { items, pubOf, origOf };
}

function matchVariant(q: MatchQ, seed: string) {
  const left: Option[] = q.pairs.map((p, i) => ({ id: `l${i}`, text: p.left }));
  const sh = shuffledNotIdentity(q.pairs, `${seed}:${q.id}:match`);
  const right: Option[] = sh.map((p, i) => ({ id: `r${i}`, text: p.right }));
  const correct: Record<string, string> = {};
  q.pairs.forEach((p, i) => {
    correct[`l${i}`] = `r${sh.indexOf(p)}`;
  });
  return { left, right, correct };
}

/** Публичная версия вопроса: без ответов, с перемешанными вариантами. */
export function publicQuestion(q: Question, seed: string, shuffle = false): PublicQuestion {
  const base = { id: q.id, prompt: q.prompt, points: q.points };
  switch (q.type) {
    case "single":
    case "multiple":
      return { ...base, type: q.type, options: shuffle ? shuffled(q.options, `${seed}:${q.id}:opt`) : q.options.map((o) => ({ ...o })) };
    case "text":
      return { ...base, type: "text" };
    case "number":
      return q.unit ? { ...base, type: "number", unit: q.unit } : { ...base, type: "number" };
    case "order":
      return { ...base, type: "order", items: orderVariant(q, seed).items };
    case "match": {
      const v = matchVariant(q, seed);
      return { ...base, type: "match", left: v.left, right: v.right };
    }
    case "blanks":
      return { ...base, type: "blanks", text: q.text, blanks: q.blanks.map((b) => b.id) };
  }
}

// ── Проверка ─────────────────────────────────────────────────────────────────────────────

const isStr = (v: unknown): v is string => typeof v === "string";
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const isRec = (v: unknown): v is Record<string, string> => !!v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every(isStr);

/** Проверить ответ на один вопрос. Сопоставление и пропуски дают частичные баллы. */
export function checkQuestion(q: Question, a: Answer | undefined, seed: string): QResult {
  const max = q.points;
  const res = (fraction: number): QResult => ({ id: q.id, correct: fraction >= 1, score: round2(max * Math.max(0, Math.min(1, fraction))), max });
  switch (q.type) {
    case "single":
      return res(isStr(a) && a === q.answer ? 1 : 0);
    case "multiple": {
      if (!isStrArr(a)) return res(0);
      const got = new Set(a);
      const ok = got.size === q.answer.length && q.answer.every((x) => got.has(x));
      return res(ok ? 1 : 0);
    }
    case "text":
      return res(isStr(a) && matchText(a, q.accept, q.pattern) ? 1 : 0);
    case "number": {
      const n = parseNumber(a);
      return res(n != null && Math.abs(n - q.answer) <= q.tolerance + 1e-9 ? 1 : 0);
    }
    case "order": {
      if (!isStrArr(a) || a.length !== q.items.length) return res(0);
      const { origOf } = orderVariant(q, seed);
      const ok = a.every((pub, i) => origOf.get(pub) === q.items[i].id);
      return res(ok ? 1 : 0);
    }
    case "match": {
      if (!isRec(a)) return res(0);
      const { correct } = matchVariant(q, seed);
      const n = q.pairs.length;
      const hits = Object.entries(correct).filter(([l, r]) => a[l] === r).length;
      return res(n ? hits / n : 0);
    }
    case "blanks": {
      if (!isRec(a)) return res(0);
      const n = q.blanks.length;
      const hits = q.blanks.filter((b) => isStr(a[b.id]) && matchText(a[b.id], b.accept, b.pattern)).length;
      return res(n ? hits / n : 0);
    }
  }
}

/** Правильный ответ в идентификаторах публичной версии (для разбора после попытки). */
export function revealQuestion(q: Question, seed: string): Reveal {
  switch (q.type) {
    case "single":
      return { type: "single", answer: q.answer };
    case "multiple":
      return { type: "multiple", answer: [...q.answer] };
    case "text":
      return { type: "text", answer: q.accept[0] ?? "" };
    case "number":
      return { type: "number", answer: q.answer, tolerance: q.tolerance };
    case "order": {
      const { pubOf } = orderVariant(q, seed);
      return { type: "order", answer: q.items.map((it) => pubOf.get(it.id)!) };
    }
    case "match":
      return { type: "match", answer: matchVariant(q, seed).correct };
    case "blanks":
      return { type: "blanks", answer: Object.fromEntries(q.blanks.map((b) => [b.id, b.accept[0] ?? ""])) };
  }
}

export function quizMax(quiz: QuizBlock): number {
  return round2(quiz.questions.reduce((s, q) => s + q.points, 0));
}

/** Показывать ли ответы после этой попытки (attempt — номер попытки с 1). */
export function shouldReveal(quiz: QuizBlock, passed: boolean, attempt: number): boolean {
  const s = quiz.settings;
  if (s.showAnswers === "always") return true;
  if (s.showAnswers === "passed") return passed;
  if (s.showAnswers === "end") return passed || (s.attempts > 0 && attempt >= s.attempts);
  return false;
}

/** Проверить попытку теста целиком. */
export function gradeQuiz(quiz: QuizBlock, answers: Record<string, Answer>, seed: string, attempt = 1): QuizResult {
  const results = quiz.questions.map((q) => checkQuestion(q, answers[q.id], seed));
  const score = round2(results.reduce((s, r) => s + r.score, 0));
  const max = quizMax(quiz);
  const pct = max ? Math.round((score / max) * 100) : 0;
  const passed = pct >= quiz.settings.passPct;
  const out: QuizResult = { score, max, pct, passed, results };
  if (shouldReveal(quiz, passed, attempt)) {
    out.reveal = Object.fromEntries(quiz.questions.map((q) => [q.id, revealQuestion(q, seed)]));
    const explain: Record<string, L> = {};
    for (const q of quiz.questions) if (q.explain) explain[q.id] = q.explain;
    out.explain = explain;
  }
  return out;
}

// ── Публичный урок ───────────────────────────────────────────────────────────────────────

/** Блок без правильных ответов, скрытых тестов и демо-примеров. */
export function publicBlock(b: Block, seed: string): PublicBlock {
  switch (b.kind) {
    case "quiz":
      return {
        kind: "quiz",
        id: b.id,
        title: b.title,
        settings: { ...b.settings },
        questions: b.questions.map((q) => publicQuestion(q, seed, b.settings.shuffle)),
        max: quizMax(b),
      };
    case "code":
      return {
        kind: "code",
        id: b.id,
        title: b.title,
        prompt: b.prompt,
        starter: b.starter,
        fn: b.fn,
        tests: b.tests.filter((t) => !t.hidden).map((t) => ({ args: t.args, expected: t.expected })),
        hiddenCount: b.tests.filter((t) => t.hidden).length,
        points: b.points,
        timeoutMs: b.timeoutMs ?? 2000,
      };
    case "open": {
      const { samples: _samples, ...rest } = b;
      return rest;
    }
    default:
      return b;
  }
}

export function publicLesson(lesson: Lesson, seed: string): PublicLesson {
  return { id: lesson.id, title: lesson.title, minutes: lesson.minutes, blocks: lesson.blocks.map((b) => publicBlock(b, seed)) };
}

/** Дан ли ответ на вопрос (для счётчика «отвечено N из M»). */
export function isAnswered(q: PublicQuestion, a: Answer | undefined): boolean {
  if (a == null) return false;
  switch (q.type) {
    case "single":
    case "text":
    case "number":
      return isStr(a) && a.trim() !== "";
    case "multiple":
      return isStrArr(a) && a.length > 0;
    case "order":
      return isStrArr(a) && a.length === q.items.length;
    case "match":
      return isRec(a) && q.left.every((l) => !!a[l.id]);
    case "blanks":
      return isRec(a) && q.blanks.every((id) => (a[id] ?? "").trim() !== "");
  }
}
