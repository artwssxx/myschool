import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyInitData } from "./tg-auth";

const TOKEN = "123456:TEST-token_abc";

/** initData, подписанный по спецификации Telegram (независимая реализация для теста). */
function signed(fields: Record<string, string>, token = TOKEN): string {
  const check = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secret).update(check).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

const NOW = 1_796_000_000;
const user = JSON.stringify({ id: 501, first_name: "Aziz", language_code: "uz" });

describe("verifyInitData", () => {
  it("принимает верную подпись", () => {
    const r = verifyInitData(signed({ auth_date: String(NOW - 60), query_id: "AAE", user }), TOKEN, NOW);
    expect(r).toMatchObject({ ok: true, user: { id: 501, first_name: "Aziz" }, authDate: NOW - 60 });
  });

  it("поле signature тоже входит в строку проверки", () => {
    const r = verifyInitData(signed({ auth_date: String(NOW), user, signature: "abc" }), TOKEN, NOW);
    expect(r.ok).toBe(true);
  });

  it("отклоняет изменённые данные, чужой токен и пустую подпись", () => {
    const good = signed({ auth_date: String(NOW), user });
    const tampered = good.replace("501", "502");
    expect(verifyInitData(tampered, TOKEN, NOW)).toEqual({ ok: false, reason: "bad_hash" });
    expect(verifyInitData(signed({ auth_date: String(NOW), user }, "999:other"), TOKEN, NOW)).toEqual({ ok: false, reason: "bad_hash" });
    expect(verifyInitData(`auth_date=${NOW}&user=${encodeURIComponent(user)}`, TOKEN, NOW)).toEqual({ ok: false, reason: "bad_hash" });
    expect(verifyInitData("", TOKEN, NOW)).toEqual({ ok: false, reason: "missing" });
  });

  it("срок — не больше суток", () => {
    expect(verifyInitData(signed({ auth_date: String(NOW - 86_400), user }), TOKEN, NOW).ok).toBe(true);
    expect(verifyInitData(signed({ auth_date: String(NOW - 86_401), user }), TOKEN, NOW)).toEqual({ ok: false, reason: "expired" });
    expect(verifyInitData(signed({ auth_date: String(NOW + 3600), user }), TOKEN, NOW)).toEqual({ ok: false, reason: "expired" });
  });

  it("без пользователя — отказ", () => {
    expect(verifyInitData(signed({ auth_date: String(NOW) }), TOKEN, NOW)).toEqual({ ok: false, reason: "no_user" });
  });
});
