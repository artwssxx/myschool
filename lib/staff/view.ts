import type { Bell, ISODate, SchoolData, Subject } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { meId, taughtClasses } from "./schedule";

// Небольшой словарь для клиентских компонентов кабинета учителя: предметы, классы, учителя, звонки.
// Собирается на сервере — в браузер не попадают оценки и прочие тяжёлые данные школы.

export interface StaffDict {
  me: string;
  meName: string;
  today: ISODate;
  mainClass: string;
  subjects: Record<string, Subject>;
  classes: Record<string, L>;
  teachers: Record<string, string>;
  bells: Bell[];
}

export function staffDict(data: SchoolData): StaffDict {
  const me = meId(data);
  const classes: Record<string, L> = {};
  for (const c of data.classes) classes[c.id] = c.name;
  classes[data.classGroup.id] = data.classGroup.name;
  const teachers: Record<string, string> = {};
  for (const s of data.staff) teachers[s.id] = s.name;
  return {
    me,
    meName: teachers[me] ?? "",
    today: data.today,
    mainClass: data.classGroup.id,
    subjects: Object.fromEntries(data.subjects.map((s) => [s.id, s])),
    classes,
    teachers,
    bells: data.bells,
  };
}

/** Ученики моих классов: id → «Фамилия Имя» и класс. */
export function studentIndex(data: SchoolData): Record<string, { name: string; classId: string }> {
  const out: Record<string, { name: string; classId: string }> = {};
  for (const c of taughtClasses(data)) for (const s of c.students) out[s.id] = { name: `${s.lastName} ${s.firstName}`, classId: c.id };
  return out;
}

export function lessonHref(base: string, l: { date: ISODate; period: number; classId: string }, hash = ""): string {
  return `${base}/staff/lesson?date=${l.date}&period=${l.period}&class=${encodeURIComponent(l.classId)}${hash ? `#${hash}` : ""}`;
}
