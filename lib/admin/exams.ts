import { addDays, weekdayOf } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import type { SchoolData, Subject } from "@/lib/data/types";
import { rand01, rng } from "./rng";
import { schoolDaysIn, type AdminData } from "./school";
import { curriculum, type TimetableSchool } from "./timetable";

// Контрольные работы всей школы за четверть. Класс демо-ученика — по журналу (прошедшие) и
// ближайшим контрольным из данных; остальные классы — по одной-две на предмет в четверть.

export interface ExamRow {
  id: string;
  classId: string;
  subjectId: string;
  date: string;
  period: number;
  title: L;
  status: "planned" | "done" | "cancelled";
  /** Кто назначил. */
  by: "teacher" | "admin";
  teacherId: string;
}

/** Предметы без контрольных. */
const NO_EXAMS = new Set(["pe", "tarbiya", "p_art", "p_music", "robotics"]);

/** Сколько контрольных у класса в день — норма. */
export const EXAM_DAY_LIMIT = 2;

export function examTitle(subj: Pick<Subject, "name">, n: number): L {
  return { ru: `Контрольная работа №${n} — ${subj.name.ru}`, uz: `${n}-nazorat ishi — ${subj.name.uz}` };
}

export function schoolExams(data: SchoolData, school: TimetableSchool, ad: AdminData): ExamRow[] {
  const out: ExamRow[] = [];
  const q = ad.quarter;
  const subjectOf = new Map(data.subjects.map((s) => [s.id, s]));
  const main = data.classGroup.id;
  const lessonsOf = new Map<string, typeof ad.tt.lessons>();
  for (const l of ad.tt.lessons) lessonsOf.set(l.classId, [...(lessonsOf.get(l.classId) ?? []), l]);
  const qDays = schoolDaysIn(q.start, q.end, school.weekDays);

  // Класс демо-ученика: прошедшие — из журнала, будущие — из data.controls.
  const seen = new Set<string>();
  const counter = new Map<string, number>();
  for (const m of [...data.marks].sort((a, b) => a.date.localeCompare(b.date))) {
    if (m.kind !== "control" || m.date < q.start || m.date > q.end) continue;
    const k = `${m.subjectId}:${m.date}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const n = (counter.get(m.subjectId) ?? 0) + 1;
    counter.set(m.subjectId, n);
    const l = data.timetable.find((x) => x.subjectId === m.subjectId && x.weekday === weekdayOf(m.date));
    out.push({ id: `ex-${main}-${k}`, classId: main, subjectId: m.subjectId, date: m.date, period: l?.period ?? 1, title: examTitle(subjectOf.get(m.subjectId)!, n), status: "done", by: "teacher", teacherId: l?.teacherId ?? "" });
  }
  for (const c of data.controls) {
    const l = data.timetable.find((x) => x.subjectId === c.subjectId && x.weekday === weekdayOf(c.date));
    out.push({ id: `ex-${main}-${c.subjectId}:${c.date}`, classId: main, subjectId: c.subjectId, date: c.date, period: l?.period ?? 1, title: c.title, status: c.date < data.today ? "done" : "planned", by: "teacher", teacherId: l?.teacherId ?? "" });
  }

  // Остальные классы: учителя согласуют даты — не больше нормы в день, если есть другой день.
  const perDay = new Map<string, number>();
  for (const c of data.classes) {
    if (c.id === main) continue;
    const ls = lessonsOf.get(c.id) ?? [];
    for (const { subjectId, hours } of curriculum(data, c.grade)) {
      if (NO_EXAMS.has(subjectId)) continue;
      const n = hours >= 3 ? 2 : 1;
      const days = qDays.filter((d) => ls.some((l) => l.subjectId === subjectId && l.weekday === weekdayOf(d)));
      if (!days.length) continue;
      for (let k = 0; k < n; k++) {
        const pos = (k + 0.35 + rand01(`${school.slug}:exam:${c.id}:${subjectId}:${k}`) * 0.5) / n;
        const at = Math.min(days.length - 1, Math.floor(pos * days.length));
        const order = days.map((d, i) => ({ d, dist: Math.abs(i - at) })).sort((a, b) => a.dist - b.dist);
        const date = (order.find((x) => (perDay.get(`${c.id}|${x.d}`) ?? 0) < EXAM_DAY_LIMIT) ?? order[0]).d;
        perDay.set(`${c.id}|${date}`, (perDay.get(`${c.id}|${date}`) ?? 0) + 1);
        const l = ls.find((x) => x.subjectId === subjectId && x.weekday === weekdayOf(date))!;
        out.push({
          id: `ex-${c.id}-${subjectId}-${k}`,
          classId: c.id,
          subjectId,
          date,
          period: l.period,
          title: examTitle(subjectOf.get(subjectId)!, k + 1),
          status: date < data.today ? "done" : "planned",
          by: "teacher",
          teacherId: l.teacherId,
        });
      }
    }
  }

  // Перегруженный день: у одного класса три контрольные в один день (для проверки предупреждения).
  const target = data.classes.find((c) => c.id !== main && c.grade === data.classGroup.grade) ?? data.classes.find((c) => c.id !== main);
  if (target) {
    const after = schoolDaysIn(addDays(data.today, 2), addDays(data.today, 14), school.weekDays);
    const ls = lessonsOf.get(target.id) ?? [];
    const r = rng(`${school.slug}:exam-overload`);
    const day = after.find((d) => ls.filter((l) => l.weekday === weekdayOf(d) && !NO_EXAMS.has(l.subjectId)).length >= 4);
    if (day) {
      const todays = ls.filter((l) => l.weekday === weekdayOf(day) && !NO_EXAMS.has(l.subjectId));
      const picked = [...new Map(todays.map((l) => [l.subjectId, l])).values()].sort(() => r() - 0.5).slice(0, 3);
      for (const l of picked) {
        if (out.some((e) => e.classId === target.id && e.subjectId === l.subjectId && e.date === day)) continue;
        out.push({ id: `ex-${target.id}-${l.subjectId}-x`, classId: target.id, subjectId: l.subjectId, date: day, period: l.period, title: examTitle(subjectOf.get(l.subjectId)!, 2), status: "planned", by: "teacher", teacherId: l.teacherId });
      }
    }
  }

  return out.sort((a, b) => a.date.localeCompare(b.date) || a.classId.localeCompare(b.classId, "en", { numeric: true }) || a.period - b.period);
}

/** Дни, когда у класса больше нормы контрольных (отменённые не считаются). */
export function overloadedDays(rows: ExamRow[], limit = EXAM_DAY_LIMIT): { classId: string; date: string; count: number }[] {
  const m = new Map<string, number>();
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const k = `${r.classId}|${r.date}`;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()]
    .filter(([, n]) => n > limit)
    .map(([k, count]) => {
      const [classId, date] = k.split("|");
      return { classId, date, count };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Сколько контрольных уже стоит у класса в этот день (для предупреждения при добавлении). */
export function examsOnDay(rows: ExamRow[], classId: string, date: string): number {
  return rows.filter((r) => r.classId === classId && r.date === date && r.status !== "cancelled").length;
}
