import { describe, expect, it } from "vitest";
import { getSchoolData, marksOf } from "@/lib/data";
import type { Mark } from "@/lib/data/types";
import { classRank, classSubjectAverage, fivesToNext, gradeBook, marksByDay, overallAverage, quarterState, subjectSummaries, trend, yearGrade } from "./marks";

const mk = (value: 2 | 3 | 4 | 5, kind: Mark["kind"] = "lesson", extra: Partial<Mark> = {}): Mark => ({
  id: `m${Math.random()}`,
  studentId: "s1",
  subjectId: "algebra",
  date: "2026-12-01",
  value,
  kind,
  quarter: 2,
  ...extra,
});

describe("trend", () => {
  it("направление и порог", () => {
    expect(trend(4.5, 4.0)).toEqual({ delta: 0.5, dir: "up" });
    expect(trend(3.8, 4.2)).toEqual({ delta: -0.4, dir: "down" });
    expect(trend(4.25, 4.2)?.dir).toBe("flat");
    expect(trend(null, 4)).toBeNull();
    expect(trend(4, null)).toBeNull();
  });
});

describe("fivesToNext", () => {
  it("считает пятёрки до следующей четвертной", () => {
    // 4 и 4 → среднее 4, до 4,5 нужно две пятёрки: (8+10)/4 = 4,5.
    expect(fivesToNext([mk(4), mk(4)])).toBe(2);
    // Контрольная весит вдвое: 3(×2) + 4 = 10/3 = 3,33 → «3»; до 3,5 — одна пятёрка: 15/4 = 3,75.
    expect(fivesToNext([mk(3, "control"), mk(4)])).toBe(1);
  });
  it("null для «5», пустого списка и недостижимого", () => {
    expect(fivesToNext([mk(5), mk(5)])).toBeNull();
    expect(fivesToNext([])).toBeNull();
    expect(
      fivesToNext(
        Array.from({ length: 30 }, () => mk(2)),
        3,
      ),
    ).toBeNull();
  });
});

describe("overallAverage", () => {
  it("у предметов равный вес", () => {
    const marks = [mk(5), mk(5), mk(5), mk(5), mk(3, "lesson", { subjectId: "physics" })];
    expect(overallAverage(marks)).toBe(4);
    expect(overallAverage([])).toBeNull();
  });
});

describe("marksByDay", () => {
  it("новые дни сверху", () => {
    const days = marksByDay([mk(5, "lesson", { date: "2026-11-20" }), mk(4, "lesson", { date: "2026-12-02" }), mk(3, "lesson", { date: "2026-11-20" })]);
    expect(days.map((d) => d.date)).toEqual(["2026-12-02", "2026-11-20"]);
    expect(days[1].marks).toHaveLength(2);
  });
});

describe("yearGrade", () => {
  it("по выставленным четвертным", () => {
    expect(yearGrade([5, 4, null, null])).toBe(5);
    expect(yearGrade([4, 4, 3, 4])).toBe(4);
    expect(yearGrade([null, null, null, null])).toBeNull();
  });
});

describe("на демо-данных", () => {
  const data = getSchoolData("chinor", "2026-12-08");

  it("четверти: прошедшая, текущая, будущая", () => {
    expect(data.currentQuarter).toBe(2);
    expect(data.quarters.map((q) => quarterState(q, data.today))).toEqual(["past", "current", "future", "future"]);
  });

  it("сводка по предметам — только свои оценки выбранной четверти", () => {
    const rows = subjectSummaries(data, 2);
    expect(rows).toHaveLength(data.subjects.length);
    for (const r of rows) {
      for (const m of r.marks) {
        expect(m.studentId).toBe(data.me.id);
        expect(m.quarter).toBe(2);
        expect(m.subjectId).toBe(r.subject.id);
      }
    }
    expect(rows.some((r) => r.trend)).toBe(true);
  });

  it("табель: будущие четверти пустые, прошедшие заполнены", () => {
    const book = gradeBook(data);
    for (const row of book) {
      expect(row.quarters[2]).toBeNull();
      expect(row.quarters[3]).toBeNull();
    }
    expect(book.filter((r) => r.quarters[0] != null).length).toBeGreaterThan(3);
  });

  it("место в классе и обезличенное распределение", () => {
    const rank = classRank(data, 2);
    expect(rank.total).toBe(data.classGroup.students.length);
    expect(rank.place).toBeGreaterThanOrEqual(1);
    expect(rank.place).toBeLessThanOrEqual(rank.total);
    expect(rank.bins.reduce((s, b) => s + b.count, 0)).toBe(rank.total);
    expect(rank.bins.filter((b) => b.mine)).toHaveLength(1);
    // В результате нет идентификаторов и имён учеников.
    const json = JSON.stringify(rank);
    for (const s of data.classGroup.students.filter((x) => x.id !== data.me.id)) {
      expect(json).not.toContain(s.lastName);
      expect(json).not.toContain(`"${s.id}"`);
    }
    // Свой балл считается так же, как на вкладке «По предметам».
    expect(rank.myAvg).toBe(overallAverage(marksOf(data).filter((m) => m.quarter === 2)));
  });

  it("средний балл класса по предмету", () => {
    const v = classSubjectAverage(data, data.subjects[0].id, 2);
    expect(v).not.toBeNull();
    expect(v!).toBeGreaterThanOrEqual(2);
    expect(v!).toBeLessThanOrEqual(5);
  });
});
