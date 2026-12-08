// Языки интерфейса: русский и узбекский (латиница). Текст пишется прямо в коде парой { ru, uz } —
// так страницы не зависят от общего словаря и не мешают друг другу.

export type Lang = "ru" | "uz";
export const LANGS: Lang[] = ["ru", "uz"];
export const LANG_COOKIE = "ms-lang";

/** Строка на двух языках. */
export type L = { ru: string; uz: string };

export function isLang(v: unknown): v is Lang {
  return v === "ru" || v === "uz";
}

/** Выбор строки по языку. */
export function tr(lang: Lang, s: L): string {
  return s[lang] ?? s.ru;
}

/** Склонение для русского: 1 урок, 2 урока, 5 уроков. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

const MONTHS: Record<Lang, string[]> = {
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
};
const MONTHS_SHORT: Record<Lang, string[]> = {
  ru: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  uz: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
};
export const WEEKDAYS: Record<Lang, string[]> = {
  // индекс 0 — понедельник
  ru: ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"],
  uz: ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"],
};
export const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
};

/** «8 декабря» / «8-dekabr». Дата — строка YYYY-MM-DD. */
export function fmtDay(lang: Lang, iso: string, short = false): string {
  const [, m, d] = iso.split("-").map(Number);
  const months = short ? MONTHS_SHORT[lang] : MONTHS[lang];
  return lang === "uz" ? `${d}-${months[m - 1]}` : `${d} ${months[m - 1]}`;
}

/** «Вторник, 8 декабря». */
export function fmtDayLong(lang: Lang, iso: string): string {
  return `${WEEKDAYS[lang][weekdayIndex(iso)]}, ${fmtDay(lang, iso)}`;
}

/** 0 — понедельник … 6 — воскресенье. */
export function weekdayIndex(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (js + 6) % 7;
}
