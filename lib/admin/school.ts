import { addDays, average } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import type { ClassSummary, SchoolData, StaffMember } from "@/lib/data/types";
import { clamp, rng, round2, shuffle } from "./rng";
import { buildSchoolTimetable, isSchoolDay, type SchoolTimetable, type TimetableSchool } from "./timetable";

// Вся школа глазами администрации: ученики всех классов со сводными цифрами, классы, нагрузка
// сотрудников. У класса демо-ученика цифры считаются из настоящих оценок и посещаемости,
// у остальных — детерминированно достраиваются из сводных цифр класса (ClassSummary).

export type RiskReason = "low_avg" | "twos" | "absences";

export const RISK_LABEL: Record<RiskReason, L> = {
  low_avg: { ru: "Низкий средний балл", uz: "O'rtacha baho past" },
  twos: { ru: "Много двоек", uz: "Ikkilar ko'p" },
  absences: { ru: "Много пропусков", uz: "Dars qoldirish ko'p" },
};

/** Пороги зоны риска. */
export const RISK = { avg: 3.3, twos: 3, attendance: 90, unexcused: 5 } as const;

export interface StudentRow {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  grade: number;
  /** Средний балл за текущую четверть. */
  avg: number | null;
  /** Посещаемость за текущую четверть, %. */
  attendance: number;
  /** Уроков в четверти по сегодня. */
  lessons: number;
  /** Пропущено уроков (всего и без уважительной причины). */
  absences: number;
  unexcused: number;
  /** Двоек за четверть. */
  twos: number;
  telegram: boolean;
  risk: RiskReason[];
  login: string;
  parentPhone: string;
  /** Есть подробные оценки и посещаемость (класс демо-ученика). */
  detailed: boolean;
}

export interface ClassRow {
  id: string;
  name: L;
  grade: number;
  homeroomTeacherId: string;
  headStudentId: string | null;
  homeRoom: string;
  size: number;
  avg: number | null;
  attendance: number;
  atRisk: number;
  telegram: number;
}

export interface StaffStats {
  /** Часов в неделю по расписанию. */
  hours: number;
  /** Классы, где ведёт уроки. */
  classIds: string[];
  /** Классы, где классный руководитель. */
  curatorOf: string[];
  login: string;
  email: string;
  lastLogin: string;
}

export interface AdminData {
  tt: SchoolTimetable;
  students: StudentRow[];
  classes: ClassRow[];
  staff: Record<string, StaffStats>;
  quarter: { n: number; start: string; end: string };
}

/** Учебные дни с from по to включительно. */
export function schoolDaysIn(from: string, to: string, weekDays: number): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (isSchoolDay(d, weekDays)) out.push(d);
  return out;
}

function translit(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ʻʼ‘’`']/g, "")
    .replace(/[^a-z]/g, "");
}

function phone(r: () => number): string {
  const n = () => String(Math.floor(r() * 100)).padStart(2, "0");
  return `+998 9${Math.floor(r() * 10)} ${Math.floor(100 + r() * 900)} ${n()} ${n()}`;
}

/** Текущая четверть (или ближайшая следующая, если сейчас каникулы). */
export function currentQuarter(data: SchoolData) {
  return data.quarters.find((q) => q.n === data.currentQuarter) ?? data.quarters[0];
}

const cache = new Map<string, AdminData>();

export function adminData(data: SchoolData, school: TimetableSchool): AdminData {
  const ck = `${school.slug}:${data.today}`;
  const hit = cache.get(ck);
  if (hit) return hit;

  const tt = buildSchoolTimetable(data, school);
  const q = currentQuarter(data);
  const qEnd = q.end < data.today ? q.end : data.today;
  const days = q.start <= qEnd ? schoolDaysIn(q.start, qEnd, school.weekDays) : [];
  const perWeekday = new Map<string, number[]>();
  for (const l of tt.lessons) {
    const arr = perWeekday.get(l.classId) ?? Array.from({ length: 7 }, () => 0);
    arr[l.weekday]++;
    perWeekday.set(l.classId, arr);
  }
  const lessonsInQuarter = (classId: string) => {
    const arr = perWeekday.get(classId);
    if (!arr) return 0;
    let n = 0;
    for (const d of days) {
      const [y, m, dd] = d.split("-").map(Number);
      n += arr[(new Date(Date.UTC(y, m - 1, dd)).getUTCDay() + 6) % 7];
    }
    return n;
  };

  const logins = new Map<string, number>();
  const loginOf = (first: string, last: string) => {
    const b = `${translit(first)}.${translit(last)}`;
    const k = (logins.get(b) ?? 0) + 1;
    logins.set(b, k);
    return k === 1 ? b : `${b}${k}`;
  };

  const students: StudentRow[] = [];
  const classes: ClassRow[] = [];
  const main = data.classGroup.id;

  for (const c of data.classes) {
    const L = lessonsInQuarter(c.id);
    const r = rng(`${school.slug}:students:${c.id}`);
    const linked = new Set(shuffle(r, c.students.map((s) => s.id)).slice(0, c.linkedTelegram));
    const rows: StudentRow[] = c.id === main ? mainRows(data, c, L, q.start, qEnd) : syntheticRows(school.slug, c, L);
    for (const row of rows) {
      row.telegram = linked.has(row.id);
      row.login = loginOf(row.firstName, row.lastName);
      row.parentPhone = phone(rng(`${school.slug}:phone:${row.id}`));
      row.risk = riskOf(row);
    }
    students.push(...rows);
    const avgs = rows.map((x) => x.avg).filter((x): x is number => x != null);
    const best = [...rows].sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))[Math.floor(r() * 3)];
    classes.push({
      id: c.id,
      name: c.name,
      grade: c.grade,
      homeroomTeacherId: c.homeroomTeacherId,
      headStudentId: best?.id ?? null,
      homeRoom: tt.homeRoom[c.id] ?? "",
      size: rows.length,
      avg: avgs.length ? round2(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null,
      attendance: rows.length ? Math.round((rows.reduce((a, b) => a + b.attendance, 0) / rows.length) * 10) / 10 : 100,
      atRisk: rows.filter((x) => x.risk.length).length,
      telegram: rows.filter((x) => x.telegram).length,
    });
  }

  const staff: Record<string, StaffStats> = {};
  for (const s of data.staff) staff[s.id] = staffStats(school.slug, data, s, tt);

  const out: AdminData = { tt, students, classes, staff, quarter: q };
  if (cache.size > 30) cache.clear();
  cache.set(ck, out);
  return out;
}

export function riskOf(row: Pick<StudentRow, "avg" | "twos" | "attendance" | "unexcused">): RiskReason[] {
  const out: RiskReason[] = [];
  if (row.avg != null && row.avg < RISK.avg) out.push("low_avg");
  if (row.twos >= RISK.twos) out.push("twos");
  if (row.attendance < RISK.attendance || row.unexcused >= RISK.unexcused) out.push("absences");
  return out;
}

function blank(c: ClassSummary, s: { id: string; firstName: string; lastName: string }, detailed: boolean): StudentRow {
  return { id: s.id, firstName: s.firstName, lastName: s.lastName, classId: c.id, grade: c.grade, avg: null, attendance: 100, lessons: 0, absences: 0, unexcused: 0, twos: 0, telegram: false, risk: [], login: "", parentPhone: "", detailed };
}

/** Класс демо-ученика: настоящие оценки и посещаемость за четверть. */
function mainRows(data: SchoolData, c: ClassSummary, L: number, from: string, to: string): StudentRow[] {
  return c.students.map((s) => {
    const row = blank(c, s, true);
    const marks = data.marks.filter((m) => m.studentId === s.id && m.date >= from && m.date <= to);
    row.avg = average(marks);
    row.twos = marks.filter((m) => m.value === 2).length;
    const abs = data.attendance.filter((a) => a.studentId === s.id && a.date >= from && a.date <= to && (a.status === "absent" || a.status === "excused"));
    row.lessons = L;
    row.absences = abs.length;
    row.unexcused = abs.filter((a) => a.status === "absent").length;
    row.attendance = L ? Math.round((1 - abs.length / L) * 1000) / 10 : 100;
    return row;
  });
}

/** Остальные классы: цифры вокруг сводных цифр класса; в зоне риска — ровно c.atRisk учеников. */
function syntheticRows(slug: string, c: ClassSummary, L: number): StudentRow[] {
  const rows = c.students.map((s) => {
    const r = rng(`${slug}:st:${s.id}`);
    const row = blank(c, s, false);
    row.avg = round2(clamp(c.avg + (r() - 0.5) * 1.1, RISK.avg + 0.05, 5));
    row.attendance = Math.round(clamp(c.attendance + (r() - 0.55) * 6, RISK.attendance + 0.5, 100) * 10) / 10;
    row.lessons = L;
    row.absences = Math.round(((100 - row.attendance) / 100) * L);
    row.unexcused = Math.min(RISK.unexcused - 1, Math.round(row.absences * r() * 0.4));
    row.twos = row.avg < 3.8 ? Math.floor(r() * 2) + 1 : Math.floor(r() * 1.5);
    return row;
  });
  // Зона риска: самые слабые по среднему; причины — по очереди.
  const r = rng(`${slug}:risk:${c.id}`);
  const weakest = [...rows].sort((a, b) => (a.avg ?? 5) - (b.avg ?? 5)).slice(0, c.atRisk);
  weakest.forEach((row, i) => {
    const kind = i % 3;
    if (kind === 0) {
      row.avg = round2(2.75 + r() * 0.45);
      row.twos = 3 + Math.floor(r() * 3);
    } else if (kind === 1) {
      row.attendance = Math.round((82 + r() * 6) * 10) / 10;
      row.absences = Math.round(((100 - row.attendance) / 100) * L);
      row.unexcused = Math.round(row.absences * 0.5);
    } else {
      row.twos = 3 + Math.floor(r() * 2);
      row.avg = round2(3.3 + r() * 0.3);
    }
  });
  return rows;
}

function staffStats(slug: string, data: SchoolData, s: StaffMember, tt: SchoolTimetable): StaffStats {
  const mine = tt.lessons.filter((l) => l.teacherId === s.id);
  const classIds = [...new Set(mine.map((l) => l.classId))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const r = rng(`${slug}:staff:${s.id}`);
  const parts = s.name.split(/\s+/);
  const login = `${translit(parts[0] ?? "")}.${translit(parts[parts.length - 1] ?? "")}`;
  return {
    hours: mine.length,
    classIds,
    curatorOf: data.classes.filter((c) => c.homeroomTeacherId === s.id).map((c) => c.id),
    login,
    email: `${login}@${slug}.myschool.uz`,
    lastLogin: addDays(data.today, -Math.floor(r() * (s.telegram ? 4 : 20))),
  };
}

/** Средний балл по параллелям (взвешен по числу учеников). */
export function avgByGrade(rows: ClassRow[]): { grade: number; avg: number | null; attendance: number; size: number }[] {
  const byGrade = new Map<number, ClassRow[]>();
  for (const c of rows) byGrade.set(c.grade, [...(byGrade.get(c.grade) ?? []), c]);
  return [...byGrade.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([grade, cs]) => {
      const size = cs.reduce((a, c) => a + c.size, 0);
      const withAvg = cs.filter((c) => c.avg != null);
      const w = withAvg.reduce((a, c) => a + c.size, 0);
      return {
        grade,
        size,
        avg: w ? round2(withAvg.reduce((a, c) => a + (c.avg ?? 0) * c.size, 0) / w) : null,
        attendance: size ? Math.round((cs.reduce((a, c) => a + c.attendance * c.size, 0) / size) * 10) / 10 : 100,
      };
    });
}
