import { addDays, average, fmtAvg, lessonsOn, quarterGrade } from "@/lib/data/helpers";
import type { AttendanceStatus, ISODate, Mark, SchoolData, Student } from "@/lib/data/types";
import { tr, type Lang } from "@/lib/i18n";

// Чистая логика журнала учителя: колонки уроков, клетки, локальные правки, средние, CSV.
// Страницы и клиентские компоненты только показывают результат.

export type MarkValue = 2 | 3 | 4 | 5;

/** Колонка журнала — один урок предмета: дата и номер урока. */
export interface JournalColumn {
  /** «YYYY-MM-DD:период» — стабильный ключ урока в классе. */
  key: string;
  date: ISODate;
  period: number;
  /** На уроке была контрольная. */
  control: boolean;
  /** Урок сегодня. */
  today: boolean;
}

export interface JournalCell {
  mark?: Mark;
  /** Отметка посещаемости (нет — присутствовал). */
  status?: AttendanceStatus;
  /** Клетка изменена локально (демо-правка). */
  edited?: boolean;
}

export interface JournalRow {
  student: Student;
  cells: JournalCell[];
}

export interface Journal {
  subjectId: string;
  quarter: number;
  columns: JournalColumn[];
  rows: JournalRow[];
}

/** Ключ клетки: урок + ученик. Тот же ключ использует страница посещаемости. */
export function cellKey(columnKey: string, studentId: string): string {
  return `${columnKey}:${studentId}`;
}

export function lessonKey(date: ISODate, period: number): string {
  return `${date}:${period}`;
}

/** Уроки предмета в четверти — с начала четверти по сегодня включительно. */
export function journalColumns(data: SchoolData, subjectId: string, quarter: number): Omit<JournalColumn, "control">[] {
  const q = data.quarters.find((x) => x.n === quarter);
  if (!q || q.start > data.today) return [];
  const end = q.end < data.today ? q.end : data.today;
  const out: Omit<JournalColumn, "control">[] = [];
  for (let d = q.start; d <= end; d = addDays(d, 1)) {
    for (const l of lessonsOn(data, d)) {
      if (l.subjectId === subjectId) out.push({ key: lessonKey(d, l.period), date: d, period: l.period, today: d === data.today });
    }
  }
  return out;
}

/** Журнал предмета за четверть: ученики × уроки, в клетках — оценки и пропуски. */
export function buildJournal(data: SchoolData, subjectId: string, quarter: number): Journal {
  const cols = journalColumns(data, subjectId, quarter);
  const dates = new Set(cols.map((c) => c.date));
  const colsByDate = new Map<string, number[]>();
  cols.forEach((c, i) => colsByDate.set(c.date, [...(colsByDate.get(c.date) ?? []), i]));
  const colIndex = new Map(cols.map((c, i) => [c.key, i]));

  const rows: JournalRow[] = data.classGroup.students.map((student) => ({ student, cells: cols.map(() => ({})) }));
  const rowOf = new Map(rows.map((r) => [r.student.id, r]));

  // Оценки: в день с двумя уроками предмета — по порядку уроков.
  const used = new Map<string, number>();
  for (const m of data.marks) {
    if (m.subjectId !== subjectId || !dates.has(m.date)) continue;
    const row = rowOf.get(m.studentId);
    if (!row) continue;
    const idx = colsByDate.get(m.date)!;
    const k = `${m.studentId}:${m.date}`;
    const n = used.get(k) ?? 0;
    used.set(k, n + 1);
    row.cells[idx[Math.min(n, idx.length - 1)]].mark = m;
  }
  for (const a of data.attendance) {
    if (a.subjectId !== subjectId || !dates.has(a.date)) continue;
    const i = colIndex.get(lessonKey(a.date, a.period));
    const row = rowOf.get(a.studentId);
    if (i == null || !row) continue;
    row.cells[i].status = a.status;
  }

  const columns: JournalColumn[] = cols.map((c, i) => ({ ...c, control: rows.some((r) => r.cells[i].mark?.kind === "control") }));
  return { subjectId, quarter, columns, rows };
}

// ——— Локальные правки (демо): хранятся в браузере, поверх данных школы ———

export interface JournalEdits {
  /** Оценка в клетке; null — оценка удалена. */
  marks: Record<string, MarkValue | null>;
  /** Отметка посещаемости в клетке. */
  att: Record<string, AttendanceStatus>;
}

export type CellEdit = MarkValue | "absent" | "clear";

export const STATUSES: AttendanceStatus[] = ["present", "absent", "excused", "late"];

export function emptyEdits(): JournalEdits {
  return { marks: {}, att: {} };
}

/** Разбор сохранённых правок; мусор отбрасывается. */
export function parseEdits(raw: string | null | undefined): JournalEdits {
  const out = emptyEdits();
  if (!raw) return out;
  try {
    const v = JSON.parse(raw) as Partial<JournalEdits>;
    for (const [k, x] of Object.entries(v.marks ?? {})) if (x === null || x === 2 || x === 3 || x === 4 || x === 5) out.marks[k] = x;
    for (const [k, x] of Object.entries(v.att ?? {})) if (STATUSES.includes(x as AttendanceStatus)) out.att[k] = x as AttendanceStatus;
  } catch {
    /* повреждённые данные — начинаем с чистого листа */
  }
  return out;
}

export function hasEdits(e: JournalEdits): boolean {
  return Object.keys(e.marks).length > 0 || Object.keys(e.att).length > 0;
}

const isAbsent = (s?: AttendanceStatus) => s === "absent" || s === "excused";

/** Клетка с учётом правок. */
export function effectiveCell(base: JournalCell, key: string, edits: JournalEdits, ctx: { studentId: string; subjectId: string; date: ISODate; quarter: number }): JournalCell {
  let mark = base.mark;
  let status = base.status;
  let edited = false;
  if (key in edits.marks) {
    const v = edits.marks[key];
    if ((base.mark?.value ?? null) !== v) edited = true;
    mark =
      v == null
        ? undefined
        : base.mark
          ? { ...base.mark, value: v }
          : { id: `local:${key}`, studentId: ctx.studentId, subjectId: ctx.subjectId, date: ctx.date, value: v, kind: "lesson", quarter: ctx.quarter };
  }
  if (key in edits.att) {
    const s = edits.att[key];
    if ((base.status ?? "present") !== s) edited = true;
    status = s === "present" ? undefined : s;
  }
  return { mark, status, edited };
}

/** Журнал с наложенными правками. */
export function withEdits(j: Journal, edits: JournalEdits): Journal {
  return {
    ...j,
    rows: j.rows.map((r) => ({
      ...r,
      cells: r.cells.map((c, i) => {
        const col = j.columns[i];
        return effectiveCell(c, cellKey(col.key, r.student.id), edits, { studentId: r.student.id, subjectId: j.subjectId, date: col.date, quarter: j.quarter });
      }),
    })),
  };
}

/** Новая правка клетки: оценка снимает «н», «н» снимает оценку, «очистить» — и то и другое. */
export function editCell(edits: JournalEdits, key: string, edit: CellEdit): JournalEdits {
  const marks = { ...edits.marks };
  const att = { ...edits.att };
  if (edit === "absent") {
    marks[key] = null;
    att[key] = "absent";
  } else if (edit === "clear") {
    marks[key] = null;
    att[key] = "present";
  } else {
    marks[key] = edit;
    att[key] = "present";
  }
  return { marks, att };
}

/** Отметка посещаемости одного ученика на уроке. */
export function setStatus(edits: JournalEdits, key: string, status: AttendanceStatus): JournalEdits {
  const att = { ...edits.att, [key]: status };
  // Отсутствующему оценку не ставят.
  const marks = isAbsent(status) ? { ...edits.marks, [key]: null } : edits.marks;
  return { marks, att };
}

/** «Отметить всех присутствующими» на уроке. */
export function markAllPresent(edits: JournalEdits, columnKey: string, studentIds: string[]): JournalEdits {
  const att = { ...edits.att };
  for (const id of studentIds) att[cellKey(columnKey, id)] = "present";
  return { ...edits, att };
}

// ——— Итоги ———

export interface RowSummary {
  avg: number | null;
  grade: number | null;
  marks: number;
  absences: number;
}

export function rowSummary(row: JournalRow): RowSummary {
  const marks = row.cells.flatMap((c) => (c.mark ? [c.mark] : []));
  const avg = average(marks);
  return { avg, grade: quarterGrade(avg), marks: marks.length, absences: row.cells.filter((c) => isAbsent(c.status)).length };
}

export interface JournalSummary {
  lessons: number;
  /** Средний балл класса (по всем оценкам, контрольные вдвое). */
  avg: number | null;
  marks: number;
  absences: number;
  /** Сколько учеников сейчас выходят на «2». */
  atRisk: number;
}

export function journalSummary(j: Journal): JournalSummary {
  const all = j.rows.flatMap((r) => r.cells.flatMap((c) => (c.mark ? [c.mark] : [])));
  const sums = j.rows.map(rowSummary);
  return {
    lessons: j.columns.length,
    avg: average(all),
    marks: all.length,
    absences: sums.reduce((s, x) => s + x.absences, 0),
    atRisk: sums.filter((x) => x.grade === 2).length,
  };
}

/** Сводка посещаемости урока: сколько в каждом статусе. */
export function countStatuses(statuses: AttendanceStatus[]): Record<AttendanceStatus, number> {
  const out: Record<AttendanceStatus, number> = { present: 0, absent: 0, excused: 0, late: 0 };
  for (const s of statuses) out[s]++;
  return out;
}

// ——— Даты ———

/** Последний учебный день не позже date (сегодня, если сегодня есть уроки). */
export function lastSchoolDay(data: SchoolData, date = data.today): ISODate {
  for (let i = 0; i < 60; i++) {
    const d = addDays(date, -i);
    if (lessonsOn(data, d).length) return d;
  }
  return date;
}

/** Предыдущий учебный день перед date (или null, если за 60 дней нет). */
export function prevSchoolDay(data: SchoolData, date: ISODate): ISODate | null {
  for (let i = 1; i < 60; i++) {
    const d = addDays(date, -i);
    if (d < data.quarters[0].start) return null;
    if (lessonsOn(data, d).length) return d;
  }
  return null;
}

// ——— CSV для Excel ———

/** Пропуск в клетке журнала: «н» (не был) / «y» (yo'q). */
export const ABSENT_MARK = { ru: "н", uz: "y" };

/** Ячейка CSV: в кавычках, если есть разделитель, кавычка или перевод строки. */
export function csvCell(v: string | number): string {
  const s = String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Метка колонки в CSV: «09.12», при двух уроках в день — «09.12 (2)». */
function csvDate(c: JournalColumn, dup: boolean): string {
  const [, m, d] = c.date.split("-");
  return `${d}.${m}${dup ? ` (${c.period})` : ""}`;
}

/**
 * CSV журнала для Excel: UTF-8 с BOM, разделитель «;», средний балл с запятой.
 * Первая строка — заголовки колонок.
 */
export function journalCsv(j: Journal, lang: Lang): string {
  const perDate = new Map<string, number>();
  for (const c of j.columns) perDate.set(c.date, (perDate.get(c.date) ?? 0) + 1);
  const head = [
    "№",
    tr(lang, { ru: "Ученик", uz: "O'quvchi" }),
    ...j.columns.map((c) => csvDate(c, (perDate.get(c.date) ?? 0) > 1)),
    tr(lang, { ru: "Средний балл", uz: "O'rtacha baho" }),
    tr(lang, { ru: "Четвертная (прогноз)", uz: "Chorak bahosi (prognoz)" }),
  ];
  const lines = [head.map(csvCell).join(";")];
  j.rows.forEach((r, i) => {
    const s = rowSummary(r);
    const cells = r.cells.map((c) => (c.mark ? String(c.mark.value) : isAbsent(c.status) ? tr(lang, ABSENT_MARK) : ""));
    lines.push([i + 1, `${r.student.lastName} ${r.student.firstName}`, ...cells, s.avg == null ? "" : fmtAvg(s.avg), s.grade ?? ""].map(csvCell).join(";"));
  });
  return "﻿" + lines.join("\r\n") + "\r\n";
}
