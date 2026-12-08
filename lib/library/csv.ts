import type { L } from "@/lib/i18n";
import { isValidIsbn } from "./logic";
import { fold } from "./search";
import type { BookLang, BookType, Edition } from "./types";

// Импорт фонда из CSV (выгрузка из Excel или старой программы): разбор, сопоставление
// с каталогом по ISBN или «название + год», предпросмотр «новые / изменённые / ошибки».

/** Разбор CSV: разделитель — «;», «,» или табуляция (по первой строке), кавычки по RFC 4180. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const first = src.split("\n", 1)[0] ?? "";
  const count = (ch: string) => first.split(ch).length - 1;
  const delim = [";", "\t", ","].sort((a, b) => count(b) - count(a))[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell.trim() === "") {
      quoted = true;
      cell = "";
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ""));
}

export type CsvField = "title" | "authors" | "year" | "publisher" | "isbn" | "lang" | "type" | "subjects" | "grades" | "copies" | "shelf";

const HEADERS: Record<CsvField, string[]> = {
  title: ["title", "название", "nomi", "nom", "kitob"],
  authors: ["authors", "author", "автор", "авторы", "muallif", "mualliflar"],
  year: ["year", "год", "yil", "nashr yili", "год издания"],
  publisher: ["publisher", "издательство", "nashriyot"],
  isbn: ["isbn"],
  lang: ["lang", "language", "язык", "til"],
  type: ["type", "тип", "tur", "turi"],
  subjects: ["subjects", "subject", "предмет", "предметы", "fan", "fanlar"],
  grades: ["grades", "grade", "классы", "класс", "sinf", "sinflar"],
  copies: ["copies", "экземпляры", "экземпляров", "кол-во", "количество", "nusxa", "nusxalar"],
  shelf: ["shelf", "полка", "javon"],
};

export function mapHeader(cells: string[]): Partial<Record<CsvField, number>> {
  const out: Partial<Record<CsvField, number>> = {};
  cells.forEach((c, i) => {
    const h = fold(c);
    for (const [field, names] of Object.entries(HEADERS) as [CsvField, string[]][]) {
      if (out[field] === undefined && names.some((n) => fold(n) === h)) out[field] = i;
    }
  });
  return out;
}

const LANG_NAMES: Record<BookLang, string[]> = {
  uz: ["uz", "uz-latn", "uz_latn", "lotin", "o'zbek", "o'zbekcha", "узбекский", "узб"],
  uz_cyrl: ["uz_cyrl", "uz-cyrl", "uzcyrl", "kirill", "ўзбекча", "узбекский (кириллица)", "ўз"],
  ru: ["ru", "rus", "русский", "рус", "rus tili", "ruscha"],
  en: ["en", "eng", "english", "английский", "англ", "ingliz tili", "inglizcha"],
};
const TYPE_NAMES: Record<BookType, string[]> = {
  textbook: ["textbook", "учебник", "darslik"],
  fiction: ["fiction", "художественная", "художественная литература", "badiiy", "badiiy adabiyot"],
  reference: ["reference", "справочник", "словарь", "энциклопедия", "ma'lumotnoma", "lug'at"],
  manual: ["manual", "пособие", "учебное пособие", "qo'llanma", "o'quv qo'llanma"],
  electronic: ["electronic", "электронный", "электронный материал", "elektron", "elektron material"],
};

/** Сначала точное совпадение (важна письменность: «ўзбекча» — кириллица), потом — после свёртки. */
function lookup<K extends string>(names: Record<K, string[]>, v: string): K | null {
  const raw = v.trim().toLowerCase();
  const k = fold(v);
  if (!k) return null;
  const entries = Object.entries(names) as [K, string[]][];
  for (const [key, list] of entries) if (list.some((n) => n.toLowerCase() === raw)) return key;
  for (const [key, list] of entries) if (list.some((n) => fold(n) === k)) return key;
  return null;
}

export function parseLang(v: string): BookLang | null {
  return lookup(LANG_NAMES, v);
}

export function parseType(v: string): BookType | null {
  return lookup(TYPE_NAMES, v);
}

/** «5-7», «5–7», «5, 6, 7», «10» → [5, 6, 7]. Пусто — для всех классов. */
export function parseGrades(v: string): number[] | null {
  const s = v.trim();
  if (!s) return [];
  const out = new Set<number>();
  for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b > 11 || a > b) return null;
    for (let g = a; g <= b; g++) out.add(g);
  }
  return [...out].sort((x, y) => x - y);
}

export interface ImportSubject {
  id: string;
  name: L;
}

export interface ImportChange {
  field: CsvField;
  from: string;
  to: string;
}

export interface ImportRow {
  line: number;
  status: "new" | "changed" | "same" | "error";
  title: string;
  /** Что будет записано (для new — новое издание, для changed — правка существующего). */
  draft?: Omit<Edition, "id" | "cover" | "added">;
  matchId?: string;
  changes: ImportChange[];
  copies: number;
  errors: L[];
}

export interface ImportPreview {
  rows: ImportRow[];
  counts: { new: number; changed: number; same: number; error: number };
  missing: CsvField[];
}

const normIsbn = (s: string) => s.replace(/[\s-]/g, "").toUpperCase();

/** Предпросмотр импорта: что добавится, что изменится, какие строки с ошибками. */
export function previewImport(text: string, existing: Edition[], subjects: ImportSubject[], year: number): ImportPreview {
  const table = parseCsv(text);
  const empty: ImportPreview = { rows: [], counts: { new: 0, changed: 0, same: 0, error: 0 }, missing: ["title"] };
  if (!table.length) return empty;
  const head = mapHeader(table[0]);
  if (head.title === undefined) return { ...empty, missing: ["title"] };
  const cell = (r: string[], f: CsvField) => (head[f] === undefined ? "" : (r[head[f]!] ?? "").trim());
  const subjByName = new Map<string, string>();
  for (const s of subjects) for (const n of [s.id, s.name.ru, s.name.uz]) subjByName.set(fold(n), s.id);

  const seen = new Map<string, number>();
  const rows: ImportRow[] = table.slice(1).map((r, i) => {
    const line = i + 2;
    const errors: L[] = [];
    const title = cell(r, "title");
    if (!title) errors.push({ ru: "Нет названия", uz: "Nomi yo'q" });
    const yearRaw = cell(r, "year");
    const y = yearRaw ? Number(yearRaw) : NaN;
    if (!yearRaw) errors.push({ ru: "Нет года издания", uz: "Nashr yili yo'q" });
    else if (!Number.isInteger(y) || y < 1800 || y > year + 1) errors.push({ ru: `Год «${yearRaw}» не похож на год издания`, uz: `«${yearRaw}» nashr yiliga o'xshamaydi` });
    const langRaw = cell(r, "lang");
    const lang = langRaw ? parseLang(langRaw) : null;
    if (langRaw && !lang) errors.push({ ru: `Неизвестный язык «${langRaw}» (uz, uz_cyrl, ru, en)`, uz: `Noma'lum til «${langRaw}» (uz, uz_cyrl, ru, en)` });
    const typeRaw = cell(r, "type");
    const type = typeRaw ? parseType(typeRaw) : null;
    if (typeRaw && !type) errors.push({ ru: `Неизвестный тип «${typeRaw}»`, uz: `Noma'lum tur «${typeRaw}»` });
    const isbn = cell(r, "isbn");
    if (isbn && !isValidIsbn(isbn)) errors.push({ ru: `ISBN ${isbn}: неверная контрольная цифра`, uz: `ISBN ${isbn}: nazorat raqami noto'g'ri` });
    const gradesRaw = cell(r, "grades");
    const grades = parseGrades(gradesRaw);
    if (grades === null) errors.push({ ru: `Классы «${gradesRaw}»: пишите 5-7 или 5, 6, 7`, uz: `Sinflar «${gradesRaw}»: 5-7 yoki 5, 6, 7 deb yozing` });
    const subjRaw = cell(r, "subjects");
    const subjectIds: string[] = [];
    for (const part of subjRaw.split(/[,;/]+/).map((x) => x.trim()).filter(Boolean)) {
      const id = subjByName.get(fold(part));
      if (id) subjectIds.push(id);
      else errors.push({ ru: `Предмет «${part}» не найден`, uz: `«${part}» fani topilmadi` });
    }
    const copiesRaw = cell(r, "copies");
    const copies = copiesRaw ? Number(copiesRaw) : 0;
    if (copiesRaw && (!Number.isInteger(copies) || copies < 0 || copies > 500)) errors.push({ ru: `Экземпляров «${copiesRaw}» — нужно целое число от 0 до 500`, uz: `Nusxalar «${copiesRaw}» — 0 dan 500 gacha butun son kerak` });

    const key = isbn ? `isbn:${normIsbn(isbn)}` : `t:${fold(title)}:${yearRaw}`;
    if (title && seen.has(key)) errors.push({ ru: `Повтор строки ${seen.get(key)}`, uz: `${seen.get(key)}-qator takrorlangan` });
    else if (title) seen.set(key, line);

    if (errors.length) return { line, status: "error", title: title || "—", changes: [], copies: 0, errors };

    const match =
      (isbn && existing.find((e) => normIsbn(e.isbn) === normIsbn(isbn))) || existing.find((e) => fold(e.title) === fold(title) && e.year === y) || undefined;
    const authors = cell(r, "authors").split(/[,;]+/).map((a) => a.trim()).filter(Boolean);
    const draft: Omit<Edition, "id" | "cover" | "added"> = {
      title,
      authors: authors.length ? authors : match?.authors ?? [],
      year: y,
      publisher: cell(r, "publisher") || match?.publisher || "",
      isbn: isbn || match?.isbn || "",
      lang: lang ?? match?.lang ?? "uz",
      type: type ?? match?.type ?? "fiction",
      subjectIds: subjRaw ? subjectIds : match?.subjectIds ?? [],
      grades: gradesRaw ? grades! : match?.grades ?? [],
      topics: match?.topics ?? [],
      about: match?.about ?? { ru: "", uz: "" },
      shelf: cell(r, "shelf") || match?.shelf || "",
    };
    if (!match) return { line, status: "new", title, draft, changes: [], copies, errors: [] };

    const changes: ImportChange[] = [];
    const cmp = (field: CsvField, from: string, to: string) => {
      if (from !== to) changes.push({ field, from, to });
    };
    cmp("title", match.title, draft.title);
    if (authors.length) cmp("authors", match.authors.join(", "), draft.authors.join(", "));
    cmp("publisher", match.publisher, draft.publisher);
    cmp("isbn", match.isbn, draft.isbn);
    if (lang) cmp("lang", match.lang, draft.lang);
    if (type) cmp("type", match.type, draft.type);
    if (subjRaw) cmp("subjects", match.subjectIds.join(", "), draft.subjectIds.join(", "));
    if (gradesRaw) cmp("grades", match.grades.join(", "), draft.grades.join(", "));
    if (cell(r, "shelf")) cmp("shelf", match.shelf, draft.shelf);
    if (copies > 0) changes.push({ field: "copies", from: "", to: `+${copies}` });
    return { line, status: changes.length ? "changed" : "same", title, draft, matchId: match.id, changes, copies, errors: [] };
  });

  const counts = { new: 0, changed: 0, same: 0, error: 0 };
  for (const r of rows) counts[r.status]++;
  const missing = (["year", "authors", "lang", "type"] as CsvField[]).filter((f) => head[f] === undefined);
  return { rows, counts, missing };
}

/** Строка CSV с экранированием. */
export function toCsvRow(cells: (string | number)[], delim = ";"): string {
  return cells
    .map((c) => {
      const s = String(c);
      return /[";\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    })
    .join(delim);
}
