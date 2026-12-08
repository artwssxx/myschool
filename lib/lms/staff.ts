import type { SchoolData } from "@/lib/data/types";
import type { L, Lang } from "@/lib/i18n";
import { classRows, courseAuthors, questionHitRate } from "./demo";
import { courseStats, outlineOf, reviewKey } from "./progress";
import type { Assignment, Course, CourseState, Review } from "./types";

// Данные кабинета учителя по курсам (сервер): классы учителя, смоделированный прогресс
// одноклассников демо-ученика, их открытые ответы и оценки, доля верных ответов на вопросы.
// В браузер уходят только состояния прогресса и тексты ответов — без правильных ответов.

export interface ClassOpt {
  id: string;
  name: L;
  grade: number;
  students: { id: string; name: string }[];
}

/** Классы, где учитель ведёт уроки или классное руководство. */
export function teacherClasses(data: SchoolData, teacherId: string): ClassOpt[] {
  const me = data.staff.find((m) => m.id === teacherId);
  const ids = new Set([...(me?.classIds ?? []), ...data.classes.filter((c) => c.homeroomTeacherId === teacherId).map((c) => c.id)]);
  return data.classes
    .filter((c) => ids.has(c.id))
    .sort((a, b) => a.grade - b.grade || a.id.localeCompare(b.id))
    .map((c) => ({ id: c.id, name: c.name, grade: c.grade, students: c.students.map((s) => ({ id: s.id, name: `${s.lastName} ${s.firstName}` })).sort((a, b) => a.name.localeCompare(b.name, "ru")) }));
}

/** Курс «мой»: учитель — автор или назначал его своим классам. */
export function isMine(course: Course, data: SchoolData, teacherId: string, assignments: Assignment[]): boolean {
  return courseAuthors(course, data).some((a) => a.id === teacherId) || assignments.some((a) => a.courseId === course.id && a.by === teacherId);
}

export interface HitRate {
  id: string;
  prompt: L;
  lesson: L;
  rate: number;
  answered: number;
}

export interface StaffCourseData {
  /** classId → studentId → прогресс (одноклассники демо-ученика, без него самого). */
  states: Record<string, Record<string, CourseState>>;
  /** Оценки открытых ответов (ключ — reviewKey). */
  reviews: Record<string, Review>;
  /** classId → доля верных ответов на вопросы тестов. */
  hits: Record<string, HitRate[]>;
}

export function staffCourseData(slug: string, course: Course, classes: ClassOpt[], assignments: Assignment[], data: SchoolData, lang: Lang, reviewer: string): StaffCourseData {
  const out: StaffCourseData = { states: {}, reviews: {}, hits: {} };
  for (const a of assignments.filter((x) => x.courseId === course.id)) {
    const summary = data.classes.find((c) => c.id === a.classId);
    if (!summary || !classes.some((c) => c.id === a.classId)) continue;
    const rows = classRows(slug, course, summary, a, data, lang, reviewer);
    out.states[a.classId] = Object.fromEntries(rows.map((r) => [r.student.id, r.sim.state]));
    for (const r of rows) for (const [blockId, rev] of Object.entries(r.sim.reviews)) out.reviews[reviewKey(course.id, blockId, r.student.id)] = rev;
    out.hits[a.classId] = questionHitRate(course, rows);
  }
  return out;
}

/** Сводка по курсу для списка «Веду»: ученики в назначенных классах, завершили, средний прогресс. */
export function courseSummary(course: Course, d: StaffCourseData): { students: number; completed: number; avgPct: number } {
  const outline = outlineOf(course.modules);
  const all = Object.entries(d.states).flatMap(([, m]) => Object.entries(m));
  const stats = all.map(([sid, cs]) => courseStats(outline, cs, course.passPct, (b) => d.reviews[reviewKey(course.id, b, sid)]));
  return {
    students: all.length,
    completed: stats.filter((s) => s.complete).length,
    avgPct: stats.length ? Math.round(stats.reduce((s, x) => s + x.pct, 0) / stats.length) : 0,
  };
}
