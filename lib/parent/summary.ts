import { addDays, average, dayOffReason, lessonsOn, marksOf, type AttendanceRecord, type Excuse, type Homework, type Lesson, type Mark, type Message, type SchoolData, type Submission, type WorkOff } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { excuseFor } from "@/lib/student/excuses";

// Сводка для кабинета родителя: что у ребёнка сегодня и в ближайший учебный день, новые оценки,
// пропуски, домашка, отработки, справки, ближайшие контрольные и события, письма классного руководителя.
// Чистые функции над данными школы — одинаково работают на сервере и в тестах.

export const WEEKEND: L = { ru: "Выходной", uz: "Dam olish kuni" };

export interface DayPlan {
  date: string;
  lessons: Lesson[];
  /** Причина, если уроков нет: праздник, каникулы, выходной. */
  off: L | null;
}

export type UpcomingKind = "control" | "event" | "meeting";

export interface Upcoming {
  id: string;
  kind: UpcomingKind;
  date: string;
  time?: string;
  title: L;
  subjectId?: string;
  place?: L;
  going?: boolean;
}

export interface ParentSummary {
  today: DayPlan;
  /** Ближайший учебный день после сегодняшнего. */
  next: DayPlan;
  /** Завтра выходной (праздник, каникулы) — тогда next позже завтрашнего дня. */
  tomorrowOff: L | null;
  /** Оценки за последние 7 дней, новые сверху. */
  newMarks: Mark[];
  weekAvg: number | null;
  quarterAvg: number | null;
  /** Двойки за 14 дней — повод поговорить. */
  lowMarks: Mark[];
  /** Пропуски и опоздания за 14 дней, новые сверху. */
  absences: AttendanceRecord[];
  /** Пропуски без уважительной причины в текущей четверти. */
  unexcusedQuarter: number;
  /** Домашка к ближайшему учебному дню. */
  homeworkNext: (Homework & { state: HomeworkState })[];
  /** Открытые отработки, по сроку. */
  workOffs: WorkOff[];
  overdueWorkOffs: number;
  /** Справки ребёнка: на рассмотрении — сверху, остальные за 30 дней. */
  excuses: Excuse[];
  pendingExcuses: number;
  /** Контрольные и мероприятия на 14 дней вперёд. */
  upcoming: Upcoming[];
  /** Письма классного руководителя родителю (или всем), новые сверху. */
  curatorMessages: Message[];
}

export type HomeworkState = "graded" | "returned" | "submitted" | "done" | "overdue" | "todo";

/** Статус домашки для родителя: по сданной работе, отметке ученика и сроку. */
export function homeworkState(h: Homework, today: string, sub?: Submission, doneMark?: boolean): HomeworkState {
  if (sub) return sub.status === "graded" ? "graded" : sub.status === "returned" ? "returned" : "submitted";
  if (doneMark ?? h.done) return "done";
  return h.due < today ? "overdue" : "todo";
}

export function dayPlan(data: SchoolData, date: string): DayPlan {
  const lessons = lessonsOn(data, date);
  return { date, lessons, off: lessons.length ? null : (dayOffReason(date) ?? WEEKEND) };
}

/** Ближайший учебный день после date (до 60 дней вперёд). */
function nextDay(data: SchoolData, date: string): string {
  for (let i = 1; i <= 60; i++) {
    const d = addDays(date, i);
    if (lessonsOn(data, d).length) return d;
  }
  return addDays(date, 1);
}

const isMeeting = (title: L) => /родител|ota-ona/i.test(`${title.ru} ${title.uz}`);

export function parentSummary(data: SchoolData, opts: { excuses?: Excuse[]; workOffs?: WorkOff[]; submissions?: Submission[]; done?: Record<string, boolean>; messages?: Message[] } = {}): ParentSummary {
  const today = data.today;
  const childId = data.me.id;
  const tomorrow = addDays(today, 1);
  const nextDate = nextDay(data, today);
  const tomorrowPlan = dayPlan(data, tomorrow);

  const marks = marksOf(data, childId);
  const weekFrom = addDays(today, -6);
  const newMarks = marks.filter((m) => m.date >= weekFrom && m.date <= today).sort((a, b) => b.date.localeCompare(a.date) || a.subjectId.localeCompare(b.subjectId));
  const lowMarks = marks.filter((m) => m.value === 2 && m.date >= addDays(today, -13) && m.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  const quarterMarks = marks.filter((m) => m.quarter === data.currentQuarter);

  const q = data.quarters.find((x) => x.n === data.currentQuarter);
  const att = data.attendance.filter((a) => a.studentId === childId && a.status !== "present" && a.date <= today);
  const absences = att.filter((a) => a.date >= addDays(today, -13)).sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);
  const unexcusedQuarter = att.filter((a) => a.status === "absent" && (!q || (a.date >= q.start && a.date <= q.end))).length;

  const subs = (opts.submissions ?? data.submissions).filter((s) => s.studentId === childId);
  const done = opts.done ?? {};
  const homeworkNext = data.homework
    .filter((h) => h.due === nextDate && h.assigned <= today)
    .map((h) => ({ ...h, state: homeworkState(h, today, subs.find((s) => s.homeworkId === h.id), done[h.id]) }))
    .sort((a, b) => a.subjectId.localeCompare(b.subjectId));

  const workOffs = (opts.workOffs ?? data.workOffs).filter((w) => w.studentId === childId && w.status === "open").sort((a, b) => a.due.localeCompare(b.due));
  const excusesAll = (opts.excuses ?? data.excuses).filter((e) => e.studentId === childId && e.status !== "cancelled");
  const excuses = excusesAll
    .filter((e) => e.status === "pending" || e.createdAt >= addDays(today, -30) || e.to >= today)
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt) || b.from.localeCompare(a.from));

  const horizon = addDays(today, 14);
  const upcoming: Upcoming[] = [
    ...data.controls.filter((c) => c.date >= today && c.date <= horizon).map((c): Upcoming => ({ id: `c-${c.subjectId}-${c.date}`, kind: "control", date: c.date, title: c.title, subjectId: c.subjectId })),
    ...data.events
      .filter((e) => e.date >= today && e.date <= horizon)
      .map((e): Upcoming => ({ id: e.id, kind: isMeeting(e.title) || isMeeting(e.audience) ? "meeting" : "event", date: e.date, time: e.time, title: e.title, place: e.place, going: e.going })),
  ].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));

  const hr = data.classGroup.homeroomTeacherId;
  const parentId = data.parent.id;
  const curatorMessages = (opts.messages ?? data.messages)
    .filter((m) => m.from.id === hr && m.to.some((x) => x.id === parentId || x.id === "all"))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

  return {
    today: dayPlan(data, today),
    next: dayPlan(data, nextDate),
    tomorrowOff: tomorrowPlan.off,
    newMarks,
    weekAvg: average(newMarks),
    quarterAvg: average(quarterMarks),
    lowMarks,
    absences,
    unexcusedQuarter,
    homeworkNext,
    workOffs,
    overdueWorkOffs: workOffs.filter((w) => w.due < today).length,
    excuses,
    pendingExcuses: excuses.filter((e) => e.status === "pending").length,
    upcoming,
    curatorMessages,
  };
}

/** Что требует внимания родителя — короткие пункты для плашки сверху. */
export type AttentionKind = "low" | "unexcused" | "workoff" | "homework";
export interface AttentionItem {
  kind: AttentionKind;
  count: number;
}

export function attention(s: ParentSummary, absencesWithoutExcuse: number): AttentionItem[] {
  const out: AttentionItem[] = [];
  if (s.lowMarks.length) out.push({ kind: "low", count: s.lowMarks.length });
  if (absencesWithoutExcuse) out.push({ kind: "unexcused", count: absencesWithoutExcuse });
  if (s.overdueWorkOffs) out.push({ kind: "workoff", count: s.overdueWorkOffs });
  const todo = s.homeworkNext.filter((h) => h.state === "todo" || h.state === "returned").length;
  if (todo) out.push({ kind: "homework", count: todo });
  return out;
}

/** Дни с пропусками без справки (нет принятой и нет на рассмотрении): по ним стоит подать справку. */
export function daysWithoutExcuse(absences: AttendanceRecord[], excuses: Excuse[]): { date: string; periods: number[] }[] {
  const byDay = new Map<string, number[]>();
  for (const a of absences) if (a.status === "absent") byDay.set(a.date, [...(byDay.get(a.date) ?? []), a.period]);
  return [...byDay]
    .filter(([date, periods]) => {
      const e = excuseFor(excuses, date, periods);
      return !e || e.status === "rejected";
    })
    .map(([date, periods]) => ({ date, periods }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
