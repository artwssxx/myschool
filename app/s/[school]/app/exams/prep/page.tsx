import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExamPrepHead } from "@/components/student/ExamsBoard";
import { MARK_KIND } from "@/components/student/bits";
import { fmtDayWd, isISODate, one, quarterLabel, withQuery, type SearchParams } from "@/components/student/format";
import { I } from "@/components/icons";
import { Card, CardHead, Empty, MarkBadge, PageTitle, SubjectIcon } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, average, fmtAvg, marksOf, quarterGrade, subjectById, teacherName } from "@/lib/data";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { previousControlDate, topicsBetween } from "@/lib/student/exams";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Подготовка к контрольной", uz: "Nazorat ishiga tayyorgarlik" }) };
}

export default async function ExamPrepPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("exams")) notFound();
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const subjectId = one(sp.subject);
  // Без предмета (или с неизвестным) — к списку контрольных, а не на 404.
  if (!subjectId || !data.subjects.some((s) => s.id === subjectId)) redirect(`${base}/app/exams`);
  // Без даты — ближайшая контрольная по предмету (из плана школы или учителя), иначе через неделю.
  const dateQ = one(sp.date);
  const upcoming = [
    ...data.controls.filter((c) => c.subjectId === subjectId && c.date >= data.today).map((c) => c.date),
    ...examsSeed(data)
      .filter((e) => e.classId === data.classGroup.id && e.subjectId === subjectId && e.status === "planned" && e.date >= data.today)
      .map((e) => e.date),
  ].sort();
  const date = isISODate(dateQ) ? dateQ : (upcoming[0] ?? addDays(data.today, 7));
  const s = subjectById(data, subjectId);
  const app = `${base}/app`;
  const prev = previousControlDate(data.marks, subjectId, date);
  const topics = topicsBetween(data.marks, subjectId, prev, date);
  const q = data.currentQuarter;
  const mine = marksOf(data).filter((m) => m.subjectId === subjectId && m.quarter === q).sort((a, b) => a.date.localeCompare(b.date));
  const avg = average(mine);
  const control = data.controls.find((c) => c.subjectId === subjectId && c.date === date);
  const fallback = control ? t(control.title) : t({ ru: `Контрольная работа — ${s.name.ru}`, uz: `Nazorat ishi — ${s.name.uz}` });
  const lastTopic = topics[topics.length - 1]?.topic;
  const prompts: L[] = [
    { ru: `Составь план подготовки к контрольной по предмету «${s.name.ru}» (${fmtDay("ru", date)})`, uz: `«${s.name.uz}» fanidan nazorat ishiga (${fmtDay("uz", date)}) tayyorgarlik rejasini tuz` },
  ];
  if (lastTopic) {
    prompts.push({ ru: `Объясни тему «${lastTopic.ru}»`, uz: `«${lastTopic.uz}» mavzusini tushuntirib ber` });
    prompts.push({ ru: `Дай 5 задач для тренировки по теме «${lastTopic.ru}» с ответами`, uz: `«${lastTopic.uz}» mavzusi bo'yicha mashq uchun javoblari bilan 5 ta masala ber` });
  }
  const seed = examsSeed(data).filter((e) => e.classId === data.classGroup.id);

  return (
    <div className="max-w-[1000px]">
      <Link href={`${app}/exams`} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-bold text-muted hover:text-ink">
        <I.ChevronLeft size={16} />
        {t({ ru: "Контрольные", uz: "Nazorat ishlari" })}
      </Link>
      <PageTitle>
        <span className="flex items-center gap-3">
          <SubjectIcon subject={s} size={44} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{t(s.name)}</span>
        </span>
      </PageTitle>
      <div className="mb-5">
        <ExamPrepHead classId={data.classGroup.id} seed={seed} examId={one(sp.exam)} subjectId={subjectId} date={date} today={data.today} fallbackTitle={fallback} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.BookOpen} title={prev ? t({ ru: `Темы с прошлой контрольной (${fmtDay("ru", prev)})`, uz: `O'tgan nazorat ishidan beri mavzular (${fmtDay("uz", prev)})` }) : t({ ru: "Темы с начала года", uz: "Yil boshidan mavzular" })} />
            {topics.length ? (
              <ol className="flex flex-col gap-2">
                {topics.map((x, i) => (
                  <li key={x.topic.ru} className="flex items-start gap-3 rounded-field bg-surface-2 px-3 py-2.5">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface text-[12px] font-bold tabular-nums text-muted">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-ink">{t(x.topic)}</span>
                      <span className="block text-[12.5px] text-muted">{x.first === x.last ? fmtDayWd(lang, x.first, true) : `${fmtDayWd(lang, x.first, true)} – ${fmtDayWd(lang, x.last, true)}`}</span>
                    </span>
                    <Link href={`${app}/assistant?q=${encodeURIComponent(t({ ru: `Объясни тему «${x.topic.ru}»`, uz: `«${x.topic.uz}» mavzusini tushuntirib ber` }))}`} className="flex h-9 w-9 flex-none items-center justify-center rounded-btn text-pri-text hover:bg-surface" aria-label={t({ ru: "Спросить ИИ-помощника об этой теме", uz: "Bu mavzu haqida AI yordamchidan so'rash" })}>
                      <I.Sparkles size={16} />
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty icon={I.BookOpen}>{t({ ru: "Темы появятся, когда пройдут уроки", uz: "Mavzular darslar o'tgach paydo bo'ladi" })}</Empty>
            )}
          </Card>
          {school.modules.includes("assistant") && (
            <Card>
              <CardHead icon={I.Sparkles} title={t({ ru: "Спросить ИИ-помощника", uz: "AI yordamchidan so'rash" })} />
              <div className="flex flex-col gap-2">
                {prompts.map((p) => (
                  <Link key={p.ru} href={`${app}/assistant?q=${encodeURIComponent(t(p))}`} className="flex min-h-11 items-center gap-2 rounded-field border border-line-2 px-3 py-2 text-[14px] font-semibold text-ink hover:bg-surface-2">
                    <span className="flex-none text-pri-text"><I.Sparkles size={16} /></span>
                    <span className="min-w-0 flex-1">{t(p)}</span>
                    <span className="flex-none text-muted"><I.ArrowRight size={16} /></span>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Chart} title={t({ ru: `Мои оценки · ${quarterLabel("ru", q)}`, uz: `Baholarim · ${quarterLabel("uz", q)}` })} />
            {mine.length ? (
              <>
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <span className="h-display text-[32px] tabular-nums">{fmtAvg(avg)}</span>
                  <span className="text-[13px] text-muted">{t({ ru: "прогноз четвертной", uz: "chorak bahosi prognozi" })} <b className="text-ink">{quarterGrade(avg) ?? "—"}</b></span>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {mine.map((m) => (
                    <li key={m.id} title={`${fmtDay(lang, m.date)} · ${t(MARK_KIND[m.kind])}`}>
                      <MarkBadge value={m.value} size="sm" control={m.kind === "control"} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Empty icon={I.Chart}>{t({ ru: "Оценок в этой четверти пока нет", uz: "Bu chorakda hali baholar yo'q" })}</Empty>
            )}
            {school.modules.includes("marks") && (
              <Link href={withQuery(`${app}/marks/plan`, { subject: subjectId })} className="btn btn-sec mt-4 w-full">
                <I.Target size={16} />
                {t({ ru: "Что нужно для «5»", uz: "«5» uchun nima kerak" })}
              </Link>
            )}
          </Card>
          <Card>
            <CardHead icon={I.User} title={t({ ru: "Учитель", uz: "O'qituvchi" })} />
            <div className="text-[15px] font-semibold text-ink">{teacherName(data, s.teacherId)}</div>
            {school.modules.includes("messages") && (
              <Link href={`${app}/messages?compose=1&to=${s.teacherId}`} className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-bold text-pri-text hover:underline">
                <I.Mail size={16} />
                {t({ ru: "Задать вопрос", uz: "Savol berish" })}
              </Link>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
