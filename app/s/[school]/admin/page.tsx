import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { FocusDayCard, LiveTiles, type OverviewLiveProps } from "@/components/admin/OverviewLive";
import { Avatar, Badge, Bars, Columns, EmptyRow } from "@/components/admin/ui";
import { CardHead, PageTitle } from "@/components/ui";
import { attendanceFor, groupAttendance, lastSchoolDays, missingBy, totalRate } from "@/lib/admin/attendance";
import { adminCtx } from "@/lib/admin/ctx";
import { dirOf } from "@/lib/admin/dir";
import { overloadedDays, schoolExams } from "@/lib/admin/exams";
import { daysBetween, num, pct, shortName } from "@/lib/admin/format";
import { avgByGrade, RISK_LABEL } from "@/lib/admin/school";
import { adminChangesSeed } from "@/lib/admin/changes";
import { schoolExcuses } from "@/lib/admin/seed";
import { isSchoolDay } from "@/lib/admin/timetable";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, HOLIDAYS, weekdayOf } from "@/lib/data";
import { fmtDay, fmtDayLong, tr, WEEKDAYS, WEEKDAYS_SHORT, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Обзор школы", uz: "Maktab sharhi" }) };
}

const WD_ACC_RU = ["понедельник", "вторник", "среду", "четверг", "пятницу", "субботу", "воскресенье"];

export default async function AdminOverview({ params }: { params: SchoolParams }) {
  const { school, lang, data, sch, ad, root } = await adminCtx(params);
  const t = (s: L) => tr(lang, s);
  const today = data.today;

  // День, на который смотрим: сегодня, если учебный, иначе ближайший учебный.
  const todayStudy = isSchoolDay(today, school.weekDays);
  let focus = today;
  for (let i = 1; !todayStudy && i < 40; i++) {
    const d = addDays(today, i);
    if (isSchoolDay(d, school.weekDays)) {
      focus = d;
      break;
    }
  }
  const gap = daysBetween(today, focus);
  const focusLabel: L =
    gap === 0 ? { ru: "сегодня", uz: "bugun" } : gap === 1 ? { ru: "завтра", uz: "ertaga" } : { ru: `в ${WD_ACC_RU[weekdayOf(focus)]}`, uz: WEEKDAYS.uz[weekdayOf(focus)].toLowerCase() };
  const template = ad.tt.lessons.filter((l) => l.weekday === weekdayOf(focus));

  // Посещаемость за последнюю учебную неделю и не отмеченные уроки.
  const week = lastSchoolDays(today, school.weekDays, school.weekDays, false);
  const att = attendanceFor(data, sch, ad, week[0], week[week.length - 1]);
  const byDay = groupAttendance(att, "date").sort((a, b) => a.key.localeCompare(b.key));
  const total = totalRate(att);
  const missing = missingBy(att, "class");

  const grades = avgByGrade(ad.classes);
  const risk = [...ad.students].filter((s) => s.risk.length).sort((a, b) => b.risk.length - a.risk.length || (a.avg ?? 5) - (b.avg ?? 5));
  const className = (id: string) => t(data.classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });

  // Ближайшие события: мероприятия, праздники, конец четверти, перегруженные контрольными дни.
  type Ev = { date: string; title: L; sub?: L; icon: (p: { size?: number }) => React.ReactNode; tone: "pri" | "acc" | "warn" | "muted" };
  const horizon = addDays(today, 21);
  const events: Ev[] = [
    ...data.events.filter((e) => e.date >= today && e.date <= horizon).map((e): Ev => ({ date: e.date, title: e.title, sub: { ru: `${e.time}, ${e.place.ru}`, uz: `${e.time}, ${e.place.uz}` }, icon: I.Star, tone: "pri" })),
    ...Object.entries(HOLIDAYS)
      .filter(([d]) => d > today && d <= horizon)
      .map(([d, name]): Ev => ({ date: d, title: name, sub: { ru: "Выходной, уроков нет", uz: "Dam olish kuni, darslar yo'q" }, icon: I.Calendar, tone: "acc" })),
    ...(ad.quarter.end >= today && ad.quarter.end <= horizon ? [{ date: ad.quarter.end, title: { ru: `Конец ${ad.quarter.n}-й четверти`, uz: `${ad.quarter.n}-chorak yakuni` }, sub: { ru: "Четвертные оценки — до конца дня", uz: "Chorak baholari — kun oxirigacha" }, icon: I.Award, tone: "acc" } as Ev] : []),
    ...overloadedDays(schoolExams(data, sch, ad))
      .filter((o) => o.date >= today)
      .map((o): Ev => ({ date: o.date, title: { ru: `${className(o.classId)}: ${o.count} контрольные в один день`, uz: `${className(o.classId)}: bir kunda ${o.count} ta nazorat ishi` }, sub: { ru: "Больше двух — перенесите одну", uz: "Ikkitadan ortiq — bittasini ko'chiring" }, icon: I.Alert, tone: "warn" })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const live: OverviewLiveProps = {
    root,
    focusDay: focus,
    focusLabel,
    weekDays: school.weekDays,
    bells: data.bells,
    template,
    changesSeed: adminChangesSeed(data, ad, school.weekDays),
    excusesSeed: [...data.excuses, ...schoolExcuses(sch.slug, data, ad)],
    feedbackSeed: data.feedback,
    dir: dirOf(data, ad),
    missing: { lessons: att.missing.length, classes: missing.length },
  };
  const off = dayOffReason(today);

  return (
    <>
      <PageTitle>{t({ ru: "Обзор школы", uz: "Maktab sharhi" })}</PageTitle>

      <section className="card card-pad mb-4 flex flex-wrap items-center gap-4">
        <span className={`flex h-12 w-12 flex-none items-center justify-center rounded-chip ${todayStudy ? "bg-pri-soft text-pri-text" : "bg-acc-soft text-acc-text"}`}>
          <I.Calendar size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Сегодня", uz: "Bugun" })}</div>
          <div className="h-display text-[21px] first-letter:uppercase">{fmtDayLong(lang, today)}</div>
          <div className="mt-0.5 text-[14.5px] text-ink-2">
            {todayStudy
              ? t({ ru: `Учебный день: ${template.length} уроков по расписанию.`, uz: `O'quv kuni: jadval bo'yicha ${template.length} ta dars.` })
              : t({
                  ru: `${off ? off.ru : "Выходной"} — уроков нет. Ближайший учебный день — ${fmtDayLong("ru", focus).toLowerCase()}.`,
                  uz: `${off ? off.uz : "Dam olish kuni"} — darslar yo'q. Eng yaqin o'quv kuni — ${fmtDayLong("uz", focus)}.`,
                })}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${root}/changes?date=${focus}`} className="btn btn-sec">
            <I.Swap size={17} />
            {t({ ru: "Замены", uz: "Almashtirishlar" })}
          </Link>
          <Link href={`${root}/timetable`} className="btn btn-sec">
            <I.Calendar size={17} />
            {t({ ru: "Расписание", uz: "Jadval" })}
          </Link>
        </div>
      </section>

      <LiveTiles {...live} />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <FocusDayCard {...live} />

        <section className="card card-pad min-w-0">
          <CardHead icon={I.Activity} title={t({ ru: "Посещаемость школы за неделю", uz: "Maktabning haftalik davomati" })} href={`${root}/reports`} more={t({ ru: "Отчёт", uz: "Hisobot" })} />
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="h-display text-[34px] tabular-nums">{pct(total.rate)}</span>
            <span className="text-[13.5px] text-muted">
              {t({ ru: `${week.length} учебных дней, ${total.absent + total.excused} пропусков (${total.excused} по справке)`, uz: `${week.length} o'quv kuni, ${total.absent + total.excused} ta qoldirish (${total.excused} tasi ariza bilan)` })}
            </span>
          </div>
          <div className="mb-1 text-[12.5px] font-semibold text-muted">{t({ ru: "Пропущено уроков по дням, % от всех", uz: "Kunlar bo'yicha qoldirilgan darslar, %" })}</div>
          <Columns
            label={t({ ru: "Пропуски по дням", uz: "Kunlar bo'yicha qoldirishlar" })}
            items={byDay.map((d) => ({ key: d.key, label: WEEKDAYS_SHORT[lang][weekdayOf(d.key)], sub: fmtDay(lang, d.key, true), value: Math.round((100 - d.rate) * 10) / 10 }))}
            format={(v) => `${num(v, 1)}%`}
            height={130}
          />
        </section>

        <section className="card card-pad min-w-0">
          <CardHead icon={I.Chart} title={t({ ru: "Средний балл по параллелям", uz: "Parallellar bo'yicha o'rtacha baho" })} href={`${root}/reports?tab=academic`} more={t({ ru: "Успеваемость", uz: "O'zlashtirish" })} />
          <Bars
            label={t({ ru: "Средний балл по параллелям", uz: "Parallellar bo'yicha o'rtacha baho" })}
            max={5}
            format={(v) => num(v)}
            items={grades.map((g) => ({ key: String(g.grade), label: t({ ru: `${g.grade} классы · ${g.size} уч.`, uz: `${g.grade}-sinflar · ${g.size} o'q.` }), value: g.avg }))}
          />
          <p className="mt-3 text-[12.5px] text-muted">{t({ ru: `${ad.quarter.n}-я четверть, по всем оценкам; контрольные весят вдвое.`, uz: `${ad.quarter.n}-chorak, barcha baholar bo'yicha; nazorat ishlari ikki baravar.` })}</p>
        </section>

        <section className="card card-pad min-w-0">
          <CardHead icon={I.Alert} title={t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })} href={`${root}/reports?tab=missing`} more={t({ ru: "Все", uz: "Barchasi" })} />
          {missing.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
              {missing.slice(0, 6).map((m) => {
                const teachers = [...new Set(m.lessons.map((l) => l.teacherId))].map((id) => shortName(data.staff.find((s) => s.id === id)?.name ?? ""));
                return (
                  <li key={m.key} className="flex items-center gap-3 rounded-field px-2 py-2">
                    <span className="min-w-[3.4rem] font-bold text-ink">{className(m.key)}</span>
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-muted">{teachers.join(", ")}</span>
                    <Badge tone="warn">{t({ ru: `${m.count} ур.`, uz: `${m.count} dars` })}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyRow>{t({ ru: "Все уроки за неделю отмечены.", uz: "Haftadagi barcha darslar belgilangan." })}</EmptyRow>
          )}
        </section>

        <section className="card card-pad min-w-0">
          <CardHead icon={I.Target} title={t({ ru: `Ученики в зоне риска · ${risk.length}`, uz: `Xavf guruhidagi o'quvchilar · ${risk.length}` })} href={`${root}/students?risk=1`} more={t({ ru: "Все", uz: "Barchasi" })} />
          <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
            {risk.slice(0, 6).map((s) => (
              <li key={s.id}>
                <Link href={`${root}/students/${s.id}`} className="flex items-start gap-3 rounded-field px-2 py-2 hover:bg-surface-2">
                  <Avatar name={`${s.firstName} ${s.lastName}`} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold text-ink">
                      {s.lastName} {s.firstName}
                    </span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {className(s.classId)} · {t({ ru: "средний", uz: "o'rtacha" })} {num(s.avg)} · {t({ ru: "посещаемость", uz: "davomat" })} {pct(s.attendance)}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {s.risk.map((r) => (
                        <Badge key={r} tone="bad">
                          {t(RISK_LABEL[r])}
                        </Badge>
                      ))}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card card-pad min-w-0">
          <CardHead icon={I.Star} title={t({ ru: "Ближайшие события", uz: "Yaqin tadbirlar" })} />
          {events.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
              {events.slice(0, 7).map((e, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="w-14 flex-none pt-0.5 text-center leading-tight">
                    <span className="block text-[17px] font-extrabold tabular-nums text-ink">{Number(e.date.slice(8))}</span>
                    <span className="block text-[11.5px] font-semibold uppercase text-muted">{fmtDay(lang, e.date, true).replace(/^\d+[-\s]?/, "")}</span>
                  </span>
                  <span className={`mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-chip ${e.tone === "warn" ? "bg-warn-soft text-warn" : e.tone === "acc" ? "bg-acc-soft text-acc-text" : "bg-pri-soft text-pri-text"}`}>
                    <e.icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold text-ink">{t(e.title)}</span>
                    {e.sub && <span className="block text-[12.5px] text-muted">{t(e.sub)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow icon={I.Calendar}>{t({ ru: "В ближайшие три недели событий нет.", uz: "Keyingi uch haftada tadbirlar yo'q." })}</EmptyRow>
          )}
        </section>
      </div>
    </>
  );
}
