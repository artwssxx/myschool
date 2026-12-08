import { createHmac, timingSafeEqual } from "node:crypto";

// Проверка initData мини-приложения Telegram (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app):
// secret = HMAC_SHA256(key="WebAppData", data=bot_token); hash = hex(HMAC_SHA256(key=secret, data=data_check_string)),
// где data_check_string — все поля, кроме hash, «ключ=значение», отсортированные по ключу, через \n.

export const INIT_DATA_MAX_AGE = 24 * 3600;

export interface InitUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export type InitDataResult =
  | { ok: true; user: InitUser; authDate: number; startParam?: string }
  | { ok: false; reason: "missing" | "bad_hash" | "expired" | "no_user" };

export function dataCheckString(params: URLSearchParams): string {
  return [...params.entries()]
    .filter(([k]) => k !== "hash")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
}

export function initDataHash(params: URLSearchParams, botToken: string): string {
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  return createHmac("sha256", secret).update(dataCheckString(params)).digest("hex");
}

/** Проверяет подпись и срок initData. now — секунды Unix. */
export function verifyInitData(initData: string, botToken: string, now = Math.floor(Date.now() / 1000), maxAge = INIT_DATA_MAX_AGE): InitDataResult {
  if (!initData || !botToken) return { ok: false, reason: "missing" };
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return { ok: false, reason: "bad_hash" };
  const expected = Buffer.from(initDataHash(params, botToken), "hex");
  const given = Buffer.from(hash.toLowerCase(), "hex");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: "bad_hash" };
  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate) || now - authDate > maxAge || authDate - now > 300) return { ok: false, reason: "expired" };
  let user: InitUser | null = null;
  try {
    const u = JSON.parse(params.get("user") ?? "null") as InitUser | null;
    if (u && typeof u.id === "number") user = u;
  } catch {
    user = null;
  }
  if (!user) return { ok: false, reason: "no_user" };
  return { ok: true, user, authDate, startParam: params.get("start_param") ?? undefined };
}
