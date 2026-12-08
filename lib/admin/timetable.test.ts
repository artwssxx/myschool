import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import {
  allConflicts,
  applyTimetableEdits,
  buildSchoolTimetable,
  findConflicts,
  freeTeachers,
  keyOf,
  lessonsOnDate,
  slotKey,
  teacherHours,
  type SchoolLesson,
} from "./timetable";

const TODAY = "2026-12-08";

function setup(slug: string) {
  const school = getSchool(slug)!;
  const data = getSchoolData(school, TODAY);
  const sch = { slug, weekDays: school.weekDays, kind: school.kind };
  return { school, data, sch, tt: buildSchoolTimetable(data, sch) };
}

describe("расписание всей школы", () => {
  it.each(["chinor", "kelajak", "quyosh"])("%s: без накладок учителей и кабинетов, у каждого класса уроки", (slug) => {
    const { data, tt } = setup(slug);
    expect(allConflicts(tt.lessons)).toEqual({ teacher: 0, room: 0 });
    for (const c of data.classes) expect(tt.lessons.filter((l) => l.classId === c.id).length).toBeGreaterThan(15);
    // Уроков без учителя — единицы, а не десятки.
    expect(tt.lessons.filter((l) => !l.teacherId).length).toBeLessThan(6);
  });

  it("класс демо-ученика — ровно как в данных", () => {
    const { data, tt } = setup("chinor");
    const mine = tt.lessons.filter((l) => l.classId === data.classGroup.id);
    expect(mine.length).toBe(data.timetable.length);
    for (const l of data.timetable) expect(mine).toContainEqual({ ...l, classId: data.classGroup.id });
  });

  it("детерминированно и нагрузка учителя не больше числа слотов", () => {
    const a = setup("kelajak");
    const b = buildSchoolTimetable(getSchoolData("kelajak", TODAY), a.sch);
    expect(b.lessons).toEqual(a.tt.lessons);
    const max = Math.max(...teacherHours(a.tt.lessons).values());
    expect(max).toBeLessThanOrEqual(a.school.weekDays * a.data.bells.length);
  });
});

describe("проверка конфликтов", () => {
  const L = (p: Partial<SchoolLesson>): SchoolLesson => ({ classId: "5A", weekday: 0, period: 1, start: "08:00", end: "08:45", subjectId: "algebra", teacherId: "t1", room: "101", ...p });
  const lessons = [L({}), L({ classId: "5B", teacherId: "t2", room: "102" }), L({ classId: "6A", teacherId: "t3", room: "Sport", period: 2 }), L({ classId: "6B", teacherId: "t4", room: "Sport", period: 2 })];

  it("учитель занят в другом классе", () => {
    const c = findConflicts(lessons, { classId: "5B", weekday: 0, period: 1, teacherId: "t1", room: "102" });
    expect(c.map((x) => x.kind)).toEqual(["teacher"]);
    expect(c[0].with.classId).toBe("5A");
  });

  it("кабинет занят другим классом; спортзал — общий", () => {
    expect(findConflicts(lessons, { classId: "5B", weekday: 0, period: 1, teacherId: "t2", room: "101" }).map((x) => x.kind)).toEqual(["room"]);
    expect(findConflicts(lessons, { classId: "6A", weekday: 0, period: 2, teacherId: "t3", room: "Sport" })).toEqual([]);
  });

  it("сам урок не конфликтует сам с собой; новый урок в занятый слот класса — конфликт", () => {
    expect(findConflicts(lessons, { classId: "5A", weekday: 0, period: 1, teacherId: "t1", room: "101" })).toEqual([]);
    expect(findConflicts(lessons, { classId: "5A", weekday: 0, period: 1, teacherId: "t9", room: "109" }, null).map((x) => x.kind)).toEqual(["class"]);
  });

  it("в другой день или урок конфликтов нет", () => {
    expect(findConflicts(lessons, { classId: "5B", weekday: 1, period: 1, teacherId: "t1", room: "101" })).toEqual([]);
  });

  it("свободные учителя — сначала ведущие предмет", () => {
    const { data, tt } = setup("chinor");
    const l = tt.lessons.find((x) => x.classId !== data.classGroup.id && x.teacherId)!;
    const free = freeTeachers(tt.lessons, data.staff, l.weekday, l.period, l.subjectId);
    expect(free.some((s) => s.id === l.teacherId)).toBe(false);
    for (const s of free) expect(findConflicts(tt.lessons, { ...l, teacherId: s.id }).filter((c) => c.kind === "teacher")).toEqual([]);
  });
});

describe("правки шаблона и уроки на дату", () => {
  it("правка, удаление и новый урок", () => {
    const { data, tt } = setup("chinor");
    const [a, b] = tt.lessons;
    const free = slotKey(a.classId, 4, 7);
    const edited = applyTimetableEdits(tt.lessons, { [keyOf(a)]: { subjectId: "history", teacherId: "t5", room: "999" }, [keyOf(b)]: null, [free]: { subjectId: "pe", teacherId: "", room: "Sport" } }, data.bells);
    expect(edited.find((x) => keyOf(x) === keyOf(a))).toMatchObject({ subjectId: "history", teacherId: "t5", room: "999" });
    expect(edited.some((x) => keyOf(x) === keyOf(b))).toBe(false);
    const added = edited.find((x) => keyOf(x) === free) ?? null;
    if (!tt.lessons.some((x) => keyOf(x) === free)) expect(added).toMatchObject({ subjectId: "pe", period: 7, start: data.bells[6].start });
  });

  it("праздник — пусто; замена, отмена и доп. урок применяются", () => {
    const { data, tt, school } = setup("chinor");
    expect(lessonsOnDate(tt.lessons, TODAY, { weekDays: school.weekDays, bells: data.bells })).toEqual([]);
    const day = "2026-12-09";
    const base = lessonsOnDate(tt.lessons, day, { weekDays: school.weekDays, bells: data.bells });
    expect(base.length).toBeGreaterThan(50);
    const l = base.find((x) => x.teacherId)!;
    const out = lessonsOnDate(tt.lessons, day, {
      weekDays: school.weekDays,
      bells: data.bells,
      inactive: new Set([l.teacherId]),
      changes: [
        { id: "c1", date: day, period: l.period, classId: l.classId, kind: "cancel" },
        { id: "c2", date: day, period: 7, classId: l.classId, kind: "extra", subjectId: "pe", teacherId: "", room: "Sport" },
        { id: "c3", date: "2026-12-10", period: l.period, classId: l.classId, kind: "cancel" },
      ],
    });
    const same = out.find((x) => x.classId === l.classId && x.period === l.period && !x.extra)!;
    expect(same.cancelled).toBe(true);
    expect(same.needsTeacher).toBe(false);
    expect(out.find((x) => x.extra)).toMatchObject({ period: 7, needsTeacher: true });
    // Деактивированный учитель: остальные его уроки — «нужна замена».
    const other = out.filter((x) => x.teacherId === l.teacherId && !x.cancelled);
    for (const x of other) expect(x.needsTeacher).toBe(true);
    // Замена учителя снимает флаг.
    const sub = lessonsOnDate(tt.lessons, day, { weekDays: school.weekDays, bells: data.bells, inactive: new Set([l.teacherId]), changes: [{ id: "s", date: day, period: l.period, classId: l.classId, kind: "substitute", teacherId: "t-new" }] });
    expect(sub.find((x) => x.classId === l.classId && x.period === l.period)).toMatchObject({ teacherId: "t-new", plannedTeacherId: l.teacherId, needsTeacher: false });
  });
});
