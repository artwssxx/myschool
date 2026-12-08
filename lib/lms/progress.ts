import { code32 } from "./hash";
import type { Assignment, Block, CourseState, ISODate, Module, Outline, OutlineLesson, OutlineStep, Review, StepState } from "./types";

// Прогресс по курсу: шаги, уроки, баллы, прохождение, сроки, код сертификата. Чистые функции.
//
// Правила:
// - шаг «текст», «видео» засчитывается при просмотре; «карточки» — когда все отмечены «знаю»;
// - тест — когда пройден (≥ проходного %) или попытки закончились; код — когда прошли все тесты;
// - открытый ответ — когда отправлен; «на доработку» снимает отметку, пока ученик не отправит снова;
// - курс пройден, когда пройдены все шаги; сертификат — если ещё и доля баллов ≥ passPct курса
//   (считаются проверенные шаги: открытые ответы до проверки учителем не мешают).

const round1 = (x: number) => Math.round(x * 10) / 10;

export function stepPoints(b: Block): number {
  switch (b.kind) {
    case "quiz":
      return Math.round(b.questions.reduce((s, q) => s + q.points, 0) * 100) / 100;
    case "code":
      return b.points;
    case "open":
      return b.maxScore;
    default:
      return 0;
  }
}

/** Программа курса без содержимого. */
export function outlineOf(modules: Module[]): Outline {
  return modules.map((m) => ({
    id: m.id,
    title: m.title,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, steps: l.blocks.map((b) => ({ id: b.id, kind: b.kind, points: stepPoints(b) })) })),
  }));
}

export function lessonsOf(outline: Outline): OutlineLesson[] {
  return outline.flatMap((m) => m.lessons);
}

export function stepsOf(outline: Outline): OutlineStep[] {
  return lessonsOf(outline).flatMap((l) => l.steps);
}

/** Ключ оценки открытого ответа. */
export function reviewKey(courseId: string, blockId: string, studentId: string): string {
  return `${courseId}:${blockId}:${studentId}`;
}

export type OpenStatus = "none" | "pending" | "accepted" | "revise";

/** Статус открытого ответа с учётом оценки учителя (оценка старше ответа — относится к нему). */
export function openStatus(st: StepState | undefined, review: Review | undefined): OpenStatus {
  if (!st?.done || !st.text) return "none";
  if (!review || review.at < st.at) return "pending";
  return review.status;
}

export function isStepDone(step: OutlineStep, st: StepState | undefined, review?: Review): boolean {
  if (step.kind === "open") {
    const s = openStatus(st, review);
    return s === "pending" || s === "accepted";
  }
  return !!st?.done;
}

export interface LessonStats {
  done: number;
  total: number;
  complete: boolean;
  started: boolean;
}

export type ReviewOf = (blockId: string) => Review | undefined;
const noReview: ReviewOf = () => undefined;

export function lessonStats(lesson: OutlineLesson, cs: CourseState | undefined, reviewOf: ReviewOf = noReview): LessonStats {
  const total = lesson.steps.length;
  let done = 0;
  let started = false;
  for (const s of lesson.steps) {
    const st = cs?.steps[s.id];
    if (st) started = true;
    if (isStepDone(s, st, reviewOf(s.id))) done++;
  }
  return { done, total, complete: total > 0 && done === total, started };
}

export interface CourseStats {
  steps: number;
  stepsDone: number;
  lessons: number;
  lessonsDone: number;
  /** Процент пройденных шагов. */
  pct: number;
  /** Набрано баллов и всего возможных. */
  points: number;
  maxPoints: number;
  /** Доля баллов среди проверенных шагов (для сертификата), %. */
  gradedPct: number;
  /** Открытых ответов ждут проверки. */
  pending: number;
  complete: boolean;
  certificate: boolean;
}

export function courseStats(outline: Outline, cs: CourseState | undefined, passPct: number, reviewOf: ReviewOf = noReview): CourseStats {
  let steps = 0;
  let stepsDone = 0;
  let points = 0;
  let maxPoints = 0;
  let graded = 0;
  let pending = 0;
  let lessons = 0;
  let lessonsDone = 0;
  for (const lesson of lessonsOf(outline)) {
    lessons++;
    if (lessonStats(lesson, cs, reviewOf).complete) lessonsDone++;
    for (const s of lesson.steps) {
      steps++;
      maxPoints += s.points;
      const st = cs?.steps[s.id];
      const review = reviewOf(s.id);
      if (isStepDone(s, st, review)) stepsDone++;
      if (s.kind === "open") {
        const os = openStatus(st, review);
        if (os === "pending") pending++;
        if (os === "accepted" && review) {
          points += review.score;
          graded += review.max;
        }
      } else if (s.points > 0 && st?.score != null) {
        points += st.score;
        graded += s.points;
      }
    }
  }
  const complete = steps > 0 && stepsDone === steps;
  const gradedPct = graded ? Math.round((points / graded) * 100) : 100;
  return {
    steps,
    stepsDone,
    lessons,
    lessonsDone,
    pct: steps ? Math.round((stepsDone / steps) * 100) : 0,
    points: round1(points),
    maxPoints: round1(maxPoints),
    gradedPct,
    pending,
    complete,
    certificate: complete && gradedPct >= passPct,
  };
}

// ── Сроки ────────────────────────────────────────────────────────────────────────────────

export type DueStatus = "done" | "overdue" | "today" | "soon" | "upcoming" | "none";

function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Статус срока урока: пройден, просрочен, сегодня, скоро (≤ 3 дней), позже, без срока. */
export function dueStatus(complete: boolean, due: ISODate | undefined, today: ISODate): DueStatus {
  if (complete) return "done";
  if (!due) return "none";
  const n = daysBetween(today, due);
  if (n < 0) return "overdue";
  if (n === 0) return "today";
  if (n <= 3) return "soon";
  return "upcoming";
}

/** Ближайший невыполненный урок со сроком (сначала просроченные). */
export function nextDue(outline: Outline, cs: CourseState | undefined, due: Record<string, ISODate> | undefined, today: ISODate, reviewOf: ReviewOf = noReview) {
  if (!due) return null;
  const open = lessonsOf(outline)
    .filter((l) => due[l.id] && !lessonStats(l, cs, reviewOf).complete)
    .sort((a, b) => due[a.id].localeCompare(due[b.id]));
  const l = open[0];
  if (!l) return null;
  const overdue = open.filter((x) => due[x.id] < today).length;
  return { lesson: l, due: due[l.id], status: dueStatus(false, due[l.id], today), overdue };
}

function addDays(iso: ISODate, n: number): ISODate {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Сроки уроков: первый — через everyDays после start, дальше каждые everyDays; воскресенье → понедельник. */
export function makeDueDates(lessonIds: string[], start: ISODate, everyDays: number): Record<string, ISODate> {
  const out: Record<string, ISODate> = {};
  const step = Math.max(1, Math.round(everyDays));
  lessonIds.forEach((id, i) => {
    let d = addDays(start, step * (i + 1));
    if (new Date(`${d}T00:00:00Z`).getUTCDay() === 0) d = addDays(d, 1);
    out[id] = d;
  });
  return out;
}

/** Назначение курса классу (последнее по времени, если их несколько). */
export function assignmentFor(list: Assignment[], courseId: string, classId: string): Assignment | undefined {
  return list.filter((a) => a.courseId === courseId && a.classId === classId).sort((a, b) => b.at.localeCompare(a.at))[0];
}

// ── Куда вернуться ───────────────────────────────────────────────────────────────────────

/** Где продолжить: последний открытый шаг или первый непройденный. */
export function resumeTarget(outline: Outline, cs: CourseState | undefined, reviewOf: ReviewOf = noReview): { lesson: string; step: number } | null {
  const lessons = lessonsOf(outline);
  if (!lessons.length) return null;
  for (const l of lessons) {
    const i = l.steps.findIndex((s) => !isStepDone(s, cs?.steps[s.id], reviewOf(s.id)));
    if (i >= 0) {
      if (cs?.last?.lesson === l.id && cs.last.step < l.steps.length) return cs.last;
      return { lesson: l.id, step: i };
    }
  }
  return { lesson: lessons[0].id, step: 0 };
}

// ── Сертификат ───────────────────────────────────────────────────────────────────────────

/**
 * Код сертификата: зависит только от школы, курса и ученика — один и тот же при каждой выдаче.
 * Формат «ALG-7KQ2-M9XD»: код курса и 8 знаков base32 (Crockford, без I/L/O/U).
 */
export function certCode(slug: string, course: { id: string; code: string }, studentId: string): string {
  const s = code32(`cert|${slug}|${course.id}|${studentId}`, 8);
  return `${course.code}-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Похоже ли на код сертификата (до поиска по базе). */
export function isCertCode(v: string): boolean {
  return /^[A-Z]{2,6}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/.test(v);
}
