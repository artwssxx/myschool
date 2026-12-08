import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { I } from "@/components/icons";
import { PageTitle } from "@/components/ui";
import { DayOff, LessonRow, phaseOf, WEEKEND } from "@/components/student/bits";
import { fmtDayWd, fmtRange, isISODate, mondayOf, one, roomLabel, shortName, withQuery, type SearchParams } from "@/components/student/format";
import LessonSheet from "@/components/student/LessonSheet";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, lessonsOn, nextSchoolDay, nowTashkentHM, subjectById, teacherName, weekdayOf, type Lesson, type SchoolData } from "@/lib/data";
import { fmtDay, plural, tr, WEEKDAYS, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Расписание", uz: "Dars jadvali" }) };
}

export default async function Timetable({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const now = nowTashkentHM();
  const path = `${base}/app/timetable`;

  // Неделя: из адреса (понедельник) или текущая; в выходные — следующая.
  const thisMon = mondayOf(today);
  const defMon = weekdayOf(today) >= school.weekDays ? addDays(thisMon, 7) : thisMon;
  const weekRaw = one(sp.week);
  const week = isISODate(weekRaw) ? mondayOf(weekRaw) : defMon;
  const weekQ = week === defMon ? undefined : week;
  const days = Array.from({ length: school.weekDays }, (_, i) => addDays(week, i));
  const byDay = new Map(days.map((d) => [d, lessonsOn(data, d)]));

  const dayRaw = one(sp.day);
  const selDay = dayRaw && days.includes(dayRaw) ? dayRaw : days.includes(today) ? today : (days.find((d) => byDay.get(d)!.length) ?? days[0]);
  const nextDay = nextSchoolDay(data, selDay);

  // Открытый урок: ?lesson=YYYY-MM-DD:N
  const m = /^(\d{4}-\d{2}-\d{2}):(\d{1,2})$/.exec(one(sp.lesson) ?? "");
  const open = m && isISODate(m[1]) ? { date: m[1], lesson: lessonsOn(data, m[1]).find((l) => l.period === Number(m[2])) } : null;
  const openKey = open?.lesson ? `${open.date}:${open.lesson.period}` : null;

  const lessonHref = (d: string, l: Lesson) => withQuery(path, { week: weekQ, day: d, lesson: `${d}:${l.period}` });
  const relWeek =
    week === thisMon ? t({ ru: "Эта неделя", uz: "Shu hafta" }) : week === addDays(thisMon, 7) ? t({ ru: "Следующая неделя", uz: "Keyingi hafta" }) : week === addDays(thisMon, -7) ? t({ ru: "Прошлая неделя", uz: "O'tgan hafta" }) : null;

  const maxPeriod = Math.max(...data.timetable.map((l) => l.period));
  const bells = data.bells.filter((b) => b.period <= maxPeriod);
  const marks = (d: string, l: Lesson) => <LessonMarks data={data} lang={lang} date={d} lesson={l} />;

  const nav = (
    <div className="flex items-center gap-1.5">
      <Link href={withQuery(path, { week: addDays(week, -7) })} className="btn btn-sec w-[42px] px-0" aria-label={t({ ru: "Предыдущая неделя", uz: "Oldingi hafta" })}>
        <I.ChevronLeft size={18} />
      </Link>
      <div className="min-w-[148px] px-1 text-center leading-tight">
        <div className="text-[15px] font-bold text-ink">{fmtRange(lang, days[0], days[days.length - 1])}</div>
        {relWeek && <div className="text-[12px] font-semibold text-muted">{relWeek}</div>}
      </div>
      <Link href={withQuery(path, { week: addDays(week, 7) })} className="btn btn-sec w-[42px] px-0" aria-label={t({ ru: "Следующая неделя", uz: "Keyingi hafta" })}>
        <I.ChevronRight size={18} />
      </Link>
      {week !== defMon && (
        <Link href={path} className="btn btn-ghost px-3">
          {t({ ru: "Сегодня", uz: "Bugun" })}
        </Link>
      )}
    </div>
  );

  return (
    <>
      <PageTitle actions={nav}>{t({ ru: "Расписание", uz: "Dars jadvali" })}</PageTitle>

      {/* Телефон: дни вкладками */}
      <div className="md:hidden">
        <nav className="mb-4 grid gap-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }} aria-label={t({ ru: "Дни недели", uz: "Hafta kunlari" })}>
          {days.map((d) => (
            <Link
              key={d}
              href={withQuery(path, { week: weekQ, day: d })}
              scroll={false}
              aria-current={d === selDay ? "page" : undefined}
              className="tab flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 leading-none"
            >
              <span className="text-[11px] font-bold uppercase">{WEEKDAYS_SHORT[lang][weekdayOf(d)]}</span>
              <span className="text-[17px] font-extrabold tabular-nums">{Number(d.slice(8))}</span>
              <span className={`h-1 w-1 rounded-full ${d === today ? "bg-current" : "bg-transparent"}`} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <section className="card card-pad">
          <DayHead lang={lang} date={selDay} today={today} count={byDay.get(selDay)!.length} />
          <DayLessons data={data} lang={lang} date={selDay} lessons={byDay.get(selDay)!} now={now} href={lessonHref} marks={marks} />
          {!byDay.get(selDay)!.length && nextDay !== selDay && (
            <Link
              href={withQuery(path, { week: mondayOf(nextDay) === defMon ? undefined : mondayOf(nextDay), day: nextDay })}
              scroll={false}
              className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-field border border-line-2 px-3.5 py-2.5 text-[14px] font-semibold text-ink hover:bg-surface-2"
            >
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold text-muted">{t({ ru: "Следующий учебный день", uz: "Keyingi o'quv kuni" })}</span>
                {fmtDayWd(lang, nextDay)}
              </span>
              <I.ChevronRight size={18} />
            </Link>
          )}
        </section>
      </div>

      {/* Планшет и узкий компьютер: карточки дней */}
      <div className="hidden grid-cols-2 gap-4 md:grid xl:hidden">
        {days.map((d) => (
          <section key={d} className={`card card-pad ${d === today ? "ring-2 ring-pri" : ""}`}>
            <DayHead lang={lang} date={d} today={today} count={byDay.get(d)!.length} />
            <DayLessons data={data} lang={lang} date={d} lessons={byDay.get(d)!} now={now} href={lessonHref} marks={marks} />
          </section>
        ))}
      </div>

      {/* Компьютер: сетка «звонки × дни» */}
      <div className="card hidden overflow-hidden xl:block">
        <div className="grid" style={{ gridTemplateColumns: `84px repeat(${days.length}, minmax(0, 1fr))` }}>
          <div style={{ gridRow: 1, gridColumn: 1 }} />
          {days.map((d, di) => (
            <div key={d} style={{ gridRow: 1, gridColumn: di + 2 }} className={`border-l border-line px-3 py-3 ${d === today ? "bg-pri-soft" : ""}`}>
              <div className={`text-[12px] font-bold uppercase tracking-wide ${d === today ? "text-pri-text" : "text-muted"}`}>
                {d === today ? t({ ru: "Сегодня", uz: "Bugun" }) : WEEKDAYS[lang][weekdayOf(d)]}
              </div>
              <div className="text-[15px] font-bold text-ink">{d === today ? fmtDayWd(lang, d) : fmtDay(lang, d)}</div>
            </div>
          ))}
          {bells.map((b, bi) => (
            <Fragment key={b.period}>
              <div style={{ gridRow: bi + 2, gridColumn: 1 }} className="border-t border-line px-3 py-2.5">
                <div className="text-[15px] font-extrabold text-ink">{b.period}</div>
                <div className="text-[12px] leading-tight text-muted tabular-nums">
                  {b.start}
                  <br />
                  {b.end}
                </div>
              </div>
              {days.map((d, di) => {
                const list = byDay.get(d)!;
                if (!list.length) return null;
                const l = list.find((x) => x.period === b.period);
                const cellCls = `border-l border-t border-line ${d === today ? "bg-pri-soft/40" : ""}`;
                if (!l) return <div key={d} style={{ gridRow: bi + 2, gridColumn: di + 2 }} className={cellCls} />;
                const s = subjectById(data, l.subjectId);
                const phase = phaseOf(d, l, today, now);
                const sel = openKey === `${d}:${l.period}`;
                return (
                  <div key={d} style={{ gridRow: bi + 2, gridColumn: di + 2 }} className={`${cellCls} p-1`}>
                    <Link
                      href={lessonHref(d, l)}
                      scroll={false}
                      className={`relative flex h-full flex-col gap-0.5 rounded-field py-2 pl-4 pr-2 hover:bg-surface-2 ${phase === "now" ? "bg-pri-soft ring-2 ring-pri" : sel ? "bg-surface-2 ring-2 ring-line-2" : ""}`}
                    >
                      <span className="absolute inset-y-2 left-1.5 w-[3px] rounded-full" style={{ background: s.color }} aria-hidden="true" />
                      <span className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink hyphens-auto [overflow-wrap:anywhere]">{t(s.name)}</span>
                      <span className="truncate text-[12px] text-muted">{t(roomLabel(l.room))}</span>
                      <span className="flex items-center justify-between gap-1 text-[12px] text-muted">
                        <span className="truncate">{shortName(teacherName(data, l.teacherId))}</span>
                        <LessonMarks data={data} lang={lang} date={d} lesson={l} />
                      </span>
                    </Link>
                  </div>
                );
              })}
            </Fragment>
          ))}
          {days.map((d, di) =>
            byDay.get(d)!.length ? null : (
              <div key={`off-${d}`} style={{ gridRow: `2 / span ${bells.length}`, gridColumn: di + 2 }} className="flex flex-col items-center justify-center gap-2 border-l border-t border-line bg-surface-2 px-3 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-chip bg-acc-soft text-acc-text">
                  <I.Calendar size={19} />
                </span>
                <span className="text-[14px] font-semibold text-ink">{t(dayOffReason(d) ?? WEEKEND)}</span>
                <span className="text-[12px] text-muted">{t({ ru: "Уроков нет", uz: "Darslar yo'q" })}</span>
              </div>
            ),
          )}
        </div>
      </div>

      {open?.lesson && (
        <LessonSheet
          data={data}
          lang={lang}
          lesson={open.lesson}
          date={open.date}
          now={now}
          closeHref={withQuery(path, { week: weekQ, day: dayRaw && days.includes(dayRaw) ? dayRaw : undefined })}
          links={{
            homework: school.modules.includes("homework") ? `${base}/app/homework` : undefined,
            marks: school.modules.includes("marks") ? `${base}/app/marks` : undefined,
          }}
        />
      )}
    </>
  );
}

function DayHead({ lang, date, today, count }: { lang: Lang; date: string; today: string; count: number }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <h2 className="text-[16px] font-bold text-ink">
        {WEEKDAYS[lang][weekdayOf(date)]}
        <span className="ml-2 text-[14px] font-semibold text-muted">{fmtDay(lang, date)}</span>
      </h2>
      {date === today ? (
        <span className="chip bg-pri text-pri-ink">{tr(lang, { ru: "Сегодня", uz: "Bugun" })}</span>
      ) : count > 0 ? (
        <span className="text-[13px] text-muted">{tr(lang, { ru: `${count} ${plural(count, "урок", "урока", "уроков")}`, uz: `${count} ta dars` })}</span>
      ) : null}
    </div>
  );
}

function DayLessons({ data, lang, date, lessons, now, href, marks }: { data: SchoolData; lang: Lang; date: string; lessons: Lesson[]; now: string; href: (d: string, l: Lesson) => string; marks: (d: string, l: Lesson) => React.ReactNode }) {
  if (!lessons.length) return <DayOff reason={dayOffReason(date) ?? WEEKEND} lang={lang} />;
  return (
    <div className="-mx-2 flex flex-col">
      {lessons.map((l) => (
        <LessonRow key={l.period} lesson={l} data={data} lang={lang} phase={phaseOf(date, l, data.today, now)} href={href(date, l)} extra={marks(date, l)} />
      ))}
    </div>
  );
}

/** Значки урока: контрольная и домашнее задание к нему. */
function LessonMarks({ data, lang, date, lesson }: { data: SchoolData; lang: Lang; date: string; lesson: Lesson }) {
  const control = data.controls.some((c) => c.date === date && c.subjectId === lesson.subjectId);
  const hw = data.homework.some((h) => h.due === date && h.subjectId === lesson.subjectId && h.assigned <= data.today);
  if (!control && !hw) return null;
  return (
    <span className="flex flex-none items-center gap-1">
      {control && (
        <span className="text-warn" role="img" aria-label={tr(lang, { ru: "Контрольная работа", uz: "Nazorat ishi" })} title={tr(lang, { ru: "Контрольная работа", uz: "Nazorat ishi" })}>
          <I.Alert size={15} />
        </span>
      )}
      {hw && (
        <span className="text-muted" role="img" aria-label={tr(lang, { ru: "Есть домашнее задание", uz: "Uy vazifasi bor" })} title={tr(lang, { ru: "Есть домашнее задание", uz: "Uy vazifasi bor" })}>
          <I.Pencil size={15} />
        </span>
      )}
    </span>
  );
}
