import { addDays, lessonsOn, type Lesson, type SchoolData } from "@/lib/data/helpers";

// Уроки ученика во времени: следующий урок предмета или учителя, уроки за период.

export interface DatedLesson extends Lesson {
  date: string;
}

/** Уроки класса с from по to включительно (по расписанию, без замен). */
export function lessonsBetween(data: SchoolData, from: string, to: string, filter?: (l: Lesson) => boolean): DatedLesson[] {
  const out: DatedLesson[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) for (const l of lessonsOn(data, d)) if (!filter || filter(l)) out.push({ ...l, date: d });
  return out;
}

/** Ближайший урок (ещё не начавшийся) после «сейчас», в пределах horizon дней. */
export function nextLesson(data: SchoolData, nowHM: string, filter: (l: Lesson) => boolean, horizon = 40): DatedLesson | null {
  for (let i = 0; i <= horizon; i++) {
    const d = addDays(data.today, i);
    const l = lessonsOn(data, d).find((x) => filter(x) && (i > 0 || x.start > nowHM));
    if (l) return { ...l, date: d };
  }
  return null;
}

/** Сколько уроков предмета осталось в четверти (после сегодняшнего «сейчас»). */
export function lessonsLeftInQuarter(data: SchoolData, subjectId: string, nowHM: string): number {
  const q = data.quarters.find((x) => x.n === data.currentQuarter);
  if (!q || data.today > q.end) return 0;
  const from = data.today < q.start ? q.start : data.today;
  return lessonsBetween(data, from, q.end, (l) => l.subjectId === subjectId).filter((l) => l.date > data.today || l.start > nowHM).length;
}

/** Часов предмета в неделю по расписанию. */
export function hoursPerWeek(data: SchoolData, subjectId: string): number {
  return data.timetable.filter((l) => l.subjectId === subjectId).length;
}
