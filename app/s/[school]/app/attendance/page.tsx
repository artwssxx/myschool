import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { Card, CardHead, Empty, LinkTabs, PageTitle, Stat } from "@/components/ui";
import { attendanceSummary, rateOf } from "@/components/student/attendance";
import AttendanceCalendar, { Legend } from "@/components/student/AttendanceCalendar";
import AbsenceExcuse from "@/components/student/AbsenceExcuse";
import { AttChip, Chip } from "@/components/student/bits";
import WorkOffList from "@/components/student/WorkOffList";
import { fmtDayWd, fmtPct, one, periodLabel, quarterLabel, type SearchParams } from "@/components/student/format";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { fmtDay, plural, tr, type L } from "@/lib/i18n";
import { nowTashkentHM, subjectById, type AttendanceRecord } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Посещаемость", uz: "Davomat" }) };
}

export default async function AttendancePage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const path = `${base}/app/attendance`;
  const app = `${base}/app`;
  const excusesOn = school.modules.includes("excuses");
  const workOffsOn = school.modules.includes("workoffs");

  const started = data.quarters.filter((q) => q.start <= today);
  const defQ = started.find((q) => q.n === data.currentQuarter) ?? started[started.length - 1];
  const qn = Number(one(sp.q));
  const q = started.find((x) => x.n === qn) ?? defQ;

  const title = <PageTitle>{t({ ru: "Посещаемость", uz: "Davomat" })}</PageTitle>;
  if (!q) {
    return (
      <>
        {title}
        <Card>
          <Empty icon={I.Calendar}>{t({ ru: "Учебный год ещё не начался", uz: "O'quv yili hali boshlanmagan" })}</Empty>
        </Card>
      </>
    );
  }

  const to = q.end < today ? q.end : today;
  const sum = attendanceSummary(data, q.start, to, nowTashkentHM());
  const missed = sum.absent + sum.excused;
  const rateTone = sum.rate == null ? "ink" : sum.rate >= 0.95 ? "good" : sum.rate >= 0.85 ? "warn" : "bad";

  const subjects = data.subjects.filter((s) => sum.bySubject.get(s.id)?.held);
  const myExcuses = data.excuses.filter((e) => e.studentId === data.me.id);
  const myWorkOffs = data.workOffs.filter((w) => w.studentId === data.me.id);
  const byDay = new Map<string, AttendanceRecord[]>();
  for (const r of [...sum.records].reverse()) {
    const list = byDay.get(r.date);
    if (list) list.unshift(r);
    else byDay.set(r.date, [r]);
  }

  return (
    <>
      {title}
      {started.length > 1 && (
        <LinkTabs items={started.map((x) => ({ href: x.n === defQ?.n ? path : `${path}?q=${x.n}`, label: quarterLabel(lang, x.n), on: x.n === q.n }))} />
      )}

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
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
          <Stat value={fmtPct(sum.rate)} label={t({ ru: "Посещено уроков", uz: "Qatnashilgan darslar" })} tone={rateTone} />
          <Stat value={sum.held} label={t({ ru: plural(sum.held, "Урок прошёл", "Урока прошло", "Уроков прошло"), uz: "O'tilgan darslar" })} />
          <Stat value={missed} label={t({ ru: "Пропущено", uz: "Qoldirilgan" })} tone={sum.absent ? "bad" : "ink"} />
          <Stat value={sum.excused} label={t({ ru: "По уважительной причине", uz: "Sababli" })} />
          <Stat value={sum.late} label={t({ ru: "Опоздания", uz: "Kechikishlar" })} tone={sum.late ? "warn" : "ink"} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Table} title={t({ ru: "По предметам", uz: "Fanlar bo'yicha" })} />
            {subjects.length ? (
              <div className="-mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[480px] text-[14px]">
                  <thead>
                    <tr className="border-b border-line text-left text-[12.5px] whitespace-nowrap text-muted">
                      <th className="py-2 pr-3 font-bold">{t({ ru: "Предмет", uz: "Fan" })}</th>
                      <th className="px-2 py-2 text-right font-bold">{t({ ru: "Уроков", uz: "Darslar" })}</th>
                      <th className="px-2 py-2 text-right font-bold">{t({ ru: "Без прич.", uz: "Sababsiz" })}</th>
                      <th className="px-2 py-2 text-right font-bold">{t({ ru: "Уважит.", uz: "Sababli" })}</th>
                      <th className="px-2 py-2 text-right font-bold">{t({ ru: "Опозд.", uz: "Kechikish" })}</th>
                      <th className="py-2 pl-3 text-right font-bold">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {subjects.map((s) => {
                      const c = sum.bySubject.get(s.id)!;
                      const r = rateOf(c);
                      const tone = r == null ? "text-muted" : r >= 0.95 ? "text-ink" : r >= 0.85 ? "text-warn" : "text-bad";
                      const num = (v: number, tone: string) => <span className={v ? `font-bold ${tone}` : "text-muted"}>{v || "—"}</span>;
                      return (
                        <tr key={s.id}>
                          <td className="max-w-[220px] py-2.5 pr-3">
                            <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                              <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
                              <span className="truncate">{t(s.name)}</span>
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-ink-2">{c.held}</td>
                          <td className="px-2 py-2.5 text-right tabular-nums">{num(c.absent, "text-bad")}</td>
                          <td className="px-2 py-2.5 text-right tabular-nums">{num(c.excused, "text-ink")}</td>
                          <td className="px-2 py-2.5 text-right tabular-nums">{num(c.late, "text-warn")}</td>
                          <td className={`py-2.5 pl-3 text-right font-bold tabular-nums ${tone}`}>{fmtPct(r)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon={I.Calendar}>{t({ ru: "В этой четверти уроков ещё не было", uz: "Bu chorakda hali darslar bo'lmagan" })}</Empty>
            )}
          </Card>
          {workOffsOn && (
            <WorkOffList
              seed={myWorkOffs}
              studentId={data.me.id}
              subjects={data.subjects}
              teachers={Object.fromEntries(data.staff.map((s) => [s.id, s.name]))}
              today={today}
              mode="compact"
              dayHref={`${app}/timetable?view=day&day=`}
              allHref={`${app}/workoffs`}
            />
          )}
          {excusesOn && (
            <Link href={`${app}/excuses`} className="card card-pad flex items-center gap-3 hover:bg-surface-2">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                <I.FileText size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-ink">{t({ ru: "Справки", uz: "Arizalar" })}</span>
                <span className="block text-[13.5px] text-muted">{t({ ru: "Пропуск по болезни или олимпиаде станет уважительным после справки", uz: "Kasallik yoki olimpiada tufayli qoldirilgan dars ariza bilan sababli bo'ladi" })}</span>
              </span>
              <I.ChevronRight size={18} />
            </Link>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Calendar} title={t({ ru: "Календарь", uz: "Kalendar" })} />
            <AttendanceCalendar data={data} lang={lang} from={q.start} to={q.end} weekDays={school.weekDays} byDate={sum.byDate} />
            <Legend lang={lang} />
          </Card>

          <Card>
            <CardHead icon={I.Clock} title={t({ ru: "Пропуски и опоздания", uz: "Qoldirilgan darslar va kechikishlar" })} />
            {byDay.size ? (
              <ol className="flex flex-col gap-4">
                {[...byDay].map(([date, recs]) => {
                  const day = sum.byDate.get(date);
                  const wholeDay = day && day.absent + day.excused === day.held;
                  return (
                    <li key={date} id={`att-${date}`} className="scroll-mt-24">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-bold text-ink">{fmtDayWd(lang, date)}</span>
                        {wholeDay && <span className="text-[12.5px] font-semibold text-muted">{t({ ru: "весь день", uz: "kun bo'yi" })}</span>}
                        {excusesOn && recs.some((r) => r.status === "absent") && (
                          <span className="ml-auto">
                            <AbsenceExcuse
                              studentId={data.me.id}
                              seed={myExcuses}
                              date={date}
                              periods={wholeDay ? [] : recs.filter((r) => r.status === "absent").map((r) => r.period)}
                              href={`${app}/excuses`}
                            />
                          </span>
                        )}
                      </div>
                      <ul className="flex flex-col divide-y divide-line rounded-field bg-surface-2 px-3">
                        {recs.map((r) => {
                          const s = subjectById(data, r.subjectId);
                          return (
                            <li key={r.period} className="flex items-center gap-2.5 py-2">
                              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface text-[12px] font-bold tabular-nums text-muted" title={periodLabel(lang, r.period)} aria-label={periodLabel(lang, r.period)}>{r.period}</span>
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
              <Empty>{t({ ru: "Ни одного пропуска и опоздания — так держать!", uz: "Birorta ham qoldirilgan dars va kechikish yo'q — shunday davom eting!" })}</Empty>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
