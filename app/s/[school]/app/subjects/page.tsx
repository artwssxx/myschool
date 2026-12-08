import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { attendanceSummary } from "@/components/student/attendance";
import { fmtDayWd, periodLabel, quarterLabel, relDays, daysBetween } from "@/components/student/format";
import { MarkBadge, PageTitle, SubjectIcon } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { average, fmtAvg, marksOf, nowTashkentHM, quarterGrade, teacherName } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";
import { hoursPerWeek, nextLesson } from "@/lib/student/schedule";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Предметы", uz: "Fanlar" }) };
}

export default async function SubjectsPage({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("subjects")) notFound();
  const t = (s: L) => tr(lang, s);
  const now = nowTashkentHM();
  const q = data.quarters.find((x) => x.n === data.currentQuarter);
  const sum = q && q.start <= data.today ? attendanceSummary(data, q.start, q.end < data.today ? q.end : data.today, now) : null;
  const mine = marksOf(data).filter((m) => m.quarter === data.currentQuarter);

  return (
    <>
      <PageTitle>{t({ ru: "Предметы", uz: "Fanlar" })}</PageTitle>
      <p className="-mt-2 mb-5 text-[14px] text-muted">
        {quarterLabel(lang, data.currentQuarter)} · {t({ ru: `${data.subjects.length} ${plural(data.subjects.length, "предмет", "предмета", "предметов")}`, uz: `${data.subjects.length} ta fan` })}
      </p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.subjects.map((s) => {
          const marks = mine.filter((m) => m.subjectId === s.id);
          const avg = average(marks);
          const grade = quarterGrade(avg);
          const att = sum?.bySubject.get(s.id);
          const missed = att ? att.absent + att.excused : 0;
          const next = nextLesson(data, now, (l) => l.subjectId === s.id);
          const hours = hoursPerWeek(data, s.id);
          const nd = next ? daysBetween(data.today, next.date) : null;
          return (
            <li key={s.id}>
              <Link href={`${base}/app/subjects/${s.id}`} className="card card-pad flex h-full flex-col gap-3 hover:ring-2 hover:ring-line-2">
                <div className="flex items-start gap-3">
                  <SubjectIcon subject={s} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold leading-snug text-ink [overflow-wrap:anywhere]">{t(s.name)}</div>
                    <div className="truncate text-[13px] text-muted">{teacherName(data, s.teacherId)}</div>
                  </div>
                  {grade != null && (
                    <span className="flex flex-none flex-col items-center gap-0.5" title={t({ ru: "Прогноз четвертной", uz: "Chorak bahosi prognozi" })}>
                      <MarkBadge value={grade} />
                      <span className="text-[11px] font-semibold text-muted">{t({ ru: "прогноз", uz: "prognoz" })}</span>
                    </span>
                  )}
                </div>
                <dl className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-field bg-surface-2 px-1 py-2">
                    <dt className="text-[11.5px] font-semibold text-muted">{t({ ru: "Средний", uz: "O'rtacha" })}</dt>
                    <dd className="text-[16px] font-extrabold tabular-nums text-ink">{fmtAvg(avg)}</dd>
                  </div>
                  <div className="rounded-field bg-surface-2 px-1 py-2">
                    <dt className="text-[11.5px] font-semibold text-muted">{t({ ru: "Пропуски", uz: "Qoldirgan" })}</dt>
                    <dd className={`text-[16px] font-extrabold tabular-nums ${att?.absent ? "text-bad" : "text-ink"}`}>{missed}</dd>
                  </div>
                  <div className="rounded-field bg-surface-2 px-1 py-2">
                    <dt className="text-[11.5px] font-semibold text-muted">{t({ ru: "В неделю", uz: "Haftada" })}</dt>
                    <dd className="text-[16px] font-extrabold tabular-nums text-ink">{t({ ru: `${hours} ч`, uz: `${hours} soat` })}</dd>
                  </div>
                </dl>
                <div className="mt-auto flex items-center gap-2 text-[13px] text-muted">
                  <I.Clock size={15} />
                  <span className="min-w-0 truncate">
                    {next
                      ? `${t({ ru: "Следующий урок", uz: "Keyingi dars" })}: ${nd! <= 1 ? relDays(lang, nd!).toLowerCase() : fmtDayWd(lang, next.date, true)}, ${periodLabel(lang, next.period).toLowerCase()}`
                      : t({ ru: "Уроков в ближайшее время нет", uz: "Yaqin orada darslar yo'q" })}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
