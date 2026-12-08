import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

let ip = 0;
const req = (body: unknown) =>
  new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip}` },
    body: JSON.stringify(body),
  });
const ask = { slug: "chinor", lang: "ru", messages: [{ role: "user", content: "Объясни фотосинтез" }] };

describe("POST /api/assistant", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("без ключа — ответ по правилам", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await POST(req(ask));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: "demo" });
  });

  it("с ключом — ответ модели, ключ в заголовке, не в адресе", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "**Фотосинтез** — это…" }] } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req(ask));
    expect(await res.json()).toEqual({ reply: "Фотосинтез — это…", mode: "ai" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("ошибка модели — ответ по правилам", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    const res = await POST(req(ask));
    expect(await res.json()).toMatchObject({ mode: "demo" });
  });

  it("неверные запросы", async () => {
    expect((await POST(req({ ...ask, slug: "nope" }))).status).toBe(404);
    expect((await POST(req({ ...ask, lang: "en" }))).status).toBe(400);
    expect((await POST(req({ ...ask, messages: [{ role: "assistant", content: "x" }] }))).status).toBe(400);
  });
});
