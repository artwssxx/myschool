import type { Lang } from "@/lib/i18n";

// Типы Telegram Bot API (только то, что использует бот) и внутренние типы бота.

export interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface TgChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
  first_name?: string;
  username?: string;
}

export interface TgMessage {
  message_id: number;
  date: number;
  chat: TgChat;
  from?: TgUser;
  text?: string;
}

export interface TgCallbackQuery {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
}

export interface TgChatMemberUpdated {
  chat: TgChat;
  from: TgUser;
  date: number;
  new_chat_member: { status: string; user?: TgUser };
}

export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
  my_chat_member?: TgChatMemberUpdated;
}

export type TgResult<T = unknown> =
  | { ok: true; result: T }
  | { ok: false; error_code: number; description: string; parameters?: { retry_after?: number } };

/** Вызов метода Bot API. Реализация — lib/server/telegram.ts; в тестах — поддельная. */
export interface BotApi {
  call<T = unknown>(method: string, params?: Record<string, unknown>): Promise<TgResult<T>>;
}

/** Кнопка экрана: callback, мини-приложение или ссылка. */
export type Btn = { text: string; cb: string } | { text: string; app: string } | { text: string; url: string };

/** Экран бота: текст (HTML) и клавиатура. */
export interface Screen {
  text: string;
  kb: Btn[][];
}

/** Роли, под которыми можно привязать чат (персоны демо). */
export type BotRole = "student" | "parent" | "teacher" | "admin" | "librarian";
export const BOT_ROLES: BotRole[] = ["student", "parent", "teacher", "admin", "librarian"];

export function isBotRole(v: unknown): v is BotRole {
  return typeof v === "string" && (BOT_ROLES as string[]).includes(v);
}

/** Пути кабинетов ролей (как ROLE_ROOT в components/app/nav.ts). */
export const ROLE_PATH: Record<BotRole, string> = {
  student: "/app",
  parent: "/parent",
  teacher: "/staff",
  admin: "/admin",
  librarian: "/library",
};

/** Настройки уведомлений чата. */
export interface Prefs {
  /** Новые оценки (сводка за день). */
  marks: boolean;
  /** Присылать только оценки ниже этого значения (0 — все). */
  below: 0 | 3 | 4 | 5;
  /** Вечерняя сводка на завтра. */
  digest: boolean;
  /** Напоминание о контрольных за 1–3 дня. */
  controls: boolean;
  /** Родителю: пропуски ребёнка сразу после отметки учителя. */
  absence: boolean;
  /** Учителю: напоминание отметить посещаемость. */
  attendance: boolean;
}

export const DEFAULT_PREFS: Prefs = { marks: true, below: 0, digest: true, controls: true, absence: true, attendance: true };

/** Недовведённый ввод (шаг мастера). Сбрасывается любой командой и кнопкой меню, живёт час. */
export type ChatState =
  | { k: "fb"; kind: "idea" | "problem" | "other" }
  | { k: "ex"; type?: ExcuseKind; date?: string; details?: string; step: "type" | "date" | "text" | "confirm" }
  | { k: "att"; date: string; period: number; absent: string[] }
  | { k: "hw"; date: string; period: number };

export type ExcuseKind = "illness" | "family" | "olympiad" | "sport" | "other";

export interface AiTurn {
  role: "user" | "assistant";
  content: string;
}

/** Запись чата в хранилище (ключ tg:chat:<id>). */
export interface ChatRec {
  chatId: number;
  name: string;
  username?: string;
  /** Язык, выбранный в боте. */
  lang?: Lang;
  /** language_code из Telegram. */
  tgLang?: string;
  link?: { slug: string; role: BotRole; at: string };
  /** Гость выбрал школу, но не роль: показываем информацию о школе. */
  guest?: string;
  prefs: Prefs;
  blocked?: boolean;
  state?: ChatState & { exp: number };
  /** Ученик: id сделанных заданий (демо). */
  hwDone?: string[];
  /** Последнее отмеченное — для «Вернуть». */
  undo?: { kind: "hw" | "wo"; id: string };
  ai?: { day: string; count: number; history: AiTurn[] };
  fb?: { day: string; count: number };
  createdAt: string;
  updatedAt: string;
}
