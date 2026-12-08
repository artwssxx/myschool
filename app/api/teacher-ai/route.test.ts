import { afterEach, describe, expect, it, vi } from "vitest";
import { checkWork, gradeFromText, planStages, templateQuestions } from "@/lib/staff/ai";
import { POST } from "./route";

let ip = 0;
const req = (body: unknown, raw?: string) =>
  new Request("http://localhost/api/teacher-ai", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.1.0.${++ip}` },
    body: raw ?? JSON.stringify(body),
  });
const base = { slug: "chinor", lang: "ru", subject: "Алгебра", topic: "Системы уравнений", grade: 10 };

describe("POST /api/teacher-ai", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("без ключа — шаблон: вопросы с вариантами и ответами", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await POST(req({ ...base, tool: "questions", count: 4 }));
    const json = await res.json();
    expect(json.mode).toBe("demo");
    expect(json.text).toContain("Системы уравнений");
    expect(json.text).toMatch(/Ответ/);
  });

  it("проверка работы: баллы по критериям и предлагаемая оценка", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await POST(req({ ...base, tool: "check", work: "Решил систему уравнений подстановкой. Получил x = 3, y = 2. Проверка: 3 + 2 = 5, значит ответ верный.", criteria: ["Полнота ответа", "Соответствие теме"] }));
    const json = await res.json();
    expect(json.check.scores).toHaveLength(2);
    expect([2, 3, 4, 5]).toContain(json.check.grade);
  });

  it("с ключом — ответ модели, ключ в заголовке, не в адресе", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "# План\n- Этап <b>1</b>" }] } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ ...base, tool: "plan", minutes: 45 }));
    expect(await res.json()).toEqual({ text: "# План\n- Этап 1", mode: "ai" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("ошибка модели — шаблон", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("oops", { status: 500 })));
    const res = await POST(req({ ...base, tool: "handout" }));
    expect((await res.json()).mode).toBe("demo");
  });

  it("плохой запрос и неизвестная школа", async () => {
    expect((await POST(req(null, "{"))).status).toBe(400);
    expect((await POST(req({ ...base, tool: "nope" }))).status).toBe(400);
    expect((await POST(req({ ...base, tool: "check" }))).status).toBe(400);
    expect((await POST(req({ ...base, slug: "no-such-school", tool: "plan" }))).status).toBe(404);
  });

  it("ограничение частоты по IP", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const same = () => new Request("http://localhost/api/teacher-ai", { method: "POST", headers: { "x-forwarded-for": "10.9.9.9" }, body: JSON.stringify({ ...base, tool: "plan" }) });
    const codes: number[] = [];
    for (let i = 0; i < 13; i++) codes.push((await POST(same())).status);
    expect(codes.slice(0, 12).every((c) => c === 200)).toBe(true);
    expect(codes[12]).toBe(429);
  });
});

describe("шаблоны ИИ для урока", () => {
  it("план урока: этапы в сумме дают длительность урока", () => {
    for (const m of [40, 45, 80, 90]) expect(planStages(m, "uz").reduce((s, x) => s + x.minutes, 0)).toBe(m);
  });
  it("вопросы: нужное число, верный ответ среди вариантов", () => {
    const qs = templateQuestions({ subject: "Алгебра", topic: "Системы уравнений", count: 6, lang: "ru" });
    expect(qs).toHaveLength(6);
    for (const q of qs) if (q.answer >= 0) expect(q.options[q.answer]).toBeTruthy();
  });
  it("проверка по правилам: пустая работа — «2», развёрнутая по теме — выше", () => {
    const crit = ["Полнота ответа", "Соответствие теме", "Оформление и грамотность", "Обоснование и выводы"];
    expect(checkWork({ topic: "Фотосинтез", work: "не знаю", criteria: crit }).grade).toBe(2);
    const good = "Фотосинтез — это процесс, при котором растения образуют органические вещества из углекислого газа и воды на свету. Он идёт в хлоропластах. Поэтому листья зелёные: в них хлорофилл. Вывод: без света фотосинтез невозможен, следовательно растения в темноте не растут. ".repeat(2);
    expect(checkWork({ topic: "Фотосинтез", work: good, criteria: crit }).grade).toBeGreaterThanOrEqual(4);
  });
  it("оценка из ответа модели", () => {
    expect(gradeFromText("Итог.\nОценка: 4\nСоветы")).toBe(4);
    expect(gradeFromText("Baho — 5")).toBe(5);
    expect(gradeFromText("без оценки")).toBeNull();
  });
});
