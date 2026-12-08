import type { Kv } from "@/lib/server/kv";
import { getRec, putRec } from "./store";
import type { BotApi, ChatRec, Screen, TgResult } from "./types";
import { markup } from "./ui";

// Отправка сообщений вне ответа на действие пользователя: уведомления, вечерняя сводка, рассылки.
// 403 — пользователь заблокировал бота: помечаем чат и больше не пишем. 429 — ждём и пробуем ещё раз.

export async function sendScreen(api: BotApi, chatId: number, s: Screen): Promise<TgResult> {
  return api.call("sendMessage", {
    chat_id: chatId,
    text: s.text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(s.kb.length ? { reply_markup: markup(s.kb) } : {}),
  });
}

export interface DeliveryStats {
  sent: number;
  blocked: number;
  failed: number;
  skipped: number;
}

export interface DeliverOptions {
  /** Пауза между сообщениями, мс (лимит Telegram — около 30 сообщений в секунду). */
  pauseMs?: number;
  sleep?: (ms: number) => Promise<void>;
  nowIso?: string;
}

const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Пометить чат: пользователь заблокировал бота. */
export async function markBlocked(kv: Kv, chatId: number, nowIso: string): Promise<void> {
  const rec = await getRec(kv, chatId);
  if (rec && !rec.blocked) {
    rec.blocked = true;
    await putRec(kv, rec, nowIso);
  }
}

/** Отправить каждому чату его экран (null — пропустить). Заблокировавшим бота не пишем. */
export async function deliver(api: BotApi, kv: Kv, chats: ChatRec[], build: (rec: ChatRec) => Screen | null | Promise<Screen | null>, opts: DeliverOptions = {}): Promise<DeliveryStats> {
  const sleep = opts.sleep ?? realSleep;
  const pause = opts.pauseMs ?? 50;
  const nowIso = opts.nowIso ?? new Date().toISOString();
  const stats: DeliveryStats = { sent: 0, blocked: 0, failed: 0, skipped: 0 };
  let first = true;
  for (const rec of chats) {
    if (rec.blocked) {
      stats.skipped++;
      continue;
    }
    const s = await build(rec);
    if (!s) {
      stats.skipped++;
      continue;
    }
    if (!first && pause) await sleep(pause);
    first = false;
    let res = await sendScreen(api, rec.chatId, s);
    if (!res.ok && res.error_code === 429) {
      await sleep(Math.min(10, res.parameters?.retry_after ?? 1) * 1000);
      res = await sendScreen(api, rec.chatId, s);
    }
    if (res.ok) stats.sent++;
    else if (res.error_code === 403) {
      stats.blocked++;
      await markBlocked(kv, rec.chatId, nowIso);
    } else stats.failed++;
  }
  return stats;
}
