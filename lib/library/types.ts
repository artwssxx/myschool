import type { L } from "@/lib/i18n";

// Модель библиотеки школы: бумажный фонд (издания и экземпляры с инвентарными номерами),
// выдачи и брони, электронные материалы с текстом для читалки, списки чтения, предложения.
// Сейчас всё наполняет демо-генератор (lib/library/catalog.ts); правки — в демо-хранилище (ключи lib.*).

export type ISODate = string; // YYYY-MM-DD

/** Язык издания. Узбекский — отдельно латиница и кириллица. */
export type BookLang = "uz" | "uz_cyrl" | "ru" | "en";

/** Тип издания. */
export type BookType = "textbook" | "fiction" | "reference" | "manual" | "electronic";

/** Издание (карточка каталога). Экземпляры — отдельно (Copy). */
export interface Edition {
  id: string;
  title: string;
  authors: string[];
  year: number;
  publisher: string;
  /** ISBN. В демо — вымышленный (isbnDemo). */
  isbn: string;
  isbnDemo?: boolean;
  lang: BookLang;
  type: BookType;
  subjectIds: string[];
  /** Для каких классов (номера). Пусто — для всех. */
  grades: number[];
  /** Ключевые слова для поиска (на языке книги и интерфейса). */
  topics: string[];
  about: L;
  pages?: number;
  /** Полка: «B-12». */
  shelf: string;
  /** Цвет обложки-заглушки (hex). */
  cover: string;
  /** Когда поступило в фонд. */
  added: ISODate;
  /** Электронная версия: id текста для читалки. */
  textId?: string;
  /** Загруженный файл (материал учителя) без текста для читалки. */
  fileName?: string;
  /** Только в читальном зале — домой не выдаётся. */
  readingRoom?: boolean;
  /** Подборки, в которые входит. */
  collections?: string[];
  /** Начальные экземпляры: инвентарные номера from…from+n−1 (только демо-данные). */
  inv?: { from: number; n: number; acquired: number; lost?: number[]; off?: number[] };
  /** Снято с выдачи и из каталога ученика. */
  hidden?: boolean;
}

export type CopyStatus = "ok" | "lost" | "writtenOff";

/** Экземпляр: инвентарный номер — id. */
export interface Copy {
  id: string;
  editionId: string;
  status: CopyStatus;
  /** Год поступления. */
  acquired: number;
  note?: string;
  changed?: ISODate;
}

/** Выдача экземпляра читателю. */
export interface Loan {
  id: string;
  copyId: string;
  editionId: string;
  readerId: string;
  issued: ISODate;
  due: ISODate;
  returned?: ISODate;
  renewals: number;
  /** Книгу потеряли (выдача закрыта, экземпляр — утерян). */
  lost?: ISODate;
  /** Когда напомнили и как. */
  reminded?: ISODate;
  remindedVia?: "telegram" | "curator";
  /** Выдано по брони. */
  holdId?: string;
}

/** Бронь: ready — экземпляр отложен до readyUntil; waiting — в очереди. */
export type HoldStatus = "waiting" | "ready" | "fulfilled" | "cancelled" | "expired";

export interface Hold {
  id: string;
  editionId: string;
  readerId: string;
  created: ISODate;
  /** Порядок в очереди при одинаковой дате (меньше — раньше). */
  seq: number;
  status: HoldStatus;
  readyUntil?: ISODate;
  closed?: ISODate;
}

/** Читатель: ученик школы (или сотрудник). */
export interface Reader {
  id: string;
  name: string;
  classId: string;
  className: L;
  grade: number;
  /** Код читательского билета. */
  card: string;
  /** Привязан ли Telegram (демо-признак). */
  telegram: boolean;
}

export type Importance = "required" | "extra";

export interface ReadingItem {
  editionId: string;
  importance: Importance;
  due?: ISODate;
  note?: string;
}

/** Список чтения от учителя или библиотекаря для классов. */
export interface ReadingList {
  id: string;
  title: L;
  authorId: string;
  authorName: string;
  subjectId?: string;
  classIds: string[];
  quarter: number;
  created: ISODate;
  note?: string;
  items: ReadingItem[];
}

/** Предложение книги учеником или загрузка материала учителем — ждёт решения библиотекаря. */
export interface Suggestion {
  id: string;
  kind: "suggest" | "upload";
  fromId: string;
  fromName: string;
  fromRole: "student" | "teacher";
  classId?: string;
  title: string;
  author?: string;
  note: string;
  link?: string;
  fileName?: string;
  subjectId?: string;
  lang?: BookLang;
  created: ISODate;
  status: "pending" | "approved" | "rejected";
  comment?: string;
  decided?: ISODate;
  /** Издание, созданное при одобрении материала. */
  editionId?: string;
}

/** Подборка (полка на главной). */
export interface Collection {
  id: string;
  title: L;
  about: L;
}

// ── Чтение электронных материалов (демо-ученик) ─────────────────────────────

export type ShelfState = "want" | "reading" | "done";
export type ShelfMap = Record<string, { state: ShelfState; at: ISODate }>;

export interface Progress {
  /** Id абзаца, с которого продолжить. */
  pos: string;
  /** Прочитано, 0–100. */
  pct: number;
  /** Время чтения, секунды. */
  seconds: number;
  started: ISODate;
  last: ISODate;
}
export type ProgressMap = Record<string, Progress>;

export type HighlightColor = "yellow" | "green" | "blue" | "pink";

export interface Highlight {
  id: string;
  editionId: string;
  /** Id абзаца и смещения в его тексте. */
  pid: string;
  start: number;
  end: number;
  text: string;
  color: HighlightColor;
  note?: string;
  created: ISODate;
}

export interface Bookmark {
  id: string;
  editionId: string;
  pid: string;
  label: string;
  created: ISODate;
}

/** Электронный текст: главы из блоков. Id блока — «c2-5». */
export interface EText {
  id: string;
  chapters: { id: string; title: string; blocks: TextBlock[] }[];
}
export interface TextBlock {
  id: string;
  kind: "p" | "h" | "li" | "quote" | "code";
  text: string;
}

/** Поиск без результата (для статистики библиотекаря). */
export interface SearchMiss {
  q: string;
  n: number;
  last: ISODate;
}

/** Свёрнутая статистика за прошлые месяцы (демо). */
export interface StatsSeed {
  months: { month: string; issued: number }[];
  top: { editionId: string; n: number }[];
  byClass: { classId: string; readers: number; students: number; loans: number }[];
  eOpens: { editionId: string; readers: number; minutes: number }[];
}
