import { describe, expect, it, vi } from "vitest";
import { NOTES, noteText } from "@/lib/notebooks/materials";
import { citesIn, parseStudio } from "@/lib/notebooks/ai";
import { POST } from "./route";

const sources = [{ title: "Материал урока: Фотосинтез", text: noteText(NOTES["Фотосинтез"], "ru") }];
const call = (body: unknown, ip = "1.1.1.1") =>
  POST(new Request("http://x/api/notebooks", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) }));

describe("/api/notebooks без ключа", () => {
  it("чат отвечает по источникам с номером", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await call({ slug: "chinor", lang: "ru", action: "chat", sources, question: "Что такое хлорофилл?" });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.mode).toBe("rules");
    expect(j.chat.text).toContain("[1]");
    expect(j.chat.cites).toEqual([1]);
  });

  it("студия: карточки и тест", async () => {
    const cards = await (await call({ slug: "kelajak", lang: "ru", action: "cards", sources }, "1.1.1.2")).json();
    expect(cards.studio.kind).toBe("cards");
    expect(cards.studio.cards.length).toBeGreaterThan(1);
    const quiz = await (await call({ slug: "kelajak", lang: "uz", action: "quiz", sources: [{ title: "x", text: noteText(NOTES["Фотосинтез"], "uz") }] }, "1.1.1.2")).json();
    expect(quiz.studio.questions[0].q).toMatch(/nima\?$/);
  });

  it("проверяет запрос и модуль школы", async () => {
    expect((await call({ slug: "chinor", lang: "ru", action: "chat", sources: [], question: "?" }, "1.1.1.3")).status).toBe(400);
    expect((await call({ slug: "quyosh", lang: "ru", action: "summary", sources }, "1.1.1.3")).status).toBe(404);
    expect((await call({ slug: "chinor", lang: "ru", action: "chat", sources }, "1.1.1.3")).status).toBe(400);
  });

  it("ограничивает частоту", async () => {
    let last = 200;
    for (let i = 0; i < 22; i++) last = (await call({ slug: "chinor", lang: "ru", action: "summary", sources }, "9.9.9.9")).status;
    expect(last).toBe(429);
  });
});

describe("разбор ответа модели", () => {
  it("номера источников из текста", () => {
    expect(citesIn("Ответ [1]. Ещё [2, 3] и [9].", 3)).toEqual([1, 2, 3]);
  });
  it("JSON студии проверяется по схеме", () => {
    expect(parseStudio("cards", '```json\n{"cards":[{"front":"A","back":"B","cite":7}]}\n```', 2)).toEqual({ kind: "cards", cards: [{ front: "A", back: "B", cite: undefined }] });
    expect(parseStudio("quiz", '{"questions":[{"q":"?","options":["a","b"],"answer":5}]}', 1)).toBeNull();
    expect(parseStudio("summary", "не json", 1)).toBeNull();
  });
});
