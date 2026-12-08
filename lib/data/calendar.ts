import type { Quarter } from "./types";

// Учебный календарь 2026/27 (четверти и праздники Узбекистана). Даты — по Ташкенту.

export const QUARTERS: Quarter[] = [
  { n: 1, start: "2026-09-02", end: "2026-11-01" },
  { n: 2, start: "2026-11-09", end: "2026-12-26" },
  { n: 3, start: "2027-01-11", end: "2027-03-19" },
  { n: 4, start: "2027-03-29", end: "2027-05-25" },
];

/** Государственные праздники, в которые нет уроков. */
export const HOLIDAYS: Record<string, { ru: string; uz: string }> = {
  "2026-10-01": { ru: "День учителя и наставника", uz: "O'qituvchi va murabbiylar kuni" },
  "2026-12-08": { ru: "День Конституции", uz: "Konstitutsiya kuni" },
  "2027-01-01": { ru: "Новый год", uz: "Yangi yil" },
  "2027-01-14": { ru: "День защитников Родины", uz: "Vatan himoyachilari kuni" },
  "2027-03-08": { ru: "Международный женский день", uz: "Xalqaro xotin-qizlar kuni" },
  "2027-03-21": { ru: "Навруз", uz: "Navro'z" },
  "2027-05-09": { ru: "День памяти и почестей", uz: "Xotira va qadrlash kuni" },
};

export function isHoliday(date: string): boolean {
  return date in HOLIDAYS;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Сегодняшняя дата по Ташкенту (UTC+5). */
export function todayTashkent(now = Date.now()): string {
  return new Date(now + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Текущее время по Ташкенту, «HH:MM». */
export function nowTashkentHM(now = Date.now()): string {
  return new Date(now + 5 * 3600 * 1000).toISOString().slice(11, 16);
}

export function inQuarter(date: string): boolean {
  return QUARTERS.some((q) => date >= q.start && date <= q.end);
}

/** Учебные дни (в четвертях, без праздников) с from по to включительно. */
export function schoolDaysBetween(from: string, to: string, weekDays: number): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const [y, m, dd] = d.split("-").map(Number);
    const wd = (new Date(Date.UTC(y, m - 1, dd)).getUTCDay() + 6) % 7;
    if (wd < weekDays && inQuarter(d) && !isHoliday(d)) out.push(d);
  }
  return out;
}
