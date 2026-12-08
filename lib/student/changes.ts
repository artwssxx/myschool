import type { Bell, Lesson, LessonChange } from "@/lib/data/helpers";

// Замены и отмены уроков (их создаёт администрация, хранятся в DEMO_KEYS.lessonChanges) поверх
// расписания класса: отмена, другой учитель, другой кабинет, дополнительный урок.

export interface DayLesson extends Lesson {
  date: string;
  /** Изменение, которое действует на урок. */
  change?: LessonChange;
  cancelled: boolean;
  /** Урок добавлен заменой (его нет в обычном расписании). */
  extra: boolean;
  /** Как было по расписанию (для «было → стало»). */
  original?: Pick<Lesson, "subjectId" | "teacherId" | "room">;
}

/** Изменения конкретного класса на дату (последнее по списку побеждает). */
export function changesOn(changes: LessonChange[], classId: string, date: string): LessonChange[] {
  return changes.filter((c) => c.classId === classId && c.date === date);
}

/** Уроки дня с учётом замен. */
export function applyLessonChanges(date: string, lessons: Lesson[], changes: LessonChange[], classId: string, bells: Bell[]): DayLesson[] {
  const mine = changesOn(changes, classId, date);
  const out: DayLesson[] = lessons.map((l) => ({ ...l, date, cancelled: false, extra: false }));
  for (const c of mine) {
    const i = out.findIndex((l) => l.period === c.period);
    if (i < 0) {
      if (c.kind !== "extra" && c.kind !== "substitute") continue;
      if (!c.subjectId) continue;
      const bell = bells.find((b) => b.period === c.period);
      if (!bell) continue;
      out.push({
        weekday: lessons[0]?.weekday ?? 0,
        period: c.period,
        start: bell.start,
        end: bell.end,
        subjectId: c.subjectId,
        teacherId: c.teacherId ?? "",
        room: c.room ?? "",
        date,
        change: c,
        cancelled: false,
        extra: true,
      });
      continue;
    }
    const l = out[i];
    const original = l.original ?? { subjectId: l.subjectId, teacherId: l.teacherId, room: l.room };
    if (c.kind === "cancel") out[i] = { ...l, change: c, cancelled: true, original };
    else
      out[i] = {
        ...l,
        change: c,
        cancelled: false,
        subjectId: c.subjectId ?? l.subjectId,
        teacherId: c.teacherId ?? l.teacherId,
        room: c.room ?? l.room,
        original,
      };
  }
  return out.sort((a, b) => a.period - b.period);
}
