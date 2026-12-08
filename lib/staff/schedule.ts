import { addDays, inQuarter, isHoliday, weekdayOf } from "@/lib/data/helpers";
import type { ClassSummary, ISODate, LessonChange, SchoolData, Student } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { rand } from "./rand";

// Расписание учителя. В демо подробное расписание есть только у класса демо-ученика (data.timetable);
// уроки учителя в других его классах (data.staff[].classIds) достраиваются здесь детерминированно:
// те же звонки, свои предметы, нагрузка — в пределах разумной недели (~24 часа).

/** Урок недельного расписания учителя. */
export interface WeekSlot {
  /** 0 — понедельник … 5 — суббота. */
  weekday: number;
  period: number;
  start: string;
  end: string;
  subjectId: string;
  classId: string;
  room: string;
}

export type LessonState = "normal" | "cancelled" | "replaced" | "sub" | "extra";

/** Урок учителя в конкретный день. */
export interface TeacherLesson extends WeekSlot {
  date: ISODate;
  /** «YYYY-MM-DD:урок:класс» — ключ урока (тема, материалы, отметка посещаемости). */
  key: string;
  /**
   * normal — по расписанию; cancelled — отменён; replaced — ведёт другой учитель (замена);
   * sub — я заменяю коллегу; extra — дополнительный урок.
   */
  state: LessonState;
  /** Кто ведёт вместо меня (replaced) или кого я заменяю (sub). */
  otherTeacherId?: string;
  roomChanged?: boolean;
  note?: string;
}

export interface TaughtClass {
  id: string;
  name: L;
  grade: number;
  students: Student[];
  /** Мои предметы в этом классе. */
  subjectIds: string[];
  /** Я — классный руководитель. */
  homeroom: boolean;
}

/** Демо-учитель кабинета: классный руководитель класса демо-ученика. */
export function meId(data: SchoolData): string {
  return data.classGroup.homeroomTeacherId;
}

export function lessonKeyOf(date: ISODate, period: number, classId: string): string {
  return `${date}:${period}:${classId}`;
}

export function parseLessonKey(key: string): { date: ISODate; period: number; classId: string } | null {
  const m = /^(\d{4}-\d{2}-\d{2}):(\d+):(.+)$/.exec(key);
  return m ? { date: m[1], period: Number(m[2]), classId: m[3] } : null;
}

/** Сколько учебных дней в неделе у школы (5 или 6). */
export function weekDaysOf(data: SchoolData): number {
  return Math.max(5, ...data.timetable.map((l) => l.weekday + 1));
}

/** Учебный ли день (в четверти, не праздник, не выходной). */
export function isStudyDay(data: SchoolData, date: ISODate): boolean {
  return !isHoliday(date) && inQuarter(date) && weekdayOf(date) < weekDaysOf(data);
}

const weekCache = new WeakMap<SchoolData, Map<string, WeekSlot[]>>();

/** Недельное расписание учителя: свой класс из data.timetable + достроенные уроки в других классах. */
export function teacherWeek(data: SchoolData, teacherId = meId(data)): WeekSlot[] {
  let byT = weekCache.get(data);
  if (!byT) {
    byT = new Map();
    weekCache.set(data, byT);
  }
  const hit = byT.get(teacherId);
  if (hit) return hit;
  const out = buildWeek(data, teacherId);
  byT.set(teacherId, out);
  return out;
}

function buildWeek(data: SchoolData, teacherId: string): WeekSlot[] {
  const main = data.classGroup.id;
  const own: WeekSlot[] = data.timetable
    .filter((l) => l.teacherId === teacherId)
    .map((l) => ({ weekday: l.weekday, period: l.period, start: l.start, end: l.end, subjectId: l.subjectId, classId: main, room: l.room }));
  const member = data.staff.find((s) => s.id === teacherId);
  const subjectIds = member?.subjectIds.length ? member.subjectIds : (data.teachers.find((t) => t.id === teacherId)?.subjectIds ?? []);
  if (!subjectIds.length) return own;

  const weekDays = weekDaysOf(data);
  const periods = data.bells.length;
  // Нагрузка: ~70% сетки, но не больше 26 часов в неделю.
  const capacity = Math.min(26, Math.round(weekDays * periods * 0.7));
  const hours = (sid: string) => data.timetable.filter((l) => l.subjectId === sid).length || 2;
  const busy = new Set(own.map((l) => `${l.weekday}:${l.period}`));
  const perDay = Array.from({ length: weekDays }, (_, d) => own.filter((l) => l.weekday === d).length);
  // Свой кабинет — где чаще всего проходят мои уроки.
  const roomCount = new Map<string, number>();
  for (const l of own) roomCount.set(l.room, (roomCount.get(l.room) ?? 0) + 1);
  const myRoom = [...roomCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "101";

  const grade = data.classGroup.grade;
  const candidates = data.classes
    .filter((c) => c.id !== main && (member?.classIds ?? []).includes(c.id))
    .sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || b.grade - a.grade || a.id.localeCompare(b.id));
  const order = [...subjectIds].sort((a, b) => hours(a) - hours(b) || a.localeCompare(b));

  const slots: WeekSlot[] = [...own];
  let load = own.length;
  for (const c of candidates) {
    const picked = order.filter((sid) => {
      if (load + hours(sid) > capacity) return false;
      load += hours(sid);
      return true;
    });
    if (!picked.length) break;
    const r = rand(`week:${teacherId}:${c.id}`);
    for (const sid of picked) {
      const days = new Set<number>();
      for (let i = 0; i < hours(sid); i++) {
        const free: { d: number; p: number; score: number }[] = [];
        for (let d = 0; d < weekDays; d++)
          for (let p = 1; p <= periods; p++) {
            if (busy.has(`${d}:${p}`)) continue;
            // Разносим часы предмета по разным дням, выравниваем нагрузку, реже ставим последний урок.
            free.push({ d, p, score: (days.has(d) ? 10 : 0) + perDay[d] * 0.6 + (p === periods ? 1.5 : 0) + r() * 2 });
          }
        free.sort((a, b) => a.score - b.score);
        const best = free[0];
        if (!best) break;
        const bell = data.bells.find((b) => b.period === best.p)!;
        busy.add(`${best.d}:${best.p}`);
        perDay[best.d]++;
        days.add(best.d);
        slots.push({ weekday: best.d, period: best.p, start: bell.start, end: bell.end, subjectId: sid, classId: c.id, room: myRoom });
      }
    }
  }
  return slots.sort((a, b) => a.weekday - b.weekday || a.period - b.period);
}

/** Классы, где я веду уроки, и мой класс (классное руководство) — первым. */
export function taughtClasses(data: SchoolData, teacherId = meId(data)): TaughtClass[] {
  const week = teacherWeek(data, teacherId);
  const ids = [...new Set(week.map((s) => s.classId))];
  const homeroom = data.classes.find((c) => c.homeroomTeacherId === teacherId)?.id;
  if (homeroom && !ids.includes(homeroom)) ids.push(homeroom);
  const byId = (id: string): ClassSummary | undefined => data.classes.find((c) => c.id === id);
  return ids
    .map((id) => {
      const c = id === data.classGroup.id ? { ...data.classGroup } : byId(id);
      if (!c) return null;
      return {
        id,
        name: c.name,
        grade: c.grade,
        students: c.students,
        subjectIds: [...new Set(week.filter((s) => s.classId === id).map((s) => s.subjectId))],
        homeroom: id === homeroom,
      };
    })
    .filter((x): x is TaughtClass => !!x)
    .sort((a, b) => Number(b.homeroom) - Number(a.homeroom) || b.grade - a.grade || a.id.localeCompare(b.id));
}

/** Уроки учителя в день — по расписанию, без замен (их накладывает applyChanges). */
export function teacherLessonsOn(data: SchoolData, date: ISODate, teacherId = meId(data)): TeacherLesson[] {
  if (!isStudyDay(data, date)) return [];
  const wd = weekdayOf(date);
  return teacherWeek(data, teacherId)
    .filter((s) => s.weekday === wd)
    .map((s) => ({ ...s, date, key: lessonKeyOf(date, s.period, s.classId), state: "normal" as const }));
}

/** Уроки учителя с from по to включительно. */
export function teacherLessonsBetween(data: SchoolData, from: ISODate, to: ISODate, teacherId = meId(data)): TeacherLesson[] {
  const out: TeacherLesson[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(...teacherLessonsOn(data, d, teacherId));
  return out;
}

/** Ближайший учебный день учителя после date (или сам date при includeSelf); null — нет в 60 днях. */
export function nextTeachingDay(data: SchoolData, date: ISODate, includeSelf = false, teacherId = meId(data)): ISODate | null {
  for (let i = includeSelf ? 0 : 1; i < 60; i++) {
    const d = addDays(date, i);
    if (teacherLessonsOn(data, d, teacherId).length) return d;
  }
  return null;
}

/** Следующий урок того же предмета в том же классе после урока (для срока домашнего задания). */
export function nextLessonOf(data: SchoolData, l: { date: ISODate; period: number; classId: string; subjectId: string }, teacherId = meId(data)): TeacherLesson | null {
  for (let i = 0; i < 45; i++) {
    const d = addDays(l.date, i);
    const hit = teacherLessonsOn(data, d, teacherId).find((x) => x.classId === l.classId && x.subjectId === l.subjectId && (i > 0 || x.period > l.period));
    if (hit) return hit;
  }
  return null;
}

/** Предыдущий урок того же предмета в классе. */
export function prevLessonOf(data: SchoolData, l: { date: ISODate; period: number; classId: string; subjectId: string }, teacherId = meId(data)): TeacherLesson | null {
  for (let i = 0; i < 45; i++) {
    const d = addDays(l.date, -i);
    const hit = teacherLessonsOn(data, d, teacherId)
      .filter((x) => x.classId === l.classId && x.subjectId === l.subjectId && (i > 0 || x.period < l.period))
      .at(-1);
    if (hit) return hit;
  }
  return null;
}

// ——— Замены и отмены (DEMO_KEYS.lessonChanges) ———

/**
 * Накладывает замены и отмены на уроки учителя в этот день.
 * cancel — урок отменён; substitute с другим учителем — урок ведёт коллега; substitute со мной — я заменяю
 * (урок добавляется); room — другой кабинет; extra со мной — дополнительный урок.
 */
export function applyChanges(
  lessons: TeacherLesson[],
  changes: LessonChange[],
  ctx: { date: ISODate; teacherId: string; bells: { period: number; start: string; end: string }[] },
): TeacherLesson[] {
  const out = lessons.map((l) => ({ ...l }));
  for (const ch of changes) {
    if (ch.date !== ctx.date) continue;
    const l = out.find((x) => x.period === ch.period && x.classId === ch.classId);
    if (l) {
      if (ch.kind === "cancel") l.state = "cancelled";
      else if (ch.kind === "substitute" && ch.teacherId && ch.teacherId !== ctx.teacherId) {
        l.state = "replaced";
        l.otherTeacherId = ch.teacherId;
      }
      if (ch.room && ch.room !== l.room && ch.kind !== "cancel") {
        l.room = ch.room;
        l.roomChanged = true;
      }
      if (ch.note) l.note = ch.note;
      continue;
    }
    if ((ch.kind === "substitute" || ch.kind === "extra") && ch.teacherId === ctx.teacherId && ch.subjectId) {
      const bell = ctx.bells.find((b) => b.period === ch.period);
      if (!bell) continue;
      out.push({
        weekday: weekdayOf(ctx.date),
        period: ch.period,
        start: bell.start,
        end: bell.end,
        subjectId: ch.subjectId,
        classId: ch.classId,
        room: ch.room ?? "—",
        date: ctx.date,
        key: lessonKeyOf(ctx.date, ch.period, ch.classId),
        state: ch.kind === "substitute" ? "sub" : "extra",
        note: ch.note,
      });
    }
  }
  return out.sort((a, b) => a.period - b.period);
}

/** Урок «идёт» для учителя (не отменён и не отдан коллеге). */
export function isActive(l: TeacherLesson): boolean {
  return l.state !== "cancelled" && l.state !== "replaced";
}

/**
 * Демо-замены для кабинета учителя: в ближайшие учебные дни — перенос кабинета и отмена урока
 * в другом классе учителя (класс демо-ученика не трогаем). Это seed для DEMO_KEYS.lessonChanges.
 */
export function demoLessonChanges(data: SchoolData, teacherId = meId(data)): LessonChange[] {
  const out: LessonChange[] = [];
  let day = data.today;
  for (let i = 0; i < 3; i++) {
    const next = nextTeachingDay(data, day, false, teacherId);
    if (!next) break;
    day = next;
    const other = teacherLessonsOn(data, day, teacherId).filter((l) => l.classId !== data.classGroup.id);
    if (!other.length) continue;
    if (!out.length) {
      const l = other[0];
      out.push({ id: `lc-demo-room-${l.key}`, date: day, period: l.period, classId: l.classId, kind: "room", room: l.room === "301" ? "302" : "301" });
    } else {
      const l = other[other.length - 1];
      out.push({ id: `lc-demo-cancel-${l.key}`, date: day, period: l.period, classId: l.classId, kind: "cancel" });
      break;
    }
  }
  return out;
}

/**
 * Исходные замены для кабинета учителя (seed DEMO_KEYS.lessonChanges): замены класса демо-ученика
 * из данных школы (data.lessonChanges; предмет подставляется по расписанию) + демо-замены в других
 * классах учителя. Тот же набор берёт администрация (lib/admin/changes.ts).
 */
export function teacherChangesSeed(data: SchoolData, teacherId = meId(data)): LessonChange[] {
  const seen = new Set<string>();
  const out: LessonChange[] = [];
  for (const c of [...(data.lessonChanges ?? []), ...demoLessonChanges(data, teacherId)]) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const subjectId = c.subjectId ?? (c.classId === data.classGroup.id ? data.timetable.find((l) => l.weekday === weekdayOf(c.date) && l.period === c.period)?.subjectId : undefined);
    out.push(subjectId ? { ...c, subjectId } : c);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);
}
