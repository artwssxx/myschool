import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import type { ClassSummary, Excuse, Mark, Student } from "@/lib/data/helpers";
import { isCardCode, luhnDigit, studentCardCode } from "./card";
import { byName, classHead, parallelPlaces, topByAttendance, topByMarks } from "./classmates";
import { byMonth, pastControls, previousControlDate, topicsBetween } from "./exams";
import { excuseFor } from "./excuses";
import { hoursPerWeek, lessonsBetween, lessonsLeftInQuarter, nextLesson } from "./schedule";

const st = (id: string, lastName: string, firstName = "A"): Student => ({ id, firstName, lastName });
const mk = (studentId: string, subjectId: string, value: number, date = "2026-11-10", kind: Mark["kind"] = "lesson", topic?: string): Mark =>
  ({ id: `${studentId}-${subjectId}-${date}-${value}-${kind}`, studentId, subjectId, value, date, kind, quarter: 2, topic: topic ? { ru: topic, uz: topic } : undefined }) as Mark;

describe("мой класс", () => {
  const a = st("s1", "Abdullaev");
  const b = st("s2", "Bakirova");
  const c = st("s3", "Valiev");

  it("места по оценкам — общие при равенстве, без учеников без оценок", () => {
    const marks = [mk("s1", "math", 5), mk("s1", "math", 4, "2026-11-11", "control"), mk("s2", "math", 5), mk("s2", "eng", 4), mk("s3", "math", 5), mk("s3", "eng", 4)];
    // s1: (5+8)/3 = 4,33; s2 и s3: (5+4)/2 = 4,5 — делят первое место.
    const rows = topByMarks([a, b, c, st("s4", "Gulov")], marks);
    expect(rows.map((r) => [r.student.id, r.place])).toEqual([
      ["s2", 1],
      ["s3", 1],
      ["s1", 3],
    ]);
  });

  it("места по посещаемости: меньше пропусков — выше, при равенстве — меньше опозданий", () => {
    const att = [
      { studentId: "s1", date: "2026-11-10", period: 1, subjectId: "math", status: "absent" as const },
      { studentId: "s1", date: "2026-11-10", period: 2, subjectId: "eng", status: "excused" as const },
      { studentId: "s2", date: "2026-11-10", period: 1, subjectId: "math", status: "late" as const },
      { studentId: "s3", date: "2026-11-11", period: 1, subjectId: "math", status: "absent" as const },
    ];
    const rows = topByAttendance([a, b, c, st("s4", "Gulov")], att);
    expect(rows.map((r) => [r.student.id, r.place])).toEqual([
      ["s4", 1],
      ["s2", 2],
      ["s3", 3],
      ["s1", 4],
    ]);
  });

  it("староста детерминирован, список по алфавиту", () => {
    expect(classHead("10a", [a, b, c])).toEqual(classHead("10a", [c, b, a]));
    expect(classHead("10a", [])).toBeNull();
    expect(byName([c, a, b]).map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
  });

  it("место класса в параллели", () => {
    const cls = (id: string, grade: number, avg: number) => ({ id, grade, avg, name: { ru: id, uz: id }, homeroomTeacherId: "t", students: [], attendance: 95, atRisk: 0, linkedTelegram: 0 }) as ClassSummary;
    const rows = parallelPlaces([cls("10a", 10, 4.1), cls("10b", 10, 4.3), cls("9a", 9, 4.9), cls("10c", 10, 3.9)], "10a");
    expect(rows.map((r) => [r.cls.id, r.place, r.mine])).toEqual([
      ["10b", 1, false],
      ["10a", 2, true],
      ["10c", 3, false],
    ]);
    expect(parallelPlaces([], "x")).toEqual([]);
  });

  it("демо-класс: у каждого ученика есть место", () => {
    const data = getSchoolData("chinor", "2026-12-08");
    const rows = topByMarks(data.classGroup.students, data.marks.filter((m) => m.quarter === data.currentQuarter));
    expect(rows.length).toBe(data.classGroup.students.length);
    expect(rows[0].place).toBe(1);
    expect(parallelPlaces(data.classes, data.classGroup.id).some((r) => r.mine)).toBe(true);
  });
});

describe("ученический билет", () => {
  it("код стабилен и проходит проверку", () => {
    const code = studentCardCode("chinor", "s5");
    expect(code).toMatch(/^CHI-\d{6}-\d$/);
    expect(studentCardCode("chinor", "s5")).toBe(code);
    expect(studentCardCode("chinor", "s6")).not.toBe(code);
    expect(isCardCode(code)).toBe(true);
    expect(isCardCode(code.toLowerCase())).toBe(true);
    const wrong = code.slice(0, -1) + ((Number(code.slice(-1)) + 1) % 10);
    expect(isCardCode(wrong)).toBe(false);
  });

  it("контрольная цифра по Луну", () => {
    expect(luhnDigit("7992739871")).toBe(3);
  });
});

describe("справки к пропускам", () => {
  const ex = (id: string, from: string, to: string, status: Excuse["status"], periods?: number[]): Excuse => ({
    id,
    studentId: "s1",
    type: "illness",
    from,
    to,
    periods,
    details: "",
    status,
    createdAt: from,
    by: "student",
    thread: [],
  });

  it("покрытие по датам и урокам, приоритет принятой", () => {
    const list = [ex("e1", "2026-12-01", "2026-12-03", "rejected"), ex("e2", "2026-12-02", "2026-12-02", "approved", [2, 3]), ex("e3", "2026-12-02", "2026-12-02", "cancelled")];
    expect(excuseFor(list, "2026-12-02", [3])?.id).toBe("e2");
    expect(excuseFor(list, "2026-12-02", [5])?.id).toBe("e1");
    expect(excuseFor(list, "2026-12-04", [1])).toBeUndefined();
  });
});

describe("контрольные и расписание", () => {
  const marks = [
    mk("s1", "math", 4, "2026-10-01", "control"),
    mk("s2", "math", 5, "2026-10-01", "control"),
    mk("s1", "math", 5, "2026-10-05", "lesson", "Дроби"),
    mk("s2", "math", 4, "2026-10-07", "lesson", "Проценты"),
    mk("s1", "math", 5, "2026-10-09", "lesson", "Дроби"),
    mk("s2", "math", 3, "2026-11-02", "control"),
    mk("s1", "eng", 5, "2026-11-03", "control"),
    mk("s1", "math", 5, "2026-12-20", "control"),
  ];

  it("прошедшие контрольные с номерами и моей оценкой", () => {
    const list = pastControls(marks, "s1", "2026-12-08");
    expect(list.map((c) => [c.subjectId, c.date, c.n, c.myMark])).toEqual([
      ["eng", "2026-11-03", 1, 5],
      ["math", "2026-11-02", 2, undefined],
      ["math", "2026-10-01", 1, 4],
    ]);
  });

  it("темы с прошлой контрольной — без повторов", () => {
    const prev = previousControlDate(marks, "math", "2026-11-02");
    expect(prev).toBe("2026-10-01");
    expect(topicsBetween(marks, "math", prev, "2026-11-02").map((x) => [x.topic.ru, x.first, x.last])).toEqual([
      ["Дроби", "2026-10-05", "2026-10-09"],
      ["Проценты", "2026-10-07", "2026-10-07"],
    ]);
    expect(previousControlDate(marks, "math", "2026-10-01")).toBeNull();
  });

  it("группировка по месяцам", () => {
    expect(byMonth([{ date: "2026-12-01" }, { date: "2026-12-20" }, { date: "2027-01-10" }]).map(([k, v]) => [k, v.length])).toEqual([
      ["2026-12", 2],
      ["2027-01", 1],
    ]);
  });

  it("уроки предмета: следующий, часы в неделю, остаток четверти", () => {
    const data = getSchoolData("chinor", "2026-12-08");
    const subj = data.timetable[0].subjectId;
    const next = nextLesson(data, "00:00", (l) => l.subjectId === subj);
    expect(next).not.toBeNull();
    expect(next!.date >= data.today).toBe(true);
    expect(hoursPerWeek(data, subj)).toBe(data.timetable.filter((l) => l.subjectId === subj).length);
    const q = data.quarters.find((x) => x.n === data.currentQuarter)!;
    const left = lessonsLeftInQuarter(data, subj, "00:00");
    const after = lessonsBetween(data, data.today, q.end, (l) => l.subjectId === subj).length;
    expect(left).toBe(after);
  });
});
