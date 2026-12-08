import { addDays } from "@/lib/data/calendar";
import type { Book } from "@/lib/data/types";

// Чистая логика библиотеки: поиск, сроки возврата, бронь (демо).

export const BOOK_LANGS = ["ru", "uz", "en"] as const;
export type BookLang = (typeof BOOK_LANGS)[number];

export function isBookLang(v: unknown): v is BookLang {
  return typeof v === "string" && (BOOK_LANGS as readonly string[]).includes(v);
}

/** Дней от from до to (to − from); отрицательное — срок прошёл. */
export function daysUntil(from: string, to: string): number {
  const ms = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / 86400000);
}

/** Поиск по названию и автору (без учёта регистра и вида апострофа) и фильтр по языку. */
export function filterBooks(books: Book[], query: string, lang: BookLang | null): Book[] {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[ʻʼ’‘`]/g, "'")
      .replace(/ё/g, "е")
      .trim();
  const q = norm(query);
  return books.filter((b) => (!lang || b.lang === lang) && (!q || norm(`${b.title} ${b.author}`).includes(q)));
}

/** До какого дня держим бронь: три дня, воскресенье пропускаем. */
export function reserveUntil(today: string, days = 3): string {
  let d = addDays(today, days);
  const [y, m, dd] = d.split("-").map(Number);
  if (new Date(Date.UTC(y, m - 1, dd)).getUTCDay() === 0) d = addDays(d, 1);
  return d;
}

/** Ключ localStorage для брони в школе. */
export const libKey = (slug: string) => `ms-lib:${slug}`;

/** Брони из localStorage: { [bookId]: until }. Просроченные отбрасываются. */
export function parseReservations(raw: string | null, today: string): Record<string, string> {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return {};
    const out: Record<string, string> = {};
    for (const [k, until] of Object.entries(v as Record<string, unknown>)) {
      if (typeof until === "string" && /^\d{4}-\d{2}-\d{2}$/.test(until) && until >= today) out[k] = until;
    }
    return out;
  } catch {
    return {};
  }
}
