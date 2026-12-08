import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import type { Homework, LessonChange, Message, Notification, WorkOff } from "@/lib/data/helpers";
import { applyLessonChanges } from "./changes";
import { homeworkBuckets, homeworkBySubject, splitWorkOffs, weekDots } from "./homework";
import { buildIcs, foldLine, icsEscape, utcStamp } from "./ics";
import { mailThreads, replyRecipients, unreadMail } from "./mail";
import { filterNotifications, groupsPresent, markRead, unreadCount } from "./notifications";
import { marginFor, marksToReach, planSubject, weigh } from "./planner";
import { classRating, rankPlaces, ratingScore } from "./rating";

const m = (value: number, kind = "lesson") => ({ value, kind });

describe("планировщик оценок", () => {
  it("средний и прогноз с весом контрольной", () => {
    const p = planSubject([m(5), m(4), m(3, "control")], [], { slots: 10 });
    expect(p.avg).toBe(3.75); // (5+4+6)/4
    expect(p.predicted).toBe(4);
    expect(p.count).toBe(3);
  });

  it("цели: уже есть / нужно N пятёрок / недостижимо", () => {
    const marks = [m(4), m(4), m(3), m(4)]; // 3,75
    const p = planSubject(marks, [], { slots: 10 });
    const [five, four, three] = p.targets;
    expect(four.status).toBe("secured");
    expect(four.margin).toBe(2); // (15+3)/5 = 3,6 и (15+6)/6 = 3,5 — ещё «4», (15+9)/7 < 3,5
    expect(three.status).toBe("secured");
    // до 4,5 нужно (15+5n)/(4+n) ≥ 4,5 → n ≥ 6
    expect(five.status).toBe("needs");
    expect(five.fives).toBe(6);
    expect(planSubject(marks, [], { slots: 5 }).targets[0].status).toBe("unreachable");
    expect(planSubject(marks, [], { slots: 0 }).targets[0].status).toBe("unreachable");
  });

  it("контрольная на «5» сокращает путь", () => {
    const p = planSubject([m(4), m(4), m(3), m(4)], [], { slots: 10, controlAhead: true });
    expect(p.targets[0].fives).toBe(6);
    // (15+10+5n)/(6+n) ≥ 4,5 → n ≥ 4
    expect(p.targets[0].fivesWithControl).toBe(4);
  });

  it("пробные оценки меняют средний, но не настоящие", () => {
    const real = [m(4), m(4)];
    const p = planSubject(real, [{ id: "a", value: 5, kind: "control" }], { slots: 5 });
    expect(p.realAvg).toBe(4);
    expect(p.avg).toBe(4.5); // (8+10)/4
    expect(p.predicted).toBe(5);
    expect(p.realPredicted).toBe(4);
  });

  it("без оценок — неизвестно", () => {
    const p = planSubject([], [], { slots: 5 });
    expect(p.avg).toBeNull();
    expect(p.targets.every((t) => t.status === "unknown")).toBe(true);
  });

  it("запас и число пятёрок", () => {
    expect(marksToReach(weigh([m(4)]), 4.5)).toBe(1);
    expect(marksToReach(weigh([m(5)]), 4.5)).toBe(0);
    expect(marksToReach(weigh([m(2), m(2), m(2)]), 4.5, 5, 1, 5)).toBeNull();
    // 5,5,5: можно получить две «4» (23/5=4,6), третья даёт 27/6=4,5 — тоже ещё «5», четвёртая 31/7=4,43
    expect(marginFor(weigh([m(5), m(5), m(5)]), 5)).toBe(3);
  });
});

describe("календарь .ics", () => {
  it("время по Ташкенту в UTC и экранирование", () => {
    expect(utcStamp("2026-12-09", "08:00")).toBe("20261209T030000Z");
    expect(utcStamp("2026-12-09", "03:30")).toBe("20261208T223000Z");
    expect(icsEscape("Алгебра, каб. 104; 2-й этаж\nи т. д.")).toBe("Алгебра\\, каб. 104\\; 2-й этаж\\nи т. д.");
  });

  it("длинные строки переносятся, файл собран по правилам", () => {
    const long = `SUMMARY:${"Очень длинное название урока ".repeat(5)}`;
    const folded = foldLine(long);
    for (const part of folded.split("\r\n")) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(long);

    const ics = buildIcs(
      [
        { uid: "a", date: "2026-12-09", start: "08:00", end: "08:45", summary: "Алгебра", location: "каб. 104" },
        { uid: "b", date: "2026-12-09", start: "08:55", end: "09:40", summary: "Физика", cancelled: true },
      ],
      { name: "Расписание 10-А", now: new Date(Date.UTC(2026, 11, 8, 9, 0)) },
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART:20261209T030000Z");
    expect(ics).toContain("DTEND:20261209T034500Z");
    expect(ics).toContain("DTSTAMP:20261208T090000Z");
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics).toContain("UID:a@myschool.uz");
  });
});

describe("замены уроков", () => {
  const bells = [
    { period: 1, start: "08:00", end: "08:45" },
    { period: 2, start: "08:55", end: "09:40" },
    { period: 3, start: "09:50", end: "10:35" },
  ];
  const lessons = [
    { weekday: 2, period: 1, start: "08:00", end: "08:45", subjectId: "algebra", teacherId: "t0", room: "104" },
    { weekday: 2, period: 2, start: "08:55", end: "09:40", subjectId: "physics", teacherId: "t1", room: "Lab-2" },
  ];
  const ch = (c: Partial<LessonChange>): LessonChange => ({ id: "c", date: "2026-12-09", period: 1, classId: "10A", kind: "cancel", ...c });

  it("отмена, замена учителя, кабинет и дополнительный урок", () => {
    const out = applyLessonChanges(
      "2026-12-09",
      lessons,
      [ch({ id: "1", kind: "cancel" }), ch({ id: "2", period: 2, kind: "substitute", teacherId: "t9" }), ch({ id: "3", period: 3, kind: "extra", subjectId: "history", teacherId: "t7", room: "201" }), ch({ id: "4", classId: "9B", period: 2, kind: "cancel" })],
      "10A",
      bells,
    );
    expect(out).toHaveLength(3);
    expect(out[0].cancelled).toBe(true);
    expect(out[1].teacherId).toBe("t9");
    expect(out[1].original?.teacherId).toBe("t1");
    expect(out[1].cancelled).toBe(false);
    expect(out[2]).toMatchObject({ extra: true, subjectId: "history", start: "09:50" });
  });

  it("другой день и другой класс не трогают расписание", () => {
    const out = applyLessonChanges("2026-12-10", lessons, [ch({ id: "1" })], "10A", bells);
    expect(out.every((l) => !l.change && !l.cancelled)).toBe(true);
  });
});

describe("домашние задания и отработки", () => {
  const hw = (id: string, subjectId: string, assigned: string, due: string, done = false): Homework => ({ id, subjectId, assigned, due, done, text: { ru: id, uz: id } });
  const wo = (id: string, due: string, status: WorkOff["status"] = "open", doneAt?: string): WorkOff => ({
    id, studentId: "s1", subjectId: "algebra", teacherId: "t0", date: "2026-12-01", period: 1, reason: "absent", task: { ru: "", uz: "" }, due, status, doneAt,
  });
  const today = "2026-12-08";
  const list = [
    hw("late", "physics", "2026-12-01", "2026-12-04"),
    hw("tom-b", "physics", "2026-12-07", "2026-12-09"),
    hw("tom-a", "algebra", "2026-12-07", "2026-12-09"),
    hw("later", "algebra", "2026-12-08", "2026-12-18"),
    hw("done", "algebra", "2026-12-01", "2026-12-07", true),
    hw("future", "algebra", "2026-12-10", "2026-12-11"),
  ];

  it("разбивка по вкладкам, отметки ученика перекрывают данные", () => {
    const b = homeworkBuckets({ homework: list, workOffs: [wo("w2", "2026-12-12"), wo("w1", "2026-12-05"), wo("w0", "2026-12-01", "done", "2026-12-03")], today, done: { "tom-b": true, done: false }, subjectOrder: ["algebra", "physics"] });
    expect(b.overdue.map((h) => h.id)).toEqual(["late", "done"]);
    expect(b.upcoming.map((h) => h.id)).toEqual(["tom-a"]);
    expect(b.later.map((h) => h.id)).toEqual(["later"]);
    expect(b.done.map((h) => h.id)).toEqual(["tom-b"]);
    // Отработки: просроченная первой, выполненные не попадают.
    expect(b.workOffs.map((w) => w.id)).toEqual(["w1", "w2"]);
  });

  it("незаданные (будущие) задания не видны", () => {
    const b = homeworkBuckets({ homework: list, workOffs: [], today, done: {} });
    expect([...b.overdue, ...b.upcoming, ...b.later, ...b.done].some((h) => h.id === "future")).toBe(false);
  });

  it("точки недели и группировка по предметам", () => {
    const dots = weekDots(["2026-12-07", "2026-12-08", "2026-12-09"], list, [wo("w", "2026-12-09")], today, { "tom-b": true });
    expect(dots.get("2026-12-09")).toEqual({ total: 2, done: 1, workOffs: 1 });
    expect(dots.get("2026-12-07")).toEqual({ total: 1, done: 1, workOffs: 0 });
    const groups = homeworkBySubject(list, today, {}, ["algebra", "physics", "chemistry"]);
    expect(groups.map((g) => g.subjectId)).toEqual(["algebra", "physics"]);
    expect(groups[0].open.map((h) => h.id)).toEqual(["tom-a", "later"]);
  });

  it("отработки: открытые с просрочкой первыми, выполненные — новые сверху", () => {
    const s = splitWorkOffs([wo("a", "2026-12-20"), wo("b", "2026-12-02"), wo("c", "2026-11-20", "done", "2026-11-18"), wo("d", "2026-11-25", "done", "2026-11-24")], today);
    expect(s.open.map((w) => w.id)).toEqual(["b", "a"]);
    expect(s.done.map((w) => w.id)).toEqual(["d", "c"]);
  });
});

describe("рейтинг", () => {
  it("баллы по правилам", () => {
    const s = ratingScore({ five: 10, four: 5, two: 1, absent: 2, workoff: 1, club: 1, olympiad: 1 });
    // 100 + 20 + 5 − 2 − 6 − 5 + 10 + 15
    expect(s.total).toBe(137);
    expect(s.parts.find((p) => p.key === "absent")?.points).toBe(-6);
  });

  it("общие места при равенстве", () => {
    const r = rankPlaces([
      { id: "a", total: 120 },
      { id: "b", total: 150 },
      { id: "c", total: 120 },
      { id: "d", total: 90 },
    ]);
    expect(r.map((x) => `${x.id}${x.place}`)).toEqual(["b1", "a2", "c2", "d4"]);
  });

  it("рейтинг класса на демо-данных: все ученики, места по порядку", () => {
    const data = getSchoolData("chinor", "2026-12-08");
    const rows = classRating(data, "chinor", { myClubs: 2 });
    expect(rows).toHaveLength(data.classGroup.students.length);
    for (let i = 1; i < rows.length; i++) expect(rows[i].score.total).toBeLessThanOrEqual(rows[i - 1].score.total);
    expect(rows[0].place).toBe(1);
    const me = rows.find((r) => r.student.id === data.me.id)!;
    expect(me.counts.club).toBe(2);
    expect(me.counts.workoff).toBe(data.workOffs.filter((w) => w.studentId === data.me.id && w.status === "open").length);
  });
});

describe("уведомления", () => {
  const n = (id: string, kind: Notification["kind"], date: string, read = false): Notification => ({ id, to: "s1", date, time: "10:00", kind, title: { ru: id, uz: id }, body: { ru: "", uz: "" }, read });
  const items = [n("a", "mark", "2026-12-07"), n("b", "homework", "2026-12-08", true), n("c", "absence", "2026-12-06"), n("d", "mark", "2026-12-08")];

  it("непрочитанные с учётом демо-отметок", () => {
    expect(unreadCount(items, {})).toBe(3);
    expect(unreadCount(items, { a: true })).toBe(2);
    expect(unreadCount(items, markRead({}, ["a", "c", "d"]))).toBe(0);
  });

  it("фильтры по прочитанности и виду, новые сверху", () => {
    expect(filterNotifications(items, {}, {}).map((x) => x.id)).toEqual(["b", "d", "a", "c"]);
    expect(filterNotifications(items, { d: true }, { unread: true }).map((x) => x.id)).toEqual(["a", "c"]);
    expect(filterNotifications(items, {}, { group: "marks" }).map((x) => x.id)).toEqual(["d", "a"]);
    expect(filterNotifications(items, {}, { group: "attendance", unread: true }).map((x) => x.id)).toEqual(["c"]);
    expect(groupsPresent(items)).toEqual(["marks", "tasks", "attendance"]);
  });
});

describe("почта", () => {
  const msg = (id: string, threadId: string, from: string, to: string[], date: string, read = false, subject = "Тема"): Message => ({
    id, threadId, from: { id: from, name: from.toUpperCase(), role: from.startsWith("t") ? "teacher" : "student" }, to: to.map((x) => ({ id: x, name: x === "all" ? "" : x.toUpperCase() })), subject, body: "", date, time: "10:00", read,
  });
  const list = [
    msg("1", "th1", "s1", ["t1"], "2026-12-05", true, "Вопрос"),
    msg("2", "th1", "t1", ["s1"], "2026-12-06", false, "Re: Вопрос"),
    msg("3", "th2", "t2", ["s1", "p1"], "2026-12-07", false),
    msg("4", "th3", "a1", ["all"], "2026-12-01", true),
    msg("5", "th4", "s1", ["t3"], "2026-12-08", false),
    msg("6", "th5", "t1", ["s9"], "2026-12-08", false),
  ];

  it("входящие и отправленные по переписке", () => {
    expect(mailThreads(list, "s1", "inbox").map((t) => t.id)).toEqual(["th2", "th1", "th3"]);
    expect(mailThreads(list, "s1", "sent").map((t) => t.id)).toEqual(["th4", "th1"]);
    const th1 = mailThreads(list, "s1", "inbox").find((t) => t.id === "th1")!;
    expect(th1.subject).toBe("Вопрос");
    expect(th1.messages.map((x) => x.id)).toEqual(["1", "2"]);
    expect(th1.unread).toBe(1);
    expect(th1.with).toEqual(["T1"]);
  });

  it("непрочитанные и адресаты ответа", () => {
    expect(unreadMail(list, "s1")).toBe(2);
    expect(unreadMail(list, "s1", { "s1:2": true })).toBe(1);
    // Своё письмо, которое учитель ещё не прочитал, — не «непрочитанное» для меня.
    expect(unreadMail(list, "t3")).toBe(1);
    const th2 = mailThreads(list, "s1", "inbox").find((t) => t.id === "th2")!;
    expect(replyRecipients(th2, "s1").map((x) => x.id).sort()).toEqual(["p1", "t2"]);
  });
});
