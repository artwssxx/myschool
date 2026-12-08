import { describe, expect, it } from "vitest";
import { isCardCode, studentCardCode } from "@/lib/student/card";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import { buildLibrary } from "./catalog";
import { mapHeader, parseCsv, parseGrades, parseLang, parseType, previewImport } from "./csv";
import {
  availabilityMap,
  canIssue,
  canRenew,
  daysUntil,
  dueDateFor,
  expandCopies,
  isbn13,
  isRead,
  isValidIsbn,
  lastMonths,
  listProgress,
  loanState,
  nextOpenDay,
  notesMarkdown,
  overdueDays,
  placeHold,
  promoteQueue,
  queuePosition,
  reserveUntil,
} from "./logic";
import { fold, normInv, searchCatalog, searchReaders } from "./search";
import { parseText, searchText, segments } from "./text-format";
import { getText, TEXT_IDS } from "./texts";
import type { Copy, Edition, Hold, Loan, Reader } from "./types";

const ed = (id: string, title: string, authors: string[], extra: Partial<Edition> = {}): Edition => ({
  id,
  title,
  authors,
  year: 2000,
  publisher: "Demo",
  isbn: "",
  lang: "uz",
  type: "fiction",
  subjectIds: [],
  grades: [],
  topics: [],
  about: { ru: "", uz: "" },
  shelf: "B-01",
  cover: "#1f3a6d",
  added: "2024-09-01",
  ...extra,
});

const books: Edition[] = [
  ed("otkan", "O'tkan kunlar", ["Abdulla Qodiriy"], { subjectIds: ["literature"], grades: [9, 10, 11], added: "2023-01-01" }),
  ed("utkan", "Ўткан кунлар", ["Абдулла Қодирий"], { lang: "uz_cyrl", subjectIds: ["literature"], grades: [9, 10, 11] }),
  ed("kapitan", "Капитанская дочка", ["А. С. Пушкин"], { lang: "ru", subjectIds: ["literature"], grades: [8, 9, 10], year: 1836 }),
  ed("animal", "Animal Farm", ["George Orwell"], { lang: "en", subjectIds: ["english"], grades: [9, 10, 11], year: 1945 }),
  ed("onegin", "Евгений Онегин", ["А. С. Пушкин"], { lang: "ru", year: 1833, added: "2026-12-01" }),
  ed("newton", "Законы Ньютона", ["Кафедра физики"], { lang: "ru", type: "electronic", subjectIds: ["physics"], textId: "newton", topics: ["механика"] }),
  ed("mertvye", "Мёртвые души", ["Н. В. Гоголь"], { lang: "ru" }),
  ed("chayon", "Mehrobdan chayon", ["Abdulla Qodiriy"]),
];

describe("поиск: свёртка письменностей", () => {
  it("латиница ↔ кириллица, апострофы, регистр", () => {
    expect(fold("O‘tkan kunlar")).toBe("otkan kunlar");
    expect(fold("Ўткан кунлар")).toBe("otkan kunlar");
    expect(fold("Абдулла Қодирий")).toBe(fold("Abdulla Qodiriy"));
    expect(fold("Ғафур Ғулом")).toBe(fold("G'afur G'ulom"));
    expect(fold("Чўлпон")).toBe(fold("Cho'lpon"));
    expect(fold("Худойберди Тўхтабоев")).toBe(fold("Xudoyberdi To'xtaboyev"));
    expect(fold("Меҳробдан чаён")).toBe(fold("Mehrobdan chayon"));
    expect(fold("Евгений")).toBe("yevgeniy");
  });

  it("ё и е в русском равны", () => {
    expect(fold("Мёртвые")).toBe(fold("мертвые"));
  });

  it("находит обе версии романа по любому написанию", () => {
    const ids = (q: string) => searchCatalog(books, { q }).map((b) => b.id).sort();
    expect(ids("o'tkan")).toEqual(["otkan", "utkan"]);
    expect(ids("ўткан")).toEqual(["otkan", "utkan"]);
    expect(ids("otkan kunlar")).toEqual(["otkan", "utkan"]);
    expect(ids("қодирий")).toEqual(["chayon", "otkan", "utkan"]);
    expect(ids("пушкин")).toEqual(["kapitan", "onegin"]);
    expect(ids("pushkin")).toEqual(["kapitan", "onegin"]);
    expect(ids("мертвые")).toEqual(["mertvye"]);
    expect(ids("механика")).toEqual(["newton"]);
    expect(ids("гарри поттер")).toEqual([]);
  });

  it("сначала совпадения в названии, потом у автора", () => {
    const list = searchCatalog([ed("a", "Записки о Пушкине", ["Иванов"]), ed("b", "Сказки", ["А. С. Пушкин"])], { q: "пушкин" });
    expect(list.map((b) => b.id)).toEqual(["a", "b"]);
  });
});

describe("фильтры и сортировка каталога", () => {
  it("предмет, класс, язык, тип, электронная версия", () => {
    expect(searchCatalog(books, { subject: "literature" }).map((b) => b.id).sort()).toEqual(["kapitan", "otkan", "utkan"]);
    expect(searchCatalog(books, { grade: 8, subject: "literature" }).map((b) => b.id)).toEqual(["kapitan"]);
    expect(searchCatalog(books, { lang: "uz_cyrl" }).map((b) => b.id)).toEqual(["utkan"]);
    expect(searchCatalog(books, { type: "electronic" }).map((b) => b.id)).toEqual(["newton"]);
    expect(searchCatalog(books, { electronic: true }).map((b) => b.id)).toEqual(["newton"]);
    // Книга без классов подходит любому классу.
    expect(searchCatalog(books, { grade: 5 }).map((b) => b.id)).toContain("onegin");
  });

  it("«есть в наличии» по доступности", () => {
    const list = searchCatalog(books, { available: true }, "title", { available: (id) => (id === "animal" ? 1 : 0) });
    expect(list.map((b) => b.id)).toEqual(["animal"]);
  });

  it("сортировка: новые, по году, по названию", () => {
    expect(searchCatalog(books, {}, "new")[0].id).toBe("onegin");
    expect(searchCatalog(books, { lang: "ru" }, "year").map((b) => b.year)).toEqual([2000, 2000, 1836, 1833]);
    expect(searchCatalog([ed("b", "Bobur", []), ed("a", "Alpomish", [])], {}, "title").map((b) => b.id)).toEqual(["a", "b"]);
  });

  it("скрытые издания не показываются ученику, но есть в фонде у библиотекаря", () => {
    expect(searchCatalog([ed("h", "Hidden", [], { hidden: true })], {})).toEqual([]);
    expect(searchCatalog([ed("h", "Hidden", [], { hidden: true })], { includeHidden: true }).map((e) => e.id)).toEqual(["h"]);
  });

  it("ISBN ищется с дефисами и без", () => {
    const e = ed("i", "Some Book", [], { isbn: "978-9943-12345-6" });
    expect(searchCatalog([e], { q: "9789943123456" }).map((x) => x.id)).toEqual(["i"]);
    expect(searchCatalog([e], { q: "978-9943" }).map((x) => x.id)).toEqual(["i"]);
  });
});

describe("сроки, продление, просрочки", () => {
  it("daysUntil", () => {
    expect(daysUntil("2026-12-08", "2026-12-10")).toBe(2);
    expect(daysUntil("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysUntil("2026-12-10", "2026-12-08")).toBe(-2);
  });

  it("библиотека не работает в воскресенье и праздники", () => {
    expect(nextOpenDay("2026-12-08")).toBe("2026-12-09"); // День Конституции
    expect(nextOpenDay("2026-12-13")).toBe("2026-12-14"); // воскресенье
    expect(nextOpenDay("2026-12-31")).toBe("2026-12-31");
    expect(nextOpenDay("2027-01-01")).toBe("2027-01-02");
  });

  it("бронь держим три дня, воскресенье пропускаем", () => {
    expect(reserveUntil("2026-12-07")).toBe("2026-12-10");
    expect(reserveUntil("2026-12-10")).toBe("2026-12-14");
  });

  it("срок выдачи по типу издания", () => {
    expect(dueDateFor("fiction", "2026-12-01")).toBe("2026-12-15");
    expect(dueDateFor("fiction", "2026-11-29")).toBe("2026-12-14"); // 13-е — воскресенье
    expect(dueDateFor("textbook", "2026-12-01")).toBe("2027-05-31");
    expect(dueDateFor("reference", "2026-12-01")).toBe("2026-12-04");
  });

  const loan = (due: string, extra: Partial<Loan> = {}): Loan => ({ id: "l", copyId: "CH-00001", editionId: "e", readerId: "r1", issued: "2026-11-20", due, renewals: 0, ...extra });

  it("состояние выдачи и дни просрочки", () => {
    expect(loanState(loan("2026-12-20"), "2026-12-08")).toBe("active");
    expect(loanState(loan("2026-12-10"), "2026-12-08")).toBe("dueSoon");
    expect(loanState(loan("2026-12-01"), "2026-12-08")).toBe("overdue");
    expect(overdueDays(loan("2026-12-01"), "2026-12-08")).toBe(7);
    expect(overdueDays(loan("2026-12-01", { returned: "2026-12-05" }), "2026-12-08")).toBe(0);
    expect(loanState(loan("2026-12-01", { lost: "2026-12-07" }), "2026-12-08")).toBe("lost");
  });

  it("продление: +14 дней, не больше двух раз, ученик — не при просрочке, никто — при очереди", () => {
    expect(canRenew(loan("2026-12-10"), [], "2026-12-08", "student")).toEqual({ ok: true, due: "2026-12-24" });
    expect(canRenew(loan("2026-12-10", { renewals: 2 }), [], "2026-12-08", "student")).toEqual({ ok: false, reason: "limit" });
    expect(canRenew(loan("2026-12-01"), [], "2026-12-08", "student")).toEqual({ ok: false, reason: "overdue" });
    // Библиотекарь продлевает просроченную от сегодняшнего дня.
    expect(canRenew(loan("2026-12-01"), [], "2026-12-08", "librarian")).toEqual({ ok: true, due: "2026-12-22" });
    const queue: Hold = { id: "h", editionId: "e", readerId: "r2", created: "2026-12-05", seq: 1, status: "waiting" };
    expect(canRenew(loan("2026-12-10"), [queue], "2026-12-08", "student")).toEqual({ ok: false, reason: "queue" });
  });
});

describe("доступность и очередь броней", () => {
  const e = ed("e1", "Wonder", ["R. J. Palacio"]);
  const copies: Copy[] = expandCopies({ ...e, inv: { from: 10, n: 3, acquired: 2024, lost: [2] } }, "CH");
  const today = "2026-12-09";

  it("инвентарные номера и утерянные экземпляры", () => {
    expect(copies.map((c) => c.id)).toEqual(["CH-00010", "CH-00011", "CH-00012"]);
    expect(copies.map((c) => c.status)).toEqual(["ok", "ok", "lost"]);
  });

  it("доступно = экземпляры − выдано − отложено", () => {
    const loans: Loan[] = [{ id: "l1", copyId: "CH-00010", editionId: "e1", readerId: "r1", issued: "2026-12-01", due: "2026-12-15", renewals: 0 }];
    const holds: Hold[] = [{ id: "h1", editionId: "e1", readerId: "r2", created: today, seq: 1, status: "ready", readyUntil: "2026-12-12" }];
    expect(availabilityMap(copies, loans, holds, today).get("e1")).toEqual({ total: 2, onLoan: 1, reserved: 1, waiting: 0, available: 0 });
    // Отложенную книгу не забрали в срок — она снова на полке.
    expect(availabilityMap(copies, loans, holds, "2026-12-14").get("e1")?.available).toBe(1);
  });

  it("бронь: свободный экземпляр откладывается, иначе — очередь", () => {
    const state = { copies, loans: [] as Loan[], holds: [] as Hold[] };
    const a = placeHold(e, "r1", state, today, "h1");
    expect(a.ok && a.hold.status).toBe("ready");
    expect(a.ok && a.hold.readyUntil).toBe("2026-12-12");
    if (a.ok) state.holds.push(a.hold);
    const b = placeHold(e, "r2", state, today, "h2");
    if (b.ok) state.holds.push(b.hold);
    const c = placeHold(e, "r3", state, today, "h3");
    expect(c.ok && c.hold.status).toBe("waiting");
    if (c.ok) state.holds.push(c.hold);
    const d = placeHold(e, "r4", state, "2026-12-10", "h4");
    if (d.ok) state.holds.push(d.hold);
    expect(queuePosition(state.holds[2], state.holds, today)).toBe(1);
    expect(queuePosition(state.holds[3], state.holds, today)).toBe(2);
    expect(placeHold(e, "r3", state, today, "h5")).toEqual({ ok: false, reason: "duplicate" });
    expect(placeHold({ id: "x", readingRoom: true }, "r1", state, today, "h6")).toEqual({ ok: false, reason: "readingRoom" });
  });

  it("после возврата первый в очереди получает отложенную книгу", () => {
    const loans: Loan[] = [
      { id: "l1", copyId: "CH-00010", editionId: "e1", readerId: "r1", issued: "2026-11-20", due: "2026-12-04", renewals: 0, returned: today },
      { id: "l2", copyId: "CH-00011", editionId: "e1", readerId: "r2", issued: "2026-11-25", due: "2026-12-09", renewals: 0 },
    ];
    const holds: Hold[] = [
      { id: "h2", editionId: "e1", readerId: "r4", created: "2026-12-03", seq: 2, status: "waiting" },
      { id: "h1", editionId: "e1", readerId: "r3", created: "2026-12-03", seq: 1, status: "waiting" },
    ];
    expect(promoteQueue("e1", { copies, loans, holds }, today)).toEqual([{ id: "h1", patch: { status: "ready", readyUntil: "2026-12-12" } }]);
  });

  it("истёкшая бронь закрывается и отдаёт книгу следующему", () => {
    const holds: Hold[] = [
      { id: "h1", editionId: "e1", readerId: "r3", created: "2026-12-01", seq: 1, status: "ready", readyUntil: "2026-12-04" },
      { id: "h2", editionId: "e1", readerId: "r4", created: "2026-12-02", seq: 2, status: "waiting" },
    ];
    const loans: Loan[] = [{ id: "l2", copyId: "CH-00011", editionId: "e1", readerId: "r2", issued: "2026-11-25", due: "2026-12-09", renewals: 0 }];
    expect(promoteQueue("e1", { copies, loans, holds }, today)).toEqual([
      { id: "h1", patch: { status: "expired", closed: today } },
      { id: "h2", patch: { status: "ready", readyUntil: "2026-12-12" } },
    ]);
  });

  it("выдача: свой резерв закрывается, чужой — предупреждение, утерянный — нельзя", () => {
    const holds: Hold[] = [{ id: "h1", editionId: "e1", readerId: "r3", created: today, seq: 1, status: "ready", readyUntil: "2026-12-12" }];
    const loans: Loan[] = [{ id: "l2", copyId: "CH-00011", editionId: "e1", readerId: "r2", issued: "2026-11-25", due: "2026-12-09", renewals: 0 }];
    const state = { copies, loans, holds, editions: [e] };
    expect(canIssue("CH-00010", "r3", state, today)).toEqual({ ok: true, holdId: "h1" });
    expect(canIssue("CH-00010", "r9", state, today)).toEqual({ ok: true, warning: "reserved", holdId: undefined });
    expect(canIssue("CH-00011", "r9", state, today)).toEqual({ ok: false, reason: "onLoan" });
    expect(canIssue("CH-00012", "r9", state, today)).toEqual({ ok: false, reason: "lost" });
    expect(canIssue("CH-99999", "r9", state, today)).toEqual({ ok: false, reason: "noCopy" });
  });
});

describe("читатели и инвентарные номера", () => {
  const rd = (id: string, name: string, cls: string, grade: number): Reader => ({ id, name, classId: cls, className: { ru: cls.replace(/(\d+)(\w)/, "$1-$2"), uz: cls.replace(/(\d+)(\w)/, "$1-$2") }, grade, card: studentCardCode("chinor", id), telegram: true });
  const readers = [rd("s1", "Karimova Aziza", "10A", 10), rd("s2", "Aliyev Timur", "10B", 10), rd("s3", "Karimov Bobur", "9A", 9)];
  it("по имени, классу и коду ученического билета", () => {
    expect(searchReaders(readers, "karim").map((r) => r.id)).toEqual(["s3", "s1"]); // сначала младшие классы
    expect(searchReaders(readers, "каримова").map((r) => r.id)).toEqual(["s1"]);
    expect(searchReaders(readers, "10-а").map((r) => r.id)).toEqual(["s1"]);
    expect(searchReaders(readers, "10").map((r) => r.id).sort()).toEqual(["s1", "s2"]);
    const code = readers[1].card; // «CHI-123456-7»
    expect(isCardCode(code)).toBe(true);
    expect(searchReaders(readers, code).map((r) => r.id)).toEqual(["s2"]);
    expect(searchReaders(readers, ` ${code.toLowerCase().replace(/-/g, " ")} `).map((r) => r.id)).toEqual(["s2"]); // ввод руками
    expect(searchReaders(readers, code.slice(4, 10)).map((r) => r.id)).toContain("s2"); // шесть цифр
    expect(searchReaders(readers, "CHI-000000-0")).toEqual([]);
  });
  it("нормализация инвентарного номера", () => {
    expect(normInv("ch 123", "CH")).toBe("CH-00123");
    expect(normInv("123", "KE")).toBe("KE-00123");
    expect(normInv("CH-00045", "CH")).toBe("CH-00045");
  });
});

describe("CSV-импорт", () => {
  it("разбор: разделитель, кавычки, пустые строки", () => {
    expect(parseCsv('a;b;c\n"x; y";"say ""hi""";3\n\n')).toEqual([["a", "b", "c"], ["x; y", 'say "hi"', "3"]]);
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("заголовки на трёх языках, язык и тип издания", () => {
    expect(mapHeader(["Название", "Muallif", "Year", "ISBN"])).toEqual({ title: 0, authors: 1, year: 2, isbn: 3 });
    expect(parseLang("ru")).toBe("ru");
    expect(parseLang("uz-cyrl")).toBe("uz_cyrl");
    expect(parseLang("ўзбекча")).toBe("uz_cyrl");
    expect(parseLang("o'zbek")).toBe("uz");
    expect(parseLang("klingon")).toBeNull();
    expect(parseType("Учебник")).toBe("textbook");
    expect(parseType("badiiy adabiyot")).toBe("fiction");
    expect(parseType("пособие")).toBe("manual");
    expect(parseGrades("5-7")).toEqual([5, 6, 7]);
    expect(parseGrades("10, 11")).toEqual([10, 11]);
    expect(parseGrades("abc")).toBeNull();
  });

  it("ISBN: контрольная цифра", () => {
    const isbn = isbn13("978994390001");
    expect(isValidIsbn(isbn)).toBe(true);
    expect(isValidIsbn("978-5-17-118366-1")).toBe(false);
    expect(isValidIsbn("0-306-40615-2")).toBe(true);
  });

  it("предпросмотр: новые, изменённые, без изменений, ошибки", () => {
    const isbn = isbn13("978994390001");
    const existing = [ed("e-otkan", "O'tkan kunlar", ["Abdulla Qodiriy"], { year: 1926, isbn, publisher: "Adabiyot uyi" }), ed("e-old", "Old Book", ["A"], { year: 2001 })];
    const csv = [
      "title;authors;year;publisher;isbn;lang;type;subjects;grades;copies",
      `O'tkan kunlar;Abdulla Qodiriy;1926;Yangi nashr;${isbn};uz;fiction;Литература;9-11;2`,
      "Old Book;A;2001;New Publisher;;uz;fiction;;;",
      "Новая книга;Автор;2024;Demo;;ru;учебник;Алгебра;10;5",
      ";Без названия;2020;;;;;;;",
      "Плохой год;X;20xx;;;ru;;;;",
      "Неизвестный язык;X;2020;;;klingon;;;;",
      "Новая книга;Автор;2024;Demo;;ru;учебник;Алгебра;10;5",
    ].join("\n");
    const p = previewImport(csv, existing, [{ id: "literature", name: { ru: "Литература", uz: "Adabiyot" } }, { id: "algebra", name: { ru: "Алгебра", uz: "Algebra" } }], 2026);
    expect(p.rows.map((r) => r.status)).toEqual(["changed", "changed", "new", "error", "error", "error", "error"]);
    const changed = p.rows[0];
    expect(changed.matchId).toBe("e-otkan");
    expect(changed.changes.map((c) => c.field)).toEqual(["publisher", "subjects", "grades", "copies"]);
    expect(p.rows[1].changes.map((c) => c.field)).toEqual(["publisher"]);
    expect(p.rows[2].draft?.type).toBe("textbook");
    expect(p.rows[2].draft?.subjectIds).toEqual(["algebra"]);
    expect(p.rows[2].copies).toBe(5);
    expect(p.rows[6].errors[0].ru).toMatch(/Повтор строки 4/);
    expect(p.counts).toEqual({ new: 1, changed: 2, same: 0, error: 4 });
  });

  it("без колонки названия — ничего не импортируем", () => {
    expect(previewImport("a;b\n1;2", [], [], 2026).rows).toEqual([]);
  });
});

describe("тексты для читалки", () => {
  it("разбор формата: главы, подзаголовки, списки, код", () => {
    const t = parseText("x", "# Глава\nПервый\nабзац.\n\n### Подзаголовок\n- пункт\n> цитата\n```\nprint(1)\n  x = 2\n```\n# Вторая\nТекст");
    expect(t.chapters.map((c) => c.title)).toEqual(["Глава", "Вторая"]);
    expect(t.chapters[0].blocks.map((b) => b.kind)).toEqual(["p", "h", "li", "quote", "code"]);
    expect(t.chapters[0].blocks[0]).toEqual({ id: "c1-1", kind: "p", text: "Первый абзац." });
    expect(t.chapters[0].blocks[4].text).toBe("print(1)\n  x = 2");
  });

  it("все тексты разбираются, в каждом несколько глав", () => {
    for (const id of TEXT_IDS) {
      const t = getText(id)!;
      expect(t.chapters.length).toBeGreaterThanOrEqual(4);
      expect(t.chapters.every((c) => c.title && c.blocks.length)).toBe(true);
    }
  });

  it("поиск в тексте с учётом апострофов", () => {
    const t = getText("quadratic")!;
    const hits = searchText(t, "Viyet");
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits[0].match.toLowerCase()).toBe("viyet");
    expect(searchText(t, "ildizlar yo‘q").length).toBeGreaterThan(0);
  });

  it("абзац режется на куски по выделениям", () => {
    expect(segments("abcdef", [{ start: 1, end: 3 }])).toEqual([
      { text: "a", start: 0 },
      { text: "bc", start: 1, hl: { start: 1, end: 3 } },
      { text: "def", start: 3 },
    ]);
  });
});

describe("чтение и списки", () => {
  it("прочитано: полка, дочитанный текст или возвращённая книга", () => {
    const ctx = {
      shelf: { a: { state: "done" as const, at: "2026-12-01" } },
      progress: { b: { pos: "c1-1", pct: 97, seconds: 60, started: "2026-12-01", last: "2026-12-02" }, c: { pos: "c1-1", pct: 40, seconds: 60, started: "2026-12-01", last: "2026-12-02" } },
      loans: [{ id: "l", copyId: "x", editionId: "d", readerId: "me", issued: "2026-11-01", due: "2026-11-15", returned: "2026-11-10", renewals: 0 }],
      readerId: "me",
    };
    expect(["a", "b", "c", "d", "e"].map((id) => isRead(id, ctx))).toEqual([true, true, false, true, false]);
    const list = { id: "l", title: { ru: "", uz: "" }, authorId: "t", authorName: "T", classIds: [], quarter: 2, created: "2026-12-01", items: [{ editionId: "a", importance: "required" as const }, { editionId: "c", importance: "required" as const }, { editionId: "d", importance: "extra" as const }] };
    expect(listProgress(list, (id) => isRead(id, ctx))).toEqual({ required: { done: 1, total: 2 }, extra: { done: 1, total: 1 } });
  });

  it("экспорт заметок в Markdown", () => {
    const md = notesMarkdown(
      [{ id: "1", editionId: "otkan", pid: "c1-2", start: 0, end: 5, text: "Matn  bor", color: "yellow", note: "Muhim", created: "2026-12-01" }],
      new Map([["otkan", books[0]]]),
      { title: "Мои заметки", exported: "8 декабря", note: "Заметка", colors: { yellow: "жёлтый", green: "зелёный", blue: "синий", pink: "розовый" } },
    );
    expect(md).toContain("## O'tkan kunlar — Abdulla Qodiriy");
    expect(md).toContain("> Matn bor");
    expect(md).toContain("**Заметка:** Muhim");
  });

  it("последние 12 месяцев", () => {
    expect(lastMonths("2026-12-08", 3)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(lastMonths("2026-02-01", 3)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });
});

describe("демо-фонд школ", () => {
  for (const slug of ["chinor", "kelajak", "quyosh"]) {
    it(`${slug}: 45–75 изданий, 5–8 электронных, данные согласованы`, () => {
      const school = getSchool(slug)!;
      const data = getSchoolData(school, "2026-12-08");
      const w = buildLibrary(school, data);
      expect(w.editions.length).toBeGreaterThanOrEqual(45);
      expect(w.editions.length).toBeLessThanOrEqual(75);
      const texts = w.editions.filter((e) => e.textId);
      expect(texts.length).toBeGreaterThanOrEqual(5);
      expect(texts.length).toBeLessThanOrEqual(8);
      expect(texts.every((e) => getText(e.textId!))).toBe(true);
      // id уникальны, инвентарные номера не повторяются
      expect(new Set(w.editions.map((e) => e.id)).size).toBe(w.editions.length);
      const copies = w.editions.flatMap((e) => expandCopies(e, w.prefix));
      expect(new Set(copies.map((c) => c.id)).size).toBe(copies.length);
      // один экземпляр не выдан дважды
      const open = w.loans.filter((l) => !l.returned && !l.lost);
      expect(new Set(open.map((l) => l.copyId)).size).toBe(open.length);
      // читательский билет — ученический билет (тот же код, что в настройках ученика)
      expect(w.readers.every((r) => isCardCode(r.card))).toBe(true);
      expect(w.me.card).toBe(studentCardCode(slug, data.me.id));
      // у демо-ученика две книги на руках, одна — через 2 дня (как в уведомлении)
      const mine = open.filter((l) => l.readerId === data.me.id);
      expect(mine.length).toBe(2);
      expect(mine.some((l) => daysUntil("2026-12-08", l.due) === 2)).toBe(true);
      // есть просрочки, очередь и отложенные книги
      expect(open.some((l) => l.due < "2026-12-08")).toBe(true);
      expect(w.holds.some((h) => h.readerId === data.me.id && h.status === "waiting")).toBe(true);
      expect(w.holds.some((h) => h.status === "ready")).toBe(true);
      expect(w.holds.some((h) => h.readerId === data.me.id && h.status === "ready")).toBe(true);
      // доступность не уходит в минус
      const avail = availabilityMap(copies, w.loans, w.holds, "2026-12-08");
      for (const a of avail.values()) expect(a.total - a.onLoan - a.reserved).toBeGreaterThanOrEqual(0);
      // списки чтения ссылаются на существующие издания
      expect(w.lists.length).toBeGreaterThanOrEqual(2);
      const ids = new Set(w.editions.map((e) => e.id));
      expect(w.lists.every((l) => l.items.every((i) => ids.has(i.editionId)))).toBe(true);
      // выделения демо-ученика указывают на настоящий текст
      for (const n of w.reading.notes) {
        const t = getText(w.editions.find((e) => e.id === n.editionId)!.textId!)!;
        const block = t.chapters.flatMap((c) => c.blocks).find((b) => b.id === n.pid)!;
        expect(block.text.slice(n.start, n.end)).toBe(n.text);
      }
    });
  }

  it("детерминированно: та же школа и дата — те же данные", () => {
    const school = getSchool("chinor")!;
    const data = getSchoolData(school, "2026-12-08");
    expect(JSON.stringify(buildLibrary(school, data))).toBe(JSON.stringify(buildLibrary(school, data)));
  });
});
