import type { L } from "@/lib/i18n";

// CSV: разбор (запятая, точка с запятой или табуляция; кавычки по RFC 4180), выгрузка и
// предпросмотр импорта учеников «новые / изменились / ошибки». Чистые функции — и для браузера.

export function detectDelimiter(line: string): "," | ";" | "\t" {
  const counts = { ",": 0, ";": 0, "\t": 0 } as Record<"," | ";" | "\t", number>;
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (!q && ch in counts) counts[ch as "," | ";" | "\t"]++;
  }
  const best = (Object.entries(counts) as ["," | ";" | "\t", number][]).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : ",";
}

/** Разбор CSV в строки ячеек. Пустые строки пропускаются; BOM снимается. */
export function parseCsv(text: string, delimiter?: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const d = delimiter ?? detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === "") {
      q = true;
      cell = "";
    } else if (ch === d) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

/** Выгрузка в CSV (точка с запятой — так файл сразу открывается в Excel с русской локалью). */
export function toCsv(rows: (string | number | null | undefined)[][], delimiter = ";"): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /["\n\r;,\t]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(delimiter)).join("\r\n");
}

// ——— Импорт учеников ———

export type ImportField = "id" | "lastName" | "firstName" | "class" | "parentPhone" | "birthDate";

/** Заголовки столбцов, которые понимает импорт (без учёта регистра). */
export const IMPORT_HEADERS: Record<ImportField, string[]> = {
  id: ["id", "номер", "raqam", "emis", "emis id"],
  lastName: ["фамилия", "familiya", "last name", "last_name", "lastname", "surname"],
  firstName: ["имя", "ism", "first name", "first_name", "firstname", "name"],
  class: ["класс", "sinf", "class", "group", "группа"],
  parentPhone: ["телефон родителя", "ota-ona telefoni", "parent phone", "parent_phone", "телефон", "telefon", "phone"],
  birthDate: ["дата рождения", "tug'ilgan sana", "birth date", "birth_date", "birthdate"],
};

export const IMPORT_REQUIRED: ImportField[] = ["lastName", "firstName", "class"];

export interface ExistingStudent {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  parentPhone?: string;
}

export interface ImportClass {
  id: string;
  name: L;
}

export interface ImportRow {
  line: number;
  id?: string;
  lastName: string;
  firstName: string;
  classId: string;
  parentPhone?: string;
  birthDate?: string;
}

export interface ImportChange {
  field: "classId" | "parentPhone";
  from: string;
  to: string;
}

export interface ImportIssue {
  line: number;
  message: L;
  raw: string[];
}

export interface ImportPreview {
  /** Какие столбцы нашлись. */
  columns: Partial<Record<ImportField, number>>;
  added: ImportRow[];
  changed: { row: ImportRow; existing: ExistingStudent; changes: ImportChange[] }[];
  unchanged: number;
  errors: ImportIssue[];
}

const keyName = (first: string, last: string) => `${last} ${first}`.toLowerCase().replace(/ё/g, "е").replace(/[ʻʼ‘’`]/g, "'").replace(/\s+/g, " ").trim();

/** «10-А», «10а», «10 A», «10-A» → «10A» (кириллица в латиницу для сравнения). */
export function normClass(s: string): string {
  const map: Record<string, string> = { А: "A", Б: "B", В: "V", Г: "G", Д: "D", Е: "E" };
  return s
    .toUpperCase()
    .replace(/[\s\-–—.]/g, "")
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("");
}

/** Телефон в виде +998 XX XXX XX XX; null — не похоже на узбекский номер. */
export function normPhone(s: string): string | null {
  const d = s.replace(/\D/g, "");
  const n = d.length === 9 ? `998${d}` : d;
  if (n.length !== 12 || !n.startsWith("998")) return null;
  return `+998 ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8, 10)} ${n.slice(10, 12)}`;
}

/** Дата YYYY-MM-DD или ДД.ММ.ГГГГ → YYYY-MM-DD; null — неверная. */
export function normDate(s: string): string | null {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  let iso = m ? `${m[1]}-${m[2]}-${m[3]}` : null;
  if (!iso) {
    m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s);
    if (m) iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  if (!iso) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== iso) return null;
  return iso;
}

export function findColumns(header: string[]): Partial<Record<ImportField, number>> {
  const out: Partial<Record<ImportField, number>> = {};
  const h = header.map((x) => x.toLowerCase().replace(/[ʻʼ‘’`]/g, "'").replace(/\s+/g, " ").trim());
  for (const f of Object.keys(IMPORT_HEADERS) as ImportField[]) {
    const i = h.findIndex((x) => IMPORT_HEADERS[f].includes(x));
    if (i >= 0) out[f] = i;
  }
  return out;
}

const NAME_RE = /^[\p{L}][\p{L}ʻʼ'’`\- ]{0,40}$/u;

/**
 * Предпросмотр импорта: ученик ищется по id (если есть столбец), иначе по фамилии и имени.
 * Новые — добавятся; изменились — другой класс или телефон; ошибки — строки, которые не взять.
 */
export function previewImport(text: string, existing: ExistingStudent[], classes: ImportClass[]): ImportPreview {
  const rows = parseCsv(text);
  const preview: ImportPreview = { columns: {}, added: [], changed: [], unchanged: 0, errors: [] };
  if (!rows.length) return preview;
  const cols = findColumns(rows[0]);
  preview.columns = cols;
  const missing = IMPORT_REQUIRED.filter((f) => cols[f] === undefined);
  if (missing.length) {
    preview.errors.push({
      line: 1,
      raw: rows[0],
      message: { ru: "Нет обязательных столбцов: фамилия, имя, класс. Проверьте первую строку файла.", uz: "Majburiy ustunlar yo'q: familiya, ism, sinf. Faylning birinchi qatorini tekshiring." },
    });
    return preview;
  }
  const classOf = new Map<string, string>();
  for (const c of classes) {
    classOf.set(normClass(c.name.ru), c.id);
    classOf.set(normClass(c.name.uz), c.id);
    classOf.set(normClass(c.id), c.id);
  }
  const byId = new Map(existing.map((s) => [s.id, s]));
  const byName = new Map<string, ExistingStudent[]>();
  for (const s of existing) {
    const k = keyName(s.firstName, s.lastName);
    byName.set(k, [...(byName.get(k) ?? []), s]);
  }
  const seenInFile = new Set<string>();
  const get = (r: string[], f: ImportField) => (cols[f] !== undefined ? (r[cols[f]!] ?? "").trim() : "");

  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const err = (message: L) => preview.errors.push({ line, raw: r, message });
    const lastName = get(r, "lastName");
    const firstName = get(r, "firstName");
    const classRaw = get(r, "class");
    if (!lastName || !firstName) return err({ ru: "Нет фамилии или имени", uz: "Familiya yoki ism yo'q" });
    if (!NAME_RE.test(lastName) || !NAME_RE.test(firstName)) return err({ ru: "Фамилия и имя — только буквы", uz: "Familiya va ism — faqat harflar" });
    const classId = classOf.get(normClass(classRaw));
    if (!classId) return err({ ru: `Нет такого класса: «${classRaw || "—"}»`, uz: `Bunday sinf yo'q: «${classRaw || "—"}»` });
    const phoneRaw = get(r, "parentPhone");
    const parentPhone = phoneRaw ? normPhone(phoneRaw) : undefined;
    if (phoneRaw && !parentPhone) return err({ ru: `Телефон не похож на номер Узбекистана: «${phoneRaw}»`, uz: `Telefon O'zbekiston raqamiga o'xshamaydi: «${phoneRaw}»` });
    const dateRaw = get(r, "birthDate");
    const birthDate = dateRaw ? normDate(dateRaw) : undefined;
    if (dateRaw && !birthDate) return err({ ru: `Неверная дата рождения: «${dateRaw}»`, uz: `Tug'ilgan sana noto'g'ri: «${dateRaw}»` });
    const id = get(r, "id") || undefined;
    const fileKey = id ? `id:${id}` : `n:${keyName(firstName, lastName)}`;
    if (seenInFile.has(fileKey)) return err({ ru: "Этот ученик уже есть выше в файле", uz: "Bu o'quvchi faylda yuqorida bor" });
    seenInFile.add(fileKey);

    const row: ImportRow = { line, id, lastName, firstName, classId, parentPhone: parentPhone ?? undefined, birthDate: birthDate ?? undefined };
    let found = id ? byId.get(id) : undefined;
    if (!found) {
      const same = byName.get(keyName(firstName, lastName)) ?? [];
      if (same.length > 1) {
        const inClass = same.find((s) => s.classId === classId);
        if (!inClass) return err({ ru: "В школе несколько учеников с таким именем — добавьте столбец id", uz: "Maktabda shu ismli bir nechta o'quvchi bor — id ustunini qo'shing" });
        found = inClass;
      } else found = same[0];
    }
    if (!found) {
      preview.added.push(row);
      return;
    }
    const changes: ImportChange[] = [];
    if (found.classId !== classId) changes.push({ field: "classId", from: found.classId, to: classId });
    if (parentPhone && found.parentPhone && normPhone(found.parentPhone) !== parentPhone) changes.push({ field: "parentPhone", from: found.parentPhone, to: parentPhone });
    if (changes.length) preview.changed.push({ row, existing: found, changes });
    else preview.unchanged++;
  });
  return preview;
}

/** Пример файла для скачивания. */
export function sampleCsv(classNames: string[], existing: { lastName: string; firstName: string; moveTo: string }[]): string {
  const [c1 = "5-A", c2 = c1] = classNames;
  const rows: string[][] = [["Фамилия", "Имя", "Класс", "Телефон родителя", "Дата рождения"]];
  rows.push(["Abdullayeva", "Madina", c1, "+998 90 123 45 67", "2015-03-14"]);
  rows.push(["Nazarov", "Bobur", c2, "+998 93 555 12 34", "14.09.2014"]);
  // Уже учится в школе — переводится в другой класс («изменились»).
  if (existing[0]) rows.push([existing[0].lastName, existing[0].firstName, existing[0].moveTo, "", ""]);
  // Строка с ошибкой — чтобы было видно, как импорт их показывает.
  rows.push(["Karimov", "", c1, "", ""]);
  return toCsv(rows, ";");
}
