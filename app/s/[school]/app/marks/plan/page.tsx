import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { fmtDayWd, one, quarterLabel, withQuery, type SearchParams } from "@/components/student/format";
import Planner from "@/components/student/Planner";
import SelectNav from "@/components/student/SelectNav";
import { Empty, MarkBadge, PageTitle, SubjectIcon } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { average, fmtAvg, marksOf, nowTashkentHM, quarterGrade, teacherName } from "@/lib/data";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { lessonsLeftInQuarter } from "@/lib/student/schedule";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Планировщик оценок", uz: "Baholar rejalashtiruvchisi" }) };
}

export default async function MarksPlanPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("marks")) notFound();
  const sp = await searchParams;
  const t = (x: L) => tr(lang, x);
  const app = `${base}/app`;
  const now = nowTashkentHM();
  const qn = data.currentQuarter;
  const q = data.quarters.find((x) => x.n === qn);
  const mine = marksOf(data).filter((m) => m.quarter === qn);

  // По умолчанию — предмет, где прогноз ниже всего (там планировщик полезнее).
  const rows = data.subjects.map((s) => {
    const marks = mine.filter((m) => m.subjectId === s.id);
    const avg = average(marks);
    return { s, marks, avg, grade: quarterGrade(avg) };
  });
  const fallback = [...rows].filter((r) => r.avg != null).sort((a, b) => (a.avg ?? 0) - (b.avg ?? 0))[0]?.s ?? data.subjects[0];
  const chosen = data.subjects.find((s) => s.id === one(sp.subject)) ?? fallback;
  const row = rows.find((r) => r.s.id === chosen.id)!;
  const slots = lessonsLeftInQuarter(data, chosen.id, now);
  const inQuarter = (d: string) => !!q && d >= data.today && d <= q.end;
  const control =
    data.controls.find((c) => c.subjectId === chosen.id && inQuarter(c.date)) ??
    examsSeed(data)
      .filter((e) => e.classId === data.classGroup.id && e.subjectId === chosen.id && e.status === "planned" && inQuarter(e.date))
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  const marks = row.marks.map((m) => ({ value: m.value, kind: m.kind }));

  return (
    <>
      <Link href={`${app}/marks`} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-bold text-muted hover:text-ink">
        <I.ChevronLeft size={16} />
        {t({ ru: "Оценки", uz: "Baholar" })}
      </Link>
      <PageTitle>{t({ ru: "Что нужно для цели", uz: "Maqsad uchun nima kerak" })}</PageTitle>
      <p className="-mt-2 mb-4 text-[14px] text-muted">
        {quarterLabel(lang, qn)}
        {q && ` · ${t({ ru: `до ${fmtDay(lang, q.end)}`, uz: `${fmtDay(lang, q.end)} gacha` })}`}
        {" · "}
        {t({ ru: "контрольные весят вдвое", uz: "nazorat ishlari ikki baravar og'ir" })}
      </p>

      <SelectNav
        className="mb-4 sm:hidden"
        label={t({ ru: "Предмет", uz: "Fan" })}
        value={chosen.id}
        options={rows.map((r) => ({ value: r.s.id, label: `${t(r.s.name)} · ${fmtAvg(r.avg)}`, href: withQuery(`${app}/marks/plan`, { subject: r.s.id }) }))}
      />
      <nav aria-label={t({ ru: "Предмет", uz: "Fan" })} className="mb-5 hidden sm:block">
        <ul className="flex flex-wrap gap-2">
          {rows.map((r) => {
            const on = r.s.id === chosen.id;
            return (
              <li key={r.s.id}>
                <Link
                  href={withQuery(`${app}/marks/plan`, { subject: r.s.id })}
                  aria-current={on ? "page" : undefined}
                  scroll={false}
                  className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-chip border px-3 text-[14px] font-semibold ${on ? "border-pri bg-pri-soft text-pri-text" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
                >
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: r.s.color }} aria-hidden="true" />
                  {t(r.s.name)}
                  <span className="tabular-nums text-muted">{fmtAvg(r.avg)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mb-4 flex items-center gap-3">
        <SubjectIcon subject={chosen} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-extrabold text-ink [overflow-wrap:anywhere]">{t(chosen.name)}</h2>
          <div className="truncate text-[13px] text-muted">{teacherName(data, chosen.teacherId)}</div>
        </div>
        {school.modules.includes("subjects") && (
          <Link href={`${app}/subjects/${chosen.id}?tab=marks`} className="btn btn-ghost min-h-10 flex-none px-3">
            {t({ ru: "Все оценки", uz: "Barcha baholar" })}
            <I.ChevronRight size={15} />
          </Link>
        )}
      </div>

      {row.marks.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5" aria-label={t({ ru: "Оценки четверти", uz: "Chorak baholari" })}>
          {row.marks.map((m) => (
            <span key={m.id} title={`${fmtDay(lang, m.date, true)}${m.kind === "control" ? " · " + t({ ru: "контрольная", uz: "nazorat ishi" }) : ""}`}>
              <MarkBadge value={m.value} size="sm" control={m.kind === "control"} />
            </span>
          ))}
        </div>
      )}

      {control && (
        <div className="mb-4 flex items-start gap-3 rounded-field bg-warn-soft px-4 py-3 text-[14px] text-ink">
          <I.Target size={18} />
          <span>
            {t({ ru: "Впереди", uz: "Oldinda" })}: <b>{t(control.title)}</b>, {fmtDayWd(lang, control.date)}.{" "}
            {school.modules.includes("exams") && (
              <Link href={withQuery(`${app}/exams/prep`, { subject: chosen.id, date: control.date })} className="font-bold text-pri-text underline-offset-2 hover:underline">
                {t({ ru: "Подготовиться", uz: "Tayyorlanish" })}
              </Link>
            )}
          </span>
        </div>
      )}

      {q && data.today <= q.end ? (
        <Planner key={chosen.id} marks={marks} slots={slots} controlAhead={!!control} controlLabel={control ? t({ ru: "контрольную", uz: "nazorat ishi" }) : undefined} />
      ) : (
        <Empty icon={I.Calendar}>{t({ ru: "Четверть закончилась — планировать нечего. Новая цель появится с началом следующей.", uz: "Chorak tugadi — rejalashtirishga hech narsa yo'q. Yangi maqsad keyingi chorak boshida paydo bo'ladi." })}</Empty>
      )}
    </>
  );
}
