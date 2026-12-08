import { getSchool } from "@/schools";
import type { SchoolConfig } from "@/lib/schools/types";
import { addDays, HOLIDAYS, inQuarter, isHoliday, todayTashkent } from "./calendar";
import { buildDemoData } from "./demo";
import type { Lesson, Mark, SchoolData, Subject } from "./types";

export * from "./types";
export { addDays, HOLIDAYS, inQuarter, isHoliday, todayTashkent, nowTashkentHM, QUARTERS } from "./calendar";

// Точка входа к данным школы. Сейчас — демо-генератор; источник подменяется здесь, страницы не меняются.

const cache = new Map<string, SchoolData>();

export function getSchoolData(school: SchoolConfig | string, today = todayTashkent()): SchoolData {
  const cfg = typeof school === "string" ? getSchool(school) : school;
  if (!cfg) throw new Error(`Unknown school ${String(school)}`);
  const key = `${cfg.slug}:${today}`;
  let data = cache.get(key);
  if (!data) {
    data = buildDemoData(cfg, today);
    if (cache.size > 50) cache.clear();
    cache.set(key, data);
  }
  return data;
}

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** Уроки класса в этот день (пусто в выходные, праздники и каникулы). */
export function lessonsOn(data: SchoolData, date: string): Lesson[] {
  if (isHoliday(date) || !inQuarter(date)) return [];
  const wd = weekdayOf(date);
  return data.timetable.filter((l) => l.weekday === wd).sort((a, b) => a.period - b.period);
}

/** Ближайший учебный день после date (или сам date, если includeSelf). */
export function nextSchoolDay(data: SchoolData, date: string, includeSelf = false): string {
  for (let i = includeSelf ? 0 : 1; i < 60; i++) {
    const d = addDays(date, i);
    if (lessonsOn(data, d).length) return d;
  }
  return date;
}

/** Причина, по которой в этот день нет уроков: праздник, каникулы или выходной. */
export function dayOffReason(date: string): { ru: string; uz: string } | null {
  if (HOLIDAYS[date]) return HOLIDAYS[date];
  if (!inQuarter(date)) return { ru: "Каникулы", uz: "Ta'til" };
  return null;
}

export function subjectById(data: SchoolData, id: string): Subject {
  return data.subjects.find((s) => s.id === id)!;
}

export function teacherName(data: SchoolData, id: string): string {
  return data.teachers.find((t) => t.id === id)?.name ?? "";
}

export function marksOf(data: SchoolData, studentId = data.me.id): Mark[] {
  return data.marks.filter((m) => m.studentId === studentId);
}

/** Средний балл с двумя знаками; null — оценок нет. Контрольные весят вдвое. */
export function average(marks: Mark[]): number | null {
  if (!marks.length) return null;
  let sum = 0;
  let w = 0;
  for (const m of marks) {
    const k = m.kind === "control" ? 2 : 1;
    sum += m.value * k;
    w += k;
  }
  return Math.round((sum / w) * 100) / 100;
}

/** Четвертная оценка по среднему: 4,5+ → 5, 3,5+ → 4, 2,5+ → 3, иначе 2. */
export function quarterGrade(avg: number | null): number | null {
  if (avg == null) return null;
  if (avg >= 4.5) return 5;
  if (avg >= 3.5) return 4;
  if (avg >= 2.5) return 3;
  return 2;
}

/** Число с запятой для русского и узбекского: 4,25. */
export function fmtAvg(v: number | null): string {
  return v == null ? "—" : v.toFixed(2).replace(".", ",");
}
