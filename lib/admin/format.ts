import { addDays, weekdayOf } from "@/lib/data/helpers";
import { fmtDay, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";

// Форматирование и адреса для страниц администрации. Чистые функции, годятся и для клиента.

export const l = (ru: string, uz: string): L => ({ ru, uz });

export function isISODate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
}

/** Первое значение параметра адреса. */
export function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Путь с параметрами; пустые значения пропускаются. */
export function withQuery(path: string, params: Record<string, string | number | null | undefined | false>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== false && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Процент с запятой: 96,4 %. */
export function pct(v: number | null | undefined, digits = 1): string {
  if (v == null || Number.isNaN(v)) return "—";
  return `${v.toFixed(digits).replace(".", ",")}%`;
}

/** Число с запятой. */
export function num(v: number | null | undefined, digits = 2): string {
  if (v == null || Number.isNaN(v)) return "—";
  return v.toFixed(digits).replace(".", ",");
}

/** «Karimova N.» из «Nodira Karimova». */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[parts.length - 1]} ${parts[0][0]}.`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** «Чт, 10 дек». */
export function fmtDayWd(lang: Lang, iso: string, short = false): string {
  return `${WEEKDAYS_SHORT[lang][weekdayOf(iso)]}, ${fmtDay(lang, iso, short)}`;
}

/** «7–11 декабря» / «30 ноября – 4 декабря». */
export function fmtRange(lang: Lang, a: string, b: string): string {
  if (a === b) return fmtDay(lang, a);
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8))}–${fmtDay(lang, b)}`;
  return `${fmtDay(lang, a)} – ${fmtDay(lang, b)}`;
}

/** Склонение для узбекского не нужно; для русского — plural из lib/i18n. Здесь — «N уроков». */
export function count(lang: Lang, n: number, ru: [string, string, string], uz: string): string {
  if (lang === "uz") return `${n} ${uz}`;
  const a = Math.abs(n) % 100;
  const b = a % 10;
  const w = a > 10 && a < 20 ? ru[2] : b > 1 && b < 5 ? ru[1] : b === 1 ? ru[0] : ru[2];
  return `${n} ${w}`;
}

/** Нормализация для поиска: регистр, ё, апострофы узбекского. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[ʻʼ‘’`']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
