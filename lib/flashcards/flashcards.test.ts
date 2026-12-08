import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { cardsToText, detectSeparator, parseCards, splitLine } from "./import";
import { demoLog, demoProgress, readyDecks } from "./ready";
import { decodeDeck, encodeDeck, MAX_CODE_LENGTH, parseShareInput, readyCode, readySubject } from "./share";
import { afterAnswer, answer, buildQueue, DAY, dayBounds, dayKey, dayStart, deckCounts, fmtInterval, MIN, newState, nextCard, preview } from "./srs";
import { heatLevel, heatmap, logAnswer, streakStats } from "./stats";
import type { CardState, FlashCard } from "./types";

const NOW = Date.parse("2026-12-08T10:00:00+05:00");

describe("интервальное повторение", () => {
  it("новая карточка проходит шаги 1 и 10 минут и выпускается на 1 день", () => {
    let s = newState();
    s = answer(s, 3, NOW);
    expect(s.phase).toBe("learning");
    expect(s.due - NOW).toBe(10 * MIN);
    s = answer(s, 3, NOW + 10 * MIN);
    expect(s.phase).toBe("review");
    expect(s.ivl).toBe(1);
    expect(s.due - (NOW + 10 * MIN)).toBe(DAY);
  });

  it("«Снова» возвращает на первый шаг, «Легко» сразу выпускает на 4 дня", () => {
    const s = answer(newState(), 1, NOW);
    expect(s.due - NOW).toBe(MIN);
    expect(s.step).toBe(0);
    const e = answer(newState(), 4, NOW);
    expect(e.phase).toBe("review");
    expect(e.ivl).toBe(4);
  });

  it("«Трудно» на первом шаге — среднее первых двух шагов", () => {
    expect(answer(newState(), 2, NOW).due - NOW).toBe(5.5 * MIN);
  });

  it("на повторении интервал растёт по коэффициенту лёгкости", () => {
    const card: CardState = { phase: "review", due: NOW, ivl: 10, ease: 2.5, reps: 5, lapses: 0, step: 0 };
    const hard = answer(card, 2, NOW);
    const good = answer(card, 3, NOW);
    const easy = answer(card, 4, NOW);
    expect(hard.ivl).toBe(12);
    expect(hard.ease).toBeCloseTo(2.35);
    expect(good.ivl).toBe(25);
    expect(easy.ivl).toBe(33);
    expect(easy.ease).toBeCloseTo(2.65);
    expect(hard.ivl).toBeLessThan(good.ivl);
    expect(good.ivl).toBeLessThan(easy.ivl);
  });

  it("опоздание с ответом увеличивает интервал «Хорошо»", () => {
    const card: CardState = { phase: "review", due: NOW - 4 * DAY, ivl: 10, ease: 2.5, reps: 5, lapses: 0, step: 0 };
    expect(answer(card, 3, NOW).ivl).toBe(30); // (10 + 4/2) × 2,5
  });

  it("забывание: лёгкость −0,2 (не ниже 1,3), переучивание 10 минут, потом интервал 1 день", () => {
    const card: CardState = { phase: "review", due: NOW, ivl: 30, ease: 1.4, reps: 9, lapses: 1, step: 0 };
    const lapse = answer(card, 1, NOW);
    expect(lapse.phase).toBe("relearning");
    expect(lapse.lapses).toBe(2);
    expect(lapse.ease).toBe(1.3);
    expect(lapse.due - NOW).toBe(10 * MIN);
    const back = answer(lapse, 3, NOW + 10 * MIN);
    expect(back.phase).toBe("review");
    expect(back.ivl).toBe(1);
  });

  it("подписи кнопок", () => {
    const p = preview(newState(), NOW);
    expect(fmtInterval(p[1], "ru")).toBe("1 мин");
    expect(fmtInterval(p[3], "ru")).toBe("10 мин");
    expect(fmtInterval(p[4], "ru")).toBe("4 д");
    expect(fmtInterval(30_000, "uz")).toBe("<1 daq");
    expect(fmtInterval(45 * DAY, "ru")).toBe("1,5 мес");
    expect(fmtInterval(400 * DAY, "uz")).toBe("1,1 yil");
  });

  it("сутки считаются по Ташкенту", () => {
    expect(dayKey(Date.parse("2026-12-08T20:30:00Z"))).toBe("2026-12-09");
    const { start, end } = dayBounds(NOW);
    expect(start).toBe(dayStart("2026-12-08"));
    expect(end - start).toBe(DAY);
  });
});

describe("очередь занятия", () => {
  const cards: FlashCard[] = Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, front: `f${i}`, back: `b${i}` }));
  const review = (due: number): CardState => ({ phase: "review", due, ivl: 3, ease: 2.5, reps: 3, lapses: 0, step: 0 });
  const progress: Record<string, CardState> = {
    c0: review(NOW - DAY),
    c1: review(NOW + 2 * 3600_000), // сегодня позже — тоже к повторению
    c2: review(NOW + 3 * DAY), // не сегодня
    c3: { phase: "learning", due: NOW + 5 * MIN, ivl: 0, ease: 2.5, reps: 1, lapses: 0, step: 1 },
  };

  it("счётчики учитывают лимиты", () => {
    expect(deckCounts(cards, progress, NOW, { newLeft: 20, reviewLeft: 200 })).toEqual({ fresh: 6, learning: 1, review: 2 });
    expect(deckCounts(cards, progress, NOW, { newLeft: 4, reviewLeft: 1 })).toEqual({ fresh: 4, learning: 1, review: 1 });
  });

  it("новые идут вперемешку с повторениями, изучаемые — по сроку", () => {
    const q = buildQueue(cards, progress, NOW, { newLeft: 2, reviewLeft: 200 });
    expect(q.queue.map((x) => x.kind)).toEqual(["review", "new", "review", "new"]);
    expect(q.learning).toEqual([{ id: "c3", due: NOW + 5 * MIN }]);
    // Срок изучаемой ещё не наступил — берём из очереди.
    expect(nextCard(q, NOW)).toEqual({ id: "c0", from: "queue" });
    expect(nextCard(q, NOW + 6 * MIN)).toEqual({ id: "c3", from: "learning" });
  });

  it("после ответа изучаемая карточка возвращается в очередь со сроком; в конце — пусто", () => {
    let q = buildQueue(cards.slice(4, 5), {}, NOW, { newLeft: 20, reviewLeft: 200 });
    expect(nextCard(q, NOW)).toEqual({ id: "c4", from: "queue" });
    const s1 = answer(newState(), 3, NOW);
    q = afterAnswer(q, "c4", s1, NOW);
    expect(q.queue).toHaveLength(0);
    // Очередь пуста — показываем изучаемую заранее (в пределах 20 минут).
    expect(nextCard(q, NOW)).toEqual({ id: "c4", from: "learning" });
    const s2 = answer(s1, 3, NOW + MIN);
    q = afterAnswer(q, "c4", s2, NOW + MIN);
    expect(nextCard(q, NOW + MIN)).toEqual({ id: null, wait: null });
  });

  it("перемешивание детерминировано", () => {
    const a = buildQueue(cards, {}, NOW, { newLeft: 10, reviewLeft: 0 }, true, 7).queue.map((x) => x.id);
    const b = buildQueue(cards, {}, NOW, { newLeft: 10, reviewLeft: 0 }, true, 7).queue.map((x) => x.id);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual(cards.map((c) => c.id).sort());
  });
});

describe("импорт из текста", () => {
  it("определяет разделитель", () => {
    expect(detectSeparator("a\tb\nc\td")).toBe("tab");
    expect(detectSeparator("a;b\nc;d, e")).toBe("semicolon");
    expect(detectSeparator("apple, яблоко\npear, груша")).toBe("comma");
  });

  it("разбирает строки, пропускает плохие", () => {
    const r = parseCards("Ген\tУчасток ДНК\n\nбез разделителя\nПусто\t\n Ядро \t Органоид с ДНК ");
    expect(r.separator).toBe("tab");
    expect(r.cards).toEqual([
      { front: "Ген", back: "Участок ДНК" },
      { front: "Ядро", back: "Органоид с ДНК" },
    ]);
    expect(r.skipped).toBe(2);
  });

  it("определение — всё после первого разделителя; кавычки защищают разделитель", () => {
    expect(splitLine("Список, упорядоченная коллекция, изменяемая", "comma")).toEqual(["Список", "упорядоченная коллекция, изменяемая"]);
    expect(splitLine('"a, b", c', "comma")).toEqual(["a, b", "c"]);
    expect(splitLine('"say ""hi""";привет', "semicolon")).toEqual(['say "hi"', "привет"]);
    expect(parseCards("red;красный\nblue;синий", "semicolon").cards).toHaveLength(2);
  });

  it("экспорт в текст и обратно", () => {
    const cards = [{ front: "a\tb", back: "c\nd" }];
    expect(parseCards(cardsToText(cards)).cards).toEqual([{ front: "a b", back: "c d" }]);
  });
});

describe("колода в ссылке", () => {
  const deck = { title: "Физика: формулы", cards: [{ front: "Импульс", back: "p = mv" }, { front: "Om qonuni", back: "I = U / R — o'g'ri «tok»" }] };

  it("кодирует и раскодирует кириллицу и латиницу", () => {
    const code = encodeDeck(deck)!;
    expect(code).toMatch(/^1[A-Za-z0-9_-]+$/);
    expect(decodeDeck(code)).toEqual(deck);
  });

  it("повреждённый код — null", () => {
    const code = encodeDeck(deck)!;
    expect(decodeDeck(code.slice(0, -5))).toBeNull();
    expect(decodeDeck("2abc")).toBeNull();
    expect(decodeDeck("1***")).toBeNull();
    expect(decodeDeck("1" + btoa("[1,2]"))).toBeNull();
  });

  it("слишком большая колода не помещается в ссылку", () => {
    const big = { title: "x", cards: Array.from({ length: 300 }, (_, i) => ({ front: `термин ${i} `.repeat(4), back: "определение ".repeat(20) })) };
    expect(encodeDeck(big)).toBeNull();
    const ok = encodeDeck({ title: "x", cards: big.cards.slice(0, 5) });
    expect(ok && ok.length).toBeLessThan(MAX_CODE_LENGTH);
  });

  it("код готовой колоды и разбор вставленной ссылки", () => {
    expect(readyCode("algebra")).toBe("r-algebra");
    expect(readySubject("r-algebra")).toBe("algebra");
    expect(readySubject("r-../x")).toBeNull();
    const code = encodeDeck(deck)!;
    expect(parseShareInput(`https://chinor.myschool.uz/share/deck/${code}`)).toBe(code);
    expect(parseShareInput(`/s/chinor/share/deck/r-physics`)).toBe("r-physics");
    expect(parseShareInput("привет")).toBeNull();
  });
});

describe("журнал и серия", () => {
  it("записывает ответы по колодам", () => {
    let log = logAnswer({}, "2026-12-08", "d1", true, 4000);
    log = logAnswer(log, "2026-12-08", "d1", false, 3000);
    expect(log["2026-12-08"]).toEqual({ reviews: 2, newCards: 1, ms: 7000, decks: { d1: { n: 1, r: 1 } } });
  });

  it("серия считается до вчера, если сегодня ещё не занимались", () => {
    const day = { reviews: 5, newCards: 0, ms: 0, decks: {} };
    const log = { "2026-12-01": day, "2026-12-02": day, "2026-12-03": day, "2026-12-05": day, "2026-12-06": day, "2026-12-07": day };
    const s = streakStats(log, "2026-12-08");
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
    expect(s.daysLearned).toBe(6);
    expect(s.studiedToday).toBe(false);
    expect(streakStats({ ...log, "2026-12-08": day }, "2026-12-08").current).toBe(4);
    expect(streakStats({ "2026-12-01": day }, "2026-12-08").current).toBe(0);
  });

  it("тепловая карта: недели с понедельника, будущее пустое", () => {
    const h = heatmap({ "2026-12-07": { reviews: 12, newCards: 0, ms: 0, decks: {} } }, "2026-12-08", 3);
    expect(h).toHaveLength(3);
    expect(h[2][0]).toEqual({ date: "2026-12-07", count: 12 });
    expect(h[2][1]).toEqual({ date: "2026-12-08", count: 0 });
    expect(h[2][2]).toBeNull();
    expect(h[0][0]?.date).toBe("2026-11-23");
    expect([0, 5, 15, 45, 99].map(heatLevel)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("готовые колоды", () => {
  it("строятся из тем уроков школы, id карточек стабильны", () => {
    const data = getSchoolData("chinor", "2026-12-08");
    const ru = readyDecks(data, "ru");
    const uz = readyDecks(data, "uz");
    expect(ru.length).toBeGreaterThan(3);
    expect(ru.map((d) => d.cards.map((c) => c.id))).toEqual(uz.map((d) => d.cards.map((c) => c.id)));
    const alg = ru.find((d) => d.subjectId === "algebra")!;
    expect(alg.cards.some((c) => c.front === "Дискриминант")).toBe(true);
    expect(uz.find((d) => d.subjectId === "algebra")!.cards.some((c) => c.front === "Diskriminant")).toBe(true);
  });

  it("демо-прогресс и журнал детерминированы и в прошлом", () => {
    const data = getSchoolData("kelajak", "2026-12-08");
    const decks = readyDecks(data, "ru");
    const a = demoProgress(decks, data.today, "kelajak");
    expect(a).toEqual(demoProgress(decks, data.today, "kelajak"));
    const states = Object.values(a);
    expect(states.length).toBeGreaterThan(5);
    expect(states.every((s) => (s.last ?? 0) < dayStart("2026-12-08"))).toBe(true);
    // Есть и карточки к повторению сегодня, и с будущим сроком.
    expect(deckCounts(decks[0].cards, a, NOW, { newLeft: 20, reviewLeft: 200 }).review + deckCounts(decks[1].cards, a, NOW, { newLeft: 20, reviewLeft: 200 }).review).toBeGreaterThan(0);
    const log = demoLog(data.today, "kelajak", decks.map((d) => d.id));
    expect(Object.keys(log).every((d) => d < "2026-12-08")).toBe(true);
    expect(streakStats(log, "2026-12-08").current).toBeGreaterThanOrEqual(3);
  });
});
