import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { attendanceSummary, rateOf } from "@/components/student/attendance";
import { AttChip, Chip, MARK_KIND } from "@/components/student/bits";
import { daysBetween, fmtDayWd, fmtPct, one, periodLabel, quarterLabel, relDays, roomLabel, withQuery, type SearchParams } from "@/components/student/format";
import CopyButton from "@/components/student/CopyButton";
import { Card, CardHead, Empty, LinkTabs, MarkBadge, PageTitle, Stat, SubjectIcon } from "@/components/ui";
import { getLang, schoolCtx } from "@/lib/ctx";
import { addDays, average, fmtAvg, marksOf, nowTashkentHM, quarterGrade, subjectById, teacherName } from "@/lib/data";
import { fmtDay, plural, tr, type L } from "@/lib/i18n";
import { classSubjectAverage, gradeBook, quarterState } from "@/lib/marks";
import { hoursPerWeek, lessonsBetween, lessonsLeftInQuarter, nextLesson } from "@/lib/student/schedule";

const TABS = ["overview", "marks", "lessons", "teacher"] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Promise<{ school: string; id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await schoolCtx(params);
  const lang = await getLang();
  const s = data.subjects.find((x) => x.id === id);
  return { title: s ? tr(lang, s.name) : tr(lang, { ru: "Предмет", uz: "Fan" }) };
}

export default async function SubjectPage({ params, searchParams }: { params: Promise<{ school: string; id: string }>; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const { id } = await params;
  if (!school.modules.includes("subjects")) notFound();
  const s = data.subjects.find((x) => x.id === id);
  if (!s) notFound();
  const sp = await searchParams;
  const t = (x: L) => tr(lang, x);
  const tabRaw = one(sp.tab);
  const tab: Tab = (TABS as readonly string[]).includes(tabRaw ?? "") ? (tabRaw as Tab) : "overview";
  const app = `${base}/app`;
  const path = `${app}/subjects/${s.id}`;
  const now = nowTashkentHM();
  const today = data.today;
  const qn = data.currentQuarter;
  const q = data.quarters.find((x) => x.n === qn);

  const all = marksOf(data).filter((m) => m.subjectId === s.id);
  const qMarks = all.filter((m) => m.quarter === qn).sort((a, b) => a.date.localeCompare(b.date));
  const avg = average(qMarks);
  const clsAvg = classSubjectAverage(data, s.id, qn);
  const sum = q && q.start <= today ? attendanceSummary(data, q.start, q.end < today ? q.end : today, now) : null;
  const att = sum?.bySubject.get(s.id);
  const rate = att ? rateOf(att) : null;
  const next = nextLesson(data, now, (l) => l.subjectId === s.id);
  const left = lessonsLeftInQuarter(data, s.id, now);
  const control = data.controls.find((c) => c.subjectId === s.id && c.date >= today);
  const book = gradeBook(data).find((r) => r.subject.id === s.id);
  const staff = data.staff.find((x) => x.id === s.teacherId);
  const has = (m: Parameters<typeof school.modules.includes>[0]) => school.modules.includes(m);

  const tabs = [
    { key: "overview", label: t({ ru: "Обзор", uz: "Umumiy" }) },
    { key: "marks", label: t({ ru: "Мои оценки", uz: "Baholarim" }) },
    { key: "lessons", label: t({ ru: "Уроки", uz: "Darslar" }) },
    { key: "teacher", label: t({ ru: "Учитель", uz: "O'qituvchi" }) },
  ] as const;

  let body: React.ReactNode;
  if (tab === "overview") {
    body = (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Chart} title={quarterLabel(lang, qn)} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
              <Stat value={fmtAvg(avg)} label={t({ ru: "Мой средний", uz: "O'rtacha bahom" })} tone="pri" />
              <Stat value={quarterGrade(avg) ?? "—"} label={t({ ru: "Прогноз четвертной", uz: "Chorak prognozi" })} />
              <Stat value={fmtAvg(clsAvg)} label={t({ ru: "Средний по классу", uz: "Sinf o'rtachasi" })} />
              <Stat value={fmtPct(rate)} label={t({ ru: "Посещено уроков", uz: "Qatnashilgan darslar" })} tone={rate == null ? "ink" : rate >= 0.95 ? "good" : rate >= 0.85 ? "warn" : "bad"} />
            </div>
            {att && (
              <p className="mt-4 text-[14px] text-ink-2">
                {t({
                  ru: `Прошло ${att.held} ${plural(att.held, "урок", "урока", "уроков")}: пропусков без причины — ${att.absent}, по уважительной — ${att.excused}, опозданий — ${att.late}. Доля пропусков — ${fmtPct(att.held ? (att.absent + att.excused) / att.held : 0)}.`,
                  uz: `${att.held} ta dars o'tdi: sababsiz — ${att.absent}, sababli — ${att.excused}, kechikish — ${att.late}. Qoldirilgan darslar ulushi — ${fmtPct(att.held ? (att.absent + att.excused) / att.held : 0)}.`,
                })}
              </p>
            )}
            {has("marks") && (
              <Link href={withQuery(`${app}/marks/plan`, { subject: s.id })} className="btn btn-sec mt-4">
                <I.Target size={16} />
                {t({ ru: "Что нужно для «5»", uz: "«5» uchun nima kerak" })}
              </Link>
            )}
          </Card>
          {book && (
            <Card>
              <CardHead icon={I.Table} title={t({ ru: "Четвертные и годовая", uz: "Chorak va yillik baholar" })} />
              <div className="flex flex-wrap gap-3">
                {book.quarters.map((g, i) => (
                  <div key={i} className="flex flex-col items-center gap-1 rounded-field bg-surface-2 px-4 py-2.5">
                    <span className="text-[12px] font-semibold text-muted">{quarterLabel(lang, i + 1)}</span>
                    {g != null ? <MarkBadge value={g} /> : <span className="h-9 text-[15px] leading-9 text-muted">—</span>}
                  </div>
                ))}
                <div className="flex flex-col items-center gap-1 rounded-field bg-pri-soft px-4 py-2.5">
                  <span className="text-[12px] font-semibold text-pri-text">{t({ ru: "Год (прогноз)", uz: "Yil (prognoz)" })}</span>
                  {book.year != null ? <MarkBadge value={book.year} /> : <span className="h-9 text-[15px] leading-9 text-muted">—</span>}
                </div>
              </div>
            </Card>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Clock} title={t({ ru: "Расписание", uz: "Jadval" })} />
            <dl className="flex flex-col gap-2 text-[14px]">
              <div className="flex justify-between gap-2"><dt className="text-muted">{t({ ru: "Часов в неделю", uz: "Haftasiga soat" })}</dt><dd className="font-bold text-ink">{hoursPerWeek(data, s.id)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted">{t({ ru: "Осталось уроков в четверти", uz: "Chorakda qolgan darslar" })}</dt><dd className="font-bold text-ink">{left}</dd></div>
              {next && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">{t({ ru: "Следующий урок", uz: "Keyingi dars" })}</dt>
                  <dd className="text-right font-bold text-ink">
                    {fmtDayWd(lang, next.date, true)}, {next.start}
                    <span className="block text-[12.5px] font-semibold text-muted">{t(roomLabel(next.room))}</span>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          {control && (
            <Link href={has("exams") ? withQuery(`${app}/exams/prep`, { subject: s.id, date: control.date }) : `${app}/timetable`} className="card card-pad flex items-start gap-3 ring-1 ring-warn/40 hover:bg-surface-2">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-warn-soft text-warn"><I.Target size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold text-ink">{t(control.title)}</span>
                <span className="block text-[13px] text-muted">{relDays(lang, daysBetween(today, control.date))} · {fmtDayWd(lang, control.date, true)}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-bold text-pri-text">{t({ ru: "Подготовиться", uz: "Tayyorlanish" })}<I.ChevronRight size={14} /></span>
              </span>
            </Link>
          )}
        </div>
      </div>
    );
  } else if (tab === "marks") {
    const quarters = data.quarters.filter((x) => quarterState(x, today) !== "future").reverse();
    body = (
      <div className="flex flex-col gap-4">
        {quarters.map((x) => {
          const list = all.filter((m) => m.quarter === x.n).sort((a, b) => b.date.localeCompare(a.date));
          const a = average(list);
          return (
            <Card key={x.n}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-bold text-ink">{quarterLabel(lang, x.n)}</h2>
                <span className="text-[14px] text-muted">
                  {t({ ru: "средний", uz: "o'rtacha" })} <b className="text-ink">{fmtAvg(a)}</b> · {t({ ru: "четвертная", uz: "chorak" })} <b className="text-ink">{quarterGrade(a) ?? "—"}</b>
                </span>
              </div>
              {list.length ? (
                <ul className="flex flex-col divide-y divide-line">
                  {list.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2.5">
                      <MarkBadge value={m.value} control={m.kind === "control"} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-semibold text-ink">{t(MARK_KIND[m.kind])}</div>
                        {m.topic && <div className="truncate text-[13px] text-muted">{t(m.topic)}</div>}
                      </div>
                      <span className="flex-none text-[13px] text-muted">{fmtDay(lang, m.date, true)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={I.Chart}>{t({ ru: "Оценок нет", uz: "Baholar yo'q" })}</Empty>
              )}
            </Card>
          );
        })}
      </div>
    );
  } else if (tab === "lessons") {
    const past = lessonsBetween(data, addDays(today, -14), today, (l) => l.subjectId === s.id).filter((l) => l.date < today || l.start <= now).reverse();
    const ahead = lessonsBetween(data, today, addDays(today, 14), (l) => l.subjectId === s.id).filter((l) => l.date > today || l.start > now);
    const row = (l: { date: string; period: number; start: string; room: string }, isPast: boolean) => {
      const topic = isPast ? data.marks.find((m) => m.date === l.date && m.subjectId === s.id && m.topic)?.topic : undefined;
      const due = data.homework.filter((h) => h.subjectId === s.id && h.due === l.date && h.assigned <= today);
      const given = isPast ? data.homework.filter((h) => h.subjectId === s.id && h.assigned === l.date) : [];
      const marks = isPast ? all.filter((m) => m.date === l.date) : [];
      const a = isPast ? data.attendance.find((x) => x.studentId === data.me.id && x.date === l.date && x.period === l.period) : undefined;
      const ctl = data.controls.some((c) => c.subjectId === s.id && c.date === l.date) || (isPast && marks.some((m) => m.kind === "control"));
      return (
        <li key={`${l.date}-${l.period}`}>
          <Link href={withQuery(`${app}/timetable`, { view: "day", day: l.date, lesson: `${l.date}:${l.period}` })} className="flex gap-3 py-3 hover:opacity-85">
            <div className="w-16 flex-none leading-tight">
              <div className="text-[14px] font-bold text-ink">{fmtDayWd(lang, l.date, true).split(", ")[1]}</div>
              <div className="text-[12px] text-muted">{fmtDayWd(lang, l.date, true).split(", ")[0]}, {l.start}</div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span>{periodLabel(lang, l.period)} · {t(roomLabel(l.room))}</span>
                {ctl && <Chip tone="warn">{t({ ru: "Контрольная", uz: "Nazorat ishi" })}</Chip>}
              </div>
              {topic && <div className="text-[14px] font-semibold text-ink">{t(topic)}</div>}
              {!isPast && !due.length && <div className="text-[14px] text-muted">{t({ ru: "Тема появится после урока", uz: "Mavzu darsdan keyin paydo bo'ladi" })}</div>}
              {due.map((h) => (
                <div key={h.id} className="mt-0.5 text-[14px] text-ink-2"><span className="font-semibold text-muted">{t({ ru: "К уроку: ", uz: "Darsga: " })}</span>{t(h.text)}</div>
              ))}
              {given.map((h) => (
                <div key={h.id} className="mt-0.5 text-[14px] text-ink-2"><span className="font-semibold text-muted">{t({ ru: "Задано: ", uz: "Berildi: " })}</span>{t(h.text)}</div>
              ))}
              {(marks.length > 0 || (a && a.status !== "present")) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {marks.map((m) => <MarkBadge key={m.id} value={m.value} size="sm" control={m.kind === "control"} />)}
                  {a && a.status !== "present" && <AttChip status={a.status} lang={lang} />}
                </div>
              )}
            </div>
          </Link>
        </li>
      );
    };
    body = (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHead icon={I.Calendar} title={t({ ru: "Ближайшие 14 дней", uz: "Yaqin 14 kun" })} />
          {ahead.length ? <ul className="flex flex-col divide-y divide-line">{ahead.map((l) => row(l, false))}</ul> : <Empty icon={I.Calendar}>{t({ ru: "Уроков в ближайшие две недели нет", uz: "Yaqin ikki haftada darslar yo'q" })}</Empty>}
        </Card>
        <Card>
          <CardHead icon={I.History} title={t({ ru: "Прошедшие уроки", uz: "O'tgan darslar" })} />
          {past.length ? <ul className="flex flex-col divide-y divide-line">{past.map((l) => row(l, true))}</ul> : <Empty icon={I.History}>{t({ ru: "За две недели уроков не было", uz: "Ikki hafta ichida darslar bo'lmagan" })}</Empty>}
        </Card>
      </div>
    );
  } else {
    const other = data.subjects.filter((x) => x.teacherId === s.teacherId && x.id !== s.id);
    const nextT = nextLesson(data, now, (l) => l.teacherId === s.teacherId);
    body = (
      <Card className="max-w-[620px]">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-pri-soft text-[18px] font-extrabold text-pri-text" aria-hidden="true">
            {teacherName(data, s.teacherId).split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </span>
          <div className="min-w-0">
            <div className="h-display text-[22px]">{teacherName(data, s.teacherId)}</div>
            <div className="text-[14px] text-muted">
              {[s, ...other].map((x) => t(x.name)).join(", ")}
              {data.classGroup.homeroomTeacherId === s.teacherId && ` · ${t({ ru: "классный руководитель", uz: "sinf rahbari" })}`}
            </div>
          </div>
        </div>
        <dl className="mt-5 flex flex-col gap-3 text-[14px]">
          {staff?.phone && (
            <div className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
              <dt className="text-muted">{t({ ru: "Телефон", uz: "Telefon" })}</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <a href={`tel:${staff.phone.replace(/\s/g, "")}`} className="btn btn-sec min-h-10 px-3"><I.Phone size={16} />{staff.phone}</a>
                <CopyButton value={staff.phone} />
              </dd>
            </div>
          )}
          <div className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
            <dt className="text-muted">Telegram</dt>
            <dd className="font-semibold text-ink">{staff?.telegram ? t({ ru: "подключён — уведомления приходят", uz: "ulangan — bildirishnomalar keladi" }) : t({ ru: "не подключён", uz: "ulanmagan" })}</dd>
          </div>
          {nextT && (
            <div className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
              <dt className="text-muted">{t({ ru: "Ближайший урок", uz: "Yaqin dars" })}</dt>
              <dd className="font-semibold text-ink">{t(subjectById(data, nextT.subjectId).name)} · {fmtDayWd(lang, nextT.date, true)}, {nextT.start}, {t(roomLabel(nextT.room))}</dd>
            </div>
          )}
        </dl>
        {has("messages") && (
          <Link href={`${app}/messages?compose=1&to=${s.teacherId}`} className="btn btn-pri mt-5">
            <I.Mail size={16} />
            {t({ ru: "Написать учителю", uz: "O'qituvchiga yozish" })}
          </Link>
        )}
      </Card>
    );
  }

  return (
    <>
      <Link href={`${app}/subjects`} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-bold text-muted hover:text-ink">
        <I.ChevronLeft size={16} />
        {t({ ru: "Предметы", uz: "Fanlar" })}
      </Link>
      <PageTitle>
        <span className="flex items-center gap-3">
          <SubjectIcon subject={s} size={44} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{t(s.name)}</span>
        </span>
      </PageTitle>
      <LinkTabs items={tabs.map((x) => ({ href: x.key === "overview" ? path : `${path}?tab=${x.key}`, label: x.label, on: x.key === tab }))} />
      {body}
    </>
  );
}
