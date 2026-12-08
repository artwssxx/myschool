import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { NOTES, noteText } from "./materials";
import { answerQuestion, cards, definitions, glossary, outline, parseDefinition, quiz, splitSentences, summarize, tokenize, type Src } from "./rules";
import { autoNotebooks } from "./sources";

const BIO: Src[] = [
  { n: 1, title: "Материал урока: Фотосинтез", text: noteText(NOTES["Фотосинтез"], "ru") },
  { n: 2, title: "Материал урока: Строение клетки", text: noteText(NOTES["Строение клетки"], "ru") },
  { n: 3, title: "Мой конспект", text: "Учитель сказал, что на контрольной будет схема клетки. Нужно знать, где находится ядро и зачем нужны митохондрии." },
];

describe("предложения и слова", () => {
  it("инициалы и сокращения не режут предложение", () => {
    expect(splitSentences("Периодический закон открыл Д. И. Менделеев в 1869 году. Это важно! А почему?")).toEqual([
      "Периодический закон открыл Д. И. Менделеев в 1869 году.",
      "Это важно!",
      "А почему?",
    ]);
    expect(splitSentences("См. рис. 5 на стр. 12. Дальше — текст")).toEqual(["См. рис. 5 на стр. 12.", "Дальше — текст"]);
  });

  it("основа слова и стоп-слова", () => {
    expect(tokenize("Что такое уравнения и уравнение?")).toEqual(["уравн", "уравн"]);
    expect(tokenize("Kvadrat tenglamalar nima?")).toEqual(["kvadr", "tengl"]);
    expect(tokenize("O'zbek tili bu")).toEqual(["o'zbe", "tili"]);
  });

  it("определения «X — это Y» и «X — bu Y»", () => {
    expect(parseDefinition("Ген — это участок ДНК.")).toEqual({ term: "Ген", def: "Участок ДНК" });
    expect(parseDefinition("Gen — bu DNK qismi.")).toEqual({ term: "Gen", def: "DNK qismi" });
    expect(parseDefinition("Red — красный")).toEqual({ term: "Red", def: "Красный" });
    expect(parseDefinition("Учитель сказал, что будет контрольная.")).toBeNull();
    expect(parseDefinition("Пример: o'qigan kitob — прочитанная книга.")).toBeNull();
  });
});

describe("ответы по источникам", () => {
  it("отвечает предложениями источников с номерами", () => {
    const r = answerQuestion("Что такое хлорофилл?", BIO, "ru");
    expect(r.found).toBe(true);
    expect(r.text).toContain("Хлорофилл — это зелёный пигмент");
    expect(r.text).toMatch(/\[1\]/);
    expect(r.cites).toContain(1);
  });

  it("находит нужный источник по ключевым словам", () => {
    const r = answerQuestion("Где хранится наследственная информация?", BIO, "ru");
    expect(r.cites[0]).toBe(2);
    expect(r.text).toContain("Ядро");
  });

  it("честно говорит, если ответа нет", () => {
    const r = answerQuestion("Когда началась Вторая мировая война?", BIO, "uz");
    expect(r.found).toBe(false);
    expect(r.cites).toEqual([]);
    expect(r.text).toContain("javob yo'q");
  });

  it("краткий конспект: по порядку, не больше двух предложений на источник", () => {
    const pts = summarize(BIO, 5);
    expect(pts.length).toBeGreaterThan(2);
    expect(pts.length).toBeLessThanOrEqual(5);
    const cites = pts.map((p) => p.cites[0]);
    expect([...cites].sort()).toEqual(cites);
    for (const n of [1, 2, 3]) expect(cites.filter((c) => c === n).length).toBeLessThanOrEqual(2);
    expect(pts.every((p) => BIO.some((s) => s.text.includes(p.text)))).toBe(true);
  });

  it("вопросы по определениям: правильный вариант на своём месте", () => {
    const qs = quiz(BIO, "ru", 4);
    expect(qs).toHaveLength(4);
    for (const q of qs) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(new Set(q.options).size).toBe(q.options.length);
      const term = /«(.+)»/.exec(q.q)![1];
      const def = definitions(BIO).find((d) => d.term === term)!;
      expect(q.options[q.answer]).toBe(def.def);
    }
  });

  it("без определений — вопросы «вставьте слово»", () => {
    const qs = quiz([BIO[2], { n: 4, title: "x", text: "Контрольная работа будет в четверг. Повторите митохондрии и хлоропласты по учебнику." }], "ru", 2);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs[0].q).toContain("_____");
    expect(qs[0].q).not.toContain(qs[0].options[qs[0].answer] + " ");
  });

  it("карточки и глоссарий из определений", () => {
    const cs = cards(BIO);
    expect(cs.find((c) => c.front === "Фотосинтез")?.cite).toBe(1);
    expect(cs.find((c) => c.front === "Митохондрия")?.back).toMatch(/^Органоид/);
    const g = glossary(BIO, "ru").map((x) => x.term);
    expect(g).toEqual([...g].sort((a, b) => a.localeCompare(b, "ru")));
  });

  it("план ответа: введение, пункты по источникам, вывод", () => {
    const o = outline(BIO, "ru", "Клетка и фотосинтез");
    expect(o.title).toBe("Клетка и фотосинтез");
    expect(o.items[0].heading).toContain("Введение");
    expect(o.items.at(-1)!.heading).toBe("Вывод");
    expect(o.items.some((i) => i.heading === "Строение клетки")).toBe(true);
    const texts = o.items.flatMap((i) => i.points.map((p) => p.text));
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe("тетради предметов", () => {
  it("собираются из тем уроков, домашки и контрольных", () => {
    const data = getSchoolData("chinor", "2026-12-08");
    const nbs = autoNotebooks(data, "uz");
    expect(nbs.length).toBeGreaterThan(5);
    const alg = nbs.find((n) => n.subjectId === "algebra")!;
    expect(alg.sources.some((s) => s.kind === "lesson" && s.text.includes("Diskriminant — bu"))).toBe(true);
    expect(nbs.every((n) => new Set(n.sources.map((s) => s.id)).size === n.sources.length)).toBe(true);
  });
});
