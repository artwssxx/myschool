import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import { checkQuestion, gradeQuiz, isAnswered, matchText, normText, parseNumber, publicBlock, publicLesson, publicQuestion, revealQuestion } from "./check";
import { blanksQ, matchQ, multiple, numberQ, orderQ, quiz, single, textQ } from "./content/build";
import { ALL_COURSES, coursesFor, findCourse } from "./content";
import { classRows, courseAuthors, courseCard, findCertificate, questionHitRate, seedAssignments, seedProgress, simulateStudent } from "./demo";
import { inviteHash, normalizeCode, shuffledNotIdentity } from "./hash";
import { parseInline, parseMarkdown, plainText } from "./markdown";
import { certCode, courseStats, dueStatus, isCertCode, lessonStats, makeDueDates, nextDue, openStatus, outlineOf, resumeTarget, reviewKey } from "./progress";
import type { CourseState, MatchQ, OrderQ, PublicQuestion, Review } from "./types";
import { youtubeEmbed, youtubeId, youtubeStart } from "./youtube";
import { callLabel, WORKER_SOURCE } from "./code";
import { courseSummary, isMine, staffCourseData, teacherClasses } from "./staff";

const l = (ru: string, uz = ru) => ({ ru, uz });
const SEED = "test-seed";

describe("нормализация ответов", () => {
  it("текст: регистр, ё, апострофы, пробелы и точка в конце", () => {
    expect(normText("  Ёлка  Зелёная. ")).toBe("елка зеленая");
    expect(normText("Oʻzbekiston")).toBe(normText("O'zbekiston"));
    expect(normText("«str»")).toBe("str");
  });
  it("числа: запятая, минус, пробелы, дроби", () => {
    expect(parseNumber("3,5")).toBe(3.5);
    expect(parseNumber("−2")).toBe(-2);
    expect(parseNumber("1 000 000")).toBe(1000000);
    expect(parseNumber("3/4")).toBe(0.75);
    expect(parseNumber("abc")).toBeNull();
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("1/0")).toBeNull();
  });
  it("текст по шаблону — на всю строку, без учёта регистра", () => {
    expect(matchText("The 1960s", [], "(the\\s+)?1960'?s?")).toBe(true);
    expect(matchText("1960s and 1970s", [], "(the\\s+)?1960'?s?")).toBe(false);
    expect(matchText("x", [], "(")).toBe(false); // сломанный шаблон — просто «неверно»
    expect(matchText("a".repeat(600), ["a".repeat(600)])).toBe(false);
  });
});

describe("проверка вопросов всех типов", () => {
  const sq = single("s", l("?"), [l("A"), l("B"), l("C")], 1);
  const mq = multiple("m", l("?"), [l("0"), l("5"), l("-5")], [0, 1]);
  const tq = textQ("t", l("?"), ["str", "строка"]);
  const pq = textQ("p", l("?"), ["2; 7"], { pattern: "\\s*(2\\s*[;,]\\s*7|7\\s*[;,]\\s*2)\\s*" });
  const nq = numberQ("n", l("?"), 0.85, 0.01, { points: 2 });
  const oq = orderQ("o", l("?"), [l("1"), l("2"), l("3"), l("4")]);
  const xq = matchQ("x", l("?"), [
    [l("a"), l("A")],
    [l("b"), l("B")],
    [l("c"), l("C")],
  ]);
  const bq = blanksQ("b", l("?"), l("a = [[1]], b = [[2]]"), [["2"], ["-7", "−7"]]);

  it("один ответ", () => {
    expect(checkQuestion(sq, "b", SEED)).toMatchObject({ correct: true, score: 1 });
    expect(checkQuestion(sq, "a", SEED).correct).toBe(false);
    expect(checkQuestion(sq, ["b"], SEED).correct).toBe(false);
  });
  it("несколько ответов — нужен точный набор", () => {
    expect(checkQuestion(mq, ["b", "a"], SEED).correct).toBe(true);
    expect(checkQuestion(mq, ["a"], SEED).correct).toBe(false);
    expect(checkQuestion(mq, ["a", "b", "c"], SEED).correct).toBe(false);
  });
  it("ввод текста: точно и по шаблону", () => {
    expect(checkQuestion(tq, " СТРОКА ", SEED).correct).toBe(true);
    expect(checkQuestion(tq, "int", SEED).correct).toBe(false);
    expect(checkQuestion(pq, "7 ; 2", SEED).correct).toBe(true);
    expect(checkQuestion(pq, "2,7", SEED).correct).toBe(true);
    expect(checkQuestion(pq, "2; 8", SEED).correct).toBe(false);
  });
  it("число с допуском", () => {
    expect(checkQuestion(nq, "0,85", SEED)).toMatchObject({ correct: true, score: 2 });
    expect(checkQuestion(nq, "0.86", SEED).correct).toBe(true);
    expect(checkQuestion(nq, "0.84", SEED).correct).toBe(true);
    expect(checkQuestion(nq, "0.87", SEED).correct).toBe(false);
    expect(checkQuestion(nq, "", SEED).correct).toBe(false);
  });
  it("упорядочить: в публичной версии порядок перемешан, ответ — в публичных id", () => {
    const pub = publicQuestion(oq, SEED) as Extract<PublicQuestion, { type: "order" }>;
    expect(pub.items.map((i) => i.text.ru)).not.toEqual(["1", "2", "3", "4"]);
    // Как есть (перемешанный порядок) — неверно.
    expect(checkQuestion(oq, pub.items.map((i) => i.id), SEED).correct).toBe(false);
    // Правильный порядок по тексту — верно.
    const right = ["1", "2", "3", "4"].map((t) => pub.items.find((i) => i.text.ru === t)!.id);
    expect(checkQuestion(oq, right, SEED).correct).toBe(true);
    expect((revealQuestion(oq, SEED) as { answer: string[] }).answer).toEqual(right);
    // С другим вариантом те же публичные id значат другое.
    expect(checkQuestion(oq, right, "other-seed").correct).toBe(oq.items.length < 2);
  });
  it("сопоставить: частичные баллы", () => {
    const pub = publicQuestion(xq, SEED) as Extract<PublicQuestion, { type: "match" }>;
    const rightOf = (t: string) => pub.right.find((r) => r.text.ru === t)!.id;
    const full = { l0: rightOf("A"), l1: rightOf("B"), l2: rightOf("C") };
    expect(checkQuestion(xq, full, SEED)).toMatchObject({ correct: true, score: 3 });
    const part = { l0: rightOf("A"), l1: rightOf("C"), l2: rightOf("B") };
    expect(checkQuestion(xq, part, SEED)).toMatchObject({ correct: false, score: 1 });
    expect(revealQuestion(xq, SEED)).toEqual({ type: "match", answer: full });
  });
  it("пропуски: каждый пропуск отдельно", () => {
    expect(checkQuestion(bq, { b1: "2", b2: "−7" }, SEED)).toMatchObject({ correct: true, score: 2 });
    expect(checkQuestion(bq, { b1: "2", b2: "7" }, SEED)).toMatchObject({ correct: false, score: 1 });
    expect(checkQuestion(bq, "2", SEED).score).toBe(0);
  });
  it("«отвечено ли» по публичной версии", () => {
    const pub = publicQuestion(bq, SEED);
    expect(isAnswered(pub, { b1: "2" })).toBe(false);
    expect(isAnswered(pub, { b1: "2", b2: "x" })).toBe(true);
  });
});

describe("тест целиком и показ ответов", () => {
  const q = [single("a", l("?"), [l("x"), l("y")], 0), numberQ("b", l("?"), 4, 0, { points: 3 })];
  it("баллы, процент и прохождение", () => {
    const quizBlock = quiz("q", l("T"), q, { passPct: 70, showAnswers: "never" });
    const r = gradeQuiz(quizBlock, { a: "b", b: "4" }, SEED);
    expect(r).toMatchObject({ score: 3, max: 4, pct: 75, passed: true });
    expect(r.reveal).toBeUndefined();
    expect(gradeQuiz(quizBlock, { a: "a" }, SEED)).toMatchObject({ score: 1, pct: 25, passed: false });
  });
  it("ответы: always / passed / end", () => {
    const passedOnly = quiz("q", l("T"), q, { showAnswers: "passed" });
    expect(gradeQuiz(passedOnly, {}, SEED).reveal).toBeUndefined();
    expect(gradeQuiz(passedOnly, { a: "a", b: "4" }, SEED).reveal).toBeDefined();
    const end = quiz("q", l("T"), q, { showAnswers: "end", attempts: 2 });
    expect(gradeQuiz(end, {}, SEED, 1).reveal).toBeUndefined();
    expect(gradeQuiz(end, {}, SEED, 2).reveal).toMatchObject({ a: { type: "single", answer: "a" }, b: { type: "number", answer: 4 } });
    expect(gradeQuiz(quiz("q", l("T"), q, { showAnswers: "always" }), {}, SEED).reveal).toBeDefined();
  });
});

describe("публичная версия без ответов", () => {
  it("в уроках всех курсов нет правильных ответов, скрытых тестов и примеров ответов", () => {
    for (const c of ALL_COURSES) {
      for (const lesson of c.modules.flatMap((m) => m.lessons)) {
        const json = JSON.stringify(publicLesson(lesson, SEED));
        expect(json).not.toMatch(/"answer"|"accept"|"pattern"|"pairs"|"explain"|"samples"|"hidden"/);
        for (const b of lesson.blocks) {
          if (b.kind === "code") {
            const pub = publicBlock(b, SEED);
            expect(pub.kind === "code" && pub.tests.length + pub.hiddenCount).toBe(b.tests.length);
          }
        }
      }
    }
  });
  it("перемешивание вариантов зависит от ученика и стабильно", () => {
    const q = single("s", l("?"), "abcdef".split("").map((x) => l(x)), 0);
    const a = publicQuestion(q, "u1", true);
    expect(publicQuestion(q, "u1", true)).toEqual(a);
    const orders = new Set(["u1", "u2", "u3", "u4"].map((u) => JSON.stringify(publicQuestion(q, u, true))));
    expect(orders.size).toBeGreaterThan(1);
    expect((publicQuestion(q, "u1", false) as { options: { id: string }[] }).options.map((o) => o.id)).toEqual(["a", "b", "c", "d", "e", "f"]);
  });
  it("перемешанный порядок никогда не совпадает с правильным", () => {
    for (let i = 0; i < 50; i++) expect(shuffledNotIdentity([1, 2], `s${i}`)).toEqual([2, 1]);
  });
});

describe("контент курсов", () => {
  it("уникальные id, корректные ответы и метки пропусков", () => {
    for (const c of ALL_COURSES) {
      const ids = new Set<string>();
      const lessonIds = new Set<string>();
      for (const lesson of c.modules.flatMap((m) => m.lessons)) {
        expect(lessonIds.has(lesson.id), `${c.id}/${lesson.id}`).toBe(false);
        lessonIds.add(lesson.id);
        for (const b of lesson.blocks) {
          expect(ids.has(b.id), `${c.id}/${b.id}`).toBe(false);
          ids.add(b.id);
          if (b.kind !== "quiz") continue;
          for (const q of b.questions) {
            expect(ids.has(q.id), `${c.id}/${q.id}`).toBe(false);
            ids.add(q.id);
            if (q.type === "single") expect(q.options.some((o) => o.id === q.answer), q.id).toBe(true);
            if (q.type === "multiple") expect(q.answer.every((a) => q.options.some((o) => o.id === a)), q.id).toBe(true);
            if (q.type === "text") expect(q.accept.length, q.id).toBeGreaterThan(0);
            if (q.type === "blanks")
              for (const lang of ["ru", "uz"] as const) expect((q.text[lang].match(/\[\[\d+\]\]/g) ?? []).length, `${q.id} ${lang}`).toBe(q.blanks.length);
            if (q.type === "order" || q.type === "match") expect((q as OrderQ).items?.length ?? (q as MatchQ).pairs.length).toBeGreaterThan(1);
          }
        }
      }
      expect(c.modules.length).toBeGreaterThanOrEqual(2);
      for (const m of c.modules) expect(m.lessons.length).toBeGreaterThanOrEqual(1);
    }
  });
  it("правильные ответы из контента проходят свою же проверку", () => {
    for (const c of ALL_COURSES)
      for (const b of c.modules.flatMap((m) => m.lessons).flatMap((x) => x.blocks)) {
        if (b.kind !== "quiz") continue;
        for (const q of b.questions) {
          const rv = revealQuestion(q, SEED);
          const ans = rv.type === "number" ? String(rv.answer) : rv.answer;
          expect(checkQuestion(q, ans, SEED).correct, `${c.id}/${q.id}`).toBe(true);
        }
      }
  });
  it("у начальной школы свой набор курсов", () => {
    expect(coursesFor({ kind: "primary" }).map((c) => c.id)).toEqual(["times-tables", "read-english"]);
    expect(coursesFor({ kind: "lyceum" }).length).toBeGreaterThanOrEqual(4);
    expect(findCourse({ kind: "primary" }, "quadratic")).toBeUndefined();
  });
});

describe("прогресс и прохождение", () => {
  const course = findCourse({ kind: "school" }, "quadratic")!;
  const outline = outlineOf(course.modules);
  const steps = outline.flatMap((m) => m.lessons).flatMap((x) => x.steps);
  const full = (): CourseState => ({
    steps: Object.fromEntries(steps.map((s) => [s.id, s.kind === "open" ? { done: true, at: "2026-12-01T10:00:00Z", text: "ответ" } : { done: true, at: "2026-12-01T10:00:00Z", ...(s.points ? { score: s.points, max: s.points } : {}) }])),
  });

  it("пустой прогресс", () => {
    const s = courseStats(outline, undefined, course.passPct);
    expect(s).toMatchObject({ stepsDone: 0, pct: 0, points: 0, complete: false, certificate: false });
    expect(s.steps).toBe(steps.length);
  });
  it("всё пройдено: курс завершён, открытые ответы ждут проверки, но сертификат уже можно", () => {
    const s = courseStats(outline, full(), course.passPct);
    expect(s.complete).toBe(true);
    expect(s.pending).toBe(2);
    expect(s.certificate).toBe(true);
    expect(s.lessonsDone).toBe(s.lessons);
  });
  it("«на доработку» снимает отметку с шага, новый ответ снова засчитывает", () => {
    const cs = full();
    const revise: Review = { score: 0, max: 5, status: "revise", comment: "ошибка", at: "2026-12-02T10:00:00Z", by: "t0" };
    const reviewOf = (id: string) => (id === "prac-open" ? revise : undefined);
    expect(openStatus(cs.steps["prac-open"], revise)).toBe("revise");
    expect(courseStats(outline, cs, course.passPct, reviewOf).complete).toBe(false);
    cs.steps["prac-open"] = { done: true, at: "2026-12-03T10:00:00Z", text: "исправила" };
    expect(openStatus(cs.steps["prac-open"], revise)).toBe("pending");
    expect(courseStats(outline, cs, course.passPct, reviewOf).complete).toBe(true);
  });
  it("баллы за принятый открытый ответ и порог сертификата", () => {
    const cs = full();
    for (const s of steps) if (s.points && s.kind !== "open") cs.steps[s.id] = { ...cs.steps[s.id], score: 0 };
    const accepted: Review = { score: 5, max: 5, status: "accepted", comment: "", at: "2026-12-02T10:00:00Z", by: "t0" };
    const s = courseStats(outline, cs, course.passPct, () => accepted);
    expect(s.complete).toBe(true);
    expect(s.points).toBe(10);
    expect(s.certificate).toBe(false);
  });
  it("урок: сколько шагов пройдено", () => {
    const lesson = outline[0].lessons[0];
    expect(lessonStats(lesson, { steps: { [lesson.steps[0].id]: { done: true, at: "x" } } })).toMatchObject({ done: 1, total: 2, complete: false, started: true });
  });
  it("где продолжить", () => {
    expect(resumeTarget(outline, undefined)).toEqual({ lesson: "definition", step: 0 });
    const first = outline[0].lessons[0];
    const cs: CourseState = { steps: Object.fromEntries(first.steps.map((s) => [s.id, { done: true, at: "x" }])) };
    expect(resumeTarget(outline, cs)).toEqual({ lesson: "incomplete", step: 0 });
  });
});

describe("сроки", () => {
  it("статусы срока", () => {
    expect(dueStatus(true, "2026-12-01", "2026-12-08")).toBe("done");
    expect(dueStatus(false, "2026-12-01", "2026-12-08")).toBe("overdue");
    expect(dueStatus(false, "2026-12-08", "2026-12-08")).toBe("today");
    expect(dueStatus(false, "2026-12-10", "2026-12-08")).toBe("soon");
    expect(dueStatus(false, "2026-12-20", "2026-12-08")).toBe("upcoming");
    expect(dueStatus(false, undefined, "2026-12-08")).toBe("none");
  });
  it("сроки уроков с шагом, воскресенье переносится на понедельник", () => {
    const d = makeDueDates(["a", "b", "c"], "2026-12-01", 5);
    expect(d).toEqual({ a: "2026-12-07", b: "2026-12-11", c: "2026-12-16" }); // 6 дек — воскресенье
  });
  it("ближайший срок и число просроченных", () => {
    const course = findCourse({ kind: "school" }, "quadratic")!;
    const outline = outlineOf(course.modules);
    const due = makeDueDates(outline.flatMap((m) => m.lessons).map((x) => x.id), "2026-11-20", 5);
    const n = nextDue(outline, undefined, due, "2026-12-08");
    expect(n?.lesson.id).toBe("definition");
    expect(n?.status).toBe("overdue");
    expect(n?.overdue).toBe(3);
  });
});

describe("сертификат", () => {
  const c = { id: "quadratic", code: "ALG" };
  it("код детерминированный и зависит от ученика, курса и школы", () => {
    const a = certCode("chinor", c, "s5");
    expect(a).toBe(certCode("chinor", c, "s5"));
    expect(isCertCode(a)).toBe(true);
    expect(a).toMatch(/^ALG-/);
    expect(certCode("chinor", c, "s6")).not.toBe(a);
    expect(certCode("kelajak", c, "s5")).not.toBe(a);
    expect(certCode("chinor", { id: "money-basics", code: "ALG" }, "s5")).not.toBe(a);
    expect(isCertCode("ALG-1234")).toBe(false);
  });
  it("поиск сертификата по коду: демо-ученик и одноклассник", () => {
    const school = getSchool("chinor")!;
    const data = getSchoolData(school, "2026-12-08");
    const courses = coursesFor(school);
    const as = seedAssignments(courses, data);
    const course = courses.find((x) => x.id === "quadratic")!;
    const self = findCertificate("chinor", courses, as, data, certCode("chinor", course, data.me.id), "ru");
    expect(self).toMatchObject({ self: true, student: { id: data.me.id } });
    const mate = data.classGroup.students.find((s) => s.id !== data.me.id)!;
    const found = findCertificate("chinor", courses, as, data, certCode("chinor", course, mate.id), "ru");
    expect(found).toMatchObject({ self: false, student: { id: mate.id }, classId: data.classGroup.id });
    expect(findCertificate("chinor", courses, as, data, "ALG-0000-0000", "ru")).toBeNull();
  });
  it("код приглашения сравнивается по хешу, без учёта регистра и пробелов", () => {
    expect(normalizeCode(" js olymp ")).toBe("JS-OLYMP");
    expect(inviteHash("js-olymp")).toBe(inviteHash("JS-OLYMP"));
    expect(inviteHash("JS-OLYMP")).not.toBe(inviteHash("JS-OLIMP"));
  });
});

describe("демо-данные курсов", () => {
  for (const slug of ["chinor", "kelajak", "quyosh"]) {
    it(`${slug}: авторы из персонала, назначения, частичный прогресс демо-ученика`, () => {
      const school = getSchool(slug)!;
      const data = getSchoolData(school, "2026-12-08");
      const courses = coursesFor(school);
      for (const c of courses) {
        const authors = courseAuthors(c, data);
        expect(authors.length, c.id).toBeGreaterThan(0);
        for (const a of authors) expect(data.staff.some((m) => m.id === a.id)).toBe(true);
        expect(JSON.stringify(courseCard(c, data))).not.toContain(c.inviteCode);
      }
      const as = seedAssignments(courses, data);
      expect(as.filter((a) => a.classId === data.classGroup.id).length).toBe(2);
      const progress = seedProgress(courses, as, data);
      const [cid] = Object.keys(progress);
      const course = courses.find((c) => c.id === cid)!;
      const s = courseStats(outlineOf(course.modules), progress[cid], course.passPct);
      expect(s.pct).toBeGreaterThan(20);
      expect(s.pct).toBeLessThan(80);
    });
  }
  it("одноклассники: детерминированно, разный прогресс, есть трудные вопросы", () => {
    const school = getSchool("kelajak")!;
    const data = getSchoolData(school, "2026-12-08");
    const courses = coursesFor(school);
    const course = courses.find((c) => c.id === "quadratic")!;
    const a = seedAssignments(courses, data)[0];
    const rows = classRows("kelajak", course, data.classes.find((c) => c.id === data.classGroup.id)!, a, data, "ru", "t0");
    const again = classRows("kelajak", course, data.classes.find((c) => c.id === data.classGroup.id)!, a, data, "ru", "t0");
    expect(JSON.stringify(rows)).toBe(JSON.stringify(again));
    const outline = outlineOf(course.modules);
    const pcts = new Set(rows.map((r) => courseStats(outline, r.sim.state, course.passPct).pct));
    expect(pcts.size).toBeGreaterThan(3);
    const hits = questionHitRate(course, rows);
    expect(hits.length).toBeGreaterThan(5);
    expect(Math.min(...hits.map((h) => h.rate))).toBeLessThan(Math.max(...hits.map((h) => h.rate)));
    const sim = simulateStudent("kelajak", course, "s1", a, data.today, "ru");
    expect(sim).toEqual(simulateStudent("kelajak", course, "s1", a, data.today, "ru"));
    expect(Object.keys(rows[0].sim.reviews).every((k) => !k.includes(":"))).toBe(true);
    expect(reviewKey("c", "b", "s")).toBe("c:b:s");
  });
});

describe("markdown", () => {
  it("заголовки, списки, код, таблицы, врезки", () => {
    const md = parseMarkdown("## Заголовок\nТекст **жирный** и `код`.\n\n- раз\n- два\n\n1. a\n2. b\n\n~~~python\n  print(1)\n~~~\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n> врезка");
    expect(md.map((b) => b.type)).toEqual(["h", "p", "ul", "ol", "code", "table", "quote"]);
    expect(md[4]).toEqual({ type: "code", lang: "python", text: "print(1)" });
  });
  it("строчная разметка и безопасные ссылки", () => {
    expect(parseInline("a **b** *c* `d` $x²$")).toEqual([
      { t: "text", v: "a " },
      { t: "b", c: [{ t: "text", v: "b" }] },
      { t: "text", v: " " },
      { t: "i", c: [{ t: "text", v: "c" }] },
      { t: "text", v: " " },
      { t: "code", v: "d" },
      { t: "text", v: " " },
      { t: "math", v: "x²" },
    ]);
    expect(parseInline("[ok](https://example.com)")[0]).toMatchObject({ t: "a", href: "https://example.com" });
    expect(parseInline("[bad](javascript:alert(1))")[0].t).toBe("text");
    expect(parseInline("2 * 3 * 4")).toEqual([{ t: "text", v: "2 * 3 * 4" }]);
    expect(plainText("## A\n**b** `c`")).toBe("A b c");
  });
});

describe("YouTube", () => {
  it("id из разных ссылок и встраивание через youtube-nocookie", () => {
    for (const u of ["https://www.youtube.com/watch?v=kqtD5dpn9C8", "https://youtu.be/kqtD5dpn9C8?t=30", "https://www.youtube.com/embed/kqtD5dpn9C8", "https://m.youtube.com/shorts/kqtD5dpn9C8", "kqtD5dpn9C8"])
      expect(youtubeId(u), u).toBe("kqtD5dpn9C8");
    expect(youtubeId("https://evil.com/watch?v=kqtD5dpn9C8")).toBeNull();
    expect(youtubeId("javascript:alert(1)")).toBeNull();
    expect(youtubeStart("https://youtu.be/x?t=1m30s")).toBe(90);
    expect(youtubeEmbed("kqtD5dpn9C8", 90)).toBe("https://www.youtube-nocookie.com/embed/kqtD5dpn9C8?rel=0&modestbranding=1&playsinline=1&start=90");
  });
});

describe("запуск кода (исходник воркера)", () => {
  type Msg = { results: { pass: boolean; got?: string; error?: string }[]; logs: string[]; error?: string };
  const run = (code: string, fn: string, tests: { args: unknown[]; expected: unknown }[]): Msg => {
    let out: Msg | undefined;
    const self: { onmessage?: (e: { data: unknown }) => void; postMessage: (m: Msg) => void } = { postMessage: (m) => (out = m) };
    new Function("self", WORKER_SOURCE)(self);
    self.onmessage!({ data: { code, fn, tests } });
    return out!;
  };
  it("тесты проходят и падают, console.log перехватывается", () => {
    const r = run("function evenSquares(a){ console.log('n', a.length); return a.filter(x => x % 2 === 0).map(x => x * x); }", "evenSquares", [
      { args: [[1, 2, 3, 4]], expected: [4, 16] },
      { args: [[3]], expected: [9] },
    ]);
    expect(r.results.map((x) => x.pass)).toEqual([true, false]);
    expect(r.results[1].got).toBe("[]");
    expect(r.logs).toEqual(["n 4", "n 1"]);
  });
  it("числа сравниваются с допуском, строки — точно", () => {
    const r = run("const average = (m) => m.length ? Math.round(m.reduce((s, x) => s + x, 0) / m.length * 100) / 100 : 0;", "average", [
      { args: [[5, 4, 5]], expected: 4.67 },
      { args: [[]], expected: 0 },
    ]);
    expect(r.results.every((x) => x.pass)).toBe(true);
    expect(run("function greet(n){ return 'Salom, ' + n }", "greet", [{ args: ["Aziz"], expected: "Salom, Aziz!" }]).results[0]).toMatchObject({ pass: false, got: '"Salom, Aziz"' });
  });
  it("ошибки: синтаксис, нет функции, исключение в тесте", () => {
    expect(run("function (", "f", []).error).toMatch(/SyntaxError/);
    expect(run("const x = 1;", "f", []).error).toBe("NOT_FOUND");
    expect(run("function f(){ throw new Error('boom') }", "f", [{ args: [], expected: 1 }]).results[0].error).toContain("boom");
  });
  it("подписи тестов", () => {
    expect(callLabel("greet", ["Aziz"])).toBe('greet("Aziz")');
    expect(callLabel("average", [[5, 4]])).toBe("average([5,4])");
  });
});

describe("кабинет учителя", () => {
  for (const slug of ["chinor", "kelajak", "quyosh"]) {
    it(`${slug}: классы учителя, прогресс класса без ответов, очередь проверки`, () => {
      const school = getSchool(slug)!;
      const data = getSchoolData(school);
      const courses = coursesFor(school);
      const as = seedAssignments(courses, data);
      const me = data.classGroup.homeroomTeacherId;
      const classes = teacherClasses(data, me);
      expect(classes.some((c) => c.id === data.classGroup.id)).toBe(true);
      // Второй класс для первого курса — подходящего возраста.
      const first = courses.find((c) => c.id === as[0].courseId)!;
      for (const a of as.filter((x) => x.courseId === first.id)) expect(Math.abs(data.classes.find((c) => c.id === a.classId)!.grade - data.classGroup.grade)).toBeLessThanOrEqual(2);
      const d = staffCourseData(slug, first, classes, as, data, "ru", "T");
      expect(Object.keys(d.states).length).toBeGreaterThan(0);
      // Демо-ученик в прогрессе класса не моделируется — его прогресс в браузере.
      for (const m of Object.values(d.states)) expect(m[data.me.id]).toBeUndefined();
      // В состояниях учеников нет правильных ответов курса.
      const json = JSON.stringify(d.states);
      for (const q of first.modules.flatMap((m) => m.lessons).flatMap((l) => l.blocks).flatMap((b) => (b.kind === "quiz" ? b.questions : []))) {
        if (q.type === "text") for (const a of q.accept.filter((x) => x.length > 3)) expect(json.includes(`"${a}"`)).toBe(false);
      }
      expect(Object.values(d.reviews).every((r) => r.status === "accepted" || r.comment.length > 0)).toBe(true);
      const sum = courseSummary(first, d);
      expect(sum.students).toBeGreaterThan(10);
      expect(sum.avgPct).toBeGreaterThan(0);
      expect(isMine(first, data, me, as)).toBe(true);
    });
  }
});
