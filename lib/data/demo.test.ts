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

describe("справочник школы и процессы", () => {
  for (const slug of ["chinor", "kelajak", "quyosh"]) {
    it(`${slug}: класс демо-ученика и его учителя есть в общем справочнике`, () => {
      const d = getSchoolData(slug, "2026-12-08");
      const main = d.classes.find((c) => c.id === d.classGroup.id);
      expect(main?.students.map((s) => s.id)).toEqual(d.classGroup.students.map((s) => s.id));
      for (const t of d.teachers) expect(d.staff.some((s) => s.id === t.id)).toBe(true);
      expect(d.classes.length).toBeGreaterThan(3);
      expect(d.staff.some((s) => s.roles.includes("librarian"))).toBe(true);
      expect(d.staff.find((s) => s.id === d.classGroup.homeroomTeacherId)?.roles).toContain("curator");
      expect(new Set(d.classes.map((c) => c.id)).size).toBe(d.classes.length);
    });
    it(`${slug}: у демо-ученика есть открытые отработки, уведомления и справка на рассмотрении`, () => {
      const d = getSchoolData(slug, "2026-12-08");
      const open = d.workOffs.filter((w) => w.studentId === d.me.id && w.status === "open");
      expect(open.length).toBeGreaterThanOrEqual(2);
      for (const w of open) expect(d.attendance.some((a) => a.studentId === d.me.id && a.date === w.date && a.subjectId === w.subjectId) || w.reason === "low_mark").toBe(true);
      expect(d.notifications.filter((n) => n.to === d.me.id).length).toBeGreaterThan(3);
      expect(d.excuses.some((e) => e.studentId === d.me.id && e.status === "pending")).toBe(true);
      expect(d.clubs.length).toBeGreaterThan(3);
      expect(new Set(d.workOffs.map((w) => w.id)).size).toBe(d.workOffs.length);
      expect(new Set(d.submissions.map((w) => w.id)).size).toBe(d.submissions.length);
    });
  }
});

describe("болезнь — одна причина на весь день", () => {
  it("в день болезни все пропуски ученика либо уважительные, либо нет", () => {
    for (const slug of ["chinor", "kelajak", "quyosh"]) {
      const d = getSchoolData(slug, "2026-12-08");
      const byDay = new Map<string, Set<string>>();
      for (const a of d.attendance) {
        if (a.status !== "excused" && a.status !== "absent") continue;
        const k = `${a.studentId}:${a.date}`;
        if (!byDay.has(k)) byDay.set(k, new Set());
        byDay.get(k)!.add(a.status);
      }
      const excusedDays = [...byDay.entries()].filter(([, v]) => v.has("excused"));
      for (const [k, v] of excusedDays) expect([k, [...v]]).toEqual([k, ["excused"]]);
    }
  });
});
