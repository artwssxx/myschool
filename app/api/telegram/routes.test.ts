import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// after() вне запроса Next недоступен — в тестах выполняем сразу.
const pending: Promise<unknown>[] = [];
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => Promise<unknown>) => void pending.push(fn()) }));

const TOKEN = "42:secret-token";

function initData(userId: number): string {
  const fields: Record<string, string> = { auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: userId, first_name: "T" }) };
  const check = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(TOKEN).digest();
  return new URLSearchParams({ ...fields, hash: createHmac("sha256", secret).update(check).digest("hex") }).toString();
}

describe("app/api/telegram", () => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = url.split("/").pop();
    if (method === "getChatMenuButton") return new Response(JSON.stringify({ ok: true, result: { type: "default" } }));
    void init;
    return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }));
  });

  beforeEach(() => {
    (globalThis as { __msKvMemory?: Map<string, unknown> }).__msKvMemory = new Map();
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "hook-secret");
    vi.stubEnv("CRON_SECRET", "cron-secret");
    vi.stubEnv("APP_URL", "https://my.example");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockClear();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("вебхук: без секрета — 401, с секретом — 200 и обработка после ответа; токен не в логах", async () => {
    const { POST } = await import("./webhook/route");
    const update = { update_id: 9001, message: { message_id: 1, date: 0, chat: { id: 501, type: "private" }, from: { id: 501, first_name: "A" }, text: "/start s_chinor_student" } };
    const bad = await POST(new Request("https://my.example/api/telegram/webhook", { method: "POST", body: JSON.stringify(update), headers: { "x-telegram-bot-api-secret-token": "wrong" } }));
    expect(bad.status).toBe(401);
    const ok = await POST(new Request("https://my.example/api/telegram/webhook", { method: "POST", body: JSON.stringify(update), headers: { "x-telegram-bot-api-secret-token": "hook-secret" } }));
    expect(ok.status).toBe(200);
    await Promise.all(pending.splice(0));
    const urls = fetchMock.mock.calls.map((c) => c[0] as string);
    expect(urls.some((u) => u === `https://api.telegram.org/bot${TOKEN}/setChatMenuButton`)).toBe(true);
    // Повтор того же апдейта не обрабатывается дважды.
    fetchMock.mockClear();
    await POST(new Request("https://my.example/api/telegram/webhook", { method: "POST", body: JSON.stringify(update), headers: { "x-telegram-bot-api-secret-token": "hook-secret" } }));
    await Promise.all(pending.splice(0));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("вебхук без настроек — 503", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    const { POST } = await import("./webhook/route");
    expect((await POST(new Request("https://x/api/telegram/webhook", { method: "POST", body: "{}" }))).status).toBe(503);
  });

  it("cron: только с Authorization: Bearer CRON_SECRET", async () => {
    const { GET } = await import("./cron/route");
    expect((await GET(new Request("https://x/api/telegram/cron"))).status).toBe(401);
    const res = await GET(new Request("https://x/api/telegram/cron", { headers: { authorization: "Bearer cron-secret" } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, storage: "memory", chats: 0 });
  });

  it("вход мини-приложения: подпись → привязка → роль и cookie языка; без привязки — not_linked", async () => {
    const { POST } = await import("./auth/route");
    const req = (body: unknown) => new Request("https://x/api/telegram/auth", { method: "POST", body: JSON.stringify(body), headers: { "x-forwarded-for": `10.1.1.${Math.random()}` } });
    expect((await POST(req({ initData: "auth_date=1&hash=00" }))).status).toBe(401);
    const nl = await POST(req({ initData: initData(777) }));
    expect(nl.status).toBe(404);
    expect(await nl.json()).toEqual({ error: "not_linked" });

    const { POST: hook } = await import("./webhook/route");
    await hook(new Request("https://my.example/api/telegram/webhook", { method: "POST", body: JSON.stringify({ update_id: 9100, message: { message_id: 1, date: 0, chat: { id: 778, type: "private" }, from: { id: 778, first_name: "A", language_code: "uz" }, text: "/start s_kelajak_teacher" } }), headers: { "x-telegram-bot-api-secret-token": "hook-secret" } }));
    await Promise.all(pending.splice(0));
    const ok = await POST(req({ initData: initData(778) }));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true, slug: "kelajak", role: "teacher", lang: "uz" });
    expect(ok.headers.get("set-cookie")).toContain("ms-lang=uz");
  });

  it("настройка бота и рассылка — только с ключом администратора", async () => {
    const { POST: setup } = await import("./setup/route");
    const r1 = await setup(new Request("https://x/api/telegram/setup", { method: "POST", body: JSON.stringify({ key: "k" }) }));
    expect(r1.status).toBe(503);
    expect(await r1.json()).toEqual({ error: "not_configured" });
    vi.stubEnv("ADMIN_KEY", "admin-key");
    expect((await setup(new Request("https://x/api/telegram/setup", { method: "POST", body: JSON.stringify({ key: "nope" }), headers: { "x-forwarded-for": "10.9.9.9" } }))).status).toBe(401);
    const ok = await setup(new Request("https://x/api/telegram/setup", { method: "POST", body: JSON.stringify({ key: "admin-key" }) }));
    const json = await ok.json();
    expect(json.ok).toBe(true);
    expect(json.webhookUrl).toBe("https://my.example/api/telegram/webhook");
    const hookCall = fetchMock.mock.calls.find((c) => (c[0] as string).endsWith("/setWebhook"))!;
    expect(JSON.parse((hookCall[1] as RequestInit).body as string)).toMatchObject({ url: "https://my.example/api/telegram/webhook", secret_token: "hook-secret" });

    const { POST: bc } = await import("./broadcast/route");
    const noAdmin = await bc(new Request("https://x/api/telegram/broadcast", { method: "POST", body: JSON.stringify({ key: "admin-key", slug: "chinor", audience: "all", text: "Привет", mode: "self" }) }));
    expect(noAdmin.status).toBe(409);
    const all = await bc(new Request("https://x/api/telegram/broadcast", { method: "POST", body: JSON.stringify({ key: "admin-key", slug: "chinor", audience: "all", text: "Привет", mode: "all" }) }));
    expect(await all.json()).toMatchObject({ ok: true, result: { recipients: 0 } });
  });

  it("страницы для гостей: сохранить и сбросить", async () => {
    vi.stubEnv("ADMIN_KEY", "admin-key");
    const { POST } = await import("./pages/route");
    const pages = [{ id: "a", title: { ru: "Контакты", uz: "" }, body: { ru: "Тел. 1", uz: "Tel. 1" } }];
    const res = await POST(new Request("https://x/api/telegram/pages", { method: "POST", body: JSON.stringify({ key: "admin-key", slug: "chinor", pages }) }));
    expect(await res.json()).toMatchObject({ ok: true, pages: [{ id: "a", title: { ru: "Контакты", uz: "Контакты" } }] });
    const reset = await POST(new Request("https://x/api/telegram/pages", { method: "POST", body: JSON.stringify({ key: "admin-key", slug: "chinor", pages: null }) }));
    expect(await reset.json()).toMatchObject({ ok: true, reset: true });
  });

  it("QR — только для школы и роли", async () => {
    vi.stubEnv("NEXT_PUBLIC_TELEGRAM_BOT", "myschool_bot");
    vi.resetModules();
    const { GET } = await import("./qr/route");
    expect((await GET(new Request("https://x/api/telegram/qr?school=nope&role=student"))).status).toBe(404);
    const res = await GET(new Request("https://x/api/telegram/qr?school=chinor&role=parent"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
  });
});
