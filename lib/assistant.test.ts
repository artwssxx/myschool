import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import {
  AssistantRequest,
  buildAssistantContext,
  contextText,
  createRateLimiter,
  detectDate,
  detectIntent,
  detectSubject,
  geminiBody,
  normalizeTurns,
  parseGemini,
  ruleAnswer,
  systemPrompt,
} from "./assistant";
import { cleanReply, toBlocks } from "./assistant-text";

const school = getSchool("chinor")!;
// 8 декабря 2026 — вторник, День Конституции (уроков нет).
const data = getSchoolData(school, "2026-12-08");
const ctx = buildAssistantContext(school, data);

describe("контекст помощника", () => {
  it("только данные демо-ученика", () => {
    const text = JSON.stringify(ctx) + contextText(ctx, "ru") + systemPrompt(ctx, "ru");
    for (const s of data.classGroup.students.filter((x) => x.id !== data.me.id)) {
      expect(text).not.toContain(s.lastName);
    }
    expect(ctx.firstName).toBe(data.me.firstName);
  });

  it("сегодня праздник, завтра учебный день", () => {
    expect(ctx.days[0].lessons).toEqual([]);
    expect(ctx.days[0].off?.ru).toBe("День Конституции");
    expect(ctx.days[1].lessons.length).toBeGreaterThan(2);
  });

  it("несданные задания и средние от слабых к сильным", () => {
    expect(ctx.homework.every((h) => h.due >= ctx.today)).toBe(true);
    for (let i = 1; i < ctx.stats.length; i++) expect(ctx.stats[i].avg).toBeGreaterThanOrEqual(ctx.stats[i - 1].avg);
  });
});

describe("разбор вопроса", () => {
  it("даты", () => {
    expect(detectDate("Что задали на завтра?", "2026-12-08")).toBe("2026-12-09");
    expect(detectDate("а послезавтра?", "2026-12-08")).toBe("2026-12-10");
    expect(detectDate("уроки в пятницу", "2026-12-08")).toBe("2026-12-11");
    expect(detectDate("juma kuni darslar", "2026-12-08")).toBe("2026-12-11");
    expect(detectDate("shanba kuni", "2026-12-08")).toBe("2026-12-12");
    expect(detectDate("chorshanba", "2026-12-08")).toBe("2026-12-09");
    expect(detectDate("средний балл", "2026-12-08")).toBeNull();
  });

  it("намерения на двух языках", () => {
    expect(detectIntent("Что задали на завтра?")).toBe("homework");
    expect(detectIntent("Ertaga nima vazifa berilgan?")).toBe("homework");
    expect(detectIntent("Какие у меня слабые предметы?")).toBe("weak");
    expect(detectIntent("Qaysi fanlardan zaifroqman?")).toBe("weak");
    expect(detectIntent("Составь план подготовки к контрольной")).toBe("plan");
    expect(detectIntent("Nazorat ishiga tayyorgarlik rejasini tuz")).toBe("plan");
    expect(detectIntent("Объясни теорему Пифагора")).toBe("pythagoras");
    expect(detectIntent("Когда контрольные?")).toBe("controls");
    expect(detectIntent("Какое расписание в четверг?")).toBe("timetable");
    expect(detectIntent("Объясни фотосинтез")).toBe("explain");
    expect(detectIntent("Кто выиграл чемпионат мира?")).toBe("other");
  });

  it("предмет по началу слова", () => {
    expect(detectSubject("план к контрольной по алгебре", ctx)).toBe("algebra");
    expect(detectSubject("ingliz tilidan baholarim", ctx)).toBe("english");
    expect(detectSubject("что-нибудь", ctx)).toBeNull();
  });
});

describe("ответы по правилам", () => {
  it("задания на завтра — из данных", () => {
    const a = ruleAnswer("Что задали на завтра?", ctx, "ru");
    const due = ctx.homework.filter((h) => h.due === "2026-12-09");
    expect(a).toContain("завтра");
    for (const h of due) expect(a).toContain(h.text.ru);
  });

  it("слабые предметы — самые низкие средние", () => {
    const a = ruleAnswer("Какие у меня слабые предметы?", ctx, "uz");
    expect(a).toContain(ctx.stats[0].subject.uz);
    expect(a).toMatch(/\d,\d\d/);
  });

  it("план к ближайшей контрольной", () => {
    const a = ruleAnswer("Составь план подготовки к контрольной", ctx, "ru");
    expect(a).toContain(ctx.controls[0].title.ru);
    expect(a.split("\n").filter((l) => l.startsWith("- ")).length).toBeGreaterThanOrEqual(1);
  });

  it("расписание в праздник — ближайший учебный день", () => {
    const a = ruleAnswer("Какие уроки сегодня?", ctx, "ru");
    expect(a).toContain("День Конституции");
    expect(a).toContain(ctx.days[1].lessons[0].subject.ru);
  });

  it("свободный вопрос — ИИ не подключён", () => {
    expect(ruleAnswer("Кто выиграл чемпионат мира?", ctx, "ru")).toContain("не подключён");
    expect(ruleAnswer("Объясни фотосинтез", ctx, "uz")).toContain("ulanmagan");
  });
});

describe("запрос и модель", () => {
  it("валидация запроса", () => {
    expect(AssistantRequest.safeParse({ slug: "chinor", lang: "ru", messages: [{ role: "user", content: "Привет" }] }).success).toBe(true);
    expect(AssistantRequest.safeParse({ slug: "chinor", lang: "en", messages: [{ role: "user", content: "hi" }] }).success).toBe(false);
    expect(AssistantRequest.safeParse({ slug: "chinor", lang: "ru", messages: [{ role: "user", content: "x".repeat(2001) }] }).success).toBe(false);
    expect(
      AssistantRequest.safeParse({ slug: "chinor", lang: "ru", messages: Array.from({ length: 21 }, () => ({ role: "user", content: "a" })) }).success,
    ).toBe(false);
    expect(AssistantRequest.safeParse({ slug: "chinor", lang: "ru", messages: [{ role: "system", content: "a" }] }).success).toBe(false);
  });

  it("история: с вопроса ученика, без повторов ролей", () => {
    const t = normalizeTurns([
      { role: "assistant", content: "Привет" },
      { role: "user", content: "a" },
      { role: "user", content: "b" },
      { role: "assistant", content: "c" },
      { role: "user", content: "d" },
    ]);
    expect(t.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(t[0].content).toBe("a\n\nb");
  });

  it("тело запроса Gemini и разбор ответа", () => {
    const body = geminiBody(ctx, "uz", [{ role: "user", content: "Salom" }]);
    expect(body.contents).toEqual([{ role: "user", parts: [{ text: "Salom" }] }]);
    expect(body.systemInstruction.parts[0].text).toContain("узбекский");
    expect(parseGemini({ candidates: [{ content: { parts: [{ text: "Javob " }, { text: "bor" }] } }] })).toBe("Javob bor");
    expect(parseGemini({ promptFeedback: { blockReason: "SAFETY" } })).toBeNull();
    expect(parseGemini(null)).toBeNull();
  });

  it("ограничение частоты", () => {
    const rl = createRateLimiter(2, 1000);
    expect(rl.check("ip", 0).ok).toBe(true);
    expect(rl.check("ip", 10).ok).toBe(true);
    const no = rl.check("ip", 20);
    expect(no.ok).toBe(false);
    expect(no.retryAfter).toBe(1);
    expect(rl.check("other", 20).ok).toBe(true);
    expect(rl.check("ip", 1001).ok).toBe(true);
  });
});

describe("текст ответа", () => {
  it("убирает Markdown", () => {
    expect(cleanReply("## Заголовок\n**жирный** и `код`\n* пункт\n\n\n\nконец")).toBe("Заголовок\nжирный и код\n- пункт\n\nконец");
  });

  it("абзацы и списки", () => {
    expect(toBlocks("Шаги:\n- один\n- два\n\n1. а\n2) б\nитог")).toEqual([
      { type: "p", lines: ["Шаги:"] },
      { type: "ul", items: ["один", "два"] },
      { type: "ol", items: ["а", "б"] },
      { type: "p", lines: ["итог"] },
    ]);
  });

  it("HTML остаётся текстом", () => {
    const b = toBlocks("<img src=x onerror=alert(1)>");
    expect(b).toEqual([{ type: "p", lines: ["<img src=x onerror=alert(1)>"] }]);
  });
});
