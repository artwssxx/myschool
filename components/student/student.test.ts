import { describe, expect, it } from "vitest";
import { getSchoolData, lessonsOn } from "@/lib/data";
import { attendanceSummary, heldLessons } from "./attendance";
import { daysBetween, dayHeading, fmtPct, fmtRange, isISODate, lessonsTitle, minutesBetween, mondayOf, relDays, roomLabel, shortName, withQuery } from "./format";

describe("даты и подписи кабинета", () => {
  it("неделя и расстояния", () => {
    expect(mondayOf("2026-12-08")).toBe("2026-12-07");
    expect(mondayOf("2026-12-13")).toBe("2026-12-07");
    expect(mondayOf("2026-12-07")).toBe("2026-12-07");
    expect(daysBetween("2026-12-08", "2026-12-10")).toBe(2);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(minutesBetween("09:50", "10:35")).toBe(45);
    expect(isISODate("2026-12-08")).toBe(true);
    expect(isISODate("2026-02-30")).toBe(false);
    expect(isISODate("2026-12-8")).toBe(false);
  });

  it("относительные дни с правильными окончаниями", () => {
    expect(relDays("ru", 0)).toBe("Сегодня");
    expect(relDays("ru", 1)).toBe("Завтра");
    expect(relDays("ru", 3)).toBe("Через 3 дня");
    expect(relDays("ru", 5)).toBe("Через 5 дней");
    expect(relDays("ru", 21)).toBe("Через 21 день");
    expect(relDays("ru", -2)).toBe("2 дня назад");
    expect(relDays("uz", 3)).toBe("3 kundan keyin");
    expect(dayHeading("ru", "2026-12-08", "2026-12-10")).toBe("Чт, 10 декабря");
    expect(dayHeading("uz", "2026-12-08", "2026-12-09")).toBe("Ertaga");
    expect(lessonsTitle("ru", "2026-12-08", "2026-12-11")).toBe("Уроки на пятницу");
    expect(lessonsTitle("uz", "2026-12-08", "2026-12-11")).toBe("Juma darslari");
  });

  it("диапазоны, проценты, кабинеты, ссылки", () => {
    expect(fmtRange("ru", "2026-12-07", "2026-12-11")).toBe("7–11 декабря");
    expect(fmtRange("ru", "2026-11-30", "2026-12-04")).toBe("30 ноября – 4 декабря");
    expect(fmtRange("uz", "2026-12-07", "2026-12-12")).toBe("7–12-dekabr");
    expect(fmtPct(0.9762)).toBe("97,6%");
    expect(fmtPct(1)).toBe("100%");
    expect(fmtPct(null)).toBe("—");
    expect(roomLabel("203")).toEqual({ ru: "каб. 203", uz: "203-xona" });
    expect(roomLabel("Sport").ru).toBe("спортзал");
    expect(shortName("Rustam Aliyev")).toBe("R. Aliyev");
    expect(withQuery("/app/timetable", { week: undefined, day: "2026-12-09" })).toBe("/app/timetable?day=2026-12-09");
    expect(withQuery("/app/timetable", { week: undefined })).toBe("/app/timetable");
  });
});

describe("посещаемость", () => {
  const data = getSchoolData("chinor", "2026-12-08");
  const q = data.quarters.find((x) => x.n === 2)!;

  it("уроки считаются по расписанию, без праздников и выходных", () => {
    const held = heldLessons(data, q.start, data.today);
    expect(held.every((l) => l.date !== "2026-12-08")).toBe(true);
    const expected = Array.from({ length: 30 }, (_, i) => i)
      .map((i) => new Date(Date.UTC(2026, 10, 9 + i)).toISOString().slice(0, 10))
      .filter((d) => d <= data.today)
      .reduce((n, d) => n + lessonsOn(data, d).length, 0);
    expect(held.length).toBe(expected);
  });

  it("сводка сходится с отметками", () => {
    const s = attendanceSummary(data, q.start, data.today);
    const mine = data.attendance.filter((r) => r.studentId === data.me.id && r.date >= q.start && r.date <= data.today);
    expect(s.absent + s.excused + s.late).toBe(mine.length);
    expect(s.rate).not.toBeNull();
    expect(s.rate!).toBeGreaterThan(0.5);
    expect(s.rate!).toBeLessThanOrEqual(1);
    const bySubject = [...s.bySubject.values()].reduce((n, c) => n + c.held, 0);
    expect(bySubject).toBe(s.held);
  });

  it("сегодняшние уроки считаются только начавшиеся", () => {
    const d = getSchoolData("chinor", "2026-12-09");
    const all = heldLessons(d, "2026-12-09", "2026-12-09");
    const early = heldLessons(d, "2026-12-09", "2026-12-09", "07:30");
    const mid = heldLessons(d, "2026-12-09", "2026-12-09", "09:00");
    expect(all.length).toBeGreaterThan(2);
    expect(early.length).toBe(0);
    expect(mid.length).toBe(2);
  });
});
