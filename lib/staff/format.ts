import { addDays, weekdayOf } from "@/lib/data/helpers";
import { fmtDay, plural, tr, WEEKDAYS, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";

// Даты и подписи для кабинета учителя. Чистые функции.

export function isISODate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
}

/** Дней от from до to (to − from). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Понедельник недели, в которую входит дата. */
export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date));
}

/** Даты недели с понедельника: n дней. */
export function weekDates(monday: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(monday, i));
}

/** Минуты между «HH:MM» (to − from). */
export function minutesBetween(from: string, to: string): number {
  const m = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return m(to) - m(from);
}

/** «Чт, 10 декабря» (short — «Чт, 10 дек»). */
export function fmtDayWd(lang: Lang, iso: string, short = false): string {
  return `${WEEKDAYS_SHORT[lang][weekdayOf(iso)]}, ${fmtDay(lang, iso, short)}`;
}

/** «Четверг, 10 декабря». */
export function fmtDayFull(lang: Lang, iso: string): string {
  return `${WEEKDAYS[lang][weekdayOf(iso)]}, ${fmtDay(lang, iso)}`;
}

/** «Сегодня», «Завтра», «Вчера», «Через 3 дня», «5 дней назад». */
export function relDay(lang: Lang, today: string, iso: string): string {
  const n = daysBetween(today, iso);
  if (n === 0) return tr(lang, { ru: "Сегодня", uz: "Bugun" });
  if (n === 1) return tr(lang, { ru: "Завтра", uz: "Ertaga" });
  if (n === -1) return tr(lang, { ru: "Вчера", uz: "Kecha" });
  if (n > 0) return tr(lang, { ru: `Через ${n} ${plural(n, "день", "дня", "дней")}`, uz: `${n} kundan keyin` });
  return tr(lang, { ru: `${-n} ${plural(-n, "день", "дня", "дней")} назад`, uz: `${-n} kun oldin` });
}

/** «Сегодня», «Завтра» или «Чт, 10 декабря». */
export function dayTitle(lang: Lang, today: string, iso: string): string {
  const n = daysBetween(today, iso);
  return n === 0 || n === 1 || n === -1 ? `${relDay(lang, today, iso)}, ${fmtDay(lang, iso)}` : fmtDayWd(lang, iso);
}

/** «9 декабря», «7–12 декабря», «30 ноября – 5 декабря». */
export function fmtRange(lang: Lang, a: string, b: string): string {
  if (a === b) return fmtDay(lang, a);
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8))}–${fmtDay(lang, b)}`;
  return `${fmtDay(lang, a)} – ${fmtDay(lang, b)}`;
}

/** «3 урок» / «3-dars». */
export function periodLabel(n: number): L {
  return { ru: `${n} урок`, uz: `${n}-dars` };
}

/** «каб. 104» / «104-xona». */
export function roomLabel(room: string): L {
  return { ru: `каб. ${room}`, uz: `${room}-xona` };
}

export function nLessons(n: number): L {
  return { ru: `${n} ${plural(n, "урок", "урока", "уроков")}`, uz: `${n} ta dars` };
}

export function nStudents(n: number): L {
  return { ru: `${n} ${plural(n, "ученик", "ученика", "учеников")}`, uz: `${n} nafar o'quvchi` };
}

/** Имя ученика: «Фамилия Имя». */
export function fullName(s: { firstName: string; lastName: string }): string {
  return `${s.lastName} ${s.firstName}`;
}

/** Скачивание текста файлом в браузере. */
export function downloadText(name: string, text: string, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
