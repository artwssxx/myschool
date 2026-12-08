import { describe, expect, it } from "vitest";
import { getSchoolData, lessonsOn } from "@/lib/data";
import type { Mark } from "@/lib/data/types";
import {
  buildJournal,
  cellKey,
  countStatuses,
  csvCell,
  editCell,
  emptyEdits,
  journalColumns,
  journalCsv,
  journalSummary,
  lastSchoolDay,
  markAllPresent,
  parseEdits,
  prevSchoolDay,
  rowSummary,
  setStatus,
  withEdits,
  type Journal,
} from "./journal";

const data = getSchoolData("chinor", "2026-12-09");
const subjectId = data.timetable[0].subjectId;

describe("journal: колонки и клетки", () => {
  it("колонки — уроки предмета в четверти, по порядку, не позже сегодня", () => {
    const cols = journalColumns(data, subjectId, 2);
    expect(cols.length).toBeGreaterThan(3);
    const q = data.quarters.find((x) => x.n === 2)!;
    for (const c of cols) {
      expect(c.date >= q.start && c.date <= data.today).toBe(true);
      expect(lessonsOn(data, c.date).some((l) => l.subjectId === subjectId && l.period === c.period)).toBe(true);
    }
    const keys = cols.map((c) => `${c.date}:${String(c.period).padStart(2, "0")}`);
    expect([...keys].sort()).toEqual(keys);
    expect(cols.filter((c) => c.today).every((c) => c.date === data.today)).toBe(true);
    // Праздник 8 декабря — без колонки.
    expect(cols.some((c) => c.date === "2026-12-08")).toBe(false);
  });

  it("будущая четверть пустая", () => {
    expect(journalColumns(data, subjectId, 3)).toEqual([]);
  });

  it("все оценки и пропуски предмета за четверть попадают в клетки", () => {
    const j = buildJournal(data, subjectId, 2);
    expect(j.rows.length).toBe(data.classGroup.students.length);
    const dates = new Set(j.columns.map((c) => c.date));
    const marks = data.marks.filter((m) => m.subjectId === subjectId && dates.has(m.date));
    const inCells = j.rows.flatMap((r) => r.cells.filter((c) => c.mark)).length;
    expect(inCells).toBe(marks.length);
    const abs = data.attendance.filter((a) => a.subjectId === subjectId && dates.has(a.date) && a.status !== "present").length;
    expect(j.rows.flatMap((r) => r.cells.filter((c) => c.status)).length).toBe(abs);
    // Колонка с контрольной помечена.
    j.columns.forEach((c, i) => expect(c.control).toBe(j.rows.some((r) => r.cells[i].mark?.kind === "control")));
  });
});

// Маленький журнал руками: 2 ученика × 3 урока.
function mk(value: 2 | 3 | 4 | 5, kind: Mark["kind"] = "lesson"): Mark {
  return { id: `m${value}${kind}`, studentId: "a", subjectId: "algebra", date: "2026-12-01", value, kind, quarter: 2 };
}
const tiny: Journal = {
  subjectId: "algebra",
  quarter: 2,
  columns: [
    { key: "2026-12-01:1", date: "2026-12-01", period: 1, control: false, today: false },
    { key: "2026-12-02:3", date: "2026-12-02", period: 3, control: true, today: false },
    { key: "2026-12-09:2", date: "2026-12-09", period: 2, control: false, today: true },
  ],
  rows: [
    { student: { id: "a", firstName: "Aziz", lastName: "Karimov" }, cells: [{ mark: mk(5) }, { mark: mk(3, "control") }, {}] },
    { student: { id: "b", firstName: "Malika", lastName: "Rashidova" }, cells: [{ status: "absent" }, { mark: mk(4) }, { status: "excused" }] },
  ],
};

describe("journal: правки и итоги", () => {
  it("средний: контрольная весит вдвое, четвертная по среднему", () => {
    const s = rowSummary(tiny.rows[0]);
    expect(s.avg).toBe(3.67);
    expect(s.grade).toBe(4);
    expect(rowSummary(tiny.rows[1]).absences).toBe(2);
  });

  it("оценка снимает «н», «н» снимает оценку, очистка — всё", () => {
    const k = cellKey("2026-12-01:1", "b");
    let e = editCell(emptyEdits(), k, 5);
    let j = withEdits(tiny, e);
    expect(j.rows[1].cells[0]).toMatchObject({ status: undefined, edited: true });
    expect(j.rows[1].cells[0].mark?.value).toBe(5);
    expect(j.rows[1].cells[0].mark?.kind).toBe("lesson");

    const k2 = cellKey("2026-12-02:3", "a");
    e = editCell(e, k2, "absent");
    j = withEdits(tiny, e);
    expect(j.rows[0].cells[1].mark).toBeUndefined();
    expect(j.rows[0].cells[1].status).toBe("absent");
    expect(rowSummary(j.rows[0]).avg).toBe(5);

    e = editCell(e, k2, "clear");
    j = withEdits(tiny, e);
    expect(j.rows[0].cells[1]).toMatchObject({ mark: undefined, status: undefined, edited: true });
  });

  it("правка на прежнее значение — не правка; вид оценки сохраняется", () => {
    const k = cellKey("2026-12-02:3", "a");
    const j = withEdits(tiny, editCell(emptyEdits(), k, 3));
    expect(j.rows[0].cells[1].edited).toBe(false);
    const j2 = withEdits(tiny, editCell(emptyEdits(), k, 4));
    expect(j2.rows[0].cells[1].mark).toMatchObject({ value: 4, kind: "control" });
  });

  it("«отметить всех» снимает пропуски на уроке", () => {
    const e = markAllPresent(emptyEdits(), "2026-12-09:2", ["a", "b"]);
    const j = withEdits(tiny, e);
    expect(j.rows[1].cells[2].status).toBeUndefined();
    expect(j.rows[1].cells[0].status).toBe("absent");
  });

  it("отсутствующему посещаемость снимает оценку", () => {
    const k = cellKey("2026-12-01:1", "a");
    const j = withEdits(tiny, setStatus(emptyEdits(), k, "excused"));
    expect(j.rows[0].cells[0]).toMatchObject({ mark: undefined, status: "excused" });
    const j2 = withEdits(tiny, setStatus(emptyEdits(), k, "late"));
    expect(j2.rows[0].cells[0].mark?.value).toBe(5);
  });

  it("сводка по классу", () => {
    const s = journalSummary(tiny);
    expect(s).toMatchObject({ lessons: 3, marks: 3, absences: 2, atRisk: 0 });
    expect(s.avg).toBe(3.75);
  });

  it("разбор сохранённых правок отбрасывает мусор", () => {
    expect(parseEdits(null)).toEqual(emptyEdits());
    expect(parseEdits("{oops")).toEqual(emptyEdits());
    const e = parseEdits(JSON.stringify({ marks: { a: 5, b: 7, c: null, d: "5" }, att: { x: "late", y: "gone" } }));
    expect(e).toEqual({ marks: { a: 5, c: null }, att: { x: "late" } });
  });

  it("подсчёт статусов", () => {
    expect(countStatuses(["present", "absent", "present", "late"])).toEqual({ present: 2, absent: 1, excused: 0, late: 1 });
  });
});

describe("journal: CSV", () => {
  it("BOM, «;», CRLF, запятая в среднем, «н» для пропуска", () => {
    const csv = journalCsv(tiny, "ru");
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("№;Ученик;01.12;02.12;09.12;Средний балл;Четвертная (прогноз)");
    expect(lines[1]).toBe("1;Karimov Aziz;5;3;;3,67;4");
    expect(lines[2]).toBe("2;Rashidova Malika;н;4;н;4,00;4");
    expect(journalCsv(tiny, "uz").split("\r\n")[2]).toContain(";y;4;y;");
  });

  it("два урока в день различаются номером урока", () => {
    const j: Journal = { ...tiny, columns: [tiny.columns[0], { ...tiny.columns[1], date: "2026-12-01", key: "2026-12-01:4", period: 4 }, tiny.columns[2]] };
    expect(journalCsv(j, "ru").split("\r\n")[0]).toContain(";01.12 (1);01.12 (4);09.12;");
  });

  it("экранирование", () => {
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(4)).toBe("4");
  });
});

describe("journal: даты", () => {
  it("последний учебный день — до праздника", () => {
    const d = getSchoolData("chinor", "2026-12-08");
    expect(lastSchoolDay(d)).toBe("2026-12-07");
    expect(lastSchoolDay(data)).toBe("2026-12-09");
    expect(prevSchoolDay(d, "2026-12-09")).toBe("2026-12-07");
    expect(prevSchoolDay(d, d.quarters[0].start)).toBeNull();
  });
});
