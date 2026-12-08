import { inQuarter, isHoliday, weekdayOf } from "@/lib/data/helpers";
import type { Bell, ClassSummary, Lesson, LessonChange, SchoolData, StaffMember, Subject } from "@/lib/data/types";
import { rng, shuffle } from "./rng";

// Расписание всей школы. В данных есть только расписание класса демо-ученика; остальные классы
// достраиваются здесь детерминированно: учебный план по параллелям → учитель предмета в классе
// (staff.classIds, с учётом нагрузки) → дни → уроки без «окон» и без накладок учителей и кабинетов.
// Если учителя поставить некуда, урок остаётся без учителя («нужен учитель») — как в жизни.

/** Урок шаблона недели с классом. teacherId = "" — учителя нет. */
export interface SchoolLesson extends Lesson {
  classId: string;
}

export type RoomKind = "class" | "lab" | "it" | "sport" | "art";

export interface Room {
  id: string;
  kind: RoomKind;
  /** Класс, для которого кабинет — домашний. */
  homeOf?: string;
}

export interface SchoolTimetable {
  lessons: SchoolLesson[];
  rooms: Room[];
  /** Домашний кабинет класса. */
  homeRoom: Record<string, string>;
  /** Учитель предмета в классе: `${classId}:${subjectId}` → id ("" — вакансия). */
  teacherOf: Record<string, string>;
}

export interface TimetableSchool {
  slug: string;
  weekDays: number;
  kind: "school" | "lyceum" | "primary" | "private";
}

export const slotKey = (classId: string, weekday: number, period: number) => `${classId}:${weekday}:${period}`;
export const keyOf = (l: { classId: string; weekday: number; period: number }) => slotKey(l.classId, l.weekday, l.period);

const CORE_PRIMARY = new Set(["p_math", "p_reading", "p_native", "p_nature"]);

/** Особые кабинеты по иконке предмета (первый — тот, что у класса демо-ученика). */
const SPECIAL_ROOMS: Partial<Record<Subject["icon"], { kind: RoomKind; ids: string[] }>> = {
  ball: { kind: "sport", ids: ["Sport", "Sport-2"] },
  flask: { kind: "lab", ids: ["Lab-1", "Lab-3"] },
  atom: { kind: "lab", ids: ["Lab-2", "Lab-4"] },
  code: { kind: "it", ids: ["IT-1", "IT-2", "IT-3"] },
  cpu: { kind: "it", ids: ["IT-1", "IT-2", "IT-3"] },
  palette: { kind: "art", ids: ["Art"] },
  music: { kind: "art", ids: ["Music"] },
};

export function roomKindOf(room: string): RoomKind {
  if (/^Sport/.test(room)) return "sport";
  if (/^Lab/.test(room)) return "lab";
  if (/^IT/.test(room)) return "it";
  if (room === "Art" || room === "Music") return "art";
  return "class";
}

/** Часы предмета в неделю по плану для параллели. База — расписание класса демо-ученика. */
export function subjectHours(data: SchoolData, subjectId: string, grade: number): number {
  const base = data.timetable.filter((l) => l.subjectId === subjectId).length;
  if (grade === data.classGroup.grade) return base;
  if (subjectId === "physics" && grade < 6) return 0;
  if (subjectId === "chemistry" && grade < 7) return 0;
  if (subjectId === "geometry" && grade < 7) return 0;
  if (subjectId === "algebra" && grade < 10) return Math.max(3, base - 1);
  if (subjectId === "english" && grade < 10) return Math.max(2, base - 1);
  if (subjectId === "p_english" && grade === 1) return Math.max(1, base - 1);
  return base;
}

/** Учебный план параллели: предметы и часы. */
export function curriculum(data: SchoolData, grade: number): { subjectId: string; hours: number }[] {
  return data.subjects.map((s) => ({ subjectId: s.id, hours: subjectHours(data, s.id, grade) })).filter((x) => x.hours > 0);
}

function homeRoomsFor(data: SchoolData, classes: ClassSummary[], used: Set<string>): Record<string, string> {
  // Домашние кабинеты: по 8 классов на этаж, младшие — ниже.
  const out: Record<string, string> = {};
  const others = classes.filter((c) => c.id !== data.classGroup.id);
  const perFloor = 8;
  let n = 0;
  for (const c of others) {
    let room = "";
    for (;;) {
      const floor = 1 + Math.floor(n / perFloor);
      room = `${floor}${String((n % perFloor) + 1).padStart(2, "0")}`;
      n++;
      if (!used.has(room)) break;
    }
    out[c.id] = room;
  }
  return out;
}

/** Максимальное паросочетание «урок → номер урока» (алгоритм Куна). */
function matchPeriods<T>(items: T[], periods: number[], free: (item: T, period: number) => boolean): (number | null)[] {
  const owner = new Map<number, number>();
  const res: (number | null)[] = items.map(() => null);
  const tryAssign = (i: number, seen: Set<number>): boolean => {
    for (const p of periods) {
      if (seen.has(p) || !free(items[i], p)) continue;
      seen.add(p);
      const o = owner.get(p);
      if (o === undefined || tryAssign(o, seen)) {
        owner.set(p, i);
        res[i] = p;
        return true;
      }
    }
    return false;
  };
  items.forEach((_, i) => tryAssign(i, new Set()));
  return res;
}

const cache = new Map<string, SchoolTimetable>();

/** Расписание всей школы (шаблон недели). Детерминированно для школы и даты данных. */
export function buildSchoolTimetable(data: SchoolData, school: TimetableSchool): SchoolTimetable {
  const ck = `${school.slug}:${data.today}`;
  const hit = cache.get(ck);
  if (hit) return hit;

  const bells = data.bells;
  const periods = bells.map((b) => b.period);
  const bellOf = new Map(bells.map((b) => [b.period, b]));
  const slots = school.weekDays * bells.length;
  const cap = Math.floor(slots * 0.8);
  const hardCap = slots - 4;
  const subjectOf = new Map(data.subjects.map((s) => [s.id, s]));
  const teachers = data.staff.filter((s) => s.roles.includes("teacher")).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

  const teacherBusy = new Map<string, Set<number>>();
  const roomBusy = new Map<string, Set<number>>();
  const isBusy = (m: Map<string, Set<number>>, k: string, s: number) => !!k && (m.get(k)?.has(s) ?? false);
  const take = (m: Map<string, Set<number>>, k: string, s: number) => {
    if (!k) return;
    let x = m.get(k);
    if (!x) m.set(k, (x = new Set()));
    x.add(s);
  };
  const slot = (wd: number, p: number) => wd * 100 + p;
  const load = new Map<string, number>();
  const addLoad = (id: string, h: number) => id && load.set(id, (load.get(id) ?? 0) + h);

  const lessons: SchoolLesson[] = [];
  const teacherOf: Record<string, string> = {};
  /** Учителя предмета — от менее загруженных к более загруженным. */
  const candidatesFor = (subjectId: string) =>
    teachers.filter((t) => t.subjectIds.includes(subjectId)).sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0));
  const main = data.classGroup;

  // 1. Класс демо-ученика — как есть.
  const mainRooms = new Set<string>();
  for (const l of data.timetable) {
    lessons.push({ ...l, classId: main.id });
    take(teacherBusy, l.teacherId, slot(l.weekday, l.period));
    take(roomBusy, l.room, slot(l.weekday, l.period));
    addLoad(l.teacherId, 1);
    teacherOf[`${main.id}:${l.subjectId}`] = l.teacherId;
    if (roomKindOf(l.room) === "class") mainRooms.add(l.room);
  }
  const homeRoom = homeRoomsFor(data, data.classes, mainRooms);
  // Домашний кабинет класса демо-ученика — самый частый обычный кабинет в его расписании.
  const freq = new Map<string, number>();
  for (const l of data.timetable) if (roomKindOf(l.room) === "class") freq.set(l.room, (freq.get(l.room) ?? 0) + 1);
  homeRoom[main.id] = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "101";

  // 2. Остальные классы.
  for (const c of data.classes) {
    if (c.id === main.id) continue;
    const plan = curriculum(data, c.grade);
    // Учитель каждого предмета в классе.
    for (const { subjectId, hours } of plan) {
      let tid = "";
      if (school.kind === "primary" && CORE_PRIMARY.has(subjectId)) {
        tid = c.homeroomTeacherId;
      } else {
        const cands = candidatesFor(subjectId);
        const pref = cands.find((t) => t.classIds.includes(c.id));
        const fits = (t: StaffMember, limit: number) => (load.get(t.id) ?? 0) + hours <= limit;
        const pick =
          (pref && fits(pref, cap) ? pref : undefined) ?? cands.find((t) => fits(t, cap)) ?? cands.find((t) => fits(t, hardCap));
        // В начальной школе рисование, музыку и физкультуру может вести классный руководитель.
        tid = pick?.id ?? (school.kind === "primary" ? c.homeroomTeacherId : "");
      }
      teacherOf[`${c.id}:${subjectId}`] = tid;
      addLoad(tid, hours);
    }

    // Часы — по дням: в самый свободный день, где этого предмета меньше двух уроков.
    const r = rng(`${school.slug}:tt:${c.id}`);
    const pool: string[] = [];
    for (const { subjectId, hours } of plan) for (let i = 0; i < hours; i++) pool.push(subjectId);
    const days: string[][] = Array.from({ length: school.weekDays }, () => []);
    for (const id of shuffle(r, pool)) {
      const order = days
        .map((d, i) => ({ i, len: d.length, same: d.filter((x) => x === id).length }))
        .filter((d) => d.len < bells.length && d.same < 2)
        .sort((a, b) => a.same - b.same || a.len - b.len || r() - 0.5);
      if (order.length) days[order[0].i].push(id);
    }

    days.forEach((ids, wd) => {
      const items = ids.map((subjectId) => ({ subjectId, teacherId: teacherOf[`${c.id}:${subjectId}`] ?? "" }));
      const free = (it: { teacherId: string }, p: number) => !isBusy(teacherBusy, it.teacherId, slot(wd, p));
      // Сначала без «окон» (уроки 1…n), потом — любые свободные номера.
      let res = matchPeriods(items, periods.slice(0, items.length), free);
      if (res.some((x) => x === null)) res = matchPeriods(items, periods, free);
      const usedP = new Set(res.filter((x): x is number => x !== null));
      items.forEach((it, i) => {
        let p = res[i];
        let teacherId = it.teacherId;
        if (p === null) {
          // Учитель занят во все свободные номера класса: ищем другого учителя предмета (урок в группе),
          // иначе урок остаётся без учителя.
          const freeP = periods.filter((x) => !usedP.has(x));
          let found: { p: number; t: string } | null = null;
          for (const t of candidatesFor(it.subjectId)) {
            if (t.id === it.teacherId || (load.get(t.id) ?? 0) + 1 > hardCap) continue;
            const fp = freeP.find((x) => !isBusy(teacherBusy, t.id, slot(wd, x)));
            if (fp !== undefined) {
              found = { p: fp, t: t.id };
              break;
            }
          }
          if (!found && school.kind === "primary" && !isBusy(teacherBusy, c.homeroomTeacherId, slot(wd, freeP[0] ?? 0))) found = freeP.length ? { p: freeP[0], t: c.homeroomTeacherId } : null;
          p = found?.p ?? freeP[0] ?? periods[periods.length - 1];
          if (found) {
            addLoad(it.teacherId, -1);
            addLoad(found.t, 1);
          }
          teacherId = found?.t ?? "";
          if (!found) addLoad(it.teacherId, -1);
        }
        usedP.add(p);
        const s = slot(wd, p);
        take(teacherBusy, teacherId, s);
        const subj = subjectOf.get(it.subjectId)!;
        const sp = SPECIAL_ROOMS[subj.icon];
        let room = homeRoom[c.id];
        if (sp) {
          const freeRoom = sp.ids.find((x) => !isBusy(roomBusy, x, s));
          if (freeRoom) room = freeRoom;
        }
        take(roomBusy, room, s);
        const b = bellOf.get(p)!;
        lessons.push({ classId: c.id, weekday: wd, period: p, start: b.start, end: b.end, subjectId: it.subjectId, teacherId, room });
      });
    });
  }

  lessons.sort((a, b) => a.classId.localeCompare(b.classId, "en", { numeric: true }) || a.weekday - b.weekday || a.period - b.period);

  const roomIds = new Set<string>();
  for (const l of lessons) roomIds.add(l.room);
  for (const v of Object.values(homeRoom)) roomIds.add(v);
  const homeOf = new Map(Object.entries(homeRoom).map(([cid, room]) => [room, cid]));
  const rooms: Room[] = [...roomIds]
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((id) => ({ id, kind: roomKindOf(id), homeOf: homeOf.get(id) }));

  const out = { lessons, rooms, homeRoom, teacherOf };
  if (cache.size > 30) cache.clear();
  cache.set(ck, out);
  return out;
}

// ——— Правки шаблона недели (демо) и проверка накладок ———

export interface TimetableEntry {
  subjectId: string;
  teacherId: string;
  room: string;
}

/** Правки: ключ слота → новый урок; null — урок убран. */
export type TimetableEdits = Record<string, TimetableEntry | null>;

export function applyTimetableEdits(lessons: SchoolLesson[], edits: TimetableEdits, bells: Bell[]): SchoolLesson[] {
  if (!Object.keys(edits).length) return lessons;
  const bellOf = new Map(bells.map((b) => [b.period, b]));
  const seen = new Set<string>();
  const out: SchoolLesson[] = [];
  for (const l of lessons) {
    const k = keyOf(l);
    seen.add(k);
    if (!(k in edits)) {
      out.push(l);
      continue;
    }
    const e = edits[k];
    if (e) out.push({ ...l, ...e });
  }
  for (const [k, e] of Object.entries(edits)) {
    if (!e || seen.has(k)) continue;
    const [classId, wd, p] = k.split(":");
    const b = bellOf.get(Number(p));
    if (!b) continue;
    out.push({ classId, weekday: Number(wd), period: Number(p), start: b.start, end: b.end, ...e });
  }
  return out;
}

export interface Conflict {
  kind: "teacher" | "room" | "class";
  with: SchoolLesson;
}

/**
 * Накладки для урока в слоте: учитель уже ведёт другой урок, кабинет занят другим классом,
 * у класса в этом слоте уже есть другой урок. selfKey — сам редактируемый урок (не считается).
 */
export function findConflicts(
  lessons: SchoolLesson[],
  e: { classId: string; weekday: number; period: number; teacherId: string; room: string },
  selfKey: string | null = slotKey(e.classId, e.weekday, e.period),
): Conflict[] {
  const out: Conflict[] = [];
  for (const l of lessons) {
    if (l.weekday !== e.weekday || l.period !== e.period) continue;
    if (selfKey && keyOf(l) === selfKey) continue;
    if (l.classId === e.classId) {
      out.push({ kind: "class", with: l });
      continue;
    }
    if (e.teacherId && l.teacherId === e.teacherId) out.push({ kind: "teacher", with: l });
    if (e.room && l.room === e.room && roomKindOf(e.room) !== "sport") out.push({ kind: "room", with: l });
  }
  return out;
}

/** Все накладки в шаблоне недели (для проверки целиком). */
export function allConflicts(lessons: SchoolLesson[]): { teacher: number; room: number } {
  const t = new Map<string, number>();
  const r = new Map<string, number>();
  for (const l of lessons) {
    if (l.teacherId) t.set(`${l.teacherId}:${l.weekday}:${l.period}`, (t.get(`${l.teacherId}:${l.weekday}:${l.period}`) ?? 0) + 1);
    if (roomKindOf(l.room) !== "sport") r.set(`${l.room}:${l.weekday}:${l.period}`, (r.get(`${l.room}:${l.weekday}:${l.period}`) ?? 0) + 1);
  }
  const over = (m: Map<string, number>) => [...m.values()].filter((v) => v > 1).length;
  return { teacher: over(t), room: over(r) };
}

/** Свободные учителя предмета в слоте (сначала ведущие этот предмет, потом остальные). */
export function freeTeachers(lessons: SchoolLesson[], staff: StaffMember[], weekday: number, period: number, subjectId?: string): StaffMember[] {
  const busy = new Set(lessons.filter((l) => l.weekday === weekday && l.period === period).map((l) => l.teacherId));
  return staff
    .filter((s) => s.roles.includes("teacher") && !busy.has(s.id))
    .sort((a, b) => Number(!!subjectId && b.subjectIds.includes(subjectId)) - Number(!!subjectId && a.subjectIds.includes(subjectId)) || a.name.localeCompare(b.name));
}

/** Свободные кабинеты в слоте. */
export function freeRooms(lessons: SchoolLesson[], rooms: Room[], weekday: number, period: number): Room[] {
  const busy = new Set(lessons.filter((l) => l.weekday === weekday && l.period === period).map((l) => l.room));
  return rooms.filter((r) => r.kind === "sport" || !busy.has(r.id));
}

/** Часы в неделю у каждого учителя. */
export function teacherHours(lessons: SchoolLesson[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of lessons) if (l.teacherId) m.set(l.teacherId, (m.get(l.teacherId) ?? 0) + 1);
  return m;
}

// ——— Уроки на конкретную дату: шаблон + замены и отмены ———

export interface DayLesson extends SchoolLesson {
  date: string;
  /** Изменение на эту дату (замена, кабинет, отмена, доп. урок). */
  change?: LessonChange;
  cancelled: boolean;
  extra: boolean;
  /** Учитель по расписанию — если заменён. */
  plannedTeacherId?: string;
  plannedRoom?: string;
  /** Нужен учитель: вакансия или учитель деактивирован (и замены нет). */
  needsTeacher: boolean;
}

/** Учебный ли день (без учёта доп. уроков). */
export function isSchoolDay(date: string, weekDays: number): boolean {
  return weekdayOf(date) < weekDays && inQuarter(date) && !isHoliday(date);
}

export function lessonsOnDate(
  lessons: SchoolLesson[],
  date: string,
  opts: { weekDays: number; bells: Bell[]; changes?: LessonChange[]; inactive?: Set<string> },
): DayLesson[] {
  const changes = (opts.changes ?? []).filter((c) => c.date === date);
  const inactive = opts.inactive ?? new Set<string>();
  const out: DayLesson[] = [];
  const wd = weekdayOf(date);
  if (isSchoolDay(date, opts.weekDays)) {
    for (const l of lessons) {
      if (l.weekday !== wd) continue;
      const mine = changes.filter((c) => c.classId === l.classId && c.period === l.period && c.kind !== "extra");
      const d: DayLesson = { ...l, date, cancelled: false, extra: false, needsTeacher: false };
      for (const c of mine) {
        d.change = c;
        if (c.kind === "cancel") d.cancelled = true;
        if (c.kind === "substitute" && c.teacherId) {
          d.plannedTeacherId = l.teacherId;
          d.teacherId = c.teacherId;
          if (c.subjectId) d.subjectId = c.subjectId;
        }
        if ((c.kind === "room" || c.kind === "substitute") && c.room) {
          d.plannedRoom = l.room;
          d.room = c.room;
        }
      }
      d.needsTeacher = !d.cancelled && (!d.teacherId || inactive.has(d.teacherId));
      out.push(d);
    }
  }
  const bellOf = new Map(opts.bells.map((b) => [b.period, b]));
  for (const c of changes) {
    if (c.kind !== "extra" || !c.subjectId) continue;
    const b = bellOf.get(c.period);
    out.push({
      classId: c.classId,
      weekday: wd,
      period: c.period,
      start: b?.start ?? "",
      end: b?.end ?? "",
      subjectId: c.subjectId,
      teacherId: c.teacherId ?? "",
      room: c.room ?? "",
      date,
      change: c,
      cancelled: false,
      extra: true,
      needsTeacher: !c.teacherId || inactive.has(c.teacherId),
    });
  }
  return out.sort((a, b) => a.classId.localeCompare(b.classId, "en", { numeric: true }) || a.period - b.period);
}
