import { describe, expect, it } from "vitest";
import { SCHOOLS } from "@/schools";
import { average, getSchoolData, lessonsOn, marksOf, nextSchoolDay, quarterGrade } from "./index";

describe("demo data", () => {
  for (const school of SCHOOLS) {
    it(`${school.slug}: детерминирована и правдоподобна`, () => {
      const a = getSchoolData(school, "2026-12-09");
      const b = getSchoolData({ ...school }, "2026-12-09");
      expect(a.marks.length).toBe(b.marks.length);
      expect(a.timetable.length).toBeGreaterThan(15);
      expect(a.classGroup.students.length).toBeGreaterThan(10);
      expect(marksOf(a).length).toBeGreaterThan(20);
      expect(lessonsOn(a, "2026-12-09").length).toBeGreaterThan(2);
      expect(a.homework.length).toBeGreaterThan(3);
      expect(a.news.length).toBeGreaterThan(3);
      // Каждый день недели — не больше двух уроков одного предмета.
      for (let wd = 0; wd < school.weekDays; wd++) {
        const ids = a.timetable.filter((l) => l.weekday === wd).map((l) => l.subjectId);
        for (const id of ids) expect(ids.filter((x) => x === id).length).toBeLessThanOrEqual(2);
      }
    });
  }

  it("праздник без уроков, следующий день — учебный", () => {
    const d = getSchoolData("chinor", "2026-12-08");
    expect(lessonsOn(d, "2026-12-08")).toEqual([]);
    expect(nextSchoolDay(d, "2026-12-08")).toBe("2026-12-09");
  });

  it("средний и четвертная", () => {
    expect(average([])).toBeNull();
    expect(quarterGrade(4.5)).toBe(5);
    expect(quarterGrade(4.49)).toBe(4);
    expect(quarterGrade(2.4)).toBe(2);
  });
});

describe("контрольные", () => {
  it("не больше одной в неделю по предмету", async () => {
    const { SCHOOLS } = await import("@/schools");
    for (const school of SCHOOLS) {
      const d = getSchoolData(school, "2026-12-09");
      const perWeek = new Map<string, Set<string>>();
      for (const m of d.marks.filter((x) => x.kind === "control")) {
        const [y, mo, dd] = m.date.split("-").map(Number);
        const t = Date.UTC(y, mo - 1, dd);
        const monday = new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
        const k = `${m.subjectId}:${monday}`;
        if (!perWeek.has(k)) perWeek.set(k, new Set());
        perWeek.get(k)!.add(m.date);
      }
      for (const dates of perWeek.values()) expect(dates.size).toBe(1);
    }
  });
});
