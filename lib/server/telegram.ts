import type { BotApi, TgResult } from "@/lib/bot/types";

// Клиент Telegram Bot API: fetch на `${TELEGRAM_API_BASE}/bot<token>/<method>`.
// Токен не попадает ни в логи, ни в ошибки: наружу уходят только код и описание ответа Telegram.

export function telegramApiBase(): string {
  return (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/$/, "");
}

export function createTelegramApi(token: string, base = telegramApiBase(), fetchImpl: typeof fetch = fetch, timeoutMs = 10_000): BotApi {
  return {
    async call<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<TgResult<T>> {
      try {
        const res = await fetchImpl(`${base}/bot${token}/${method}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(params),
          cache: "no-store",
          signal: AbortSignal.timeout(timeoutMs),
        });
        const json = (await res.json().catch(() => null)) as TgResult<T> | null;
        if (json && typeof json === "object" && "ok" in json) return json;
        return { ok: false, error_code: res.status, description: `HTTP ${res.status}` };
      } catch (e) {
        const name = e instanceof Error ? e.name : "Error";
        return { ok: false, error_code: 0, description: name === "TimeoutError" ? "timeout" : "network error" };
      }
    },
  };
}

/** Клиент по переменным окружения; null — токен не задан. */
export function telegramFromEnv(): BotApi | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return token ? createTelegramApi(token) : null;
}
