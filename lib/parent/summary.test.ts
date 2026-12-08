import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import type { AttendanceRecord, Excuse, Homework, SchoolData } from "@/lib/data/types";
import { getSchool } from "@/schools";
import { attention, dayPlan, daysWithoutExcuse, homeworkState, parentSummary } from "./summary";

const chinor = getSchool("chinor")!;

describe("сводка родителя", () => {
  it("праздник 8 декабря: сегодня уроков нет, ближайший учебный день — 9-е", () => {
    const data = getSchoolData(chinor, "2026-12-08");
    const s = parentSummary(data);
    expect(s.today.lessons).toHaveLength(0);
    expect(s.today.off?.ru).toBe("День Конституции");
    expect(s.next.date).toBe("2026-12-09");
    expect(s.next.lessons.length).toBeGreaterThan(0);
    expect(s.tomorrowOff).toBeNull();
  });

  it("учебный день: уроки сегодня, суббота/воскресенье пропускаются до понедельника", () => {
    const data = getSchoolData(chinor, "2026-12-11"); // пятница
    const s = parentSummary(data);
    expect(s.today.lessons.length).toBeGreaterThan(0);
    // При шестидневке следующий день — суббота, при пятидневке — понедельник.
    expect(["2026-12-12", "2026-12-14"]).toContain(s.next.date);
    if (s.next.date === "2026-12-14") expect(s.tomorrowOff?.ru).toBe("Выходной");
  });

  it("новые оценки — только ребёнка и только за 7 дней, новые сверху; средний считается", () => {
    const data = getSchoolData(chinor, "2026-12-09");
    const s = parentSummary(data);
    expect(s.newMarks.length).toBeGreaterThan(0);
    for (const m of s.newMarks) {
      expect(m.studentId).toBe(data.me.id);
      expect(m.date >= "2026-12-03" && m.date <= "2026-12-09").toBe(true);
    }
    expect(s.newMarks.map((m) => m.date)).toEqual([...s.newMarks.map((m) => m.date)].sort().reverse());
    expect(s.weekAvg).not.toBeNull();
    expect(s.quarterAvg).toBeGreaterThanOrEqual(2);
  });

  it("домашка к ближайшему учебному дню со статусами; пропуски за 14 дней; ближайшие события", () => {
    const data = getSchoolData(chinor, "2026-12-08");
    const s = parentSummary(data, { done: Object.fromEntries(data.homework.map((h) => [h.id, true])) });
    for (const h of s.homeworkNext) {
      expect(h.due).toBe(s.next.date);
      expect(["done", "submitted", "graded", "returned"]).toContain(h.state);
    }
    for (const a of s.absences) {
      expect(a.status).not.toBe("present");
      expect(a.date >= "2026-11-25").toBe(true);
    }
    expect(s.upcoming.every((u) => u.date >= "2026-12-08" && u.date <= "2026-12-22")).toBe(true);
    expect(s.upcoming.some((u) => u.kind === "meeting")).toBe(true);
    expect(s.upcoming.map((u) => u.date)).toEqual([...s.upcoming.map((u) => u.date)].sort());
  });

  it("письма классного руководителя родителю и справки ребёнка: на рассмотрении — сверху", () => {
    const data = getSchoolData(chinor, "2026-12-08");
    const s = parentSummary(data);
    expect(s.curatorMessages.length).toBeGreaterThan(0);
    expect(s.curatorMessages.every((m) => m.from.id === data.classGroup.homeroomTeacherId)).toBe(true);
    expect(s.excuses.every((e) => e.studentId === data.me.id)).toBe(true);
    if (s.pendingExcuses) expect(s.excuses[0].status).toBe("pending");
  });

  it("демо-правки (справки, отработки) учитываются поверх данных", () => {
    const data = getSchoolData(chinor, "2026-12-08");
    const extra: Excuse = { id: "x", studentId: data.me.id, type: "illness", from: "2026-12-07", to: "2026-12-07", details: "", status: "pending", createdAt: "2026-12-08", by: "parent", thread: [] };
    const s = parentSummary(data, { excuses: [...data.excuses, extra], workOffs: [] });
    expect(s.excuses.some((e) => e.id === "x")).toBe(true);
    expect(s.workOffs).toHaveLength(0);
    expect(s.overdueWorkOffs).toBe(0);
  });
});

describe("помощники", () => {
  const hw = (over: Partial<Homework>): Homework => ({ id: "h", subjectId: "math", assigned: "2026-12-01", due: "2026-12-09", text: { ru: "", uz: "" }, done: false, ...over });
  it("статус домашки", () => {
    expect(homeworkState(hw({}), "2026-12-08")).toBe("todo");
    expect(homeworkState(hw({ due: "2026-12-07" }), "2026-12-08")).toBe("overdue");
    expect(homeworkState(hw({}), "2026-12-08", undefined, true)).toBe("done");
    expect(homeworkState(hw({ done: true }), "2026-12-08", undefined, false)).toBe("todo");
    const sub = { id: "s", homeworkId: "h", studentId: "me", text: "", files: [], submittedAt: "2026-12-08", late: false, status: "graded" as const, grade: 5 as const };
    expect(homeworkState(hw({}), "2026-12-08", sub)).toBe("graded");
  });

  it("дни пропусков без справки", () => {
    const rec = (date: string, period: number, status: AttendanceRecord["status"] = "absent"): AttendanceRecord => ({ studentId: "me", date, period, subjectId: "math", status });
    const abs = [rec("2026-12-01", 1), rec("2026-12-01", 2), rec("2026-12-02", 3), rec("2026-12-03", 1, "late"), rec("2026-12-04", 2)];
    const ex = (from: string, status: Excuse["status"], periods?: number[]): Excuse => ({ id: from + status, studentId: "me", type: "illness", from, to: from, periods, details: "", status, createdAt: from, by: "parent", thread: [] });
    const out = daysWithoutExcuse(abs, [ex("2026-12-01", "approved"), ex("2026-12-02", "rejected"), ex("2026-12-04", "pending", [5])]);
    expect(out).toEqual([
      { date: "2026-12-04", periods: [2] },
      { date: "2026-12-02", periods: [3] },
    ]);
  });

  it("плашка «требует внимания»", () => {
    const data: SchoolData = getSchoolData(chinor, "2026-12-08");
    const s = parentSummary(data);
    const items = attention({ ...s, lowMarks: [s.newMarks[0] ?? data.marks[0]], overdueWorkOffs: 2 }, 1);
    expect(items.map((i) => i.kind)).toEqual(expect.arrayContaining(["low", "unexcused", "workoff"]));
    expect(dayPlan(data, "2026-12-13").off?.ru).toBe("Выходной");
  });
});
