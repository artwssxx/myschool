import { addDays, weekdayOf } from "@/lib/data/helpers";
import type { ISODate, SchoolData } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { rand } from "./rand";
import { meId, teacherLessonsBetween } from "./schedule";

// Контрольные по классам учителя. Хранятся в своём ключе демо-хранилища EXAMS_KEY = "staff.exams"
// как коллекция (useDemoCollection(EXAMS_KEY, examsSeed(data))). Раздел ученика берёт тот же seed
// и показывает записи своего класса (classId === data.classGroup.id) со status !== "cancelled".

export const EXAMS_KEY = "staff.exams";

export type ExamKind = "control" | "test" | "dictation" | "lab" | "essay" | "oral";

export const EXAM_KINDS: ExamKind[] = ["control", "test", "dictation", "lab", "essay", "oral"];

export const EXAM_KIND_LABEL: Record<ExamKind, L> = {
  control: { ru: "Контрольная работа", uz: "Nazorat ishi" },
  test: { ru: "Тест", uz: "Test" },
  dictation: { ru: "Диктант", uz: "Diktant" },
  lab: { ru: "Лабораторная работа", uz: "Laboratoriya ishi" },
  essay: { ru: "Сочинение, эссе", uz: "Insho, esse" },
  oral: { ru: "Устный зачёт", uz: "Og'zaki sinov" },
};

export interface StaffExam {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  kind: ExamKind;
  date: ISODate;
  /** Номер урока (null — вне расписания). */
  period: number | null;
  room: string;
  /** Тема. Учитель пишет одной строкой — она одинакова на обоих языках. */
  title: L;
  /** Заметка для учеников: что повторить, что взять с собой. */
  note: string;
  status: "planned" | "cancelled";
}

/** Исходные контрольные: data.controls класса демо-ученика + демо в других классах учителя. */
export function examsSeed(data: SchoolData, teacherId = meId(data)): StaffExam[] {
  const main = data.classGroup.id;
  const out: StaffExam[] = data.controls.map((c) => {
    const wd = weekdayOf(c.date);
    const l = data.timetable.filter((x) => x.weekday === wd && x.subjectId === c.subjectId).sort((a, b) => a.period - b.period)[0];
    const subj = data.subjects.find((s) => s.id === c.subjectId);
    return {
      id: `ex-${main}-${c.subjectId}-${c.date}`,
      classId: main,
      subjectId: c.subjectId,
      teacherId: subj?.teacherId ?? "",
      kind: "control" as const,
      date: c.date,
      period: l?.period ?? null,
      room: l?.room ?? "",
      title: c.title,
      note: "",
      status: "planned" as const,
    };
  });
  // В других классах — по одной контрольной на предмет в ближайшие три недели (примерно у половины).
  const ahead = teacherLessonsBetween(data, addDays(data.today, 1), addDays(data.today, 21), teacherId).filter((l) => l.classId !== main);
  const pairs = [...new Set(ahead.map((l) => `${l.classId}|${l.subjectId}`))];
  for (const p of pairs) {
    const [classId, subjectId] = p.split("|");
    const r = rand(`exam:${p}:${data.today.slice(0, 7)}`);
    if (r() < 0.45) continue;
    const ls = ahead.filter((l) => l.classId === classId && l.subjectId === subjectId);
    const l = ls[Math.floor(r() * ls.length)];
    const subj = data.subjects.find((s) => s.id === subjectId);
    if (!l || !subj) continue;
    out.push({
      id: `ex-${classId}-${subjectId}-${l.date}`,
      classId,
      subjectId,
      teacherId,
      kind: "control",
      date: l.date,
      period: l.period,
      room: l.room,
      title: { ru: `Контрольная работа — ${subj.name.ru}`, uz: `Nazorat ishi — ${subj.name.uz}` },
      note: "",
      status: "planned",
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.period ?? 0) - (b.period ?? 0));
}

export interface ExamInput {
  classId: string;
  subjectId: string;
  kind: ExamKind;
  date: ISODate;
  period: number | null;
  room: string;
  title: string;
  note: string;
}

export type ExamError = "class" | "subject" | "date" | "past" | "title";

export function examErrors(x: ExamInput, today: ISODate): ExamError[] {
  const out: ExamError[] = [];
  if (!x.classId) out.push("class");
  if (!x.subjectId) out.push("subject");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) out.push("date");
  else if (x.date < today) out.push("past");
  if (!x.title.trim()) out.push("title");
  return out;
}

export function makeExam(x: ExamInput, id: string, teacherId: string): StaffExam {
  const t = x.title.trim().slice(0, 200);
  return { id, classId: x.classId, subjectId: x.subjectId, teacherId, kind: x.kind, date: x.date, period: x.period, room: x.room.trim().slice(0, 40), title: { ru: t, uz: t }, note: x.note.trim().slice(0, 1000), status: "planned" };
}

/** Контрольные в один день у класса — предупреждение (не больше одной в день). */
export function sameDayConflicts(list: StaffExam[], x: { id?: string; classId: string; date: ISODate }): StaffExam[] {
  return list.filter((e) => e.id !== x.id && e.status !== "cancelled" && e.classId === x.classId && e.date === x.date);
}
