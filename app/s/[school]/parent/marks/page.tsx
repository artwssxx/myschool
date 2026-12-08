import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarksByDay, MarksBySubject, MarksGradeBook, MarksLegend, MarksQuarterPicker, MarksRank, MarksSummary } from "@/components/student/MarksViews";
import { LinkTabs, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { marksOf } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { classRank, classSubjectAverage, gradeBook, marksByDay, overallAverage, quarterState, subjectSummaries, trend } from "@/lib/marks";

const TABS = ["subjects", "days", "book", "rank"] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Оценки", uz: "Baholar" }) };
}

// Оценки ребёнка для родителя: по предметам со средним и прогнозом четвертной, по дням, табель, место в классе.
export default async function ParentMarksPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("marks")) notFound();
  const sp = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as Tab) : "subjects";
  const qReq = data.quarters.find((q) => String(q.n) === sp.q && quarterState(q, data.today) !== "future");
  const quarter = qReq?.n ?? data.currentQuarter;
  const quarterLive = quarterState(data.quarters[quarter - 1], data.today) === "current";
  const path = `${base}/parent/marks`;

  const href = (t: Tab, q = quarter) => {
    const u = new URLSearchParams();
    if (t !== "subjects") u.set("tab", t);
    if (q !== data.currentQuarter && t !== "book") u.set("q", String(q));
    const s = u.toString();
    return `${path}${s ? `?${s}` : ""}`;
  };
  const tabs: { key: Tab; label: string }[] = [
    { key: "subjects", label: tr(lang, { ru: "По предметам", uz: "Fanlar bo'yicha" }) },
    { key: "days", label: tr(lang, { ru: "По дням", uz: "Kunlar bo'yicha" }) },
    { key: "book", label: tr(lang, { ru: "Табель", uz: "Tabel" }) },
    { key: "rank", label: tr(lang, { ru: "Место в классе", uz: "Sinfdagi o'rin" }) },
  ];

  const mine = marksOf(data);
  const qMarks = mine.filter((m) => m.quarter === quarter);
  const picker = <MarksQuarterPicker lang={lang} quarters={data.quarters} today={data.today} current={quarter} href={(q) => href(tab, q)} />;

  let body: React.ReactNode;
  if (tab === "subjects") {
    const avg = overallAverage(qMarks);
    const prevAvg = overallAverage(mine.filter((m) => m.quarter === quarter - 1));
    body = (
      <>
        {picker}
        <MarksSummary lang={lang} avg={avg} prevTrend={trend(avg, prevAvg)} count={qMarks.length} controls={qMarks.filter((m) => m.kind === "control").length} rank={classRank(data, quarter)} rankHref={href("rank")} />
        <MarksBySubject lang={lang} data={data} rows={subjectSummaries(data, quarter)} quarterLive={quarterLive} />
        <MarksLegend lang={lang} />
        {quarterLive && (
          <p className="mt-3 max-w-[70ch] text-[13.5px] text-muted">
            {tr(lang, {
              ru: "Прогноз четвертной — по текущему среднему баллу (контрольные весят вдвое). Итог выставляет учитель в конце четверти.",
              uz: "Chorak bahosi prognozi — joriy o'rtacha ball bo'yicha (nazorat ishlari ikki baravar hisoblanadi). Yakuniy bahoni chorak oxirida o'qituvchi qo'yadi.",
            })}
          </p>
        )}
      </>
    );
  } else if (tab === "days") {
    body = (
      <>
        {picker}
        <MarksByDay lang={lang} data={data} days={marksByDay(qMarks)} />
      </>
    );
  } else if (tab === "book") {
    const quarterAvgs = data.quarters.map((q) => (quarterState(q, data.today) === "future" ? null : overallAverage(mine.filter((m) => m.quarter === q.n))));
    body = <MarksGradeBook lang={lang} data={data} rows={gradeBook(data)} quarterAvgs={quarterAvgs} />;
  } else {
    const subjects = subjectSummaries(data, quarter)
      .map((r) => ({ id: r.subject.id, name: tr(lang, r.subject.name), mine: r.avg, cls: classSubjectAverage(data, r.subject.id, quarter) }))
      .filter((s) => s.mine != null || s.cls != null);
    body = (
      <>
        {picker}
        <MarksRank lang={lang} rank={classRank(data, quarter)} quarter={quarter} subjects={subjects} />
      </>
    );
  }

  return (
    <>
      <PageTitle>{tr(lang, { ru: "Оценки", uz: "Baholar" })}</PageTitle>
      <p className="-mt-3 mb-4 text-[14.5px] text-muted">
        {data.me.firstName} {data.me.lastName} · {tr(lang, data.classGroup.name)}
      </p>
      <LinkTabs items={tabs.map((t) => ({ href: href(t.key), label: t.label, on: t.key === tab }))} />
      {body}
    </>
  );
}
