import { addDays, average, quarterGrade } from "@/lib/data/helpers";
import type { AttendanceRecord, ISODate, Mark, SchoolData, Student, WorkOff } from "@/lib/data/helpers";
import { FIRST_NAMES_F, LAST_NAMES } from "./names";
import { chance, hashStr, pickOf, rand } from "./rand";

// «Мой класс» классного руководителя: флаги учеников, таблица успеваемости, староста, Telegram,
// контакты родителей. Чистые функции над данными класса демо-ученика.

export type StudentFlag = "absences" | "drop" | "workoffs";

export interface FlagInput {
  /** Пропусков (без опозданий) за 30 дней и уроков за 30 дней. */
  absences30: number;
  lessons30: number;
  /** Средний за последние 3 недели и до того (в этой четверти). */
  avgRecent: number | null;
  avgBefore: number | null;
  recentMarks: number;
  beforeMarks: number;
  openWorkOffs: number;
}

export const FLAG_RULES = {
  /** Много пропусков: 10% уроков и больше или 12+ пропущенных уроков (около двух дней) за 30 дней. */
  absenceRate: 0.1,
  absenceCount: 12,
  /** Падение среднего на 0,5 и больше (нужно хотя бы по 3 оценки в обоих окнах). */
  drop: 0.5,
  minMarks: 3,
};

export function studentFlags(x: FlagInput): StudentFlag[] {
  const out: StudentFlag[] = [];
  if (x.absences30 >= FLAG_RULES.absenceCount || (x.lessons30 > 0 && x.absences30 / x.lessons30 >= FLAG_RULES.absenceRate)) out.push("absences");
  if (x.avgRecent != null && x.avgBefore != null && x.recentMarks >= FLAG_RULES.minMarks && x.beforeMarks >= FLAG_RULES.minMarks && x.avgBefore - x.avgRecent >= FLAG_RULES.drop)
    out.push("drop");
  if (x.openWorkOffs > 0) out.push("workoffs");
  return out;
}

export interface StudentStat {
  student: Student;
  avg: number | null;
  grade: number | null;
  absences30: number;
  excused30: number;
  late30: number;
  lessons30: number;
  avgRecent: number | null;
  avgBefore: number | null;
  recentMarks: number;
  beforeMarks: number;
}

/** Сводка по ученикам класса за четверть и последние 30 дней (без учёта отработок — их считают в браузере). */
export function classStats(
  students: Student[],
  marks: Mark[],
  attendance: AttendanceRecord[],
  opts: { today: ISODate; quarterStart: ISODate; lessonsPerDay: (d: ISODate) => number },
): StudentStat[] {
  const since30 = addDays(opts.today, -29);
  const recentFrom = addDays(opts.today, -20);
  let lessons30 = 0;
  for (let d = since30; d <= opts.today; d = addDays(d, 1)) lessons30 += opts.lessonsPerDay(d);
  return students.map((student) => {
    const qm = marks.filter((m) => m.studentId === student.id && m.date >= opts.quarterStart && m.date <= opts.today);
    const recent = qm.filter((m) => m.date >= recentFrom);
    const before = qm.filter((m) => m.date < recentFrom);
    const att = attendance.filter((a) => a.studentId === student.id && a.date >= since30 && a.date <= opts.today);
    const avg = average(qm);
    return {
      student,
      avg,
      grade: quarterGrade(avg),
      absences30: att.filter((a) => a.status === "absent" || a.status === "excused").length,
      excused30: att.filter((a) => a.status === "excused").length,
      late30: att.filter((a) => a.status === "late").length,
      lessons30,
      avgRecent: average(recent),
      avgBefore: average(before),
      recentMarks: recent.length,
      beforeMarks: before.length,
    };
  });
}

export function flagsOf(s: StudentStat, workOffs: WorkOff[]): StudentFlag[] {
  return studentFlags({ ...s, openWorkOffs: workOffs.filter((w) => w.studentId === s.student.id && w.status === "open").length });
}

/** Таблица успеваемости: ученики × предметы — средний за четверть и четвертная (прогноз). */
export function progressTable(students: Student[], subjectIds: string[], marks: Mark[], quarter: number): Record<string, Record<string, { avg: number | null; grade: number | null; n: number }>> {
  const out: Record<string, Record<string, { avg: number | null; grade: number | null; n: number }>> = {};
  for (const s of students) {
    out[s.id] = {};
    for (const sid of subjectIds) {
      const ms = marks.filter((m) => m.studentId === s.id && m.subjectId === sid && m.quarter === quarter);
      const avg = average(ms);
      out[s.id][sid] = { avg, grade: quarterGrade(avg), n: ms.length };
    }
  }
  return out;
}

/** Староста по умолчанию: лучший средний среди учеников без флага пропусков. */
export function defaultHead(stats: StudentStat[]): string | null {
  const ok = stats.filter((s) => s.avg != null && s.absences30 < FLAG_RULES.absenceCount);
  const best = [...(ok.length ? ok : stats)].sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0) || a.student.lastName.localeCompare(b.student.lastName))[0];
  return best?.student.id ?? null;
}

/** Привязан ли Telegram у ученика (демо): ровно linked учеников класса, выбор — по хешу. */
export function telegramLinked(students: Student[], linked: number, classId: string): Set<string> {
  const order = [...students].sort((a, b) => hashStr(`${classId}:tg:${a.id}`) - hashStr(`${classId}:tg:${b.id}`));
  return new Set(order.slice(0, Math.max(0, Math.min(students.length, linked))).map((s) => s.id));
}

export interface Contact {
  name: string;
  relation: { ru: string; uz: string };
  phone: string;
  telegram: boolean;
}

function phone(r: () => number): string {
  const n = () => String(Math.floor(r() * 100)).padStart(2, "0");
  return `+998 9${Math.floor(r() * 10)} ${Math.floor(100 + r() * 900)} ${n()} ${n()}`;
}

/** Контакты родителя: для демо-ученика — data.parent, для остальных — демо по ученику. */
export function parentContact(data: SchoolData, s: Student): Contact {
  if (data.parent.childIds.includes(s.id)) return { name: data.parent.name, relation: { ru: "Мама", uz: "Onasi" }, phone: data.parent.phone, telegram: true };
  const r = rand(`parent:${s.id}`);
  const mother = r() < 0.7;
  const last = mother && /(ov|ev|yev)$/.test(s.lastName) ? `${s.lastName}a` : s.lastName;
  const first = mother ? pickOf(r, FIRST_NAMES_F) : pickOf(r, ["Rustam", "Alisher", "Dilshod", "Farrux", "Bahrom", "Sergey", "Ulug'bek", "Jahongir"]);
  return {
    name: `${first} ${last || pickOf(r, LAST_NAMES)}`,
    relation: mother ? { ru: "Мама", uz: "Onasi" } : { ru: "Папа", uz: "Otasi" },
    phone: phone(r),
    telegram: chance(`parent-tg:${s.id}`) < 0.7,
  };
}

/** Телефон ученика (демо). */
export function studentPhone(s: Student): string {
  return phone(rand(`student-phone:${s.id}`));
}
