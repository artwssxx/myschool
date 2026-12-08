import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import AttendanceRoster from "@/components/staff/AttendanceRoster";
import { StatePills } from "@/components/staff/bits";
import DateNav from "@/components/staff/DateNav";
import { Empty, PageTitle, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, nowTashkentHM, subjectById } from "@/lib/data";
import { fmtDayLong, plural, tr } from "@/lib/i18n";
import { lessonKey } from "@/lib/journal";
import { isISODate, roomLabel } from "@/lib/staff/format";
import { baseStatuses, classNameOf, classStudents, untakenSeed } from "@/lib/staff/records";
import { applyChanges, isActive, meId, teacherChangesSeed, teacherLessonsOn } from "@/lib/staff/schedule";
import { lessonHref, staffDict } from "@/lib/staff/view";

// Посещаемость по моим урокам: день (?date=) и урок (?lesson=<номер>) — в адресе. Отметки — общие
// с листом урока и журналом (DEMO_KEYS.attendanceEdits); править можно 7 дней после урока.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Посещаемость", uz: "Davomat" }) };
}

type Search = Promise<{ date?: string; lesson?: string }>;

const WINDOW = 7;

export default async function StaffAttendance({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const me = meId(data);
  const dict = staffDict(data);
  const changes = teacherChangesSeed(data, me);
  const dayLessons = (d: string) => applyChanges(teacherLessonsOn(data, d, me), changes, { date: d, teacherId: me, bells: data.bells });
  const teaching = (d: string) => teacherLessonsOn(data, d, me).length > 0;

  const yearStart = data.quarters[0].start;
  const lastTeaching = (from: string) => {
    for (let i = 0; i < 60; i++) {
      const d = addDays(from, -i);
      if (d < yearStart) break;
      if (teaching(d)) return d;
    }
    return from;
  };
  const last = lastTeaching(data.today);
  const date = isISODate(sp.date) && sp.date >= yearStart && sp.date <= data.today ? sp.date : last;
  const lessons = dayLessons(date);
  const active = lessons.filter(isActive);

  // По умолчанию — идущий (или последний начавшийся) урок сегодня, иначе первый урок дня.
  const now = nowTashkentHM();
  const fallback = date === data.today ? ([...active].reverse().find((l) => l.start <= now) ?? active[0]) : active[0];
  const lesson = lessons.find((l) => String(l.period) === sp.lesson) ?? fallback ?? lessons[0];

  const prevDay = (() => {
    const d = lastTeaching(addDays(date, -1));
    return d < date && teaching(d) ? d : null;
  })();
  const nextDay = (() => {
    for (let i = 1; i < 30; i++) {
      const d = addDays(date, i);
      if (d > data.today) return null;
      if (teaching(d)) return d;
    }
    return null;
  })();
  const href = (d: string, p?: number) => `${base}/staff/attendance?date=${d}${p ? `&lesson=${p}` : ""}`;
  const untaken = untakenSeed(data, me);
  const readOnly = date < addDays(data.today, -WINDOW);

  const arrow = (to: string | null, label: string, Icon: (p: { size?: number }) => React.ReactNode) =>
    to ? (
      <Link href={href(to)} className="btn btn-sec w-11 flex-none px-0" aria-label={label} title={label} scroll={false}>
        <Icon size={19} />
      </Link>
    ) : (
      <span className="btn btn-sec w-11 flex-none px-0 opacity-40" aria-hidden="true">
        <Icon size={19} />
      </span>
    );

  return (
    <>
      <PageTitle>{t({ ru: "Посещаемость", uz: "Davomat" })}</PageTitle>

      <div className="card card-pad mb-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="flex items-end gap-2">
          {arrow(prevDay, t({ ru: "Предыдущий учебный день", uz: "Oldingi o'quv kuni" }), I.ChevronLeft)}
          <DateNav label={t({ ru: "Дата", uz: "Sana" })} value={date} min={yearStart} max={data.today} hrefFor={`${base}/staff/attendance?date=`} />
          {arrow(nextDay, t({ ru: "Следующий учебный день", uz: "Keyingi o'quv kuni" }), I.ChevronRight)}
        </div>
        <div className="min-w-[200px] flex-1 pb-1">
          <div className="text-[16px] font-bold first-letter:uppercase">{fmtDayLong(lang, date)}</div>
          <div className="text-[14px] text-muted">
            {lessons.length
              ? t({ ru: `${active.length} ${plural(active.length, "мой урок", "моих урока", "моих уроков")}`, uz: `${active.length} ta darsim` })
              : t({ ru: "у вас нет уроков", uz: "sizda darslar yo'q" })}
          </div>
        </div>
        {date !== last && (
          <Link href={href(last)} className="btn btn-ghost" scroll={false}>
            <I.Calendar size={18} />
            {last === data.today ? t({ ru: "Сегодня", uz: "Bugun" }) : t({ ru: "Последний учебный день", uz: "Oxirgi o'quv kuni" })}
          </Link>
        )}
      </div>

      {!lesson ? (
        <div className="card card-pad">
          <Empty icon={I.Calendar}>
            <div className="font-bold text-ink">{t(dayOffReason(date) ?? { ru: "Нет уроков", uz: "Darslar yo'q" })}</div>
            <div className="mt-1">{t({ ru: "В этот день у вас нет уроков.", uz: "Bu kunda sizda darslar yo'q." })}</div>
            <Link href={href(last)} className="mt-3 inline-flex min-h-10 items-center gap-1 font-bold text-pri-text hover:underline">
              {t({ ru: "К последнему учебному дню", uz: "Oxirgi o'quv kuniga" })}
              <I.ChevronRight size={16} />
            </Link>
          </Empty>
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible lg:pb-0" aria-label={t({ ru: "Уроки дня", uz: "Kun darslari" })}>
            {lessons.map((l) => {
              const s = subjectById(data, l.subjectId);
              const on = l.period === lesson.period;
              return (
                <Link
                  key={l.key}
                  href={href(date, l.period)}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-w-[200px] flex-none items-center gap-3 rounded-card border px-3 py-2.5 ${on ? "border-pri bg-pri-soft" : "border-line bg-surface hover:bg-surface-2"} ${isActive(l) ? "" : "opacity-70"}`}
                >
                  <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[14px] font-extrabold ${on ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2"}`}>{l.period}</span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-bold">
                      <SubjectDot subject={s} label={`${tr(lang, s.name)} · ${tr(lang, classNameOf(data, l.classId))}`} />
                    </span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {l.start}–{l.end} · {tr(lang, roomLabel(l.room))}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="grid gap-3">
            {lesson.state !== "normal" && (
              <div className="card card-pad flex flex-wrap items-center gap-2">
                <StatePills l={lesson} dict={dict} lang={lang} />
              </div>
            )}
            {isActive(lesson) ? (
              <>
                <AttendanceRoster
                  key={lesson.key}
                  lessonKey={lessonKey(date, lesson.period)}
                  fullKey={lesson.key}
                  classId={lesson.classId}
                  title={`${t({ ru: `${lesson.period} урок`, uz: `${lesson.period}-dars` })} · ${tr(lang, subjectById(data, lesson.subjectId).name)} · ${tr(lang, classNameOf(data, lesson.classId))}`}
                  students={classStudents(data, lesson.classId).map((s) => ({ id: s.id, name: `${s.lastName} ${s.firstName}` }))}
                  base={baseStatuses(data, lesson, me)}
                  untaken={date >= data.today || untaken.has(lesson.key)}
                  readOnly={readOnly}
                />
                <Link href={lessonHref(base, lesson)} className="btn btn-sec justify-self-start">
                  <I.Notebook size={18} />
                  {t({ ru: "Открыть урок: тема, задание, оценки", uz: "Darsni ochish: mavzu, vazifa, baholar" })}
                </Link>
              </>
            ) : (
              <div className="card card-pad">
                <Empty icon={I.Calendar}>{t({ ru: "Урок отменён или его ведёт другой учитель — посещаемость не отмечается.", uz: "Dars bekor qilingan yoki uni boshqa o'qituvchi o'tadi — davomat belgilanmaydi." })}</Empty>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
