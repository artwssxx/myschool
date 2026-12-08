import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import TimetableView from "@/components/staff/TimetableView";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, nowTashkentHM } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { fmtRange, isISODate, mondayOf, weekDates } from "@/lib/staff/format";
import { mainHomework, otherHomework, untakenSeed } from "@/lib/staff/records";
import { isStudyDay, teacherChangesSeed, teacherLessonsOn, weekDaysOf } from "@/lib/staff/schedule";
import { staffDict } from "@/lib/staff/view";

// Расписание учителя: неделя (?week=понедельник) сеткой на компьютере, на телефоне — день (?day=).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Расписание", uz: "Dars jadvali" }) };
}

type Search = Promise<{ week?: string; day?: string }>;

export default async function StaffTimetable({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const thisMonday = mondayOf(today);
  const monday = isISODate(sp.week) ? mondayOf(sp.week) : thisMonday;
  const days = weekDates(monday, weekDaysOf(data));
  const lessons = days.map((d) => teacherLessonsOn(data, d));
  const offs = days.map((d) => (isStudyDay(data, d) ? null : (dayOffReason(d) ?? { ru: "Выходной", uz: "Dam olish kuni" })));
  const firstStudy = days.find((d, i) => d >= today && lessons[i].length) ?? days.find((_, i) => lessons[i].length) ?? days[0];
  const day = isISODate(sp.day) && days.includes(sp.day) ? sp.day : days.includes(today) && isStudyDay(data, today) ? today : firstStudy;
  const href = (w: string, d?: string) => `${base}/staff/timetable?week=${w}${d ? `&day=${d}` : ""}`;
  const total = lessons.reduce((s, x) => s + x.length, 0);

  return (
    <>
      <PageTitle>{t({ ru: "Расписание", uz: "Dars jadvali" })}</PageTitle>
      <div className="card card-pad mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Link href={href(addDays(monday, -7))} className="btn btn-sec w-11 flex-none px-0" aria-label={t({ ru: "Предыдущая неделя", uz: "Oldingi hafta" })} scroll={false}>
            <I.ChevronLeft size={19} />
          </Link>
          <div className="min-w-[150px] text-center">
            <div className="text-[16px] font-bold">{fmtRange(lang, days[0], days[days.length - 1])}</div>
            <div className="text-[12.5px] text-muted">
              {monday === thisMonday ? t({ ru: "Эта неделя", uz: "Shu hafta" }) : monday < thisMonday ? t({ ru: "Прошедшая неделя", uz: "O'tgan hafta" }) : t({ ru: "Следующая неделя", uz: "Keyingi hafta" })} ·{" "}
              {t({ ru: `${total} ур.`, uz: `${total} ta dars` })}
            </div>
          </div>
          <Link href={href(addDays(monday, 7))} className="btn btn-sec w-11 flex-none px-0" aria-label={t({ ru: "Следующая неделя", uz: "Keyingi hafta" })} scroll={false}>
            <I.ChevronRight size={19} />
          </Link>
        </div>
        {monday !== thisMonday && (
          <Link href={href(thisMonday)} className="btn btn-ghost" scroll={false}>
            <I.Calendar size={18} />
            {t({ ru: "К этой неделе", uz: "Shu haftaga" })}
          </Link>
        )}
      </div>
      <TimetableView
        dict={staffDict(data)}
        now={nowTashkentHM()}
        days={days}
        lessons={lessons}
        offs={offs}
        day={day}
        dayHrefs={days.map((d) => href(monday, d))}
        untaken={[...untakenSeed(data)]}
        changesSeed={teacherChangesSeed(data)}
        hwMain={mainHomework(data).filter((h) => h.assigned >= days[0] && h.assigned <= days[days.length - 1])}
        hwOther={otherHomework(data).filter((h) => h.assigned >= days[0] && h.assigned <= days[days.length - 1])}
      />
    </>
  );
}
