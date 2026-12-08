import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import AttendanceRoster from "@/components/staff/AttendanceRoster";
import DateNav from "@/components/staff/DateNav";
import { Empty, PageTitle, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { dayOffReason, lessonsOn, nextSchoolDay, nowTashkentHM, subjectById } from "@/lib/data";
import type { AttendanceStatus } from "@/lib/data/types";
import { fmtDayLong, plural, tr } from "@/lib/i18n";
import { lastSchoolDay, lessonKey, prevSchoolDay } from "@/lib/journal";

// Посещаемость: день (?date=) и урок (?lesson=<номер>) — в адресе; отметки — локальные (демо).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Посещаемость", uz: "Davomat" }) };
}

type Search = Promise<{ date?: string; lesson?: string }>;

export default async function StaffAttendance({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);

  const yearStart = data.quarters[0].start;
  const last = lastSchoolDay(data);
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= yearStart && sp.date <= data.today ? sp.date : last;
  const lessons = lessonsOn(data, date);

  // По умолчанию — идущий (или последний начавшийся) урок сегодня, иначе первый урок дня.
  const now = nowTashkentHM();
  const fallback = date === data.today ? ([...lessons].reverse().find((l) => l.start <= now) ?? lessons[0]) : lessons[0];
  const lesson = lessons.find((l) => String(l.period) === sp.lesson) ?? fallback;

  const prev = prevSchoolDay(data, date);
  const nextCand = nextSchoolDay(data, date);
  const next = nextCand !== date && nextCand <= data.today ? nextCand : null;
  const href = (d: string, p?: number) => `${base}/staff/attendance?date=${d}${p ? `&lesson=${p}` : ""}`;
  const className = tr(lang, data.classGroup.name);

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

  const base_: Record<string, AttendanceStatus> = {};
  if (lesson) for (const a of data.attendance) if (a.date === date && a.period === lesson.period) base_[a.studentId] = a.status;

  return (
    <>
      <PageTitle>{t({ ru: "Посещаемость", uz: "Davomat" })}</PageTitle>

      <div className="card card-pad mb-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="flex items-end gap-2">
          {arrow(prev, t({ ru: "Предыдущий учебный день", uz: "Oldingi o'quv kuni" }), I.ChevronLeft)}
          <DateNav label={t({ ru: "Дата", uz: "Sana" })} value={date} min={yearStart} max={data.today} hrefFor={`${base}/staff/attendance?date=`} />
          {arrow(next, t({ ru: "Следующий учебный день", uz: "Keyingi o'quv kuni" }), I.ChevronRight)}
        </div>
        <div className="min-w-[200px] flex-1 pb-1">
          <div className="text-[16px] font-bold first-letter:uppercase">{fmtDayLong(lang, date)}</div>
          <div className="text-[14px] text-muted">
            {className} ·{" "}
            {lessons.length ? t({ ru: `${lessons.length} ${plural(lessons.length, "урок", "урока", "уроков")}`, uz: `${lessons.length} ta dars` }) : t({ ru: "уроков нет", uz: "darslar yo'q" })}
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
            <div className="font-bold text-ink">{t(dayOffReason(date) ?? { ru: "Выходной", uz: "Dam olish kuni" })}</div>
            <div className="mt-1">{t({ ru: "В этот день уроков нет.", uz: "Bu kunda darslar yo'q." })}</div>
            <Link href={href(last)} className="mt-3 inline-flex min-h-10 items-center gap-1 font-bold text-pri-text hover:underline">
              {t({ ru: "К последнему учебному дню", uz: "Oxirgi o'quv kuniga" })}
              <I.ChevronRight size={16} />
            </Link>
          </Empty>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr] lg:items-start">
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible lg:pb-0" aria-label={t({ ru: "Уроки дня", uz: "Kun darslari" })}>
            {lessons.map((l) => {
              const s = subjectById(data, l.subjectId);
              const on = l.period === lesson.period;
              return (
                <Link
                  key={l.period}
                  href={href(date, l.period)}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-w-[190px] flex-none items-center gap-3 rounded-card border px-3 py-2.5 ${on ? "border-pri bg-pri-soft" : "border-line bg-surface hover:bg-surface-2"}`}
                >
                  <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[14px] font-extrabold ${on ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2"}`}>
                    {l.period}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-bold">
                      <SubjectDot subject={s} label={tr(lang, s.name)} />
                    </span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {l.start}–{l.end} · {t({ ru: `каб. ${l.room}`, uz: `${l.room}-xona` })}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
          <AttendanceRoster
            key={lessonKey(date, lesson.period)}
            lessonKey={lessonKey(date, lesson.period)}
            title={`${t({ ru: `${lesson.period} урок`, uz: `${lesson.period}-dars` })} · ${tr(lang, subjectById(data, lesson.subjectId).name)} · ${lesson.start}–${lesson.end}`}
            students={data.classGroup.students.map((s) => ({ id: s.id, name: `${s.lastName} ${s.firstName}` }))}
            base={base_}
          />
        </div>
      )}
    </>
  );
}
