import { addDays } from "@/lib/data/helpers";
import type { SchoolData } from "@/lib/data/types";
import { rand01, rng } from "./rng";
import { schoolDaysIn, type AdminData } from "./school";
import type { TimetableSchool } from "./timetable";

// Посещаемость всей школы за период и отчёты по ней. У класса демо-ученика — настоящие отметки,
// у остальных классов — детерминированные (по посещаемости каждого ученика за четверть).
// Часть уроков других классов «не отмечена» учителем — их видно на вкладке «Не отмечена».

export type AbsenceStatus = "absent" | "excused" | "late";

export interface LessonRef {
  classId: string;
  date: string;
  period: number;
  subjectId: string;
  teacherId: string;
  start: string;
  end: string;
}

export interface AttRecord {
  studentId: string;
  classId: string;
  date: string;
  period: number;
  subjectId: string;
  teacherId: string;
  status: AbsenceStatus;
}

export interface AttPeriod {
  from: string;
  to: string;
  /** Уроки, где посещаемость отмечена. */
  lessons: LessonRef[];
  /** Прошедшие уроки без отметки. */
  missing: LessonRef[];
  /** Отметки «нет», «уважительная», «опоздал» (присутствие не хранится). */
  records: AttRecord[];
  /** Число учеников в классе. */
  size: Record<string, number>;
}

export interface AttOptions {
  classId?: string;
  /** Текущее время «HH:MM»: сегодняшние уроки считаются прошедшими, если закончились. */
  now?: string;
}

/** Вероятность, что урок не отмечен (недавние дни и «забывчивые» учителя — чаще). */
function missProb(slug: string, teacherId: string, date: string, today: string): number {
  let p = 0.012;
  if (teacherId && rand01(`${slug}:lazy:${teacherId}`) < 0.2) p += 0.08;
  if (date >= addDays(today, -3)) p += 0.06;
  return p;
}

export function attendanceFor(data: SchoolData, school: TimetableSchool, ad: AdminData, from: string, to: string, opts: AttOptions = {}): AttPeriod {
  const out: AttPeriod = { from, to, lessons: [], missing: [], records: [], size: {} };
  const end = to < data.today ? to : data.today;
  if (from > end) return out;
  const days = schoolDaysIn(from, end, school.weekDays);
  const main = data.classGroup.id;
  const classes = data.classes.filter((c) => !opts.classId || c.id === opts.classId);
  const studentAtt = new Map(ad.students.map((s) => [s.id, s.attendance]));
  const byClassDay = new Map<string, typeof ad.tt.lessons>();
  for (const l of ad.tt.lessons) {
    const k = `${l.classId}:${l.weekday}`;
    byClassDay.set(k, [...(byClassDay.get(k) ?? []), l]);
  }
  const mainRecords = new Map<string, AttRecord[]>();
  for (const a of data.attendance) {
    if (a.date < from || a.date > end || a.status === "present") continue;
    const k = `${a.date}:${a.period}`;
    const lesson = data.timetable.find((l) => l.period === a.period && l.subjectId === a.subjectId);
    mainRecords.set(k, [...(mainRecords.get(k) ?? []), { studentId: a.studentId, classId: main, date: a.date, period: a.period, subjectId: a.subjectId, teacherId: lesson?.teacherId ?? "", status: a.status }]);
  }

  for (const c of classes) {
    out.size[c.id] = c.students.length;
    for (const date of days) {
      const [y, m, d] = date.split("-").map(Number);
      const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
      const ls = (byClassDay.get(`${c.id}:${wd}`) ?? []).filter((l) => date < data.today || (opts.now != null && l.end <= opts.now));
      if (!ls.length) continue;
      // Кто отсутствует весь день и с какой отметкой; кто пропускает отдельные уроки.
      const r = rng(`${school.slug}:att:${c.id}:${date}`);
      const dayStatus = new Map<string, AbsenceStatus>();
      if (c.id !== main) {
        for (const s of c.students) {
          const rate = (100 - (studentAtt.get(s.id) ?? 97)) / 100;
          if (r() < rate * 0.7) dayStatus.set(s.id, r() < 0.62 ? "excused" : "absent");
        }
      }
      for (const l of ls) {
        const ref: LessonRef = { classId: c.id, date, period: l.period, subjectId: l.subjectId, teacherId: l.teacherId, start: l.start, end: l.end };
        if (c.id === main) {
          out.lessons.push(ref);
          out.records.push(...(mainRecords.get(`${date}:${l.period}`) ?? []));
          continue;
        }
        if (rand01(`${school.slug}:miss:${c.id}:${date}:${l.period}`) < missProb(school.slug, l.teacherId, date, data.today)) {
          out.missing.push(ref);
          continue;
        }
        out.lessons.push(ref);
        for (const s of c.students) {
          const ds = dayStatus.get(s.id);
          const rate = (100 - (studentAtt.get(s.id) ?? 97)) / 100;
          const x = r();
          const status: AbsenceStatus | null = ds ?? (x < rate * 0.3 ? "absent" : x > 0.992 ? "late" : null);
          if (status) out.records.push({ studentId: s.id, classId: c.id, date, period: l.period, subjectId: l.subjectId, teacherId: l.teacherId, status });
        }
      }
    }
  }
  return out;
}

export interface AttRow {
  key: string;
  /** Ученико-уроков (ученики × уроки). */
  lessons: number;
  absent: number;
  excused: number;
  late: number;
  /** Посещаемость, % (опоздание — присутствие). */
  rate: number;
}

function finish(m: Map<string, AttRow>): AttRow[] {
  for (const r of m.values()) r.rate = r.lessons ? Math.round((1 - (r.absent + r.excused) / r.lessons) * 1000) / 10 : 100;
  return [...m.values()];
}

function row(m: Map<string, AttRow>, key: string): AttRow {
  let r = m.get(key);
  if (!r) m.set(key, (r = { key, lessons: 0, absent: 0, excused: 0, late: 0, rate: 100 }));
  return r;
}

function count(r: AttRow, s: AbsenceStatus) {
  r[s]++;
}

/** Группировка: по классу, предмету, учителю или дню. */
export function groupAttendance(p: AttPeriod, by: "class" | "subject" | "teacher" | "date"): AttRow[] {
  const m = new Map<string, AttRow>();
  const keyOf = (x: { classId: string; subjectId: string; teacherId: string; date: string }) => (by === "class" ? x.classId : by === "subject" ? x.subjectId : by === "teacher" ? x.teacherId : x.date);
  for (const l of p.lessons) row(m, keyOf(l)).lessons += p.size[l.classId] ?? 0;
  for (const r of p.records) count(row(m, keyOf(r)), r.status);
  return finish(m);
}

/** По ученикам одного класса. */
export function attendanceByStudent(p: AttPeriod, classId: string, studentIds: string[]): AttRow[] {
  const m = new Map<string, AttRow>();
  const n = p.lessons.filter((l) => l.classId === classId).length;
  for (const id of studentIds) row(m, id).lessons = n;
  for (const r of p.records) if (r.classId === classId && m.has(r.studentId)) count(row(m, r.studentId), r.status);
  return finish(m);
}

/** Не отмеченные уроки: по классам и по учителям. */
export function missingBy(p: AttPeriod, by: "class" | "teacher"): { key: string; count: number; lessons: LessonRef[] }[] {
  const m = new Map<string, LessonRef[]>();
  for (const l of p.missing) {
    const k = by === "class" ? l.classId : l.teacherId;
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  return [...m.entries()].map(([key, lessons]) => ({ key, count: lessons.length, lessons })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

/** Итог по всей школе. */
export function totalRate(p: AttPeriod): AttRow {
  const r: AttRow = { key: "all", lessons: 0, absent: 0, excused: 0, late: 0, rate: 100 };
  for (const l of p.lessons) r.lessons += p.size[l.classId] ?? 0;
  for (const x of p.records) count(r, x.status);
  r.rate = r.lessons ? Math.round((1 - (r.absent + r.excused) / r.lessons) * 1000) / 10 : 100;
  return r;
}

/** Последние n учебных дней по сегодня включительно (если сегодня учебный и уроки уже были). */
export function lastSchoolDays(today: string, weekDays: number, n: number, includeToday = false): string[] {
  const out: string[] = [];
  for (let i = includeToday ? 0 : 1; out.length < n && i < 120; i++) {
    const d = addDays(today, -i);
    if (schoolDaysIn(d, d, weekDays).length) out.unshift(d);
  }
  return out;
}
