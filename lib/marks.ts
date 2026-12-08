import { average, marksOf, quarterGrade } from "@/lib/data";
import type { Mark, MarkKind, Quarter, SchoolData, Subject } from "@/lib/data/types";
import type { L } from "@/lib/i18n";

// Чистая логика раздела «Оценки»: сводка по предметам, динамика, табель и место в классе.
// Без React и без запросов — только данные школы на входе.

export const MARK_KIND: Record<MarkKind, L> = {
  lesson: { ru: "урок", uz: "dars" },
  homework: { ru: "д/з", uz: "uy vazifasi" },
  test: { ru: "тест", uz: "test" },
  control: { ru: "контрольная", uz: "nazorat ishi" },
};

export type TrendDir = "up" | "down" | "flat";
export interface Trend {
  delta: number;
  dir: TrendDir;
}

/** Изменение среднего относительно прошлой четверти; изменения меньше 0,1 считаем «без изменений». */
export function trend(cur: number | null, prev: number | null, threshold = 0.1): Trend | null {
  if (cur == null || prev == null) return null;
  const delta = Math.round((cur - prev) * 100) / 100;
  return { delta, dir: Math.abs(delta) < threshold ? "flat" : delta > 0 ? "up" : "down" };
}

/**
 * Сколько пятёрок за урок подряд нужно, чтобы четвертная выросла на балл.
 * null — уже «5», оценок нет или нужно больше limit.
 */
export function fivesToNext(marks: Mark[], limit = 10): number | null {
  const avg = average(marks);
  const grade = quarterGrade(avg);
  if (avg == null || grade == null || grade >= 5) return null;
  const target = grade + 0.5;
  let sum = 0;
  let w = 0;
  for (const m of marks) {
    const k = m.kind === "control" ? 2 : 1;
    sum += m.value * k;
    w += k;
  }
  for (let n = 1; n <= limit; n++) {
    if (Math.round(((sum + 5 * n) / (w + n)) * 100) / 100 >= target) return n;
  }
  return null;
}

export interface SubjectSummary {
  subject: Subject;
  /** Оценки ученика за четверть, по дате. */
  marks: Mark[];
  avg: number | null;
  /** Четвертная (итог или прогноз, если четверть идёт). */
  grade: number | null;
  prevAvg: number | null;
  trend: Trend | null;
  /** Сколько пятёрок нужно до следующей четвертной. */
  toNext: number | null;
}

export type QuarterState = "past" | "current" | "future";

export function quarterState(q: Quarter, today: string): QuarterState {
  if (today > q.end) return "past";
  if (today < q.start) return "future";
  return "current";
}

/** Сводка по всем предметам за четверть (порядок — как в списке предметов школы). */
export function subjectSummaries(data: SchoolData, quarter: number, studentId = data.me.id): SubjectSummary[] {
  const mine = marksOf(data, studentId);
  return data.subjects.map((subject) => {
    const marks = mine.filter((m) => m.subjectId === subject.id && m.quarter === quarter).sort((a, b) => a.date.localeCompare(b.date));
    const prev = mine.filter((m) => m.subjectId === subject.id && m.quarter === quarter - 1);
    const avg = average(marks);
    const prevAvg = average(prev);
    return { subject, marks, avg, grade: quarterGrade(avg), prevAvg, trend: trend(avg, prevAvg), toNext: fivesToNext(marks) };
  });
}

/** Средний балл по предметам (у каждого предмета равный вес); null — оценок нет. */
export function overallAverage(marks: Mark[]): number | null {
  const bySubject = new Map<string, Mark[]>();
  for (const m of marks) {
    const list = bySubject.get(m.subjectId);
    if (list) list.push(m);
    else bySubject.set(m.subjectId, [m]);
  }
  const avgs = [...bySubject.values()].map((l) => average(l)).filter((v): v is number => v != null);
  if (!avgs.length) return null;
  return Math.round((avgs.reduce((s, v) => s + v, 0) / avgs.length) * 100) / 100;
}

/** Оценки, сгруппированные по дням: новые сверху, внутри дня — по предмету. */
export function marksByDay(marks: Mark[]): { date: string; marks: Mark[] }[] {
  const days = new Map<string, Mark[]>();
  for (const m of marks) {
    const list = days.get(m.date);
    if (list) list.push(m);
    else days.set(m.date, [m]);
  }
  return [...days.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, list]) => ({ date, marks: list.sort((a, b) => a.subjectId.localeCompare(b.subjectId) || a.id.localeCompare(b.id)) }));
}

export interface GradeBookRow {
  subject: Subject;
  /** Четвертные по номеру четверти (индекс 0 — 1-я); null — нет оценок или четверть ещё не началась. */
  quarters: (number | null)[];
  /** Годовая — по выставленным четвертным; пока год идёт — прогноз. */
  year: number | null;
}

/** Годовая: среднее четвертных, округлённое по тем же порогам. */
export function yearGrade(quarterGrades: (number | null)[]): number | null {
  const g = quarterGrades.filter((v): v is number => v != null);
  if (!g.length) return null;
  return quarterGrade(g.reduce((s, v) => s + v, 0) / g.length);
}

/** Табель: предметы × четверти. Будущие четверти — пустые. */
export function gradeBook(data: SchoolData, studentId = data.me.id): GradeBookRow[] {
  const mine = marksOf(data, studentId);
  return data.subjects.map((subject) => {
    const quarters = data.quarters.map((q) => {
      if (quarterState(q, data.today) === "future") return null;
      return quarterGrade(average(mine.filter((m) => m.subjectId === subject.id && m.quarter === q.n)));
    });
    return { subject, quarters, year: yearGrade(quarters) };
  });
}

export interface HistogramBin {
  from: number;
  to: number;
  count: number;
  /** В этом интервале — сам ученик. */
  mine: boolean;
}

export interface ClassRank {
  /** Место (1 — лучший); при равенстве — общее место. */
  place: number;
  total: number;
  myAvg: number | null;
  classAvg: number | null;
  /** Доля одноклассников с баллом ниже, 0–1. */
  belowShare: number;
  /** Обезличенное распределение средних по классу. */
  bins: HistogramBin[];
}

/**
 * Место ученика по среднему баллу среди класса. Возвращает только своё место и обезличенное
 * распределение — ни имён, ни баллов других учеников.
 */
export function classRank(data: SchoolData, quarter: number | null, studentId = data.me.id, step = 0.25): ClassRank {
  const scoped = (id: string) => data.marks.filter((m) => m.studentId === id && (quarter == null || m.quarter === quarter));
  const avgs = data.classGroup.students.map((s) => ({ id: s.id, avg: overallAverage(scoped(s.id)) }));
  const rated = avgs.filter((a): a is { id: string; avg: number } => a.avg != null);
  const myAvg = avgs.find((a) => a.id === studentId)?.avg ?? null;
  const place = myAvg == null ? rated.length : 1 + rated.filter((a) => a.avg > myAvg).length;
  const classAvg = rated.length ? Math.round((rated.reduce((s, a) => s + a.avg, 0) / rated.length) * 100) / 100 : null;
  const others = rated.filter((a) => a.id !== studentId);
  const belowShare = myAvg == null || !others.length ? 0 : others.filter((a) => a.avg < myAvg).length / others.length;

  const bins: HistogramBin[] = [];
  if (rated.length) {
    const min = Math.min(...rated.map((a) => a.avg));
    const start = Math.min(3, Math.floor(min / step) * step);
    for (let from = start; from < 5 - 1e-9; from += step) {
      const to = Math.round((from + step) * 100) / 100;
      const last = to >= 5 - 1e-9;
      const inBin = (v: number) => v >= from - 1e-9 && (last ? v <= 5 : v < to - 1e-9);
      bins.push({ from: Math.round(from * 100) / 100, to, count: rated.filter((a) => inBin(a.avg)).length, mine: myAvg != null && inBin(myAvg) });
    }
  }
  return { place, total: rated.length, myAvg, classAvg, belowShare, bins };
}

/** Средний балл класса по предмету (обезличенно) — для сравнения «вы и класс». */
export function classSubjectAverage(data: SchoolData, subjectId: string, quarter: number | null): number | null {
  const byStudent = new Map<string, Mark[]>();
  for (const m of data.marks) {
    if (m.subjectId !== subjectId || (quarter != null && m.quarter !== quarter)) continue;
    const list = byStudent.get(m.studentId);
    if (list) list.push(m);
    else byStudent.set(m.studentId, [m]);
  }
  const avgs = [...byStudent.values()].map((l) => average(l)).filter((v): v is number => v != null);
  if (!avgs.length) return null;
  return Math.round((avgs.reduce((s, v) => s + v, 0) / avgs.length) * 100) / 100;
}
