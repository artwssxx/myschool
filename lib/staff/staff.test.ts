import { describe, expect, it } from "vitest";
import { getSchoolData } from "@/lib/data";
import { weekdayOf } from "@/lib/data/helpers";
import type { Excuse, LessonChange, Mark, Student, WorkOff } from "@/lib/data/types";
import { allPresent, attKey, classAttendance, emptyAttStore, excuseFor, markTaken, parseAttStore, reportByDay, reportByStudent, reportBySubject, reportCsv, setExcused, setStudentStatus, statusWith, type AttRecord } from "./attendance";
import { classStats, defaultHead, FLAG_RULES, flagsOf, progressTable, studentFlags, telegramLinked } from "./classroom";
import { decide, releaseErrors, releaseExcuse, reply, splitExcuses } from "./excuses";
import { examErrors, examsSeed, makeExam, sameDayConflicts } from "./exams";
import { filterHomework, hwCounts, newHomework, review } from "./homework";
import { teacherMessages, teacherNotifications } from "./notify";
import { baseMarks, baseStatuses, classRecords, isTaken, otherHomework, otherSubmissions, teacherWorkOffs, untakenSeed } from "./records";
import { applyChanges, demoLessonChanges, isStudyDay, lessonKeyOf, meId, nextLessonOf, nextTeachingDay, parseLessonKey, taughtClasses, teacherLessonsBetween, teacherLessonsOn, teacherWeek } from "./schedule";
import { addTemplate, buildWorkOffs, composeTask, DEFAULT_TEMPLATES, defaultTemplate, defaultWorkOffDue, MAX_TEMPLATES, removeTemplate, setDefaultTemplate, splitWorkOffs, updateTemplate, type WorkOffTemplate } from "./workoffs";

const chinor = getSchoolData("chinor", "2026-12-08");
const kelajak = getSchoolData("kelajak", "2026-12-08");
const quyosh = getSchoolData("quyosh", "2026-12-08");

describe("расписание учителя: генерация уроков по неделе", () => {
  for (const data of [chinor, kelajak, quyosh]) {
    it(`${data.classGroup.id}: свои уроки + другие классы, без накладок, в пределах звонков`, () => {
      const me = meId(data);
      const week = teacherWeek(data, me);
      const own = data.timetable.filter((l) => l.teacherId === me);
      // Все уроки в своём классе — из расписания класса.
      expect(week.filter((s) => s.classId === data.classGroup.id).length).toBe(own.length);
      // Никаких двух уроков одновременно.
      const slots = week.map((s) => `${s.weekday}:${s.period}`);
      expect(new Set(slots).size).toBe(slots.length);
      // Время — по звонкам школы.
      for (const s of week) {
        const b = data.bells.find((x) => x.period === s.period)!;
        expect([s.start, s.end]).toEqual([b.start, b.end]);
      }
      // Нагрузка разумная и в других классах — только мои предметы.
      expect(week.length).toBeLessThanOrEqual(26);
      const subj = data.staff.find((x) => x.id === me)!.subjectIds;
      for (const s of week) expect(subj).toContain(s.subjectId);
      // Детерминированно.
      expect(teacherWeek(getSchoolData(data === chinor ? "chinor" : data === kelajak ? "kelajak" : "quyosh", "2026-12-08"), me)).toEqual(week);
    });
  }

  it("в средней школе — несколько классов, мой класс первым", () => {
    const cls = taughtClasses(chinor);
    expect(cls[0]).toMatchObject({ id: chinor.classGroup.id, homeroom: true });
    expect(cls.length).toBeGreaterThanOrEqual(3);
    expect(cls.every((c) => c.students.length > 0 && c.subjectIds.length > 0)).toBe(true);
  });

  it("праздник 8 декабря — уроков нет; следующий учебный день — 9-е", () => {
    expect(isStudyDay(chinor, "2026-12-08")).toBe(false);
    expect(teacherLessonsOn(chinor, "2026-12-08")).toEqual([]);
    expect(nextTeachingDay(chinor, "2026-12-08")).toBe("2026-12-09");
    const l = teacherLessonsOn(chinor, "2026-12-09");
    expect(l.length).toBeGreaterThan(0);
    expect(l.every((x) => x.weekday === weekdayOf("2026-12-09") && x.key === lessonKeyOf(x.date, x.period, x.classId))).toBe(true);
  });

  it("ключ урока разбирается обратно", () => {
    expect(parseLessonKey("2026-12-09:3:9A")).toEqual({ date: "2026-12-09", period: 3, classId: "9A" });
    expect(parseLessonKey("oops")).toBeNull();
  });

  it("следующий урок предмета — для срока домашнего задания", () => {
    const l = teacherLessonsOn(chinor, "2026-12-09")[0];
    const n = nextLessonOf(chinor, l)!;
    expect(n.subjectId).toBe(l.subjectId);
    expect(n.classId).toBe(l.classId);
    expect(n.date > l.date || n.period > l.period).toBe(true);
  });

  it("замены: отмена, урок отдан коллеге, я заменяю, другой кабинет", () => {
    const date = "2026-12-09";
    const ls = teacherLessonsOn(chinor, date);
    const [a, b] = ls;
    const me = meId(chinor);
    const changes: LessonChange[] = [
      { id: "1", date, period: a.period, classId: a.classId, kind: "cancel" },
      { id: "2", date, period: b.period, classId: b.classId, kind: "substitute", teacherId: "t5" },
      { id: "3", date, period: 7, classId: "5A", kind: "substitute", teacherId: me, subjectId: "algebra" },
      { id: "4", date: "2026-12-10", period: 1, classId: "5A", kind: "cancel" },
    ];
    if (ls[2]) changes.push({ id: "5", date, period: ls[2].period, classId: ls[2].classId, kind: "room", room: "301" });
    const free = !ls.some((x) => x.period === 7);
    const out = applyChanges(ls, changes, { date, teacherId: me, bells: chinor.bells });
    expect(out.find((x) => x.key === a.key)!.state).toBe("cancelled");
    expect(out.find((x) => x.key === b.key)).toMatchObject({ state: "replaced", otherTeacherId: "t5" });
    if (free) expect(out.find((x) => x.period === 7 && x.classId === "5A")).toMatchObject({ state: "sub", subjectId: "algebra", start: "13:40" });
    if (ls[2]) expect(out.find((x) => x.key === ls[2].key)).toMatchObject({ room: "301", roomChanged: true });
    expect(out.map((x) => x.period)).toEqual([...out.map((x) => x.period)].sort((p, q) => p - q));
  });

  it("демо-замены — только в других классах учителя", () => {
    const ch = demoLessonChanges(chinor);
    expect(ch.length).toBeGreaterThan(0);
    for (const c of ch) {
      expect(c.classId).not.toBe(chinor.classGroup.id);
      expect(teacherLessonsOn(chinor, c.date).some((l) => l.period === c.period && l.classId === c.classId)).toBe(true);
    }
  });
});

describe("статус урока: посещаемость отмечена или нет", () => {
  const untaken = untakenSeed(chinor);
  it("до двух неотмеченных уроков за последние 7 дней, лучше в других классах", () => {
    expect(untaken.size).toBeGreaterThan(0);
    expect(untaken.size).toBeLessThanOrEqual(2);
    const recent = new Set(teacherLessonsBetween(chinor, "2026-12-01", "2026-12-07").map((l) => l.key));
    for (const k of untaken) {
      expect(recent.has(k)).toBe(true);
      expect(parseLessonKey(k)!.classId).not.toBe(chinor.classGroup.id);
    }
  });

  it("прошлый урок отмечен по данным; неотмеченный — пока учитель не сохранит; сегодняшний — только после сохранения", () => {
    const k = [...untaken][0];
    const l = { key: k, date: parseLessonKey(k)!.date };
    expect(isTaken(l, {}, untaken, chinor.today)).toBe(false);
    expect(isTaken(l, { [k]: true }, untaken, chinor.today)).toBe(true);
    const past = teacherLessonsOn(chinor, "2026-12-07").find((x) => !untaken.has(x.key))!;
    expect(isTaken(past, {}, untaken, chinor.today)).toBe(true);
    const future = teacherLessonsOn(chinor, "2026-12-09")[0];
    expect(isTaken(future, {}, untaken, chinor.today)).toBe(false);
    expect(isTaken(future, markTaken(emptyAttStore(), future.key).taken, untaken, chinor.today)).toBe(true);
  });

  it("у неотмеченного урока нет отметок по данным", () => {
    const p = parseLessonKey([...untaken][0])!;
    expect(baseStatuses(chinor, p)).toEqual({});
  });
});

describe("демо-данные других классов", () => {
  const other = taughtClasses(chinor).find((c) => !c.homeroom)!;
  it("оценки и пропуски — только по моим урокам, детерминированно", () => {
    const rec = classRecords(chinor, other.id);
    expect(rec.marks.length).toBeGreaterThan(50);
    const lessons = new Set(teacherLessonsBetween(chinor, chinor.quarters[0].start, chinor.today).filter((l) => l.classId === other.id).map((l) => `${l.date}:${l.subjectId}`));
    for (const m of rec.marks) expect(lessons.has(`${m.date}:${m.subjectId}`)).toBe(true);
    const ids = new Set(other.students.map((s) => s.id));
    expect(rec.attendance.every((a) => ids.has(a.studentId))).toBe(true);
    expect(classRecords(getSchoolData("chinor", "2026-12-08"), other.id).marks.map((m) => m.value)).toEqual(rec.marks.map((m) => m.value));
  });

  it("оценки урока: при двух уроках в день — по порядку", () => {
    const l = teacherLessonsBetween(chinor, "2026-11-23", "2026-12-07").find((x) => x.classId === other.id)!;
    const marks = baseMarks(chinor, l);
    for (const m of Object.values(marks)) expect(m.date).toBe(l.date);
  });

  it("домашние задания и работы в других классах", () => {
    const hw = otherHomework(chinor);
    expect(hw.length).toBeGreaterThan(0);
    expect(hw.every((h) => h.classId !== chinor.classGroup.id && h.due > h.assigned)).toBe(true);
    const subs = otherSubmissions(chinor);
    expect(subs.every((s) => hw.some((h) => h.id === s.homeworkId))).toBe(true);
    expect(subs.some((s) => s.status === "submitted")).toBe(true);
  });

  it("отработки учителя: свои из данных школы + демо в других классах", () => {
    const wo = teacherWorkOffs(chinor);
    expect(wo.every((w) => w.teacherId === meId(chinor))).toBe(true);
    expect(wo.length).toBeGreaterThan(chinor.workOffs.filter((w) => w.teacherId === meId(chinor)).length);
  });
});

describe("отработки по шаблонам", () => {
  const lesson = { date: "2026-12-07", period: 3, subjectId: "algebra", teacherId: "t0" };
  const tpls = DEFAULT_TEMPLATES;

  it("один шаблон по умолчанию; не больше 20", () => {
    expect(defaultTemplate(tpls)!.id).toBe("tpl-topic");
    let list: WorkOffTemplate[] = tpls;
    for (let i = 0; list.length < MAX_TEMPLATES; i++) list = addTemplate(list, { id: `x${i}`, title: { ru: "T", uz: "T" }, text: { ru: "Текст", uz: "Matn" } }) as WorkOffTemplate[];
    expect(addTemplate(list, { id: "over", title: { ru: "T", uz: "T" }, text: { ru: "a", uz: "a" } })).toBe("limit");
    expect(addTemplate(tpls, { id: "e", title: { ru: " ", uz: "" }, text: { ru: "a", uz: "a" } })).toBe("empty");
    const withDef = addTemplate(tpls, { id: "n", title: { ru: "Новый", uz: "Yangi" }, text: { ru: "Т", uz: "T" }, isDefault: true }) as WorkOffTemplate[];
    expect(withDef.filter((t) => t.isDefault).map((t) => t.id)).toEqual(["n"]);
    expect(setDefaultTemplate(tpls, "tpl-test").filter((t) => t.isDefault).map((t) => t.id)).toEqual(["tpl-test"]);
    // Удалили шаблон по умолчанию — по умолчанию становится первый.
    expect(removeTemplate(tpls, "tpl-topic").filter((t) => t.isDefault).map((t) => t.id)).toEqual(["tpl-notes"]);
    expect(updateTemplate(tpls, "tpl-notes", { isDefault: true }) as WorkOffTemplate[]).toSatisfy((l: WorkOffTemplate[]) => l.filter((t) => t.isDefault).length === 1 && defaultTemplate(l)!.id === "tpl-notes");
  });

  it("задание = шаблон + дополнение", () => {
    expect(composeTask(tpls[1], "")).toEqual(tpls[1].text);
    expect(composeTask(tpls[1], "№ 5–7").ru).toBe(`${tpls[1].text.ru}. № 5–7`);
    expect(composeTask(undefined, "Только своё")).toEqual({ ru: "Только своё", uz: "Только своё" });
  });

  it("каждому своё / одно общее / без отработки; без дублей", () => {
    const common = { templateId: "tpl-topic", extra: "", due: "2026-12-14" };
    const drafts = { a: { templateId: "tpl-notes", extra: "стр. 40", due: "2026-12-11" } };
    const each = buildWorkOffs({ mode: "each", lesson, absent: ["a", "b"], drafts, common, templates: tpls, existing: [] });
    expect(each.map((w) => [w.studentId, w.due, w.task.ru.startsWith(tpls[1].text.ru)])).toEqual([
      ["a", "2026-12-11", true],
      ["b", "2026-12-14", false],
    ]);
    expect(each.every((w) => w.status === "open" && w.reason === "absent" && w.period === 3)).toBe(true);
    const one = buildWorkOffs({ mode: "common", lesson, absent: ["a", "b"], drafts, common, templates: tpls, existing: [] });
    expect(new Set(one.map((w) => w.task.ru)).size).toBe(1);
    expect(buildWorkOffs({ mode: "none", lesson, absent: ["a"], drafts, common, templates: tpls, existing: [] })).toEqual([]);
    expect(buildWorkOffs({ mode: "each", lesson, absent: ["a", "b"], drafts, common, templates: tpls, existing: each.slice(0, 1) }).map((w) => w.studentId)).toEqual(["b"]);
  });

  it("срок по умолчанию — следующий урок, но не раньше чем через 2 дня", () => {
    expect(defaultWorkOffDue("2026-12-07", "2026-12-11", "2026-12-08")).toBe("2026-12-11");
    expect(defaultWorkOffDue("2026-12-07", "2026-12-09", "2026-12-08")).toBe("2026-12-14");
    expect(defaultWorkOffDue("2026-12-07", null, "2026-12-08")).toBe("2026-12-14");
  });

  it("открытые и выполненные", () => {
    const w = (id: string, status: WorkOff["status"], due: string): WorkOff => ({ id, studentId: "a", subjectId: "x", teacherId: "t", date: "2026-12-01", period: 1, reason: "absent", task: { ru: "", uz: "" }, due, status });
    const s = splitWorkOffs([w("1", "open", "2026-12-10"), w("2", "open", "2026-12-05"), w("3", "done", "2026-12-02")], "2026-12-08");
    expect(s.open.map((x) => x.id)).toEqual(["2", "1"]);
    expect(s.overdue).toBe(1);
    expect(s.done.map((x) => x.id)).toEqual(["3"]);
  });
});

describe("посещаемость: правки, справки, отчёт и CSV", () => {
  const lk = "2026-12-07:2:10A";
  it("отметка ученика отмечает урок; «Все на месте»; уважительный с комментарием", () => {
    let s = setStudentStatus(emptyAttStore(), lk, "s1", "absent");
    expect(s.att[attKey("2026-12-07", 2, "s1")]).toBe("absent");
    expect(s.taken[lk]).toBe(true);
    s = setExcused(s, attKey("2026-12-07", 2, "s1"), "Справка от врача");
    expect(statusWith(s, attKey("2026-12-07", 2, "s1"))).toBe("excused");
    expect(s.notes[attKey("2026-12-07", 2, "s1")]).toBe("Справка от врача");
    s = allPresent(s, lk, ["s1", "s2"]);
    expect(statusWith(s, attKey("2026-12-07", 2, "s1"), "absent")).toBe("present");
    expect(s.notes).toEqual({});
    expect(statusWith(emptyAttStore(), "x", undefined)).toBe("present");
  });

  it("разбор хранилища отбрасывает мусор", () => {
    expect(parseAttStore({ att: { a: "late", b: "gone" }, taken: { x: true, y: 1 }, notes: { n: "ok", m: 5 } })).toEqual({ att: { a: "late" }, taken: { x: true }, notes: { n: "ok" } });
    expect(parseAttStore(null)).toEqual(emptyAttStore());
  });

  const students: Student[] = [
    { id: "a", firstName: "Aziz", lastName: "Karimov" },
    { id: "b", firstName: "Malika", lastName: "Rashidova" },
  ];
  const lessons = [
    { date: "2026-12-01", period: 1, subjectId: "algebra" },
    { date: "2026-12-01", period: 2, subjectId: "physics" },
    { date: "2026-12-02", period: 1, subjectId: "algebra" },
  ];
  const base: AttRecord[] = [
    { studentId: "a", date: "2026-12-01", period: 1, subjectId: "algebra", status: "absent" },
    { studentId: "a", date: "2026-12-01", period: 2, subjectId: "physics", status: "absent" },
    { studentId: "b", date: "2026-12-02", period: 1, subjectId: "algebra", status: "late" },
    { studentId: "b", date: "2026-11-20", period: 1, subjectId: "algebra", status: "absent" },
  ];
  const ex: Excuse = { id: "e1", studentId: "a", type: "illness", from: "2026-12-01", to: "2026-12-01", periods: [2], details: "", status: "approved", createdAt: "2026-12-01", by: "parent", thread: [] };

  it("справка покрывает только свой урок; правки учителя поверх данных; период фильтрует", () => {
    expect(excuseFor([ex], "a", "2026-12-01", 2)?.id).toBe("e1");
    expect(excuseFor([ex], "a", "2026-12-01", 1)).toBeUndefined();
    expect(excuseFor([{ ...ex, status: "pending" }], "a", "2026-12-01", 2)).toBeUndefined();
    const store = setStudentStatus(emptyAttStore(), "2026-12-02:1:10A", "a", "absent");
    const recs = classAttendance(base, lessons, students, store, [ex], "2026-12-01", "2026-12-07");
    expect(recs.map((r) => `${r.studentId}:${r.date}:${r.period}:${r.status}`)).toEqual(["a:2026-12-01:1:absent", "a:2026-12-01:2:excused", "a:2026-12-02:1:absent", "b:2026-12-02:1:late"]);
    expect(recs[1].excuseId).toBe("e1");
    const cleared = classAttendance(base, lessons, students, allPresent(emptyAttStore(), "2026-12-01:1:10A", ["a", "b"]), [], "2026-12-01", "2026-12-07");
    expect(cleared.some((r) => r.date === "2026-12-01" && r.period === 1)).toBe(false);
  });

  it("отчёт по ученикам, предметам и дням + CSV", () => {
    const recs = classAttendance(base, lessons, students, emptyAttStore(), [ex], "2026-12-01", "2026-12-07");
    const byS = reportByStudent(recs, students, lessons);
    expect(byS[0]).toMatchObject({ id: "a", absent: 1, excused: 1, late: 0, lessons: 3, rate: 66.7 });
    expect(byS[1]).toMatchObject({ id: "b", absent: 0, late: 1, rate: 0 });
    const bySub = reportBySubject(recs, lessons, 2);
    expect(bySub.find((r) => r.id === "algebra")).toMatchObject({ absent: 1, late: 1, lessons: 4, rate: 25 });
    const byD = reportByDay(recs, lessons, 2);
    expect(byD.map((r) => r.id)).toEqual(["2026-12-02", "2026-12-01"]);
    const csv = reportCsv("student", byS, "ru", { student: (id) => (id === "a" ? "Karimov Aziz" : "Rashidova; Malika"), subject: (x) => x, day: (x) => x });
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("Ученик;Без причины;Уважительно;Опоздания;Уроков;Пропущено, %");
    expect(lines[1]).toBe("Karimov Aziz;1;1;0;3;66,7");
    expect(lines[2]).toBe('"Rashidova; Malika";0;0;1;3;0');
    expect(reportCsv("day", byD, "uz", { student: (x) => x, subject: (x) => x, day: (x) => x }).split("\r\n")[0]).toContain("Sana;Sababsiz");
  });
});

describe("мой класс: флаги учеников", () => {
  it("много пропусков, падение среднего, открытые отработки", () => {
    const base = { absences30: 0, lessons30: 100, avgRecent: 4, avgBefore: 4, recentMarks: 5, beforeMarks: 5, openWorkOffs: 0 };
    expect(studentFlags(base)).toEqual([]);
    expect(studentFlags({ ...base, absences30: FLAG_RULES.absenceCount })).toEqual(["absences"]);
    expect(studentFlags({ ...base, absences30: 3, lessons30: 20 })).toEqual(["absences"]);
    expect(studentFlags({ ...base, avgRecent: 3.4, avgBefore: 4 })).toEqual(["drop"]);
    expect(studentFlags({ ...base, avgRecent: 3.4, avgBefore: 4, recentMarks: 2 })).toEqual([]);
    expect(studentFlags({ ...base, openWorkOffs: 1 })).toEqual(["workoffs"]);
  });

  it("сводка по классу: средний, пропуски за 30 дней, флаги и староста", () => {
    const st = (id: string): Student => ({ id, firstName: id, lastName: id.toUpperCase() });
    const mk = (studentId: string, date: string, value: Mark["value"]): Mark => ({ id: `${studentId}${date}${value}`, studentId, subjectId: "algebra", date, value, kind: "lesson", quarter: 2 });
    const marks = [mk("a", "2026-11-10", 5), mk("a", "2026-11-11", 5), mk("a", "2026-11-12", 5), mk("a", "2026-12-01", 3), mk("a", "2026-12-02", 4), mk("a", "2026-12-03", 3), mk("b", "2026-11-12", 4)];
    // 12 пропущенных уроков за 30 дней (два дня по 6 уроков) — порог флага.
    const att = Array.from({ length: FLAG_RULES.absenceCount }, (_, i) => ({ studentId: "b", date: `2026-12-0${(i % 2) + 1}`, period: Math.floor(i / 2) + 1, subjectId: "algebra", status: "absent" as const }));
    const stats = classStats([st("a"), st("b")], marks, att, { today: "2026-12-08", quarterStart: "2026-11-09", lessonsPerDay: () => 5 });
    expect(stats[0]).toMatchObject({ avg: 4.17, grade: 4, absences30: 0, lessons30: 150, recentMarks: 3, beforeMarks: 3 });
    expect(flagsOf(stats[0], [])).toEqual(["drop"]);
    const wo = [{ studentId: "b", status: "open" }] as WorkOff[];
    expect(flagsOf(stats[1], wo)).toEqual(["absences", "workoffs"]);
    expect(defaultHead(stats)).toBe("a");
  });

  it("таблица успеваемости и Telegram", () => {
    const s = chinor.classGroup.students;
    const t = progressTable(s, ["algebra", "physics"], chinor.marks, 2);
    expect(Object.keys(t)).toHaveLength(s.length);
    expect(t[s[0].id].algebra.n).toBeGreaterThan(0);
    const linked = telegramLinked(s, 10, chinor.classGroup.id);
    expect(linked.size).toBe(10);
    expect(telegramLinked(s, 10, chinor.classGroup.id)).toEqual(linked);
  });
});

describe("справки класса", () => {
  const ex: Excuse = { id: "e", studentId: "s1", type: "family", from: "2026-12-11", to: "2026-12-11", details: "", status: "pending", createdAt: "2026-12-07", by: "parent", thread: [] };
  it("одобрить без комментария, отклонить и отозвать — только с комментарием", () => {
    expect(decide(ex, "approve", "", "2026-12-08")).toMatchObject({ status: "approved" });
    expect(decide(ex, "reject", " ", "2026-12-08")).toBeNull();
    expect(decide(ex, "reject", "Нужна справка", "2026-12-08")).toMatchObject({ status: "rejected", decisionComment: "Нужна справка", thread: [{ from: "curator", text: "Нужна справка", at: "2026-12-08" }] });
    expect(decide(ex, "revoke", "Ошибка", "2026-12-08")).toBeNull();
    expect(decide({ ...ex, status: "approved" }, "revoke", "Ошибка", "2026-12-08")).toMatchObject({ status: "cancelled" });
    expect(reply(ex, "  ", "2026-12-08")).toBeNull();
    expect(reply(ex, "Принесите справку", "2026-12-08")!.thread).toHaveLength(1);
  });

  it("«Освободить ученика»: проверка формы и справка сразу одобрена", () => {
    const inp = { studentId: "s1", type: "sport" as const, from: "2026-12-10", to: "2026-12-09", periods: [], reason: "" };
    expect(releaseErrors(inp)).toEqual(["dates", "reason"]);
    const ok = { ...inp, to: "2026-12-10", periods: [5, 4, 4], reason: "Соревнования" };
    expect(releaseErrors(ok)).toEqual([]);
    expect(releaseExcuse(ok, "x", "2026-12-08")).toMatchObject({ status: "approved", by: "curator", periods: [4, 5] });
    expect(releaseExcuse({ ...ok, periods: [] }, "x", "2026-12-08").periods).toBeUndefined();
  });

  it("на рассмотрении — сначала старые, решённые — сначала новые", () => {
    const s = splitExcuses([{ ...ex, id: "1", createdAt: "2026-12-05" }, { ...ex, id: "2", createdAt: "2026-12-01" }, { ...ex, id: "3", status: "approved", createdAt: "2026-11-01" }, { ...ex, id: "4", status: "rejected", createdAt: "2026-12-02" }]);
    expect(s.pending.map((e) => e.id)).toEqual(["2", "1"]);
    expect(s.resolved.map((e) => e.id)).toEqual(["4", "3"]);
  });
});

describe("домашние задания и контрольные", () => {
  it("счётчики и фильтр «на проверку»", () => {
    const subs = [
      { id: "1", homeworkId: "h1", studentId: "a", text: "", files: [], submittedAt: "", late: false, status: "submitted" as const },
      { id: "2", homeworkId: "h1", studentId: "b", text: "", files: [], submittedAt: "", late: true, status: "graded" as const, grade: 4 as const },
      { id: "3", homeworkId: "h2", studentId: "a", text: "", files: [], submittedAt: "", late: false, status: "returned" as const },
    ];
    expect(hwCounts(subs.filter((s) => s.homeworkId === "h1"), 25)).toEqual({ submitted: 2, toReview: 1, graded: 1, returned: 0, late: 1, missing: 23 });
    const hw = [
      { id: "h2", subjectId: "x", assigned: "2026-12-01", due: "2026-12-09", text: { ru: "", uz: "" }, done: false, classId: "10A" },
      { id: "h1", subjectId: "x", assigned: "2026-11-20", due: "2026-11-25", text: { ru: "", uz: "" }, done: false, classId: "10A" },
    ];
    expect(filterHomework(hw, subs, "review", "2026-12-08").map((h) => h.id)).toEqual(["h1"]);
    expect(filterHomework(hw, subs, "all", "2026-12-08").map((h) => h.id)).toEqual(["h1", "h2"]);
  });

  it("новое задание и проверка работы", () => {
    expect(newHomework({ id: "n", classId: "10A", subjectId: "algebra", date: "2026-12-09", due: "2026-12-11", text: "  № 5  ", acceptWork: true, teacherId: "t0" })).toMatchObject({ text: { ru: "№ 5", uz: "№ 5" }, acceptWork: true });
    expect(newHomework({ id: "n", classId: "10A", subjectId: "algebra", date: "2026-12-09", due: "2026-12-08", text: "x", acceptWork: true, teacherId: "t0" })).toBeNull();
    expect(review({ kind: "return", comment: " " })).toBeNull();
    expect(review({ kind: "return", comment: "Доделай №3" })).toMatchObject({ status: "returned", comment: "Доделай №3" });
    expect(review({ kind: "grade", grade: 5, comment: "" })).toEqual({ status: "graded", grade: 5, comment: undefined });
  });

  it("контрольные: seed из data.controls и других классов, проверка формы", () => {
    const seed = examsSeed(chinor);
    const main = seed.filter((e) => e.classId === chinor.classGroup.id);
    expect(main.length).toBe(chinor.controls.length);
    expect(seed.every((e) => e.status === "planned")).toBe(true);
    const inp = { classId: "10A", subjectId: "algebra", kind: "test" as const, date: "2026-12-07", period: 2, room: "104", title: "", note: "" };
    expect(examErrors(inp, "2026-12-08")).toEqual(["past", "title"]);
    const e = makeExam({ ...inp, date: "2026-12-15", title: "Тест по теме" }, "x", "t0");
    expect(e).toMatchObject({ title: { ru: "Тест по теме", uz: "Тест по теме" }, status: "planned" });
    expect(sameDayConflicts([e], { classId: "10A", date: "2026-12-15" })).toHaveLength(1);
    expect(sameDayConflicts([{ ...e, status: "cancelled" }], { classId: "10A", date: "2026-12-15" })).toHaveLength(0);
  });
});

describe("teacherNotifications", () => {
  it("adds reminders for untaken lessons and lesson changes, links inside the cabinet", () => {
    const d = getSchoolData("chinor");
    const me = d.classGroup.homeroomTeacherId;
    const list = teacherNotifications(d);
    expect(list.every((n) => n.to === me)).toBe(true);
    expect(list.some((n) => n.id.startsWith("tn-att-") && n.href?.startsWith("/staff/lesson?"))).toBe(true);
    expect(list.some((n) => n.kind === "lesson_change")).toBe(true);
    expect(new Set(list.map((n) => n.id)).size).toBe(list.length);
    expect([...list].sort((a, b) => b.date.localeCompare(a.date))[0].date).toBe(list[0].date);
  });
});

describe("teacherMessages", () => {
  it("keeps only the teacher's mail and adds bilingual demo letters", () => {
    const d = getSchoolData("kelajak");
    const me = d.classGroup.homeroomTeacherId;
    const ru = teacherMessages(d, "ru");
    const uz = teacherMessages(d, "uz");
    expect(ru.every((m) => m.from.id === me || m.to.some((x) => x.id === me || x.id === "all"))).toBe(true);
    expect(ru.some((m) => m.id === "msg-staff-journal" && m.to[0].id === me)).toBe(true);
    expect(uz.find((m) => m.id === "msg-staff-journal")?.subject).toMatch(/chorak/);
  });
});
