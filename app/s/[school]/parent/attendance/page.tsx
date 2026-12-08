import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { EXCUSE_TYPE } from "@/components/parent/live";
import AbsenceExcuse from "@/components/student/AbsenceExcuse";
import { attendanceSummary, rateOf } from "@/components/student/attendance";
import AttendanceCalendar, { Legend } from "@/components/student/AttendanceCalendar";
import { AttChip, Chip } from "@/components/student/bits";
import { fmtDayWd, fmtPct, one, periodLabel, quarterLabel, type SearchParams } from "@/components/student/format";
import { Card, CardHead, Empty, LinkTabs, PageTitle, Stat } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { nowTashkentHM, subjectById, type AttendanceRecord } from "@/lib/data";
import { fmtDay, plural, tr, type L } from "@/lib/i18n";
import { excuseFor } from "@/lib/student/excuses";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Посещаемость", uz: "Davomat" }) };
}

// Посещаемость ребёнка: сводка четверти, календарь пропусков, пропуски по дням с причиной и справкой.
export default async function ParentAttendance({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("attendance")) notFound();
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const path = `${base}/parent/attendance`;
  const excusesOn = school.modules.includes("excuses");
  const excusesHref = `${base}/parent/excuses`;

  const started = data.quarters.filter((q) => q.start <= today);
  const defQ = started.find((q) => q.n === data.currentQuarter) ?? started[started.length - 1];
  const q = started.find((x) => x.n === Number(one(sp.q))) ?? defQ;
  const title = (
    <>
      <PageTitle>{t({ ru: "Посещаемость", uz: "Davomat" })}</PageTitle>
      <p className="-mt-3 mb-4 text-[14.5px] text-muted">
        {data.me.firstName} {data.me.lastName} · {t(data.classGroup.name)}
      </p>
    </>
  );
  if (!q)
    return (
      <>
        {title}
        <Card>
          <Empty icon={I.Calendar}>{t({ ru: "Учебный год ещё не начался", uz: "O'quv yili hali boshlanmagan" })}</Empty>
        </Card>
      </>
    );

  const to = q.end < today ? q.end : today;
  const sum = attendanceSummary(data, q.start, to, nowTashkentHM());
  const rateTone = sum.rate == null ? "ink" : sum.rate >= 0.95 ? "good" : sum.rate >= 0.85 ? "warn" : "bad";
  const excuses = data.excuses.filter((e) => e.studentId === data.me.id);
  const byDay = new Map<string, AttendanceRecord[]>();
  for (const r of [...sum.records].reverse()) byDay.set(r.date, [...(byDay.get(r.date) ?? []), r]);
  for (const [d, list] of byDay) byDay.set(d, list.sort((a, b) => a.period - b.period));
  const worst = data.subjects
    .map((s) => ({ s, c: sum.bySubject.get(s.id) }))
    .filter((x) => x.c && x.c.absent + x.c.excused > 0)
    .sort((a, b) => b.c!.absent + b.c!.excused - (a.c!.absent + a.c!.excused))
    .slice(0, 5);

  return (
    <>
      {title}
      {started.length > 1 && <LinkTabs items={started.map((x) => ({ href: x.n === defQ?.n ? path : `${path}?q=${x.n}`, label: quarterLabel(lang, x.n), on: x.n === q.n }))} />}

      <Card className="mb-4">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-bold text-ink-2">
            {quarterLabel(lang, q.n)}
            <span className="ml-2 font-semibold text-muted">
              {fmtDay(lang, q.start)} – {fmtDay(lang, to)}
            </span>
          </h2>
          {q.end >= today && <Chip tone="pri">{t({ ru: "Идёт сейчас", uz: "Hozir davom etmoqda" })}</Chip>}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          <Stat value={fmtPct(sum.rate)} label={t({ ru: "Посещено уроков", uz: "Qatnashilgan darslar" })} tone={rateTone} />
          <Stat value={sum.absent} label={t({ ru: "Без причины", uz: "Sababsiz" })} tone={sum.absent ? "bad" : "ink"} />
          <Stat value={sum.excused} label={t({ ru: "По уважительной", uz: "Sababli" })} />
          <Stat value={sum.late} label={t({ ru: "Опоздания", uz: "Kechikishlar" })} tone={sum.late ? "warn" : "ink"} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Calendar} title={t({ ru: "Календарь", uz: "Kalendar" })} />
            <AttendanceCalendar data={data} lang={lang} from={q.start} to={q.end} weekDays={school.weekDays} byDate={sum.byDate} />
            <Legend lang={lang} />
          </Card>
          {worst.length > 0 && (
            <Card>
              <CardHead icon={I.Table} title={t({ ru: "Больше всего пропусков", uz: "Eng ko'p qoldirilgan" })} />
              <ul className="flex flex-col gap-2">
                {worst.map(({ s, c }) => (
                  <li key={s.id} className="flex items-center gap-2 text-[14px]">
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-ink">{t(s.name)}</span>
                    <span className="flex-none tabular-nums text-muted">
                      {c!.absent + c!.excused} / {c!.held}
                    </span>
                    <span className="w-12 flex-none text-right font-bold tabular-nums text-ink-2">{fmtPct(rateOf(c!))}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card>
          <CardHead icon={I.Clock} title={t({ ru: "Пропуски и опоздания", uz: "Qoldirilgan darslar va kechikishlar" })} />
          {excusesOn && (
            <p className="mb-4 rounded-field bg-surface-2 px-3 py-2.5 text-[13.5px] text-ink-2">
              {t({ ru: "Пропуск без причины станет уважительным, когда классный руководитель примет справку. Подать её можно прямо из списка.", uz: "Sinf rahbari arizani qabul qilgach, sababsiz qoldirilgan dars sababli bo'ladi. Arizani ro'yxatdan to'g'ridan-to'g'ri berish mumkin." })}
            </p>
          )}
          {byDay.size ? (
            <ol className="flex flex-col gap-4">
              {[...byDay].map(([date, recs]) => {
                const day = sum.byDate.get(date);
                const wholeDay = day && day.absent + day.excused === day.held;
                const absent = recs.filter((r) => r.status === "absent");
                const missed = recs.filter((r) => r.status !== "late");
                const ex = missed.length ? excuseFor(excuses, date, missed.map((r) => r.period)) : undefined;
                return (
                  <li key={date} id={`att-${date}`} className="scroll-mt-24">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold text-ink">{fmtDayWd(lang, date)}</span>
                      {wholeDay && <span className="text-[12.5px] font-semibold text-muted">{t({ ru: "весь день", uz: "kun bo'yi" })}</span>}
                      {ex && ex.status === "approved" && <span className="text-[12.5px] font-semibold text-muted">· {t(EXCUSE_TYPE[ex.type])}</span>}
                      {excusesOn && absent.length > 0 && (
                        <span className="ml-auto">
                          <AbsenceExcuse studentId={data.me.id} seed={excuses} date={date} periods={wholeDay ? [] : absent.map((r) => r.period)} href={excusesHref} />
                        </span>
                      )}
                    </div>
                    <ul className="flex flex-col divide-y divide-line rounded-field bg-surface-2 px-3">
                      {recs.map((r) => {
                        const s = subjectById(data, r.subjectId);
                        return (
                          <li key={r.period} className="flex items-center gap-2.5 py-2">
                            <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface text-[12px] font-bold tabular-nums text-muted" aria-label={periodLabel(lang, r.period)}>
                              {r.period}
                            </span>
                            <span className="flex min-w-0 flex-1 items-center gap-2 text-[14px] text-ink">
                              <span className="h-2 w-2 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
                              <span className="truncate">{t(s.name)}</span>
                            </span>
                            <AttChip status={r.status} lang={lang} />
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ol>
          ) : (
            <Empty>{t({ ru: "В этой четверти ни одного пропуска и опоздания.", uz: "Bu chorakda birorta ham qoldirilgan dars va kechikish yo'q." })}</Empty>
          )}
          {excusesOn && (
            <Link href={excusesHref} className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-bold text-pri-text hover:underline">
              <I.FileText size={16} />
              {t({ ru: `Все справки (${excuses.length} ${plural(excuses.length, "справка", "справки", "справок")})`, uz: `Barcha arizalar (${excuses.length} ta)` })}
              <I.ChevronRight size={15} />
            </Link>
          )}
        </Card>
      </div>
    </>
  );
}
