import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import ClassAttendanceReport from "@/components/staff/ClassAttendanceReport";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, lessonsOn } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { defaultPeriod, type ReportBy, type ReportLesson } from "@/lib/staff/attendance";
import { fmtRange, isISODate } from "@/lib/staff/format";
import { staffDict } from "@/lib/staff/view";

// Пропуски класса (классный руководитель): отчёт за период (?from&to, по умолчанию 30 дней) по ученикам,
// предметам или дням (?by=), CSV, отметка «уважительная» с комментарием. Правки учителей
// (DEMO_KEYS.attendanceEdits) и одобренные справки учитываются в браузере.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Пропуски класса", uz: "Sinf davomati" }) };
}

type Search = Promise<{ from?: string; to?: string; by?: string }>;

export default async function StaffClassAttendance({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const yearStart = data.quarters[0].start;
  const def = defaultPeriod(data.today, 30);
  const clamp = (d: string) => (d < yearStart ? yearStart : d > data.today ? data.today : d);
  let from = isISODate(sp.from) ? clamp(sp.from) : def.from;
  let to = isISODate(sp.to) ? clamp(sp.to) : def.to;
  if (from > to) [from, to] = [to, from];
  if (from < yearStart) from = yearStart;
  const by: ReportBy = sp.by === "subject" || sp.by === "day" ? sp.by : "student";

  const lessons: ReportLesson[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) for (const l of lessonsOn(data, d)) lessons.push({ date: d, period: l.period, subjectId: l.subjectId });
  const base_ = data.attendance.filter((a) => a.date >= from && a.date <= to);
  const quarter = data.quarters.find((q) => q.n === data.currentQuarter) ?? data.quarters[0];

  const href = (o: { from?: string; to?: string; by?: ReportBy }) => {
    const p = new URLSearchParams();
    const f = o.from ?? from;
    const tt = o.to ?? to;
    const b = o.by ?? by;
    if (f !== def.from || tt !== def.to) {
      p.set("from", f);
      p.set("to", tt);
    }
    if (b !== "student") p.set("by", b);
    const s = p.toString();
    return `${base}/staff/class/attendance${s ? `?${s}` : ""}`;
  };
  const presets: { l: L; from: string; to: string }[] = [
    { l: { ru: "7 дней", uz: "7 kun" }, from: addDays(data.today, -6), to: data.today },
    { l: { ru: "30 дней", uz: "30 kun" }, from: def.from, to: def.to },
    { l: { ru: `${quarter.n} четверть`, uz: `${quarter.n}-chorak` }, from: quarter.start < yearStart ? yearStart : quarter.start, to: data.today < quarter.end ? data.today : quarter.end },
  ];

  return (
    <>
      <PageTitle>
        {t({ ru: "Пропуски класса", uz: "Sinf davomati" })} · {tr(lang, data.classGroup.name)}
      </PageTitle>

      <div className="card card-pad mb-4 grid gap-3">
        <form action={`${base}/staff/class/attendance`} method="get" className="flex flex-wrap items-end gap-2">
          {by !== "student" && <input type="hidden" name="by" value={by} />}
          <label className="grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">
            {t({ ru: "С", uz: "Dan" })}
            <input type="date" name="from" defaultValue={from} min={yearStart} max={data.today} className="field text-[15px] font-semibold normal-case tracking-normal text-ink" />
          </label>
          <label className="grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">
            {t({ ru: "По", uz: "Gacha" })}
            <input type="date" name="to" defaultValue={to} min={yearStart} max={data.today} className="field text-[15px] font-semibold normal-case tracking-normal text-ink" />
          </label>
          <button type="submit" className="btn btn-sec">
            <I.Filter size={17} />
            {t({ ru: "Показать", uz: "Ko'rsatish" })}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => {
            const on = p.from === from && p.to === to;
            return (
              <Link
                key={p.l.ru}
                href={href({ from: p.from, to: p.to })}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-full border px-4 text-[14px] font-bold ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
              >
                {t(p.l)}
              </Link>
            );
          })}
          <span className="text-[13.5px] text-muted">{fmtRange(lang, from, to)}</span>
        </div>
      </div>

      <nav className="tabs-row mb-4" aria-label={t({ ru: "Разрез отчёта", uz: "Hisobot kesimi" })}>
        {(
          [
            ["student", { ru: "По ученикам", uz: "O'quvchilar bo'yicha" }],
            ["subject", { ru: "По предметам", uz: "Fanlar bo'yicha" }],
            ["day", { ru: "По дням", uz: "Kunlar bo'yicha" }],
          ] as [ReportBy, L][]
        ).map(([k, l]) => (
          <Link key={k} href={href({ by: k })} aria-current={by === k ? "page" : undefined} className="tab" scroll={false}>
            {t(l)}
          </Link>
        ))}
      </nav>

      <ClassAttendanceReport
        dict={staffDict(data)}
        students={data.classGroup.students}
        base={base_}
        lessons={lessons}
        excusesSeed={data.excuses}
        from={from}
        to={to}
        by={by}
        fileName={`attendance-${data.classGroup.id}-${from}-${to}-${by}.csv`}
      />
    </>
  );
}
