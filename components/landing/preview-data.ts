import { addDays, average, dayOffReason, fmtAvg, getSchoolData, lessonsOn, marksOf, nextSchoolDay, quarterGrade, subjectById, teacherName, weekdayOf } from "@/lib/data";
import type { Subject } from "@/lib/data";
import { fmtDay, fmtDayLong, tr, type Lang } from "@/lib/i18n";
import type { ModuleKey, SchoolConfig, SchoolTheme } from "@/lib/schools/types";

// Небольшой сериализуемый срез данных демо-школы для витрин на лендинге (макеты кабинета).
// Строится на сервере из lib/data и передаётся в клиентские компоненты уже переведённым.

export type PreviewLesson = { period: number; start: string; end: string; subject: string; color: string; icon: Subject["icon"]; room: string; teacher: string };
export type PreviewMark = { v: number; control: boolean; subject: string; color: string };
export type PreviewSubjectMarks = {
  subject: string;
  short: string;
  color: string;
  icon: Subject["icon"];
  marks: { v: number; control: boolean }[];
  avg: string;
  grade: number | null;
};

export type PreviewSchool = {
  slug: string;
  appName: string;
  shortName: string;
  name: string;
  theme: SchoolTheme;
  modules: ModuleKey[];
  student: { first: string; full: string; initials: string; className: string };
  /** Причина, почему сегодня нет уроков (праздник, каникулы, выходной). */
  todayOff: string | null;
  /** «Сегодня», «Завтра» или «Среда, 9 декабря». */
  dayTitle: string;
  dayDate: string;
  lessons: PreviewLesson[];
  recent: PreviewMark[];
  subjects: PreviewSubjectMarks[];
  quarter: number;
  overallAvg: string;
  homeworkOpen: number;
  homework: { subject: string; color: string; text: string; due: string }[];
  news: { title: string; date: string; pinned: boolean }[];
  books: { title: string; author: string; cover: string; due: string | null; available: boolean }[];
  control: { title: string; when: string; color: string } | null;
};

export function buildPreview(school: SchoolConfig, lang: Lang): PreviewSchool {
  const data = getSchoolData(school);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const today = data.today;

  // День для карточки уроков: сегодня, а если уроков нет — ближайший учебный день.
  const todayLessons = lessonsOn(data, today);
  const day = todayLessons.length ? today : nextSchoolDay(data, today);
  let lessons = lessonsOn(data, day);
  // Летом ближайшего учебного дня может не быть — тогда показываем обычный понедельник.
  if (!lessons.length) lessons = data.timetable.filter((l) => l.weekday === 0).sort((a, b) => a.period - b.period);

  const off = todayLessons.length ? null : (dayOffReason(today) ?? (weekdayOf(today) >= school.weekDays ? { ru: "Выходной", uz: "Dam olish kuni" } : null));
  const dayTitle = day === today ? t({ ru: "Сегодня", uz: "Bugun" }) : day === addDays(today, 1) ? t({ ru: "Завтра", uz: "Ertaga" }) : fmtDayLong(lang, day);

  const mine = marksOf(data);
  const q = data.currentQuarter;
  const inQ = mine.filter((m) => m.quarter === q);
  const pool = inQ.length ? inQ : mine;
  const recent = [...mine]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6)
    .map((m) => {
      const s = subjectById(data, m.subjectId);
      return { v: m.value, control: m.kind === "control", subject: t(s.short), color: s.color };
    });

  // Предметы с наибольшим числом оценок в четверти.
  const bySubject = new Map<string, typeof pool>();
  for (const m of pool) bySubject.set(m.subjectId, [...(bySubject.get(m.subjectId) ?? []), m]);
  const subjects = [...bySubject.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)
    .map(([id, ms]) => {
      const s = subjectById(data, id);
      const avg = average(ms);
      return {
        subject: t(s.name),
        short: t(s.short),
        color: s.color,
        icon: s.icon,
        marks: [...ms]
          .sort((a, b) => (a.date < b.date ? -1 : 1))
          .slice(-5)
          .map((m) => ({ v: m.value, control: m.kind === "control" })),
        avg: fmtAvg(avg),
        grade: quarterGrade(avg),
      };
    });

  const tomorrow = addDays(today, 1);
  const when = (d: string) => (d === today ? t({ ru: "сегодня", uz: "bugun" }) : d === tomorrow ? t({ ru: "завтра", uz: "ertaga" }) : fmtDay(lang, d));
  const open = data.homework.filter((h) => !h.done && h.due >= today).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  const news = [...data.news].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (a.date < b.date ? 1 : -1)).slice(0, 2);
  const control = data.controls.find((c) => c.date >= today);
  const cs = control ? subjectById(data, control.subjectId) : null;

  return {
    slug: school.slug,
    appName: school.appName,
    shortName: school.shortName,
    name: t(school.name),
    theme: school.theme,
    modules: school.modules,
    student: {
      first: data.me.firstName,
      full: `${data.me.firstName} ${data.me.lastName}`,
      initials: `${data.me.firstName[0]}${data.me.lastName[0]}`,
      className: t(data.classGroup.name),
    },
    todayOff: off ? t(off) : null,
    dayTitle,
    dayDate: fmtDayLong(lang, day),
    lessons: lessons.slice(0, 6).map((l) => {
      const s = subjectById(data, l.subjectId);
      return { period: l.period, start: l.start, end: l.end, subject: t(s.name), color: s.color, icon: s.icon, room: l.room, teacher: shortName(teacherName(data, l.teacherId)) };
    }),
    recent,
    subjects,
    quarter: q,
    overallAvg: fmtAvg(average(pool)),
    homeworkOpen: open.length,
    homework: open.slice(0, 3).map((h) => {
      const s = subjectById(data, h.subjectId);
      return { subject: t(s.name), color: s.color, text: t(h.text), due: when(h.due) };
    }),
    news: news.map((n) => ({ title: t(n.title), date: fmtDay(lang, n.date), pinned: !!n.pinned })),
    // Сначала книги, взятые учеником, потом остальные.
    books: [...data.books]
      .sort((a, b) => Number(!!b.loanDue) - Number(!!a.loanDue))
      .slice(0, 2)
      .map((bk) => ({ title: bk.title, author: bk.author, cover: bk.cover, due: bk.loanDue ? fmtDay(lang, bk.loanDue, true) : null, available: bk.available > 0 })),
    control: control && cs ? { title: t(cs.name), when: when(control.date), color: cs.color } : null,
  };
}

/** «N. Karimova» из «Nodira Karimova». */
function shortName(full: string): string {
  const p = full.split(" ").filter(Boolean);
  return p.length < 2 ? full : `${p[0][0]}. ${p.slice(1).join(" ")}`;
}

/** Мини-журнал учителя для лендинга: несколько учеников × последние даты по одному предмету. */
export function buildJournal(school: SchoolConfig, lang: Lang) {
  const data = getSchoolData(school);
  const counts = new Map<string, number>();
  for (const m of data.marks) counts.set(m.subjectId, (counts.get(m.subjectId) ?? 0) + 1);
  const subjectId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? data.subjects[0].id;
  const s = subjectById(data, subjectId);
  const ms = data.marks.filter((m) => m.subjectId === subjectId);
  const dates = [...new Set(ms.map((m) => m.date))].sort().slice(-5);
  const students = data.classGroup.students.slice(0, 5);
  return {
    subject: tr(lang, s.name),
    color: s.color,
    className: tr(lang, data.classGroup.name),
    dates: dates.map((d) => fmtDay(lang, d, true)),
    rows: students.map((st) => {
      const own = ms.filter((m) => m.studentId === st.id);
      return {
        name: `${st.lastName} ${st.firstName[0]}.`,
        cells: dates.map((d) => {
          const m = own.find((x) => x.date === d);
          return m ? { v: m.value, control: m.kind === "control" } : null;
        }),
        avg: fmtAvg(average(own)),
      };
    }),
  };
}

export type PreviewJournal = ReturnType<typeof buildJournal>;
