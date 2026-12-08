import type { ISODate, Submission } from "@/lib/data/helpers";
import type { StaffHomework } from "./records";
import { plainL } from "./workoffs";

// Домашние задания учителя: счётчики сданных работ, фильтры, новое задание с урока, проверка работы.

export interface HwCounts {
  /** Сдано всего (включая проверенные и возвращённые). */
  submitted: number;
  /** Ждут проверки. */
  toReview: number;
  graded: number;
  returned: number;
  late: number;
  /** Не сдали (учеников в классе − сдавших). */
  missing: number;
}

export function hwCounts(subs: Submission[], classSize: number): HwCounts {
  const toReview = subs.filter((s) => s.status === "submitted").length;
  const graded = subs.filter((s) => s.status === "graded").length;
  const returned = subs.filter((s) => s.status === "returned").length;
  const students = new Set(subs.map((s) => s.studentId)).size;
  return { submitted: subs.length, toReview, graded, returned, late: subs.filter((s) => s.late).length, missing: Math.max(0, classSize - students) };
}

export type HwFilter = "all" | "review";

/** Задания для списка: «все» или «с работами на проверку»; сначала — ближайшие сроки. */
export function filterHomework(list: StaffHomework[], subs: Submission[], f: HwFilter, today: ISODate): StaffHomework[] {
  const pending = new Set(subs.filter((s) => s.status === "submitted").map((s) => s.homeworkId));
  const rows = f === "review" ? list.filter((h) => pending.has(h.id)) : list;
  // Сначала задания с работами на проверку, потом — по сроку (ближайшие и прошедшие недавно).
  return [...rows].sort((a, b) => Number(pending.has(b.id)) - Number(pending.has(a.id)) || Math.abs(dist(a.due, today)) - Math.abs(dist(b.due, today)) || a.due.localeCompare(b.due));
}

function dist(a: string, b: string): number {
  return (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;
}

/** Задание, выданное на этом уроке. */
export function homeworkAt(list: StaffHomework[], l: { date: ISODate; classId: string; subjectId: string }): StaffHomework | undefined {
  return list.find((h) => h.assigned === l.date && h.classId === l.classId && h.subjectId === l.subjectId);
}

/** Задание, которое сдают к этому уроку. */
export function homeworkDueAt(list: StaffHomework[], l: { date: ISODate; classId: string; subjectId: string }): StaffHomework | undefined {
  return list.find((h) => h.due === l.date && h.classId === l.classId && h.subjectId === l.subjectId && h.assigned < l.date);
}

export function newHomework(inp: { id: string; classId: string; subjectId: string; date: ISODate; due: ISODate; text: string; acceptWork: boolean; teacherId: string }): StaffHomework | null {
  const text = inp.text.trim();
  if (!text || inp.due < inp.date) return null;
  return { id: inp.id, subjectId: inp.subjectId, assigned: inp.date, due: inp.due, text: plainL(text.slice(0, 2000)), done: false, classId: inp.classId, acceptWork: inp.acceptWork, teacherId: inp.teacherId };
}

export type ReviewAction = { kind: "grade"; grade: 2 | 3 | 4 | 5; comment: string } | { kind: "return"; comment: string };

/** Изменения работы при проверке: «вернуть на доработку» — только с комментарием. */
export function review(a: ReviewAction): Partial<Submission> | null {
  const comment = a.comment.trim().slice(0, 1000);
  if (a.kind === "return") return comment ? { status: "returned", comment, grade: undefined } : null;
  return { status: "graded", grade: a.grade, comment: comment || undefined };
}
