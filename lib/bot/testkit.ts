import { memoryKv, type Kv } from "@/lib/server/kv";
import type { BotApi, TgResult, TgUpdate } from "./types";

// Поддельный Bot API для тестов: записывает вызовы и отвечает правдоподобно.

export interface Call {
  method: string;
  params: Record<string, unknown>;
}

export interface FakeOptions {
  /** Ответ getChatMenuButton по chat_id (для восстановления привязки). */
  menuButtons?: Record<number, unknown>;
  /** Код ошибки sendMessage для чата (403 — бот заблокирован, 429 — слишком часто). */
  failSend?: Record<number, number>;
}

export function fakeApi(opts: FakeOptions = {}) {
  const calls: Call[] = [];
  let mid = 1000;
  const api: BotApi = {
    async call<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<TgResult<T>> {
      calls.push({ method, params });
      if (method === "getChatMenuButton") return { ok: true, result: (opts.menuButtons?.[params.chat_id as number] ?? { type: "default" }) as T };
      if (method === "sendMessage") {
        const code = opts.failSend?.[params.chat_id as number];
        if (code === 403) return { ok: false, error_code: 403, description: "Forbidden: bot was blocked by the user" };
        if (code === 429) return { ok: false, error_code: 429, description: "Too Many Requests", parameters: { retry_after: 1 } };
        return { ok: true, result: { message_id: ++mid } as T };
      }
      return { ok: true, result: true as T };
    },
  };
  return { api, calls };
}

export interface Shown {
  method: string;
  chatId: number;
  text: string;
  buttons: { text: string; data?: string; url?: string }[];
}

/** Сообщения, отправленные или отредактированные ботом. */
export function shown(calls: Call[]): Shown[] {
  return calls
    .filter((c) => c.method === "sendMessage" || c.method === "editMessageText")
    .map((c) => {
      const kb = (c.params.reply_markup as { inline_keyboard?: { text: string; callback_data?: string; web_app?: { url: string } }[][] } | undefined)?.inline_keyboard ?? [];
      return {
        method: c.method,
        chatId: c.params.chat_id as number,
        text: c.params.text as string,
        buttons: kb.flat().map((b) => ({ text: b.text, data: b.callback_data, url: b.web_app?.url })),
      };
    });
}

let uid = 1;

export const tgUser = (id: number, lang = "ru") => ({ id, first_name: `User${id}`, language_code: lang });

export function msg(text: string, chatId = 501, lang = "ru"): TgUpdate {
  const n = uid++;
  return { update_id: n, message: { message_id: n, date: 0, chat: { id: chatId, type: "private" }, from: tgUser(chatId, lang), text } };
}

export function press(data: string, chatId = 501, lang = "ru"): TgUpdate {
  const n = uid++;
  return { update_id: n, callback_query: { id: `cq${n}`, from: tgUser(chatId, lang), data, message: { message_id: 77, date: 0, chat: { id: chatId, type: "private" } } } };
}

/** Момент времени по Ташкенту (UTC+5): «2026-12-09», «10:00». */
export function tashkent(date: string, hm = "12:00"): number {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh - 5, mm);
}

export function newKv(): Kv {
  return memoryKv();
}
