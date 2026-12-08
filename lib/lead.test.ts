import { describe, expect, it } from "vitest";
import { createRateLimiter, isBot, isContact, LEAD_MESSAGE_MAX, parseLead, toPartnerPayload } from "./lead";

const good = { org: "Школа № 110", name: "Дилноза", contact: "+998 90 123 45 67", message: "Хотим пилот", consent: true };

describe("lead", () => {
  it("принимает телефон, Telegram и e-mail", () => {
    for (const c of [
      "+998 90 123 45 67",
      "+998(71)200-00-00",
      "901234567",
      "@chinor_school",
      "chinor_school",
      "t.me/chinor_school",
      "https://t.me/chinor_school",
      "info@school.uz",
    ]) {
      expect(isContact(c), c).toBe(true);
    }
    for (const c of ["12345", "@ab", "привет", "hello world", "+998 90", "a@b"]) expect(isContact(c), c).toBe(false);
  });

  it("правильная заявка проходит, пробелы обрезаются, сообщение необязательно", () => {
    const r = parseLead({ ...good, org: "  Лицей «Kelajak»  ", message: undefined });
    expect(r).toEqual({ ok: true, lead: { ...good, org: "Лицей «Kelajak»", message: "" } });
  });

  it("возвращает поля с ошибками", () => {
    const r = parseLead({ org: "Ш", name: "", contact: "abc", message: "x".repeat(LEAD_MESSAGE_MAX + 1), consent: false });
    expect(r).toEqual({ ok: false, fields: ["org", "name", "contact", "message", "consent"] });
    expect(parseLead({ ...good, consent: "true" })).toEqual({ ok: false, fields: ["consent"] });
    expect(parseLead(null)).toEqual({ ok: false, fields: ["org", "name", "contact", "consent"] });
  });

  it("тело для UniHelper: kind=school, префикс в сообщении, consent", () => {
    const r = parseLead(good);
    if (!r.ok) throw new Error("expected ok");
    expect(toPartnerPayload(r.lead)).toEqual({
      kind: "school",
      org: "Школа № 110",
      name: "Дилноза",
      contact: "+998 90 123 45 67",
      message: "[my.school] Хотим пилот",
      consent: true,
    });
    const empty = parseLead({ ...good, message: "" });
    if (!empty.ok) throw new Error("expected ok");
    expect(toPartnerPayload(empty.lead).message).toBe("[my.school]");
    // Предел UniHelper — 1000 символов вместе с префиксом.
    const long = parseLead({ ...good, message: "x".repeat(LEAD_MESSAGE_MAX) });
    if (!long.ok) throw new Error("expected ok");
    expect(toPartnerPayload(long.lead).message.length).toBeLessThanOrEqual(1000);
  });

  it("поле-ловушка", () => {
    expect(isBot({ ...good, website: "http://spam" })).toBe(true);
    expect(isBot({ ...good, website: "" })).toBe(false);
    expect(isBot(good)).toBe(false);
  });

  it("лимит: 5 в минуту с одного ключа", () => {
    const rl = createRateLimiter(5, 60_000);
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(rl.take("1.2.3.4", t + i).ok).toBe(true);
    const blocked = rl.take("1.2.3.4", t + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(rl.take("5.6.7.8", t + 10).ok).toBe(true);
    expect(rl.take("1.2.3.4", t + 60_001).ok).toBe(true);
  });
});
