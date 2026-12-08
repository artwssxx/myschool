import type { AttendanceRecord, ClassSummary, Mark, Student } from "@/lib/data/helpers";
import { rankPlaces } from "./rating";

// «Мой класс»: староста, лучшие по оценкам и посещаемости (только имена и места — без чужих
// средних и пропусков) и место класса в параллели.

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Староста класса в демо — детерминированно по классу. */
export function classHead(classId: string, students: Student[]): Student | null {
  if (!students.length) return null;
  const sorted = [...students].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hash(`${classId}:head`) % sorted.length];
}

/** Ученики по алфавиту (фамилия, имя). */
export function byName(students: Student[]): Student[] {
  return [...students].sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
}

export interface PlaceRow {
  student: Student;
  place: number;
}

function avgOfSubjects(marks: Mark[]): number | null {
  const by = new Map<string, { sum: number; w: number }>();
  for (const m of marks) {
    const k = m.kind === "control" ? 2 : 1;
    const x = by.get(m.subjectId) ?? { sum: 0, w: 0 };
    x.sum += m.value * k;
    x.w += k;
    by.set(m.subjectId, x);
  }
  const avgs = [...by.values()].filter((x) => x.w > 0).map((x) => x.sum / x.w);
  return avgs.length ? avgs.reduce((s, v) => s + v, 0) / avgs.length : null;
}

/** Места по среднему баллу (средний по предметам). Ученики без оценок не участвуют. */
export function topByMarks(students: Student[], marks: Mark[]): PlaceRow[] {
  const rows = students
    .map((s) => ({ id: s.id, student: s, total: avgOfSubjects(marks.filter((m) => m.studentId === s.id)) }))
    .filter((r): r is { id: string; student: Student; total: number } => r.total != null)
    .map((r) => ({ ...r, total: Math.round(r.total * 100) / 100 }));
  return rankPlaces(rows).map(({ student, place }) => ({ student, place }));
}

/**
 * Места по посещаемости: меньше пропущенных уроков (без причины и по уважительной) — выше;
 * при равенстве — меньше опозданий.
 */
export function topByAttendance(students: Student[], attendance: AttendanceRecord[]): PlaceRow[] {
  const penalty = new Map<string, number>();
  for (const a of attendance) {
    const p = a.status === "absent" || a.status === "excused" ? 1000 : a.status === "late" ? 1 : 0;
    if (p) penalty.set(a.studentId, (penalty.get(a.studentId) ?? 0) + p);
  }
  const rows = students.map((s) => ({ id: s.id, student: s, total: -(penalty.get(s.id) ?? 0) }));
  return rankPlaces(rows).map(({ student, place }) => ({ student, place }));
}

export interface ParallelRow {
  cls: ClassSummary;
  place: number;
  mine: boolean;
}

/** Классы той же параллели по среднему баллу. */
export function parallelPlaces(classes: ClassSummary[], classId: string): ParallelRow[] {
  const me = classes.find((c) => c.id === classId);
  if (!me) return [];
  const same = classes.filter((c) => c.grade === me.grade).map((c) => ({ id: c.id, cls: c, total: c.avg }));
  return rankPlaces(same).map(({ cls, place }) => ({ cls, place, mine: cls.id === classId }));
}
