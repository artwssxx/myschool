import { addDays, average, dayOffReason, fmtAvg, getSchoolData, isHoliday, lessonsOn, marksOf, nextSchoolDay, quarterGrade, subjectById, teacherName, weekdayOf } from "@/lib/data";
import type { Subject } from "@/lib/data";
import { fmtDay, fmtDayLong, tr, WEEKDAYS, WEEKDAYS_SHORT, type Lang } from "@/lib/i18n";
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

/* ------------------------------------------------------------------ */
/* «Что спрашивают у бота»: ответы по демо-данным школы                 */
/* ------------------------------------------------------------------ */

const RU_ON_DAY = ["в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу", "в воскресенье"];
const lower1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function ruPlural(n: number, one: string, few: string, many: string) {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

function staffName(data: ReturnType<typeof getSchoolData>, id: string): string {
  return data.staff.find((x) => x.id === id)?.name ?? teacherName(data, id);
}

export type AskExample = { role: string; q: string; a: string };

/** Четыре коротких диалога с ботом школы: ученик, родитель, учитель, завуч. */
export function buildAsks(school: SchoolConfig, lang: Lang): AskExample[] {
  const data = getSchoolData(school);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const ru = lang === "ru";
  const today = data.today;
  const cls = t(data.classGroup.name);
  const subj = (id: string) => t(subjectById(data, id).name);

  // Ученик: что завтра (или в ближайший учебный день).
  const day = nextSchoolDay(data, today);
  const lessons = lessonsOn(data, day);
  const isTomorrow = day === addDays(today, 1);
  const wd = weekdayOf(day);
  const change = data.lessonChanges.find((c) => c.date === day);
  const hwDue = data.homework.filter((h) => h.due === day && !h.done).length;
  let student = "";
  if (lessons.length) {
    const f = lessons[0];
    const n = lessons.length;
    student = ru
      ? `${isTomorrow ? "Завтра" : `Завтра уроков нет, ${RU_ON_DAY[wd]}`} ${n} ${ruPlural(n, "урок", "урока", "уроков")}, первый — ${lower1(subj(f.subjectId))} в ${f.start}, каб. ${f.room}.` +
        (change?.kind === "substitute" ? ` На ${change.period}-м уроке замена.` : "") +
        (hwDue ? ` Домашних заданий к этому дню: ${hwDue}.` : "")
      : `${isTomorrow ? "Ertaga" : `Ertaga dars yo'q, ${WEEKDAYS.uz[wd].toLowerCase()} kuni`} ${n} ta dars, birinchisi — ${subj(f.subjectId)}, ${f.start} da, ${f.room}-xona.` +
        (change?.kind === "substitute" ? ` ${change.period}-darsda almashtirish.` : "") +
        (hwDue ? ` Shu kunga ${hwDue} ta uy vazifasi.` : "");
  } else {
    student = t({ ru: "Завтра уроков нет — каникулы.", uz: "Ertaga dars yo'q — ta'til." });
  }

  // Родитель: пропуски и опоздания с понедельника этой недели.
  const monday = addDays(today, -weekdayOf(today));
  const week = data.attendance.filter((a) => a.studentId === data.me.id && a.date >= monday && a.date <= today && a.status !== "present");
  const absent = week.filter((a) => a.status === "absent" || a.status === "excused");
  const late = week.filter((a) => a.status === "late");
  const where = (a: (typeof week)[number]) =>
    ru ? `${RU_ON_DAY[weekdayOf(a.date)]} на ${a.period}-м уроке (${lower1(subj(a.subjectId))})` : `${WEEKDAYS.uz[weekdayOf(a.date)].toLowerCase()} kuni ${a.period}-darsda (${subj(a.subjectId)})`;
  let parent = absent.length
    ? ru
      ? `${absent.length} ${ruPlural(absent.length, "пропуск", "пропуска", "пропусков")}: ${absent.slice(0, 2).map(where).join(", ")}.`
      : `${absent.length} ta dars qoldirilgan: ${absent.slice(0, 2).map(where).join(", ")}.`
    : t({ ru: "Пропусков нет.", uz: "Dars qoldirilmagan." });
  if (late.length) parent += ru ? ` Одно опоздание — ${where(late[0])}.` : ` Bitta kechikish — ${where(late[0])}.`;

  // Учитель: кто не сдал последнее задание по своему предмету.
  const counts = new Map<string, number>();
  for (const m of data.marks) counts.set(m.subjectId, (counts.get(m.subjectId) ?? 0) + 1);
  const mainSubject = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? data.subjects[0].id;
  const past = data.homework.filter((h) => h.due < today).sort((a, b) => (a.due < b.due ? 1 : -1));
  const hw = past.find((h) => h.subjectId === mainSubject) ?? past[0];
  let teacher = t({ ru: "Все сдали.", uz: "Hamma topshirgan." });
  let teacherSubject = subj(mainSubject);
  if (hw) {
    teacherSubject = subj(hw.subjectId);
    const done = new Set(data.submissions.filter((x) => x.homeworkId === hw.id).map((x) => x.studentId));
    const miss = data.classGroup.students.filter((st) => !done.has(st.id));
    const total = data.classGroup.students.length;
    const names = miss.slice(0, 2).map((st) => `${st.lastName} ${st.firstName[0]}.`);
    const more = miss.length - names.length;
    if (miss.length)
      teacher = ru
        ? `${cls}, задание к ${fmtDay(lang, hw.due)}: не сдали ${miss.length} из ${total} — ${names.join(", ")}${more > 0 ? ` и ещё ${more}` : ""}. Напомнить им в Telegram?`
        : `${cls}, ${fmtDay(lang, hw.due)} uchun vazifa: ${total} tadan ${miss.length} tasi topshirmagan — ${names.join(", ")}${more > 0 ? ` va yana ${more} kishi` : ""}. Telegramda eslatib qo'yaymi?`;
  }

  // Завуч: замены на ближайший учебный день.
  const subs = data.lessonChanges.filter((c) => c.date === day);
  let deputy = t({ ru: "Замен нет.", uz: "Almashtirishlar yo'q." });
  if (subs.length) {
    deputy = subs
      .map((c) => {
        const lesson = lessons.find((l) => l.period === c.period);
        const what = lesson ? (ru ? ` (${lower1(subj(lesson.subjectId))})` : ` (${subj(lesson.subjectId)})`) : "";
        if (c.kind === "substitute" && c.teacherId)
          return ru ? `${cls}, ${c.period}-й урок${what} ведёт ${staffName(data, c.teacherId)}: учитель на курсах.` : `${cls}, ${c.period}-dars${what}: ${staffName(data, c.teacherId)} o'tadi, o'qituvchi malaka oshirishda.`;
        if (c.kind === "room" && c.room) return ru ? `${cls}, ${c.period}-й урок${what} — в каб. ${c.room}.` : `${cls}, ${c.period}-dars${what} — ${c.room}-xonada.`;
        return ru ? `${cls}, ${c.period}-й урок отменён.` : `${cls}, ${c.period}-dars bekor qilingan.`;
      })
      .join(" ");
    deputy = (ru ? `${subs.length === 1 ? "Одна" : subs.length}: ` : `${subs.length} ta: `) + deputy;
  }

  return [
    { role: t({ ru: `Ученик · ${cls}`, uz: `O'quvchi · ${cls}` }), q: t({ ru: "Что у меня завтра?", uz: "Ertaga menda nima bor?" }), a: student },
    { role: t({ ru: "Родитель", uz: "Ota-ona" }), q: t({ ru: "Были ли пропуски на этой неделе?", uz: "Bu hafta dars qoldirilganmi?" }), a: parent },
    {
      role: t({ ru: `Учитель · ${teacherSubject}`, uz: `O'qituvchi · ${teacherSubject}` }),
      q: t({ ru: "Кто не сдал домашку?", uz: "Kim uy vazifasini topshirmadi?" }),
      a: teacher,
    },
    { role: t({ ru: "Завуч", uz: "Zavuch" }), q: t({ ru: "Какие замены завтра?", uz: "Ertaga qanday almashtirishlar bor?" }), a: deputy },
  ];
}

/* ------------------------------------------------------------------ */
/* Сводка родителю и сводка по классам — для глав «по ролям»           */
/* ------------------------------------------------------------------ */

export function buildParentWeek(school: SchoolConfig, lang: Lang) {
  const data = getSchoolData(school);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const today = data.today;
  const monday = addDays(today, -weekdayOf(today));
  const days = Array.from({ length: school.weekDays }, (_, i) => addDays(monday, i));
  const mine = marksOf(data);
  const att = data.attendance.filter((a) => a.studentId === data.me.id);
  return {
    parent: data.parent.name,
    child: `${data.me.firstName} ${data.me.lastName}`,
    className: t(data.classGroup.name),
    days: days.map((d) => {
      const recs = att.filter((a) => a.date === d);
      const lessons = lessonsOn(data, d).length;
      return {
        label: WEEKDAYS_SHORT[lang][weekdayOf(d)],
        date: fmtDay(lang, d, true),
        off: lessonsOn(data, d).length
          ? null
          : t(isHoliday(d) ? { ru: "праздник", uz: "bayram" } : dayOffReason(d) ? { ru: "каникулы", uz: "ta'til" } : { ru: "выходной", uz: "dam olish" }),
        future: d > today,
        lessons,
        absent: recs.filter((a) => a.status === "absent" || a.status === "excused").length,
        late: recs.filter((a) => a.status === "late").length,
        marks: mine.filter((m) => m.date === d).map((m) => ({ v: m.value, control: m.kind === "control", subject: t(subjectById(data, m.subjectId).short) })),
      };
    }),
    homeworkTomorrow: data.homework.filter((h) => !h.done && h.due === nextSchoolDay(data, today)).length,
  };
}

export type PreviewParentWeek = ReturnType<typeof buildParentWeek>;

export function buildClassBoard(school: SchoolConfig, lang: Lang) {
  const data = getSchoolData(school);
  const grade = data.classGroup.grade;
  const rows = data.classes.filter((c) => c.grade >= grade - 1).slice(0, 6);
  return rows.map((c) => ({
    name: tr(lang, c.name),
    students: c.students.length,
    avg: fmtAvg(c.avg),
    attendance: `${c.attendance.toFixed(1).replace(".", ",")}%`,
    atRisk: c.atRisk,
    telegram: c.linkedTelegram,
  }));
}

export type PreviewClassRow = ReturnType<typeof buildClassBoard>[number];
