// Карточки: колоды, прогресс по карточкам, настройки и журнал занятий.
// В демо всё хранится в браузере (ключи flash.*), готовые колоды строит сервер из тем уроков.

export interface FlashCard {
  id: string;
  front: string;
  back: string;
}

export type DeckSource = "ready" | "own" | "copied" | "notebook" | "merged" | "import";

export interface Deck {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  source: DeckSource;
  cards: FlashCard[];
  createdAt: string; // YYYY-MM-DD
}

/** Состояние карточки в интервальном повторении (вариант SM-2, как в Anki). */
export type CardPhase = "new" | "learning" | "review" | "relearning";

export interface CardState {
  phase: CardPhase;
  /** Когда показать снова, мс от эпохи. */
  due: number;
  /** Интервал в днях (для карточек на повторении). */
  ivl: number;
  /** Коэффициент лёгкости, 1,3…∞, старт 2,5. */
  ease: number;
  reps: number;
  lapses: number;
  /** Номер шага изучения (для learning/relearning). */
  step: number;
  /** Когда отвечали последний раз, мс. */
  last?: number;
}

export type Rating = 1 | 2 | 3 | 4; // Снова, Трудно, Хорошо, Легко

export interface FlashSettings {
  newPerDay: number;
  reviewsPerDay: number;
  shuffle: boolean;
}

export const DEFAULT_SETTINGS: FlashSettings = { newPerDay: 20, reviewsPerDay: 200, shuffle: false };

/** Занятия за день: ответов всего, новых карточек, секунд; по колодам — для дневных лимитов. */
export interface DayLog {
  reviews: number;
  newCards: number;
  ms: number;
  decks: Record<string, { n: number; r: number }>;
}

export type StudyLog = Record<string, DayLog>; // ключ — YYYY-MM-DD по Ташкенту

/** Ключи демо-хранилища раздела. */
export const FLASH_KEYS = {
  decks: "flash.decks", // Deck[] — свои колоды
  hidden: "flash.hidden", // Record<deckId, true> — скрытые готовые колоды
  progress: "flash.progress", // Record<cardId, CardState>
  settings: "flash.settings", // FlashSettings
  log: "flash.log", // StudyLog
} as const;

/** То, что сервер передаёт всем страницам карточек: готовые колоды и демо-история. */
export interface FlashSeed {
  ready: Deck[];
  progress: Record<string, CardState>;
  log: StudyLog;
  /** Момент отрисовки на сервере — до гидрации считаем от него, потом от часов браузера. */
  now: number;
  today: string;
}
