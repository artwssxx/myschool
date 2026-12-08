import type { L } from "@/lib/i18n";

// Модель курсов (LMS): курс → модули → уроки → блоки (шаги урока, как в Stepik).
// Полная модель (с правильными ответами) живёт только на сервере; в браузер уходят
// «публичные» версии (Public*), без ответов: проверка — POST /api/lms/check.

export type ISODate = string;
export type Level = "beginner" | "intermediate" | "advanced";

// ── Вопросы теста ─────────────────────────────────────────────────────────────────────────

/** Когда показывать правильные ответы и разбор: никогда, сразу, после прохождения, после последней попытки (или прохождения). */
export type ShowAnswers = "never" | "always" | "passed" | "end";

export interface QuizSettings {
  /** Сколько попыток; 0 — без ограничений. */
  attempts: number;
  /** Проходной процент, 0–100. */
  passPct: number;
  /** Перемешивать варианты ответов (у каждого ученика свой порядок). */
  shuffle: boolean;
  showAnswers: ShowAnswers;
}

export interface Option {
  id: string;
  text: L;
}

interface QBase {
  id: string;
  prompt: L;
  points: number;
  /** Разбор: показывается вместе с правильным ответом. */
  explain?: L;
}

export interface SingleQ extends QBase {
  type: "single";
  options: Option[];
  answer: string;
}
export interface MultipleQ extends QBase {
  type: "multiple";
  options: Option[];
  answer: string[];
}
/** Ввод текста: совпадение с одним из accept (после нормализации) или с шаблоном (регулярное выражение целиком). */
export interface TextQ extends QBase {
  type: "text";
  accept: string[];
  pattern?: string;
}
/** Число с допуском: |ответ − answer| ≤ tolerance. */
export interface NumberQ extends QBase {
  type: "number";
  answer: number;
  tolerance: number;
  unit?: L;
}
/** Упорядочить: items — в правильном порядке. */
export interface OrderQ extends QBase {
  type: "order";
  items: Option[];
}
/** Сопоставить: левое ↔ правое. */
export interface MatchQ extends QBase {
  type: "match";
  pairs: { id: string; left: L; right: L }[];
}
export interface Blank {
  id: string;
  accept: string[];
  pattern?: string;
}
/** Пропуски в тексте: в text метки [[1]], [[2]]… по порядку blanks. */
export interface BlanksQ extends QBase {
  type: "blanks";
  text: L;
  blanks: Blank[];
}

export type Question = SingleQ | MultipleQ | TextQ | NumberQ | OrderQ | MatchQ | BlanksQ;
export type QuestionType = Question["type"];

// ── Блоки урока ───────────────────────────────────────────────────────────────────────────

export interface TextBlock {
  kind: "text";
  id: string;
  title?: L;
  /** Простой markdown: заголовки, списки, **жирный**, `код`, блоки кода, $формулы$, таблицы. */
  body: L;
}
export interface VideoBlock {
  kind: "video";
  id: string;
  title: L;
  /** Ссылка YouTube — показывается через youtube-nocookie. */
  url: string;
  minutes?: number;
  note?: L;
}
export interface QuizBlock {
  kind: "quiz";
  id: string;
  title: L;
  settings: QuizSettings;
  questions: Question[];
}
/** Открытый ответ: ученик пишет, учитель оценивает (баллы + комментарий). */
export interface OpenBlock {
  kind: "open";
  id: string;
  title: L;
  prompt: L;
  criteria: L[];
  maxScore: number;
  /** Демо: примеры ответов одноклассников для очереди проверки учителя. */
  samples?: string[];
}
export interface Flashcard {
  id: string;
  front: L;
  back: L;
}
export interface CardsBlock {
  kind: "cards";
  id: string;
  title: L;
  cards: Flashcard[];
}
export interface CodeTest {
  args: unknown[];
  expected: unknown;
  /** Скрытый тест: приходит в браузер только при отправке на проверку. */
  hidden?: boolean;
}
/** Задача на JavaScript: ученик пишет функцию fn, тесты запускаются в Web Worker с таймаутом. */
export interface CodeBlock {
  kind: "code";
  id: string;
  title: L;
  prompt: L;
  starter: string;
  fn: string;
  tests: CodeTest[];
  points: number;
  timeoutMs?: number;
}

export type Block = TextBlock | VideoBlock | QuizBlock | OpenBlock | CardsBlock | CodeBlock;
export type BlockKind = Block["kind"];

export interface Lesson {
  id: string;
  title: L;
  minutes: number;
  blocks: Block[];
}
export interface Module {
  id: string;
  title: L;
  lessons: Lesson[];
}

/** Кто автор курса: учитель предмета (в классе демо-ученика), автор курсов школы или классный руководитель. */
export type AuthorRule = { subject: string[] } | { role: "course_author" } | { curator: true };

export interface Course {
  id: string;
  /** Короткий код для сертификата: PY, ALG… */
  code: string;
  /** Для какой школы набор: средняя (школа, лицей) или начальная. */
  audienceKind: "secondary" | "primary";
  /** school — виден всем ученикам школы; invite — только по коду приглашения. */
  visibility: "school" | "invite";
  inviteCode: string;
  title: L;
  summary: L;
  /** Предметы школы для цвета и иконки (первый найденный). */
  subjectIds: string[];
  /** Своя подпись темы вместо названия предмета (например, «Финансы»). */
  topic?: L;
  /** Своя иконка обложки (ключ I.*). */
  icon?: string;
  level: Level;
  grades: number[];
  audience: L;
  requirements: L[];
  outcomes: L[];
  hoursPerWeek: number;
  weeks: number;
  authors: AuthorRule[];
  /** Проходной процент баллов для сертификата. */
  passPct: number;
  changelog: { version: number; daysAgo: number; note: L }[];
  modules: Module[];
}

// ── Публичные версии (уходят в браузер) ───────────────────────────────────────────────────

export type PublicQuestion =
  | { id: string; type: "single" | "multiple"; prompt: L; points: number; options: Option[] }
  | { id: string; type: "text"; prompt: L; points: number }
  | { id: string; type: "number"; prompt: L; points: number; unit?: L }
  | { id: string; type: "order"; prompt: L; points: number; items: Option[] }
  | { id: string; type: "match"; prompt: L; points: number; left: Option[]; right: Option[] }
  | { id: string; type: "blanks"; prompt: L; points: number; text: L; blanks: string[] };

export interface PublicQuiz {
  kind: "quiz";
  id: string;
  title: L;
  settings: QuizSettings;
  questions: PublicQuestion[];
  max: number;
}
export interface PublicCode {
  kind: "code";
  id: string;
  title: L;
  prompt: L;
  starter: string;
  fn: string;
  /** Только открытые тесты. */
  tests: CodeTest[];
  hiddenCount: number;
  points: number;
  timeoutMs: number;
}
export type PublicOpen = Omit<OpenBlock, "samples">;
export type PublicBlock = TextBlock | VideoBlock | PublicQuiz | PublicOpen | CardsBlock | PublicCode;

export interface PublicLesson {
  id: string;
  title: L;
  minutes: number;
  blocks: PublicBlock[];
}

/** Ответ ученика на вопрос: строка (один ответ, текст, число), список (несколько, порядок) или пары (сопоставление, пропуски). */
export type Answer = string | string[] | Record<string, string>;

export interface QResult {
  id: string;
  correct: boolean;
  score: number;
  max: number;
}

/** Правильный ответ в идентификаторах публичной версии вопроса. */
export type Reveal =
  | { type: "single"; answer: string }
  | { type: "multiple"; answer: string[] }
  | { type: "text"; answer: string }
  | { type: "number"; answer: number; tolerance: number }
  | { type: "order"; answer: string[] }
  | { type: "match"; answer: Record<string, string> }
  | { type: "blanks"; answer: Record<string, string> };

export interface QuizResult {
  score: number;
  max: number;
  pct: number;
  passed: boolean;
  results: QResult[];
  reveal?: Record<string, Reveal>;
  explain?: Record<string, L>;
}

// ── Программа курса (без содержимого) ─────────────────────────────────────────────────────

export interface OutlineStep {
  id: string;
  kind: BlockKind;
  /** Сколько баллов можно получить за шаг (0 — без баллов). */
  points: number;
}
export interface OutlineLesson {
  id: string;
  title: L;
  minutes: number;
  steps: OutlineStep[];
}
export interface OutlineModule {
  id: string;
  title: L;
  lessons: OutlineLesson[];
}
export type Outline = OutlineModule[];

// ── Прогресс и процессы (демо-хранилище, ключи lms.*) ──────────────────────────────────────

export interface StepState {
  done: boolean;
  at: ISODate;
  /** Лучший результат (тест, код). */
  score?: number;
  max?: number;
  passed?: boolean;
  attempts?: number;
  /** Последняя попытка теста — чтобы показать результат после перезагрузки. */
  last?: { answers: Record<string, Answer>; result: QuizResult };
  /** Открытый ответ. */
  text?: string;
  /** Код ученика. */
  code?: string;
  /** Карточки, отмеченные «знаю». */
  known?: string[];
}

export interface CourseState {
  steps: Record<string, StepState>;
  last?: { lesson: string; step: number };
  startedAt?: ISODate;
  completedAt?: ISODate;
}
export type ProgressMap = Record<string, CourseState>;

/** Курс, назначенный классу, со сроком по каждому уроку. */
export interface Assignment {
  id: string;
  courseId: string;
  classId: string;
  start: ISODate;
  due: Record<string, ISODate>;
  /** id учителя. */
  by: string;
  at: ISODate;
}

/** Оценка учителя за открытый ответ. Ключ — reviewKey(courseId, blockId, studentId). */
export interface Review {
  score: number;
  max: number;
  status: "accepted" | "revise";
  comment: string;
  at: ISODate;
  by: string;
}

/** «Обновление» курса для учеников: сообщение учителя или новая версия. */
export interface Broadcast {
  id: string;
  courseId: string;
  title: L;
  body: L;
  at: ISODate;
  by: string;
  version?: number;
}

/** Карточка курса для списков (без содержимого). */
export interface CourseCard {
  id: string;
  title: L;
  summary: L;
  level: Level;
  grades: number[];
  hoursPerWeek: number;
  weeks: number;
  visibility: "school" | "invite";
  /** Хеш кода приглашения: сам код в браузер не уходит. */
  inviteHash: string;
  subject: { name: L; color: string; icon: string } | null;
  authors: { id: string; name: string }[];
  lessons: number;
  steps: number;
  points: number;
  version: number;
  passPct: number;
}

/** Демо-данные курсов для клиентского провайдера (кабинеты ученика и учителя). */
export interface LmsSeed {
  cards: CourseCard[];
  /** Программы курсов (без содержимого) — для прогресса в списках. */
  outlines: Record<string, Outline>;
  assignments: Assignment[];
  broadcasts: Broadcast[];
  progress: ProgressMap;
  /** Класс и демо-ученик кабинета ученика; демо-учитель — классный руководитель этого класса. */
  classId: string;
  /** Номер класса демо-ученика — для «рекомендовано классу». */
  grade: number;
  studentId: string;
  teacherId: string;
  today: ISODate;
}
