import { addDays } from "@/lib/data/helpers";
import type { AttendanceRecord, AttendanceStatus, Homework, ISODate, Mark, MarkKind, SchoolData, Student, Submission, WorkOff } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { chance, pickOf, rand } from "./rand";
import { lessonKeyOf, meId, teacherLessonsBetween, teacherLessonsOn, type TeacherLesson } from "./schedule";

// Оценки, посещаемость, домашние задания и сданные работы для всех классов учителя.
// Класс демо-ученика — из данных школы; другие классы — демо, детерминированно по классу и дате.

const cache = new WeakMap<SchoolData, Map<string, unknown>>();
function memo<T>(data: SchoolData, key: string, make: () => T): T {
  let m = cache.get(data);
  if (!m) {
    m = new Map();
    cache.set(data, m);
  }
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}

export function isMainClass(data: SchoolData, classId: string): boolean {
  return classId === data.classGroup.id;
}

export function classStudents(data: SchoolData, classId: string): Student[] {
  if (isMainClass(data, classId)) return data.classGroup.students;
  return data.classes.find((c) => c.id === classId)?.students ?? [];
}

export function classNameOf(data: SchoolData, classId: string): L {
  return data.classes.find((c) => c.id === classId)?.name ?? (isMainClass(data, classId) ? data.classGroup.name : { ru: classId, uz: classId });
}

/** Темы предмета по порядку (из оценок класса демо-ученика). */
export function subjectTopics(data: SchoolData, subjectId: string): L[] {
  return memo(data, `topics:${subjectId}`, () => {
    const seen = new Set<string>();
    const out: L[] = [];
    for (const m of [...data.marks].sort((a, b) => a.date.localeCompare(b.date))) {
      if (m.subjectId !== subjectId || !m.topic || seen.has(m.topic.ru)) continue;
      seen.add(m.topic.ru);
      out.push(m.topic);
    }
    return out;
  });
}

/** Тема урока по умолчанию: тема оценок этого дня (свой класс) или по порядку уроков (другие классы). */
export function baseTopic(data: SchoolData, l: { date: ISODate; classId: string; subjectId: string }): L | null {
  if (isMainClass(data, l.classId)) {
    const m = data.marks.find((x) => x.subjectId === l.subjectId && x.date === l.date && x.topic);
    if (m?.topic) return m.topic;
  }
  const topics = subjectTopics(data, l.subjectId);
  if (!topics.length) return null;
  const n = lessonIndex(data, l);
  return topics[Math.floor(n / 3) % topics.length];
}

/** Порядковый номер урока предмета в классе с начала года (для тем и контрольных). */
function lessonIndex(data: SchoolData, l: { date: ISODate; classId: string; subjectId: string }): number {
  const all = memo(data, `idx:${l.classId}:${l.subjectId}`, () =>
    teacherLessonsBetween(data, data.quarters[0].start, addDays(data.today, 30)).filter((x) => x.classId === l.classId && x.subjectId === l.subjectId).map((x) => x.date),
  );
  const i = all.indexOf(l.date);
  return i < 0 ? all.length : i;
}

// ——— Уроки без посещаемости (демо) ———

/**
 * Уроки последних 7 дней, где учитель «забыл» отметить посещаемость (демо): до двух уроков,
 * лучше — в других классах. Всё остальное до сегодняшнего дня считается отмеченным.
 */
export function untakenSeed(data: SchoolData, teacherId = meId(data)): Set<string> {
  return memo(data, `untaken:${teacherId}`, () => {
    const lessons = teacherLessonsBetween(data, addDays(data.today, -7), addDays(data.today, -1), teacherId);
    if (!lessons.length) return new Set<string>();
    const r = rand(`untaken:${teacherId}:${data.today}`);
    const other = lessons.filter((l) => !isMainClass(data, l.classId));
    const pool = other.length >= 2 ? other : lessons;
    const out = new Set<string>();
    // Последний урок последнего учебного дня и ещё один случайный.
    out.add(pool[pool.length - 1].key);
    if (pool.length > 2) out.add(pool[Math.floor(r() * (pool.length - 1))].key);
    return out;
  });
}

/** Отмечена ли посещаемость урока: сохранено учителем или (до сегодня) по демо-данным. */
export function isTaken(l: { date: ISODate; key: string }, taken: Record<string, true | undefined>, untaken: Set<string>, today: ISODate): boolean {
  if (taken[l.key]) return true;
  if (l.date >= today) return false;
  return !untaken.has(l.key);
}

// ——— Оценки и посещаемость другого класса (демо) ———

interface ClassRecords {
  marks: Mark[];
  attendance: AttendanceRecord[];
}

/** Оценки и пропуски класса по моим урокам (для своего класса — данные школы по моим предметам). */
export function classRecords(data: SchoolData, classId: string, teacherId = meId(data)): ClassRecords {
  return memo(data, `rec:${classId}:${teacherId}`, () => {
    if (isMainClass(data, classId)) return { marks: data.marks, attendance: data.attendance };
    return generateRecords(data, classId, teacherId);
  });
}

function generateRecords(data: SchoolData, classId: string, teacherId: string): ClassRecords {
  const students = classStudents(data, classId);
  const untaken = untakenSeed(data, teacherId);
  const lessons = teacherLessonsBetween(data, data.quarters[0].start, addDays(data.today, -1), teacherId).filter((l) => l.classId === classId);
  const marks: Mark[] = [];
  const attendance: AttendanceRecord[] = [];
  const ability = new Map(students.map((s) => [s.id, 3.2 + chance(`ab:${s.id}`) * 1.6]));
  const counter = new Map<string, number>();
  const quarterOf = (d: string) => data.quarters.find((q) => d >= q.start && d <= q.end)?.n ?? 0;
  const sickByDay = new Map<string, Set<string>>();
  for (const l of lessons) {
    if (untaken.has(l.key)) continue;
    const n = counter.get(l.subjectId) ?? 0;
    counter.set(l.subjectId, n + 1);
    const control = n % 9 === 8;
    const r = rand(`rec:${l.key}`);
    let sick = sickByDay.get(l.date);
    if (!sick) {
      const dr = rand(`sick:${classId}:${l.date}`);
      sick = new Set(students.filter(() => dr() < 0.03).map((s) => s.id));
      sickByDay.set(l.date, sick);
    }
    const topic = baseTopic(data, l) ?? undefined;
    for (const st of students) {
      if (sick.has(st.id)) {
        attendance.push({ studentId: st.id, date: l.date, period: l.period, subjectId: l.subjectId, status: r() < 0.6 ? "excused" : "absent" });
        continue;
      }
      if (r() < 0.012) {
        attendance.push({ studentId: st.id, date: l.date, period: l.period, subjectId: l.subjectId, status: r() < 0.5 ? "absent" : "late" });
        continue;
      }
      if (r() >= (control ? 1 : 0.16)) continue;
      const base = ability.get(st.id)! - (control ? 0.25 : 0);
      const value = Math.max(2, Math.min(5, Math.round(base + (r() - 0.5) * 1.6))) as 2 | 3 | 4 | 5;
      const kind: MarkKind = control ? "control" : r() < 0.25 ? "homework" : r() < 0.15 ? "test" : "lesson";
      marks.push({ id: `gm-${l.key}-${st.id}`, studentId: st.id, subjectId: l.subjectId, date: l.date, value, kind, quarter: quarterOf(l.date), topic });
    }
  }
  return { marks, attendance };
}

/** Отметки посещаемости урока по данным (без правок учителя). Для неотмеченного урока — пусто. */
export function baseStatuses(data: SchoolData, l: { date: ISODate; period: number; classId: string }, teacherId = meId(data)): Record<string, AttendanceStatus> {
  const out: Record<string, AttendanceStatus> = {};
  if (untakenSeed(data, teacherId).has(lessonKeyOf(l.date, l.period, l.classId))) return out;
  const ids = new Set(classStudents(data, l.classId).map((s) => s.id));
  for (const a of classRecords(data, l.classId, teacherId).attendance) if (a.date === l.date && a.period === l.period && ids.has(a.studentId)) out[a.studentId] = a.status;
  return out;
}

/** Оценки урока по данным: в день с двумя уроками предмета — по порядку уроков. */
export function baseMarks(data: SchoolData, l: { date: ISODate; period: number; classId: string; subjectId: string }, teacherId = meId(data)): Record<string, Mark> {
  const out: Record<string, Mark> = {};
  const ids = new Set(classStudents(data, l.classId).map((s) => s.id));
  const sameDay = teacherLessonsOn(data, l.date, teacherId).filter((x) => x.classId === l.classId && x.subjectId === l.subjectId);
  const idx = Math.max(0, sameDay.findIndex((x) => x.period === l.period));
  const per = new Map<string, number>();
  for (const m of classRecords(data, l.classId, teacherId).marks) {
    if (m.date !== l.date || m.subjectId !== l.subjectId || !ids.has(m.studentId)) continue;
    const n = per.get(m.studentId) ?? 0;
    per.set(m.studentId, n + 1);
    if (Math.min(n, sameDay.length - 1) === idx) out[m.studentId] = m;
  }
  return out;
}

// ——— Домашние задания и сданные работы ———

/** Домашнее задание с классом (в данных школы у заданий класса нет — это класс демо-ученика). */
export interface StaffHomework extends Homework {
  classId: string;
  /** Принимать работы онлайн (по умолчанию — да, если у задания есть текст). */
  acceptWork?: boolean;
  teacherId?: string;
}

/** Задания класса демо-ученика по моим предметам (seed для DEMO_KEYS.homeworkAdded). */
export function mainHomework(data: SchoolData, teacherId = meId(data)): StaffHomework[] {
  const mine = new Set(subjectsOf(data, teacherId));
  return data.homework.filter((h) => mine.has(h.subjectId)).map((h) => ({ ...h, classId: data.classGroup.id }));
}

export function subjectsOf(data: SchoolData, teacherId: string): string[] {
  return data.staff.find((s) => s.id === teacherId)?.subjectIds ?? data.teachers.find((t) => t.id === teacherId)?.subjectIds ?? [];
}

/** Демо-задания в других классах учителя (seed для своего ключа staff.homework). */
export function otherHomework(data: SchoolData, teacherId = meId(data)): StaffHomework[] {
  return memo(data, `hw:${teacherId}`, () => {
    const texts = new Map<string, L[]>();
    for (const h of data.homework) {
      const list = texts.get(h.subjectId) ?? [];
      if (!list.some((t) => t.ru === h.text.ru)) list.push(h.text);
      texts.set(h.subjectId, list);
    }
    const lessons = teacherLessonsBetween(data, addDays(data.today, -16), addDays(data.today, 3), teacherId).filter((l) => !isMainClass(data, l.classId));
    const out: StaffHomework[] = [];
    for (const l of lessons) {
      const pool = texts.get(l.subjectId);
      if (!pool?.length) continue;
      const r = rand(`hw:${l.key}`);
      if (r() < 0.4) continue;
      if (out.some((h) => h.classId === l.classId && h.subjectId === l.subjectId && h.assigned === l.date)) continue;
      const next = lessons.find((x) => x.classId === l.classId && x.subjectId === l.subjectId && (x.date > l.date || (x.date === l.date && x.period > l.period)));
      const due = next?.date ?? addDays(l.date, 7);
      if (due === l.date) continue;
      out.push({ id: `h-${l.classId}-${l.subjectId}-${l.date}`, subjectId: l.subjectId, assigned: l.date, due, text: pickOf(r, pool), done: false, classId: l.classId, acceptWork: true, teacherId });
    }
    return out;
  });
}

const ANSWERS = [
  "Решил все номера, проверьте, пожалуйста, последний.",
  "Задание выполнено, фото тетради прикрепил.",
  "Сделала конспект и ответила на вопросы.",
  "Ответы во вложении.",
  "Выполнил, но в одном задании не уверен.",
];

/** Демо-работы учеников других классов по заданиям otherHomework. */
export function otherSubmissions(data: SchoolData, teacherId = meId(data)): Submission[] {
  return memo(data, `subs:${teacherId}`, () => {
    const out: Submission[] = [];
    for (const h of otherHomework(data, teacherId)) {
      if (h.due > data.today || h.due < addDays(data.today, -14)) continue;
      for (const st of classStudents(data, h.classId)) {
        const r = rand(`sub:${h.id}:${st.id}`);
        if (r() < 0.32) continue;
        const late = r() < 0.08;
        const graded = h.due < addDays(data.today, -3) ? r() < 0.75 : r() < 0.15;
        out.push({
          id: `sub-${h.id}-${st.id}`,
          homeworkId: h.id,
          studentId: st.id,
          text: pickOf(r, ANSWERS),
          files: r() < 0.55 ? [`${h.subjectId}-${st.lastName.toLowerCase()}.jpg`] : [],
          submittedAt: late ? addDays(h.due, 1) : addDays(h.due, -1),
          late,
          status: graded ? "graded" : "submitted",
          grade: graded ? ((3 + Math.floor(r() * 3)) as 3 | 4 | 5) : undefined,
        });
      }
    }
    return out;
  });
}

/**
 * Все работы по моим заданиям (свой класс — данные школы, другие — демо). В демо учитель успевает
 * проверять: работы по заданиям со сроком раньше чем 4 дня назад считаются проверенными
 * (кроме работ демо-ученика — их статус совпадает с кабинетом ученика).
 */
export function teacherSubmissions(data: SchoolData, teacherId = meId(data)): Submission[] {
  return memo(data, `allsubs:${teacherId}`, () => {
    const hw = new Map([...mainHomework(data, teacherId), ...otherHomework(data, teacherId)].map((h) => [h.id, h]));
    const old = addDays(data.today, -4);
    return [...data.submissions.filter((s) => hw.has(s.homeworkId)), ...otherSubmissions(data, teacherId)].map((s) => {
      if (s.status !== "submitted" || s.studentId === data.me.id || hw.get(s.homeworkId)!.due >= old) return s;
      return { ...s, status: "graded" as const, grade: (3 + Math.floor(chance(`grade:${s.id}`) * 3)) as 3 | 4 | 5 };
    });
  });
}

/** Отработки по моим предметам: данные школы + демо по пропускам в других классах. */
export function teacherWorkOffs(data: SchoolData, teacherId = meId(data)): WorkOff[] {
  return memo(data, `wo:${teacherId}`, () => {
    const own = data.workOffs.filter((w) => w.teacherId === teacherId);
    const since = addDays(data.today, -28);
    const gen: WorkOff[] = [];
    const classes = [...new Set(teacherLessonsBetween(data, since, data.today, teacherId).map((l) => l.classId))].filter((id) => !isMainClass(data, id));
    for (const cid of classes) {
      for (const a of classRecords(data, cid, teacherId).attendance) {
        if (a.status !== "absent" || a.date < since) continue;
        const r = rand(`wo:${a.studentId}:${a.date}:${a.period}`);
        if (r() < 0.5) continue;
        const due = addDays(a.date, 7);
        const done = due < data.today ? r() < 0.7 : r() < 0.15;
        gen.push({
          id: `wo-${a.studentId}-${a.date}-${a.period}`,
          studentId: a.studentId,
          subjectId: a.subjectId,
          teacherId,
          date: a.date,
          period: a.period,
          reason: "absent",
          task: { ru: "Разобрать тему пропущенного урока и решить задачи из параграфа", uz: "Qoldirilgan dars mavzusini o'rganib, paragrafdagi masalalarni yechish" },
          due,
          status: done ? "done" : "open",
          doneAt: done ? addDays(a.date, 4) : undefined,
        });
      }
    }
    return [...own, ...gen].sort((a, b) => a.due.localeCompare(b.due));
  });
}

/** Класс ученика среди всех классов школы. */
export function classOfStudent(data: SchoolData, studentId: string): string | null {
  if (data.classGroup.students.some((s) => s.id === studentId)) return data.classGroup.id;
  return data.classes.find((c) => c.students.some((s) => s.id === studentId))?.id ?? null;
}

/** Урок, на который назначено задание (по дате выдачи и предмету). */
export function lessonOfHomework(data: SchoolData, h: StaffHomework, teacherId = meId(data)): TeacherLesson | null {
  return teacherLessonsOn(data, h.assigned, teacherId).find((l) => l.classId === h.classId && l.subjectId === h.subjectId) ?? null;
}
