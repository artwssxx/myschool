import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { BackLink, EmptyNote } from "@/components/staff/bits";
import LessonWorkspace from "@/components/staff/LessonWorkspace";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { nowTashkentHM } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { fmtDayFull, isISODate, mondayOf } from "@/lib/staff/format";
import { baseMarks, baseStatuses, baseTopic, classNameOf, classStudents, mainHomework, otherHomework, teacherSubmissions, teacherWorkOffs, untakenSeed } from "@/lib/staff/records";
import { meId, teacherChangesSeed, nextLessonOf, prevLessonOf, teacherLessonsBetween, teacherLessonsOn } from "@/lib/staff/schedule";
import { lessonHref, staffDict } from "@/lib/staff/view";
import { addDays } from "@/lib/data/helpers";

// Страница урока: тема, материалы, домашнее задание, лист посещаемости с оценками, отработки
// для отсутствующих, сданные работы. Урок — ?date=YYYY-MM-DD&period=N&class=ID.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Урок", uz: "Dars" }) };
}

type Search = Promise<{ date?: string; period?: string; class?: string }>;

export default async function StaffLesson({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const date = isISODate(sp.date) ? sp.date : null;
  const lesson = date ? teacherLessonsOn(data, date).find((l) => String(l.period) === sp.period && l.classId === sp.class) : undefined;

  if (!lesson) {
    return (
      <>
        <BackLink href={`${base}/staff/timetable`}>{t({ ru: "Расписание", uz: "Dars jadvali" })}</BackLink>
        <PageTitle>{t({ ru: "Урок", uz: "Dars" })}</PageTitle>
        <div className="card card-pad">
          <EmptyNote icon={I.Calendar} title={t({ ru: "Урок не найден", uz: "Dars topilmadi" })}>
            {t({ ru: "В вашем расписании нет такого урока. Откройте урок из расписания или со страницы «Сегодня».", uz: "Jadvalingizda bunday dars yo'q. Darsni jadvaldan yoki «Bugun» sahifasidan oching." })}
          </EmptyNote>
          <Link href={`${base}/staff/timetable`} className="btn btn-sec mt-3">
            <I.Calendar size={18} />
            {t({ ru: "К расписанию", uz: "Jadvalga" })}
          </Link>
        </div>
      </>
    );
  }

  const me = meId(data);
  const students = classStudents(data, lesson.classId);
  const ids = new Set(students.map((s) => s.id));
  const prev = prevLessonOf(data, lesson);
  const next = nextLessonOf(data, lesson);
  const marks = baseMarks(data, lesson);
  const hwAll = [...mainHomework(data), ...otherHomework(data)].filter((h) => h.classId === lesson.classId && h.subjectId === lesson.subjectId);
  const hwIds = new Set(hwAll.map((h) => h.id));
  const monday = mondayOf(lesson.date);
  const siblings = teacherLessonsBetween(data, monday, addDays(monday, 6)).filter((l) => l.subjectId === lesson.subjectId && l.classId !== lesson.classId);
  const subject = data.subjects.find((s) => s.id === lesson.subjectId)!;

  return (
    <>
      <BackLink href={`${base}/staff/timetable?week=${monday}&day=${lesson.date}`}>{t({ ru: "Расписание", uz: "Dars jadvali" })}</BackLink>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="h-display text-[26px] [overflow-wrap:anywhere] sm:text-[32px]">
            {tr(lang, subject.name)} · {tr(lang, classNameOf(data, lesson.classId))}
          </h1>
          <p className="mt-1 text-[15px] text-muted first-letter:uppercase">
            {fmtDayFull(lang, lesson.date)} · {t({ ru: `${lesson.period} урок`, uz: `${lesson.period}-dars` })}, {lesson.start}–{lesson.end}
          </p>
        </div>
        <div className="flex gap-2">
          {prev ? (
            <Link href={lessonHref(base, prev)} className="btn btn-sec" aria-label={t({ ru: "Предыдущий урок предмета", uz: "Fanning oldingi darsi" })}>
              <I.ChevronLeft size={18} />
              <span className="hidden sm:inline">{t({ ru: "Предыдущий", uz: "Oldingi" })}</span>
            </Link>
          ) : null}
          {next ? (
            <Link href={lessonHref(base, next)} className="btn btn-sec" aria-label={t({ ru: "Следующий урок предмета", uz: "Fanning keyingi darsi" })}>
              <span className="hidden sm:inline">{t({ ru: "Следующий", uz: "Keyingi" })}</span>
              <I.ChevronRight size={18} />
            </Link>
          ) : null}
        </div>
      </div>
      <LessonWorkspace
        dict={staffDict(data)}
        now={nowTashkentHM()}
        lesson={lesson}
        students={students.map((s) => ({ id: s.id, name: `${s.lastName} ${s.firstName}`, short: `${s.lastName} ${s.firstName[0]}.` }))}
        baseStatuses={baseStatuses(data, lesson)}
        baseMarks={Object.fromEntries(Object.entries(marks).map(([k, m]) => [k, { value: m.value, kind: m.kind }]))}
        defaultTopic={baseTopic(data, lesson)}
        untaken={untakenSeed(data).has(lesson.key)}
        nextLesson={next ? { date: next.date, period: next.period } : null}
        siblings={siblings.map((l) => ({ key: l.key, classId: l.classId, date: l.date, period: l.period }))}
        changesSeed={teacherChangesSeed(data).filter((c) => c.date === lesson.date)}
        hwSeed={hwAll}
        subsSeed={teacherSubmissions(data).filter((s) => hwIds.has(s.homeworkId))}
        workOffsSeed={teacherWorkOffs(data).filter((w) => w.date === lesson.date && ids.has(w.studentId))}
        excusesSeed={data.excuses.filter((e) => ids.has(e.studentId) && e.from <= lesson.date && lesson.date <= e.to)}
        examsSeed={examsSeed(data).filter((e) => e.classId === lesson.classId && e.date === lesson.date && e.subjectId === lesson.subjectId)}
        teacherId={me}
      />
    </>
  );
}
