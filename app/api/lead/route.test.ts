import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

// Настоящую заявку в UniHelper тесты не отправляют: fetch подменён, либо включён LEAD_DRY_RUN.

const good = { org: "Школа № 110", name: "Дилноза", contact: "@dilnoza_t", message: "Хотим пилот", consent: true };
let ipN = 0;
const req = (body: unknown, ip = `10.0.0.${++ipN}`) =>
  new Request("http://localhost/api/lead", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/lead", () => {
  it("пересылает заявку в UniHelper /api/partners", async () => {
    const fetchMock = vi.fn(async (..._args: unknown[]) => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req(good));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/partners$/);
    expect(JSON.parse(String(init.body))).toEqual({ kind: "school", org: good.org, name: good.name, contact: good.contact, message: "[my.school] Хотим пилот", consent: true });
  });

  it("LEAD_DRY_RUN=1 — не пересылает", async () => {
    vi.stubEnv("LEAD_DRY_RUN", "1");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "info").mockImplementation(() => {});
    const res = await POST(req(good));
    expect(await res.json()).toEqual({ ok: true, dryRun: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("неверные поля — 400 со списком полей, без пересылки", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ ...good, contact: "no", consent: false }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid", fields: ["contact", "consent"] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("бот с полем-ловушкой получает ok, но заявка не уходит", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ ...good, website: "spam.example" }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ошибка UniHelper — 502", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 500 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(req(good));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "upstream" });
  });

  it("шестая заявка за минуту с одного IP — 429", async () => {
    vi.stubEnv("LEAD_DRY_RUN", "1");
    vi.spyOn(console, "info").mockImplementation(() => {});
    for (let i = 0; i < 5; i++) expect((await POST(req(good, "9.9.9.9"))).status).toBe(200);
    const res = await POST(req(good, "9.9.9.9"));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });
});
