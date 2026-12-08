import type { CardOut, OutlineOut, Point, QuizQuestion, TermOut } from "./rules";

// Конспекты (упрощённый NotebookLM): тетради, источники, чат по источникам, «Студия».

export type SourceKind = "lesson" | "homework" | "control" | "text" | "link";

export interface NbSource {
  id: string;
  kind: SourceKind;
  title: string;
  text: string;
  url?: string;
  date?: string;
}

export interface Notebook {
  id: string;
  title: string;
  subjectId?: string;
  /** Тетрадь предмета: источники собирает школа из уроков. */
  auto: boolean;
  sources: NbSource[];
  createdAt?: string;
}

export type StudioKind = "summary" | "quiz" | "cards" | "outline" | "glossary";
export type NbAction = "chat" | StudioKind;

export type StudioResult =
  | { kind: "summary"; points: Point[] }
  | { kind: "quiz"; questions: QuizQuestion[] }
  | { kind: "cards"; cards: CardOut[] }
  | { kind: "outline"; outline: OutlineOut }
  | { kind: "glossary"; terms: TermOut[] };

export interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  /** Номера источников, на которые ссылается ответ — по списку источников на момент ответа. */
  sources?: { n: number; id: string; title: string }[];
  mode?: "ai" | "rules";
}

export interface StudioItem {
  id: string;
  at: string; // ISO
  mode: "ai" | "rules";
  result: StudioResult;
  /** Источники, по которым сделано (для ссылок [n]). */
  sources: { n: number; id: string; title: string }[];
}

/** Ключи демо-хранилища раздела. */
export const NB_KEYS = {
  notebooks: "nb.notebooks", // Notebook[] — свои тетради
  sources: "nb.sources", // Record<notebookId, NbSource[]> — добавленные источники
  off: "nb.off", // Record<sourceId, true> — выключенные источники
  chat: "nb.chat", // Record<notebookId, ChatMsg[]>
  studio: "nb.studio", // Record<notebookId, StudioItem[]>
} as const;

/** Лимиты запроса к /api/notebooks. */
export const NB_LIMITS = { sources: 20, sourceChars: 12_000, totalChars: 60_000, question: 1_000, history: 8 } as const;
