import { createHash, timingSafeEqual } from "node:crypto";
import { createRateLimiter } from "@/lib/assistant";
import type { AssistantFn, BotDeps } from "@/lib/bot/handler";
import { askAssistant } from "./assistant";
import { getKv } from "./kv";
import { createTelegramApi } from "./telegram";

// Настройки бота из окружения и сборка зависимостей для маршрутов app/api/telegram/*.
//   TELEGRAM_BOT_TOKEN       токен от @BotFather (только на сервере)
//   TELEGRAM_WEBHOOK_SECRET  секрет заголовка X-Telegram-Bot-Api-Secret-Token
//   NEXT_PUBLIC_TELEGRAM_BOT имя бота без @ (ссылки t.me)
//   ADMIN_KEY                ключ администратора для записи (настройка бота, рассылки, страницы)
//   CRON_SECRET              секрет вечернего cron (Vercel передаёт его в Authorization: Bearer)
//   APP_URL                  публичный https-адрес (иначе — адрес продакшена Vercel или запроса)
//   TELEGRAM_API_BASE        адрес Bot API (по умолчанию https://api.telegram.org)

export function botConfig() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN || "",
    secret: process.env.TELEGRAM_WEBHOOK_SECRET || "",
    botName: (process.env.NEXT_PUBLIC_TELEGRAM_BOT || "").replace(/^@/, ""),
    adminKey: process.env.ADMIN_KEY || "",
    cronSecret: process.env.CRON_SECRET || "",
  };
}

/** Публичный адрес приложения: APP_URL → продакшен Vercel → адрес запроса. */
export function appUrl(requestUrl?: string): string {
  const env = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (env) return env.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return requestUrl ? new URL(requestUrl).origin : "http://localhost:3000";
}

/** Сравнение секретов за постоянное время (через хэш — длины могут отличаться). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

const keyLimiter = createRateLimiter(10, 60_000);

export type AdminCheck = "ok" | "not_configured" | "bad_key" | "rate_limited";

/** Проверка ключа администратора из формы. Неверные попытки ограничены по IP. */
export function checkAdminKey(given: unknown, ip: string): AdminCheck {
  const key = process.env.ADMIN_KEY;
  if (!key) return "not_configured";
  if (typeof given === "string" && given && safeEqual(given, key)) return "ok";
  return keyLimiter.check(ip).ok ? "bad_key" : "rate_limited";
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip"))?.trim() || "local";
}

const botAssistant: AssistantFn = async ({ school, lang, role, messages, today }) => (await askAssistant({ school, lang, messages, audience: role, today })).reply;

/** Зависимости бота по окружению; null — токен не задан. */
export function botDeps(requestUrl?: string): BotDeps | null {
  const { token } = botConfig();
  if (!token) return null;
  return { api: createTelegramApi(token), kv: getKv(), appUrl: appUrl(requestUrl), assistant: botAssistant };
}
