import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { LinkTabs, PageTitle } from "@/components/ui";
import { MarksByDay, MarksBySubject, MarksGradeBook, MarksLegend, MarksQuarterPicker, MarksRank, MarksSummary } from "@/components/student/MarksViews";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { marksOf } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { classRank, classSubjectAverage, gradeBook, marksByDay, overallAverage, quarterState, subjectSummaries, trend } from "@/lib/marks";

const TABS = ["subjects", "days", "book", "rank"] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Оценки", uz: "Baholar" }) };
}

export default async function MarksPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("marks")) notFound();
  const sp = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as Tab) : "subjects";
  const qReq = data.quarters.find((q) => String(q.n) === sp.q && quarterState(q, data.today) !== "future");
  const quarter = qReq?.n ?? data.currentQuarter;
  const quarterLive = quarterState(data.quarters[quarter - 1], data.today) === "current";

  const href = (t: Tab, q = quarter) => {
    const u = new URLSearchParams();
    if (t !== "subjects") u.set("tab", t);
    if (q !== data.currentQuarter && t !== "book") u.set("q", String(q));
    const s = u.toString();
    return `${base}/app/marks${s ? `?${s}` : ""}`;
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "subjects", label: tr(lang, { ru: "По предметам", uz: "Fanlar bo'yicha" }) },
    { key: "days", label: tr(lang, { ru: "По дням", uz: "Kunlar bo'yicha" }) },
    { key: "book", label: tr(lang, { ru: "Табель", uz: "Tabel" }) },
    { key: "rank", label: tr(lang, { ru: "Рейтинг класса", uz: "Sinf reytingi" }) },
  ];

  const mine = marksOf(data);
  const qMarks = mine.filter((m) => m.quarter === quarter);
  const picker = <MarksQuarterPicker lang={lang} quarters={data.quarters} today={data.today} current={quarter} href={(q) => href(tab, q)} />;

  let body: React.ReactNode;
  if (tab === "subjects") {
    const rows = subjectSummaries(data, quarter);
    const avg = overallAverage(qMarks);
    const prevAvg = overallAverage(mine.filter((m) => m.quarter === quarter - 1));
    body = (
      <>
        {picker}
        <MarksSummary
          lang={lang}
          avg={avg}
          prevTrend={trend(avg, prevAvg)}
          count={qMarks.length}
          controls={qMarks.filter((m) => m.kind === "control").length}
          rank={classRank(data, quarter)}
          rankHref={href("rank")}
        />
        <MarksBySubject lang={lang} data={data} rows={rows} quarterLive={quarterLive} planHref={quarterLive ? (id) => `${base}/app/marks/plan?subject=${id}` : undefined} />
        <MarksLegend lang={lang} />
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
    const rows = subjectSummaries(data, quarter);
    const subjects = rows
      .map((r) => ({
        id: r.subject.id,
        name: tr(lang, r.subject.name),
        mine: r.avg,
        cls: classSubjectAverage(data, r.subject.id, quarter),
      }))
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
      <PageTitle
        actions={
          <Link href={`${base}/app/marks/plan`} className="btn btn-sec">
            <I.Target size={16} />
            {tr(lang, { ru: "Что нужно для «5»", uz: "«5» uchun nima kerak" })}
          </Link>
        }
      >
        {tr(lang, { ru: "Оценки", uz: "Baholar" })}
      </PageTitle>
      <LinkTabs items={tabs.map((t) => ({ href: href(t.key), label: t.label, on: t.key === tab }))} />
      {body}
    </>
  );
}
