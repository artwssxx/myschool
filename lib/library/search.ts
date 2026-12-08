import type { BookLang, BookType, Edition, Reader, ShelfMap } from "./types";

// Поиск по каталогу: без учёта регистра, вида апострофа и письменности. Узбекская кириллица
// и русский приводятся к латинице, апострофы (o', g', ʼ) убираются — «Ўткан кунлар», «O‘tkan kunlar»
// и «otkan kunlar» находят одно и то же.

const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "",
  ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o", қ: "q", ғ: "g", ҳ: "h",
};
const VOWELS = new Set([..."аеёиоуыэюяўaeiou"]);

/** Привести строку к виду для поиска: латиница, нижний регистр, без апострофов и знаков. */
export function fold(input: string): string {
  const s = input.toLowerCase().normalize("NFC");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const prev = i > 0 ? s[i - 1] : " ";
    const atStart = !/[\p{L}ʻʼ’‘'`]/u.test(prev) || prev === "ъ" || prev === "ь";
    if (ch === "е") {
      // В начале слова и после гласной — «ye» (Yevropa, Евгений → yevgeniy).
      out += atStart || VOWELS.has(prev) ? "ye" : "e";
    } else if (ch === "ё") {
      // После согласной (русское «мёртвые») — как «е», иначе «yo» (узб. «чаён» → chayon).
      out += atStart || VOWELS.has(prev) ? "yo" : "e";
    } else if (ch in CYR) {
      out += CYR[ch];
    } else if (/[ʻʼ’‘'`´]/.test(ch)) {
      // апостроф опускаем
    } else if (/[\p{L}\p{N}]/u.test(ch)) {
      out += ch;
    } else {
      out += " ";
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

/** Слова запроса после свёртки. */
export function tokens(query: string): string[] {
  return fold(query).split(" ").filter(Boolean);
}

/** Текст издания для поиска (название, авторы, темы, предметы, описание). */
export function haystack(e: Edition, subjectNames: (id: string) => string[] = () => []): { title: string; authors: string; rest: string } {
  return {
    title: fold(e.title),
    authors: fold(e.authors.join(" ")),
    rest: fold([...e.topics, ...e.subjectIds.flatMap(subjectNames), e.publisher, e.isbn, e.isbn.replace(/\D/g, ""), e.about.ru, e.about.uz].join(" ")),
  };
}

/** Оценка совпадения: 0 — не подходит (каждое слово запроса должно найтись). */
export function score(e: Edition, query: string, subjectNames?: (id: string) => string[]): number {
  const qs = tokens(query);
  if (!qs.length) return 1;
  const h = haystack(e, subjectNames);
  let total = 0;
  for (const q of qs) {
    let s = 0;
    if (h.title.startsWith(q)) s = 12;
    else if (h.title.split(" ").some((w) => w.startsWith(q))) s = 9;
    else if (h.title.includes(q)) s = 6;
    else if (h.authors.split(" ").some((w) => w.startsWith(q))) s = 5;
    else if (h.authors.includes(q)) s = 4;
    else if (h.rest.includes(q)) s = 1;
    if (!s) return 0;
    total += s;
  }
  if (h.title === qs.join(" ")) total += 10;
  return total;
}

export interface CatalogFilter {
  q?: string;
  subject?: string;
  grade?: number;
  lang?: BookLang;
  type?: BookType;
  /** Есть экземпляр на полке. */
  available?: boolean;
  /** Есть электронная версия (читать онлайн). */
  electronic?: boolean;
  collection?: string;
  shelf?: "want" | "reading" | "done";
  /** Показывать скрытые издания (фонд у библиотекаря). */
  includeHidden?: boolean;
}

export type CatalogSort = "relevance" | "new" | "title" | "author" | "year";
export const CATALOG_SORTS: CatalogSort[] = ["relevance", "new", "title", "author", "year"];

export interface FilterCtx {
  /** Сколько экземпляров можно взять сейчас. */
  available?: (editionId: string) => number;
  shelf?: ShelfMap;
  subjectNames?: (id: string) => string[];
}

/** Подходит ли издание под фильтры (кроме текстового запроса). */
export function matches(e: Edition, f: CatalogFilter, ctx: FilterCtx = {}): boolean {
  if (e.hidden && !f.includeHidden) return false;
  if (f.subject && !e.subjectIds.includes(f.subject)) return false;
  if (f.grade && e.grades.length && !e.grades.includes(f.grade)) return false;
  if (f.lang && e.lang !== f.lang) return false;
  if (f.type && e.type !== f.type) return false;
  if (f.electronic && !e.textId) return false;
  if (f.collection && !e.collections?.includes(f.collection)) return false;
  if (f.available && !((ctx.available?.(e.id) ?? 0) > 0)) return false;
  if (f.shelf && ctx.shelf?.[e.id]?.state !== f.shelf) return false;
  return true;
}

/** Поиск + фильтры + сортировка. */
export function searchCatalog(editions: Edition[], f: CatalogFilter, sort: CatalogSort = "relevance", ctx: FilterCtx = {}): Edition[] {
  const q = (f.q ?? "").trim();
  const scored: { e: Edition; s: number }[] = [];
  for (const e of editions) {
    if (!matches(e, f, ctx)) continue;
    const s = q ? score(e, q, ctx.subjectNames) : 1;
    if (s > 0) scored.push({ e, s });
  }
  const byTitle = (a: Edition, b: Edition) => fold(a.title).localeCompare(fold(b.title));
  const cmp: Record<CatalogSort, (a: { e: Edition; s: number }, b: { e: Edition; s: number }) => number> = {
    relevance: (a, b) => b.s - a.s || b.e.added.localeCompare(a.e.added) || byTitle(a.e, b.e),
    new: (a, b) => b.e.added.localeCompare(a.e.added) || b.e.year - a.e.year || byTitle(a.e, b.e),
    title: (a, b) => byTitle(a.e, b.e),
    author: (a, b) => fold(a.e.authors[0] ?? "").localeCompare(fold(b.e.authors[0] ?? "")) || byTitle(a.e, b.e),
    year: (a, b) => b.e.year - a.e.year || byTitle(a.e, b.e),
  };
  return scored.sort(cmp[sort]).map((x) => x.e);
}

/** Код билета без пробелов и дефисов: «chi 482913-7» → «CHI4829137». */
export function cardKey(code: string): string {
  return code.toUpperCase().replace(/[\s\-–—]/g, "");
}

/**
 * Поиск читателя: по имени, классу («10-А», «10a») или коду ученического билета
 * («CHI-482913-7» целиком, со сканера QR, или 4+ цифры из него).
 */
export function searchReaders(readers: Reader[], query: string, limit = 30): Reader[] {
  const q = fold(query);
  if (!q) return [];
  const compact = q.replace(/\s/g, "");
  const parts = q.split(" ");
  const out: { r: Reader; s: number }[] = [];
  const isClassQuery = /^\d{1,2}[a-z]?$/.test(compact);
  const key = cardKey(query);
  const digits = /^\d{4,7}$/.test(key) ? key : "";
  for (const r of readers) {
    const card = cardKey(r.card);
    const classes = [fold(r.className.ru), fold(r.className.uz)].map((c) => c.replace(/\s/g, ""));
    const name = fold(r.name);
    let s = 0;
    if (card === key) s = 100;
    else if (digits && card.replace(/\D/g, "").includes(digits)) s = 90;
    else if (isClassQuery && classes.includes(compact)) s = 40;
    else if (isClassQuery && /^\d+$/.test(compact) && String(r.grade) === compact) s = 30;
    else if (parts.every((p) => name.split(" ").some((w) => w.startsWith(p)))) s = 50;
    else if (parts.every((p) => name.includes(p))) s = 10;
    if (s) out.push({ r, s });
  }
  return out
    .sort((a, b) => b.s - a.s || a.r.grade - b.r.grade || a.r.name.localeCompare(b.r.name))
    .slice(0, limit)
    .map((x) => x.r);
}

/** Нормализовать инвентарный номер: «ch 123» → «CH-00123». */
export function normInv(input: string, prefix: string): string {
  const s = input.trim().toUpperCase().replace(/\s+/g, "");
  const m = /^([A-ZА-Я]{1,4})?-?(\d{1,6})$/.exec(s);
  if (!m) return s;
  return `${m[1] ?? prefix}-${m[2].padStart(5, "0")}`;
}
