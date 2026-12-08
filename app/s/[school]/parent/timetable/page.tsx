import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { DayOff, LessonRow, phaseOf, WEEKEND } from "@/components/student/bits";
import { fmtDayWd, fmtRange, isISODate, mondayOf, one, withQuery, type SearchParams } from "@/components/student/format";
import { ChangesBanner, ChangesProvider, ChangeWrap, ExtraLessons } from "@/components/student/LessonChanges";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, lessonsOn, nowTashkentHM, weekdayOf } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Расписание", uz: "Dars jadvali" }) };
}

// Расписание ребёнка по неделям (?week=YYYY-MM-DD): уроки, замены, контрольные и домашка к каждому дню.
export default async function ParentTimetable({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const now = nowTashkentHM();
  const path = `${base}/parent/timetable`;
  const thisMon = mondayOf(today);
  const defMon = weekdayOf(today) >= school.weekDays ? addDays(thisMon, 7) : thisMon;
  const weekRaw = one(sp.week);
  const week = isISODate(weekRaw) ? mondayOf(weekRaw) : defMon;
  const days = Array.from({ length: school.weekDays }, (_, i) => addDays(week, i));
  const rel = week === thisMon ? t({ ru: "Эта неделя", uz: "Shu hafta" }) : week === addDays(thisMon, 7) ? t({ ru: "Следующая неделя", uz: "Keyingi hafta" }) : week === addDays(thisMon, -7) ? t({ ru: "Прошлая неделя", uz: "O'tgan hafta" }) : null;
  const arrow = (to: string, dir: "prev" | "next", label: string) => (
    <Link href={withQuery(path, { week: to === defMon ? undefined : to })} className="btn btn-sec w-[42px] flex-none px-0" aria-label={label}>
      {dir === "prev" ? <I.ChevronLeft size={18} /> : <I.ChevronRight size={18} />}
    </Link>
  );

  return (
    <ChangesProvider classId={data.classGroup.id} seed={data.lessonChanges} teachers={Object.fromEntries(data.staff.map((x) => [x.id, x.name]))} subjects={Object.fromEntries(data.subjects.map((x) => [x.id, x.name]))}>
      <PageTitle
        actions={
          <div className="flex items-center gap-1.5">
            {arrow(addDays(week, -7), "prev", t({ ru: "Предыдущая неделя", uz: "Oldingi hafta" }))}
            <div className="min-w-[140px] px-1 text-center leading-tight">
              <div className="text-[15px] font-bold text-ink">{fmtRange(lang, days[0], days[days.length - 1])}</div>
              {rel && <div className="text-[12px] font-semibold text-muted">{rel}</div>}
            </div>
            {arrow(addDays(week, 7), "next", t({ ru: "Следующая неделя", uz: "Keyingi hafta" }))}
          </div>
        }
      >
        {t({ ru: "Расписание", uz: "Dars jadvali" })}
      </PageTitle>
      <ChangesBanner from={days[0]} to={days[days.length - 1]} className="mb-4" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {days.map((d) => {
          const lessons = lessonsOn(data, d);
          const hw = data.homework.filter((h) => h.due === d && h.assigned <= today).length;
          const controls = data.controls.filter((c) => c.date === d);
          return (
            <section key={d} className={`card p-4 ${d === today ? "ring-2 ring-pri" : ""}`} aria-label={fmtDayWd(lang, d)}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-bold text-ink">{fmtDayWd(lang, d)}</h2>
                {d === today && <span className="text-[12.5px] font-bold text-pri-text">{t({ ru: "Сегодня", uz: "Bugun" })}</span>}
              </div>
              {lessons.length ? (
                <ul className="-mx-2 flex flex-col">
                  {lessons.map((l) => (
                    <li key={l.period}>
                      <ChangeWrap date={d} period={l.period}>
                        <LessonRow
                          lesson={l}
                          data={data}
                          lang={lang}
                          phase={phaseOf(d, l, today, now)}
                          extra={
                            controls.some((c) => c.subjectId === l.subjectId) ? (
                              <span className="flex-none text-warn" title={t({ ru: "Контрольная", uz: "Nazorat ishi" })} aria-label={t({ ru: "Контрольная", uz: "Nazorat ishi" })}>
                                <I.Target size={17} />
                              </span>
                            ) : undefined
                          }
                        />
                      </ChangeWrap>
                    </li>
                  ))}
                </ul>
              ) : (
                <DayOff reason={dayOffReason(d) ?? WEEKEND} lang={lang} compact />
              )}
              <ExtraLessons date={d} bells={data.bells} />
              {(hw > 0 || controls.length > 0) && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2 text-[13px] text-muted">
                  {hw > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <I.Pencil size={14} />
                      {t({ ru: `${hw} ${plural(hw, "задание", "задания", "заданий")} к этому дню`, uz: `Shu kunga ${hw} ta vazifa` })}
                    </span>
                  )}
                  {controls.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-warn">
                      <I.Target size={14} />
                      {t({ ru: `${controls.length} ${plural(controls.length, "контрольная", "контрольные", "контрольных")}`, uz: `${controls.length} ta nazorat ishi` })}
                    </span>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </ChangesProvider>
  );
}
