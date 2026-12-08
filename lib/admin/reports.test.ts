import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import { avgBySubject, markProbs, marksDistribution, quarterDynamics, studentSubjects } from "./academics";
import { attendanceByStudent, attendanceFor, groupAttendance, lastSchoolDays, missingBy, totalRate } from "./attendance";
import { overloadedDays, schoolExams } from "./exams";
import { adminData, avgByGrade, riskOf, RISK } from "./school";
import { auditSeed, changesSeed, knowledgeSeed, schoolExcuses, schoolWorkOffs } from "./seed";

const TODAY = "2026-12-08";

function setup(slug: string) {
  const school = getSchool(slug)!;
  const data = getSchoolData(school, TODAY);
  const sch = { slug, weekDays: school.weekDays, kind: school.kind };
  return { school, data, sch, ad: adminData(data, sch) };
}

describe("ученики и классы", () => {
  it.each(["chinor", "kelajak", "quyosh"])("%s: все ученики школы, зона риска совпадает со сводкой", (slug) => {
    const { data, ad } = setup(slug);
    expect(ad.students.length).toBe(data.classes.reduce((a, c) => a + c.students.length, 0));
    for (const c of data.classes) {
      const row = ad.classes.find((x) => x.id === c.id)!;
      if (c.id !== data.classGroup.id) expect(row.atRisk).toBe(c.atRisk);
      expect(row.telegram).toBe(Math.min(c.linkedTelegram, c.students.length));
    }
    expect(new Set(ad.students.map((s) => s.login)).size).toBe(ad.students.length);
  });

  it("класс демо-ученика считается по настоящим оценкам", () => {
    const { data, ad } = setup("chinor");
    const me = ad.students.find((s) => s.id === data.me.id)!;
    expect(me.detailed).toBe(true);
    expect(me.avg).not.toBeNull();
    expect(me.lessons).toBeGreaterThan(50);
  });

  it("правила зоны риска", () => {
    expect(riskOf({ avg: 3.1, twos: 0, attendance: 99, unexcused: 0 })).toEqual(["low_avg"]);
    expect(riskOf({ avg: 4.5, twos: RISK.twos, attendance: 99, unexcused: 0 })).toEqual(["twos"]);
    expect(riskOf({ avg: 4.5, twos: 0, attendance: 89, unexcused: 0 })).toEqual(["absences"]);
    expect(riskOf({ avg: 4.5, twos: 0, attendance: 97, unexcused: RISK.unexcused })).toEqual(["absences"]);
    expect(riskOf({ avg: null, twos: 0, attendance: 100, unexcused: 0 })).toEqual([]);
  });

  it("средний по параллелям взвешен по ученикам", () => {
    const rows = avgByGrade([
      { id: "5A", grade: 5, size: 10, avg: 4, attendance: 90 } as never,
      { id: "5B", grade: 5, size: 30, avg: 3, attendance: 100 } as never,
      { id: "6A", grade: 6, size: 20, avg: null, attendance: 95 } as never,
    ]);
    expect(rows).toEqual([
      { grade: 5, size: 40, avg: 3.25, attendance: 97.5 },
      { grade: 6, size: 20, avg: null, attendance: 95 },
    ]);
  });
});

describe("отчёты посещаемости", () => {
  const { data, sch, ad, school } = setup("chinor");
  const days = lastSchoolDays(TODAY, school.weekDays, 5);
  const p = attendanceFor(data, sch, ad, days[0], days[days.length - 1]);

  it("последние учебные дни — без праздника", () => {
    expect(days).toHaveLength(5);
    expect(days).not.toContain(TODAY);
    expect(days[days.length - 1]).toBe("2026-12-07");
  });

  it("суммы по классам, предметам, учителям и дням совпадают с итогом", () => {
    const total = totalRate(p);
    expect(total.rate).toBeGreaterThan(85);
    expect(total.rate).toBeLessThan(100);
    for (const by of ["class", "subject", "teacher", "date"] as const) {
      const rows = groupAttendance(p, by);
      expect(rows.reduce((a, r) => a + r.lessons, 0)).toBe(total.lessons);
      expect(rows.reduce((a, r) => a + r.absent + r.excused + r.late, 0)).toBe(p.records.length);
    }
  });

  it("класс демо-ученика — настоящие отметки, без «не отмечено»", () => {
    const main = data.classGroup.id;
    expect(p.missing.some((l) => l.classId === main)).toBe(false);
    const real = data.attendance.filter((a) => a.date >= days[0] && a.date <= days[4] && a.status !== "present").length;
    expect(p.records.filter((r) => r.classId === main).length).toBe(real);
    const byStudent = attendanceByStudent(p, main, data.classGroup.students.map((s) => s.id));
    expect(byStudent).toHaveLength(data.classGroup.students.length);
    expect(byStudent.reduce((a, r) => a + r.absent + r.excused + r.late, 0)).toBe(real);
  });

  it("не отмеченные уроки есть, их группировка сходится", () => {
    expect(p.missing.length).toBeGreaterThan(0);
    const byClass = missingBy(p, "class");
    expect(byClass.reduce((a, r) => a + r.count, 0)).toBe(p.missing.length);
    expect(byClass[0].count).toBeGreaterThanOrEqual(byClass[byClass.length - 1].count);
  });

  it("детерминированно и будущие дни пусты", () => {
    const again = attendanceFor(data, sch, ad, days[0], days[days.length - 1]);
    expect(again.records).toEqual(p.records);
    expect(attendanceFor(data, sch, ad, "2026-12-09", "2026-12-20").lessons).toEqual([]);
  });
});

describe("успеваемость и контрольные", () => {
  const { data, sch, ad } = setup("kelajak");

  it("вероятности оценок — сумма 1 и сдвиг к среднему", () => {
    const p = markProbs(4.6);
    expect(p[2] + p[3] + p[4] + p[5]).toBeCloseTo(1, 6);
    expect(p[5]).toBeGreaterThan(p[3]);
  });

  it("распределение оценок по школе больше, чем по одному классу", () => {
    const all = marksDistribution(data, ad);
    const main = marksDistribution(data, ad, data.classGroup.id);
    const sum = (d: Record<number, number>) => Object.values(d).reduce((a, b) => a + b, 0);
    expect(sum(main)).toBe(data.marks.filter((m) => m.date >= ad.quarter.start).length);
    expect(sum(all)).toBeGreaterThan(sum(main) * 5);
  });

  it("средние по предметам и динамика в пределах шкалы", () => {
    for (const s of avgBySubject(data, sch, ad)) if (s.avg != null) expect(s.avg).toBeGreaterThanOrEqual(2.5);
    const dyn = quarterDynamics(data, sch, ad);
    expect(dyn.map((d) => d.grade)).toEqual([9, 10, 11]);
    for (const d of dyn) {
      expect(d.values[ad.quarter.n - 1]).not.toBeNull();
      expect(d.values[3]).toBeNull();
    }
    const st = ad.students.find((s) => !s.detailed)!;
    expect(studentSubjects(sch.slug, data, ad, st).length).toBeGreaterThan(5);
  });

  it("контрольные: у каждого класса есть, перегруженный день найден", () => {
    const rows = schoolExams(data, sch, ad);
    for (const c of data.classes) expect(rows.some((r) => r.classId === c.id)).toBe(true);
    const over = overloadedDays(rows);
    expect(over.length).toBeGreaterThan(0);
    expect(over[0].count).toBeGreaterThan(2);
    // Отмена снимает перегрузку.
    const sameDay = rows.filter((r) => r.classId === over[0].classId && r.date === over[0].date);
    const cancel = new Set(sameDay.slice(2).map((r) => r.id));
    const fixed = rows.map((r) => (cancel.has(r.id) ? { ...r, status: "cancelled" as const } : r));
    expect(overloadedDays(fixed).some((o) => o.classId === over[0].classId && o.date === over[0].date)).toBe(false);
  });
});

describe("демо-наполнение", () => {
  it.each(["chinor", "kelajak", "quyosh"])("%s: 8–10 записей базы знаний, кому доступно — указано", (slug) => {
    const { school, data } = setup(slug);
    const kb = knowledgeSeed(school, data);
    expect(kb.length).toBeGreaterThanOrEqual(8);
    expect(kb.length).toBeLessThanOrEqual(11);
    for (const e of kb) {
      expect(e.audience.length).toBeGreaterThan(0);
      expect(e.text.uz.length).toBeGreaterThan(20);
    }
  });

  it("журнал, замены, справки и отработки других классов", () => {
    const { data, ad, sch, school } = setup("chinor");
    expect(auditSeed(data, ad, sch.slug).length).toBeGreaterThan(10);
    const ch = changesSeed(data, ad, school.weekDays);
    expect(ch.length).toBe(3);
    for (const c of ch) expect(c.date < TODAY).toBe(true);
    const ex = schoolExcuses(sch.slug, data, ad);
    expect(ex.some((e) => e.status === "pending")).toBe(true);
    expect(new Set(ex.map((e) => e.id)).size).toBe(ex.length);
    const wo = schoolWorkOffs(sch.slug, data, ad);
    expect(wo.some((w) => w.status === "open") && wo.some((w) => w.status === "done")).toBe(true);
  });
});
