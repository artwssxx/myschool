import type { Metadata } from "next";
import Link from "next/link";
import JournalBoard from "@/components/staff/JournalBoard";
import SelectNav from "@/components/staff/SelectNav";
import { PageTitle, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { fmtDay, tr } from "@/lib/i18n";
import { buildJournal } from "@/lib/journal";

// Журнал учителя: предмет (?subject=) и четверть (?q=) — в адресе.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Журнал", uz: "Jurnal" }) };
}

type Search = Promise<{ subject?: string; q?: string }>;

export default async function StaffJournal({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);

  // Предметы класса: сначала те, что ведёт сам учитель.
  const me = data.classGroup.homeroomTeacherId;
  const taught = data.subjects.filter((s) => data.timetable.some((l) => l.subjectId === s.id));
  const mine = taught.filter((s) => s.teacherId === me);
  const others = taught.filter((s) => s.teacherId !== me);
  const subjects = [...mine, ...others];
  const subject = subjects.find((s) => s.id === sp.subject) ?? subjects[0];

  const started = data.quarters.filter((q) => q.start <= data.today);
  const quarter = started.find((q) => String(q.n) === sp.q)?.n ?? started.find((q) => q.n === data.currentQuarter)?.n ?? started.at(-1)?.n ?? data.currentQuarter;
  const qInfo = data.quarters.find((q) => q.n === quarter)!;

  const journal = buildJournal(data, subject.id, quarter);
  const href = (subjectId: string, q: number) => `${base}/staff/journal?subject=${subjectId}&q=${q}`;
  const option = (s: (typeof subjects)[number]) => ({ value: href(s.id, quarter), label: tr(lang, s.name) });
  const className = tr(lang, data.classGroup.name);

  return (
    <>
      <PageTitle>{t({ ru: "Журнал", uz: "Jurnal" })}</PageTitle>

      <div className="card card-pad mb-4 grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-3 sm:grid-cols-[minmax(220px,320px)_auto_1fr] sm:gap-x-5">
        <SelectNav
          label={t({ ru: "Предмет", uz: "Fan" })}
          value={href(subject.id, quarter)}
          groups={
            mine.length && others.length
              ? [
                  { label: t({ ru: "Мои предметы", uz: "Mening fanlarim" }), options: mine.map(option) },
                  { label: t({ ru: "Другие предметы класса", uz: "Sinfning boshqa fanlari" }), options: others.map(option) },
                ]
              : [{ options: subjects.map(option) }]
          }
        />
        <div className="grid gap-1.5">
          <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Четверть", uz: "Chorak" })}</span>
          <nav className="tabs-row" aria-label={t({ ru: "Четверть", uz: "Chorak" })}>
            {started.map((q) => (
              <Link key={q.n} href={href(subject.id, q.n)} aria-current={q.n === quarter ? "page" : undefined} className="tab min-h-[42px] min-w-[46px] text-center tabular-nums" scroll={false}>
                {q.n}
              </Link>
            ))}
          </nav>
        </div>
        <div className="col-span-2 min-w-0 text-[14px] sm:col-span-1 sm:text-right">
          <div className="flex items-center gap-2 font-bold sm:justify-end">
            <SubjectDot subject={subject} label={`${tr(lang, subject.name)} · ${className}`} />
          </div>
          <div className="mt-0.5 truncate text-muted">
            {teacherName(data, subject.teacherId)} · {fmtDay(lang, qInfo.start)} — {fmtDay(lang, qInfo.end)}
          </div>
        </div>
      </div>

      <JournalBoard journal={journal} subjectName={tr(lang, subject.name)} className={className} fileName={`journal-${data.classGroup.id}-${subject.id}-q${quarter}.csv`} />
    </>
  );
}
