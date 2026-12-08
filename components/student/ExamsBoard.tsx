"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MarkBadge } from "@/components/ui";
import type { Subject } from "@/lib/data/helpers";
import { useDemoCollection } from "@/lib/demo-store";
import { plural, tr } from "@/lib/i18n";
import { EXAM_KIND_LABEL, EXAMS_KEY, type StaffExam } from "@/lib/staff/exams";
import { byMonth, type PastControl } from "@/lib/student/exams";
import { daysBetween, fmtDayWd, fmtMonth, periodLabel, roomLabel, withQuery } from "./format";

/** Контрольные класса из демо-хранилища учителей (staff.exams) без отменённых. */
export function useClassExams(classId: string, seed: StaffExam[]) {
  const col = useDemoCollection<StaffExam>(EXAMS_KEY, seed);
  return useMemo(() => col.items.filter((e) => e.classId === classId).sort((a, b) => a.date.localeCompare(b.date) || (a.period ?? 0) - (b.period ?? 0)), [col.items, classId]);
}

// Контрольные: ближайшие (с обратным отсчётом) и прошедшие по месяцам, фильтр по предмету (?subject=).
// Ближайшие — то, что учителя запланировали (staff.exams; seed — data.controls), прошедшие — по оценкам.
export default function ExamsBoard({ classId, seed, past, subjects, today, subject, tab, path, teachers }: { classId: string; seed: StaffExam[]; past: PastControl[]; subjects: Subject[]; today: string; subject: string | null; tab: "upcoming" | "past"; path: string; teachers: Record<string, string> }) {
  const t = useT();
  const { lang } = useSchool();
  const all = useClassExams(classId, seed);
  const subj = (id: string) => subjects.find((s) => s.id === id);
  const upcoming = all.filter((e) => e.date >= today && (!subject || e.subjectId === subject));
  const cancelled = upcoming.filter((e) => e.status === "cancelled");
  const planned = upcoming.filter((e) => e.status !== "cancelled");
  const pastList = past.filter((c) => !subject || c.subjectId === subject);
  const href = (q: { tab?: string; subject?: string | null }) => withQuery(path, { tab: (q.tab ?? tab) === "past" ? "past" : undefined, subject: q.subject === undefined ? subject : q.subject });
  const present = subjects.filter((s) => all.some((e) => e.subjectId === s.id) || past.some((c) => c.subjectId === s.id));

  const chip = (on: boolean) => `inline-flex min-h-10 flex-none items-center gap-1.5 rounded-btn border px-3 text-[14px] font-bold ${on ? "border-transparent bg-ink text-surface" : "border-line-2 bg-surface text-ink-2 hover:bg-surface-2"}`;

  return (
    <>
      <nav className="tabs-row mb-4" aria-label={t({ ru: "Контрольные", uz: "Nazorat ishlari" })}>
        <Link href={href({ tab: "upcoming" })} aria-current={tab === "upcoming" ? "page" : undefined} className="tab">
          {t({ ru: "Ближайшие", uz: "Yaqin" })} <span className="ml-1 tabular-nums opacity-70">{planned.length}</span>
        </Link>
        <Link href={href({ tab: "past" })} aria-current={tab === "past" ? "page" : undefined} className="tab">
          {t({ ru: "Прошедшие", uz: "O'tgan" })} <span className="ml-1 tabular-nums opacity-70">{pastList.length}</span>
        </Link>
      </nav>
      {present.length > 1 && (
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t({ ru: "Предмет", uz: "Fan" })}>
          <Link href={href({ subject: null })} className={chip(!subject)}>{t({ ru: "Все предметы", uz: "Barcha fanlar" })}</Link>
          {present.map((s) => (
            <Link key={s.id} href={href({ subject: s.id })} className={chip(subject === s.id)}>
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
              {t(s.short)}
            </Link>
          ))}
        </div>
      )}

      {tab === "upcoming" ? (
        planned.length ? (
          <div className="flex flex-col gap-6">
            {byMonth(planned).map(([month, list]) => (
              <section key={month}>
                <h2 className="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{fmtMonth(lang, month)}</h2>
                <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {list.map((e) => {
                    const s = subj(e.subjectId);
                    const d = daysBetween(today, e.date);
                    const tone = d <= 2 ? "bg-bad-soft text-bad" : d <= 7 ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2";
                    return (
                      <li key={e.id}>
                        <Link href={withQuery(`${path}/prep`, { subject: e.subjectId, date: e.date, exam: e.id })} className="card card-pad flex h-full items-start gap-4 hover:ring-2 hover:ring-line-2">
                          <div className={`flex w-16 flex-none flex-col items-center rounded-field py-2 leading-tight ${tone}`}>
                            <span className="h-display text-[24px] tabular-nums">{d}</span>
                            <span className="text-[11.5px] font-bold">{t({ ru: plural(d, "день", "дня", "дней"), uz: "kun" })}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {s && <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} aria-hidden="true" />}
                              <span className="text-[15px] font-bold text-ink">{s ? t(s.name) : e.subjectId}</span>
                              {e.kind !== "control" && <span className="chip bg-acc-soft text-acc-text">{t(EXAM_KIND_LABEL[e.kind])}</span>}
                            </div>
                            <div className="mt-0.5 text-[14px] text-ink-2">{t(e.title)}</div>
                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
                              <span className="font-semibold text-ink-2">{d === 0 ? t({ ru: "Сегодня", uz: "Bugun" }) : d === 1 ? t({ ru: "Завтра", uz: "Ertaga" }) : fmtDayWd(lang, e.date)}</span>
                              {e.period != null && <span>{periodLabel(lang, e.period)}</span>}
                              {e.room && <span>{tr(lang, roomLabel(e.room))}</span>}
                              {teachers[e.teacherId] && <span>{teachers[e.teacherId]}</span>}
                            </div>
                            {e.note && <p className="mt-1.5 text-[13px] text-ink-2">{e.note}</p>}
                            <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-pri-text">
                              {t({ ru: "Подготовиться", uz: "Tayyorlanish" })}
                              <I.ChevronRight size={14} />
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            {cancelled.length > 0 && (
              <section>
                <h2 className="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Отменены", uz: "Bekor qilingan" })}</h2>
                <ul className="flex flex-col gap-2">
                  {cancelled.map((e) => (
                    <li key={e.id} className="card card-pad flex items-center gap-3 opacity-70">
                      <span className="text-muted"><I.Close size={18} /></span>
                      <span className="min-w-0 flex-1 text-[14px] text-ink-2 line-through">{subj(e.subjectId) ? t(subj(e.subjectId)!.name) : ""} · {fmtDayWd(lang, e.date, true)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          <section className="card card-pad">
            <div className="flex flex-col items-start gap-2 py-1 text-[15px] text-muted">
              <I.CheckCircle size={22} />
              {t({ ru: "Ближайших контрольных нет. Учителя добавляют их минимум за неделю.", uz: "Yaqin nazorat ishlari yo'q. O'qituvchilar ularni kamida bir hafta oldin qo'shadi." })}
            </div>
          </section>
        )
      ) : pastList.length ? (
        <div className="flex flex-col gap-6">
          {byMonth(pastList).map(([month, list]) => (
            <section key={month}>
              <h2 className="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{fmtMonth(lang, month)}</h2>
              <ul className="card divide-y divide-line">
                {list.map((c) => {
                  const s = subj(c.subjectId);
                  return (
                    <li key={`${c.subjectId}-${c.date}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      {s && <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-semibold text-ink">{s ? t(s.name) : c.subjectId}</div>
                        <div className="text-[13px] text-muted">{t({ ru: `Контрольная №${c.n}`, uz: `${c.n}-nazorat ishi` })} · {fmtDayWd(lang, c.date, true)}</div>
                      </div>
                      {c.myMark ? <MarkBadge value={c.myMark} control /> : <span className="chip bg-surface-2 text-muted">{t({ ru: "не писал(а)", uz: "yozmagan" })}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <section className="card card-pad text-[15px] text-muted">{t({ ru: "Прошедших контрольных пока нет", uz: "O'tgan nazorat ishlari hozircha yo'q" })}</section>
      )}
    </>
  );
}

/** Заголовок страницы подготовки: берёт контрольную из демо-хранилища учителя (название, кабинет, заметка). */
export function ExamPrepHead({ classId, seed, examId, subjectId, date, today, fallbackTitle }: { classId: string; seed: StaffExam[]; examId?: string; subjectId: string; date: string; today: string; fallbackTitle: string }) {
  const t = useT();
  const { lang } = useSchool();
  const all = useClassExams(classId, seed);
  const e = all.find((x) => x.id === examId) ?? all.find((x) => x.subjectId === subjectId && x.date === date);
  const d = daysBetween(today, date);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className={`flex items-baseline gap-2 rounded-field px-3 py-2 ${d <= 2 ? "bg-bad-soft text-bad" : d <= 7 ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2"}`}>
        <span className="h-display text-[26px] tabular-nums">{Math.max(0, d)}</span>
        <span className="text-[13px] font-bold">{d === 0 ? t({ ru: "сегодня", uz: "bugun" }) : t({ ru: `${plural(d, "день", "дня", "дней")} до контрольной`, uz: "kun qoldi" })}</span>
      </div>
      <div className="min-w-0 text-[14px] text-ink-2">
        <div className="font-bold text-ink">{e ? t(e.title) : fallbackTitle}</div>
        <div className="text-muted">
          {fmtDayWd(lang, date)}
          {e?.period != null && ` · ${periodLabel(lang, e.period)}`}
          {e?.room && ` · ${tr(lang, roomLabel(e.room))}`}
          {e?.status === "cancelled" && ` · ${t({ ru: "отменена", uz: "bekor qilingan" })}`}
        </div>
        {e?.note && <p className="mt-1 text-ink-2">{e.note}</p>}
      </div>
    </div>
  );
}
