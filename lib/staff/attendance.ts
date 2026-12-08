import { addDays } from "@/lib/data/helpers";
import type { AttendanceStatus, Excuse, ISODate, Student } from "@/lib/data/helpers";
import { tr, type Lang } from "@/lib/i18n";
import { csvCell } from "@/lib/journal";
import { parseLessonKey } from "./schedule";

// Правки посещаемости учителем — общий ключ DEMO_KEYS.attendanceEdits (видят журнал, лист урока,
// страница посещаемости, отчёт классного руководителя). Формат хранилища:
//   att:   «YYYY-MM-DD:урок:studentId» → статус (present | absent | late | excused)
//   taken: «YYYY-MM-DD:урок:classId»  → true (учитель сохранил посещаемость урока)
//   notes: «YYYY-MM-DD:урок:studentId» → комментарий (уважительный пропуск от классного руководителя)

export interface AttendanceStore {
  att: Record<string, AttendanceStatus>;
  taken: Record<string, true>;
  notes: Record<string, string>;
}

const STATUSES: AttendanceStatus[] = ["present", "absent", "late", "excused"];

export function emptyAttStore(): AttendanceStore {
  return { att: {}, taken: {}, notes: {} };
}

/** Разбор хранилища: мусор отбрасывается. */
export function parseAttStore(v: unknown): AttendanceStore {
  const out = emptyAttStore();
  if (!v || typeof v !== "object") return out;
  const o = v as Partial<Record<keyof AttendanceStore, Record<string, unknown>>>;
  for (const [k, x] of Object.entries(o.att ?? {})) if (STATUSES.includes(x as AttendanceStatus)) out.att[k] = x as AttendanceStatus;
  for (const [k, x] of Object.entries(o.taken ?? {})) if (x === true) out.taken[k] = true;
  for (const [k, x] of Object.entries(o.notes ?? {})) if (typeof x === "string" && x.trim()) out.notes[k] = x.slice(0, 500);
  return out;
}

/** Ключ отметки ученика: «YYYY-MM-DD:урок:studentId» (тот же, что в журнале). */
export function attKey(date: ISODate, period: number, studentId: string): string {
  return `${date}:${period}:${studentId}`;
}

/** Отметка ученика на уроке (урок — ключ «дата:урок:класс»): урок считается отмеченным. */
export function setStudentStatus(s: AttendanceStore, lessonKey: string, studentId: string, status: AttendanceStatus): AttendanceStore {
  const l = parseLessonKey(lessonKey);
  if (!l) return s;
  const k = attKey(l.date, l.period, studentId);
  const notes = { ...s.notes };
  if (status !== "excused") delete notes[k];
  return { att: { ...s.att, [k]: status }, taken: { ...s.taken, [lessonKey]: true }, notes };
}

/** «Все на месте»: все присутствуют, урок отмечен. */
export function allPresent(s: AttendanceStore, lessonKey: string, studentIds: string[]): AttendanceStore {
  const l = parseLessonKey(lessonKey);
  if (!l) return s;
  const att = { ...s.att };
  const notes = { ...s.notes };
  for (const id of studentIds) {
    const k = attKey(l.date, l.period, id);
    att[k] = "present";
    delete notes[k];
  }
  return { att, taken: { ...s.taken, [lessonKey]: true }, notes };
}

/** Сохранить посещаемость без изменений (все по умолчанию есть). */
export function markTaken(s: AttendanceStore, lessonKey: string): AttendanceStore {
  return { ...s, taken: { ...s.taken, [lessonKey]: true } };
}

/** Классный руководитель: пропуск — уважительный, с комментарием (или снять: вернуть «нет»). */
export function setExcused(s: AttendanceStore, key: string, note: string | null): AttendanceStore {
  const notes = { ...s.notes };
  if (note == null) {
    delete notes[key];
    return { ...s, att: { ...s.att, [key]: "absent" }, notes };
  }
  if (note.trim()) notes[key] = note.trim().slice(0, 500);
  return { ...s, att: { ...s.att, [key]: "excused" }, notes };
}

/** Статус ученика на уроке с учётом правок: правка → данные → «есть». */
export function statusWith(s: AttendanceStore, key: string, base?: AttendanceStatus): AttendanceStatus {
  return s.att[key] ?? base ?? "present";
}

// ——— Справки: одобренная справка делает пропуск уважительным ———

/** Одобренная справка, которая покрывает урок ученика (весь день или этот урок). */
export function excuseFor(excuses: Excuse[], studentId: string, date: ISODate, period: number): Excuse | undefined {
  return excuses.find((e) => e.status === "approved" && e.studentId === studentId && e.from <= date && date <= e.to && (!e.periods?.length || e.periods.includes(period)));
}

/** Пропуск по одобренной справке — уважительный. */
export function withExcuse(status: AttendanceStatus, excused: boolean): AttendanceStatus {
  return status === "absent" && excused ? "excused" : status;
}

// ——— Отчёт классного руководителя за период ———

export interface AttRecord {
  studentId: string;
  date: ISODate;
  period: number;
  subjectId: string;
  status: AttendanceStatus;
  note?: string;
  excuseId?: string;
}

export interface ReportLesson {
  date: ISODate;
  period: number;
  subjectId: string;
}

/**
 * Записи посещаемости класса за период: данные + правки учителей + одобренные справки.
 * Возвращает только не-«есть» отметки (как в данных школы).
 */
export function classAttendance(
  base: AttRecord[],
  lessons: ReportLesson[],
  students: Student[],
  store: AttendanceStore,
  excuses: Excuse[],
  from: ISODate,
  to: ISODate,
): AttRecord[] {
  const ids = new Set(students.map((s) => s.id));
  const byKey = new Map<string, AttRecord>();
  for (const r of base) if (r.date >= from && r.date <= to && ids.has(r.studentId)) byKey.set(attKey(r.date, r.period, r.studentId), r);
  const lessonAt = new Map(lessons.map((l) => [`${l.date}:${l.period}`, l]));
  for (const [k, st] of Object.entries(store.att)) {
    const m = /^(\d{4}-\d{2}-\d{2}):(\d+):(.+)$/.exec(k);
    if (!m || m[1] < from || m[1] > to || !ids.has(m[3])) continue;
    const l = lessonAt.get(`${m[1]}:${m[2]}`);
    if (!l) continue;
    if (st === "present") byKey.delete(k);
    else byKey.set(k, { studentId: m[3], date: m[1], period: Number(m[2]), subjectId: l.subjectId, status: st });
  }
  const out: AttRecord[] = [];
  for (const [k, r] of byKey) {
    const ex = r.status === "absent" ? excuseFor(excuses, r.studentId, r.date, r.period) : undefined;
    out.push({ ...r, status: withExcuse(r.status, !!ex), excuseId: ex?.id, note: store.notes[k] ?? r.note });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period || a.studentId.localeCompare(b.studentId));
}

export interface ReportRow {
  id: string;
  absent: number;
  excused: number;
  late: number;
  /** Уроков в периоде (для ученика — уроков класса; для предмета — уроков предмета; для дня — уроков × учеников). */
  lessons: number;
  /** Доля пропущенных уроков, % (без опозданий). */
  rate: number;
}

function row(id: string, recs: AttRecord[], lessons: number): ReportRow {
  const absent = recs.filter((r) => r.status === "absent").length;
  const excused = recs.filter((r) => r.status === "excused").length;
  const late = recs.filter((r) => r.status === "late").length;
  return { id, absent, excused, late, lessons, rate: lessons ? Math.round(((absent + excused) / lessons) * 1000) / 10 : 0 };
}

export function reportByStudent(recs: AttRecord[], students: Student[], lessons: ReportLesson[]): ReportRow[] {
  return students.map((s) => row(s.id, recs.filter((r) => r.studentId === s.id), lessons.length));
}

export function reportBySubject(recs: AttRecord[], lessons: ReportLesson[], studentCount: number): ReportRow[] {
  const ids = [...new Set(lessons.map((l) => l.subjectId))];
  return ids
    .map((id) => row(id, recs.filter((r) => r.subjectId === id), lessons.filter((l) => l.subjectId === id).length * studentCount))
    .sort((a, b) => b.absent + b.excused - (a.absent + a.excused));
}

export function reportByDay(recs: AttRecord[], lessons: ReportLesson[], studentCount: number): ReportRow[] {
  const days = [...new Set(lessons.map((l) => l.date))].sort().reverse();
  return days.map((d) => row(d, recs.filter((r) => r.date === d), lessons.filter((l) => l.date === d).length * studentCount));
}

/** Период по умолчанию: последние n дней по сегодня. */
export function defaultPeriod(today: ISODate, days = 30): { from: ISODate; to: ISODate } {
  return { from: addDays(today, -(days - 1)), to: today };
}

export type ReportBy = "student" | "subject" | "day";

/** CSV отчёта для Excel: UTF-8 с BOM, «;», проценты с запятой. */
export function reportCsv(
  by: ReportBy,
  rows: ReportRow[],
  lang: Lang,
  names: { student: (id: string) => string; subject: (id: string) => string; day: (id: string) => string },
): string {
  const head = [
    by === "student" ? tr(lang, { ru: "Ученик", uz: "O'quvchi" }) : by === "subject" ? tr(lang, { ru: "Предмет", uz: "Fan" }) : tr(lang, { ru: "Дата", uz: "Sana" }),
    tr(lang, { ru: "Без причины", uz: "Sababsiz" }),
    tr(lang, { ru: "Уважительно", uz: "Sababli" }),
    tr(lang, { ru: "Опоздания", uz: "Kechikishlar" }),
    tr(lang, { ru: "Уроков", uz: "Darslar" }),
    tr(lang, { ru: "Пропущено, %", uz: "Qoldirilgan, %" }),
  ];
  const lines = [head.map(csvCell).join(";")];
  for (const r of rows) lines.push([names[by](r.id), r.absent, r.excused, r.late, r.lessons, String(r.rate).replace(".", ",")].map(csvCell).join(";"));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** Сколько пропусков без уважительной причины подряд за последние дни (для сводки). */
export function absentDays(recs: AttRecord[], studentId: string): ISODate[] {
  return [...new Set(recs.filter((r) => r.studentId === studentId && r.status === "absent").map((r) => r.date))].sort();
}

