"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Subject, WorkOff } from "@/lib/data/helpers";
import { fmtDay, plural } from "@/lib/i18n";
import { isOverdueWorkOff, splitWorkOffs } from "@/lib/student/homework";
import { useMyWorkOffs } from "./demo";
import { daysBetween, fmtDayWd, periodLabel, relDays } from "./format";

// Отработки ученика (DEMO_KEYS.workOffs поверх данных школы — учитель создаёт и закрывает их на том же
// ключе). full — страница «Отработки»; compact — карточка с открытыми отработками.
export default function WorkOffList({
  seed,
  studentId,
  subjects,
  teachers,
  today,
  mode = "full",
  dayHref,
  allHref,
  mailHref,
}: {
  seed: WorkOff[];
  studentId: string;
  subjects: Subject[];
  teachers: Record<string, string>;
  today: string;
  mode?: "full" | "compact";
  /** Ссылка на день расписания (урок, за который отработка): префикс, к нему добавляется дата. */
  dayHref?: string;
  allHref?: string;
  /** Написать учителю: префикс адреса почты, к нему добавляется id учителя. */
  mailHref?: string;
}) {
  const t = useT();
  const { lang } = useSchool();
  const { items } = useMyWorkOffs(studentId, seed);
  const { open, done } = splitWorkOffs(items, today);
  const overdue = open.filter((w) => isOverdueWorkOff(w, today)).length;
  const subj = (id: string) => subjects.find((s) => s.id === id);

  const card = (w: WorkOff) => {
    const s = subj(w.subjectId);
    const late = isOverdueWorkOff(w, today);
    const d = daysBetween(today, w.due);
    return (
      <li key={w.id} className={mode === "full" ? `card card-pad ${late ? "ring-1 ring-bad/40" : ""}` : "py-3"}>
        <div className="flex items-start gap-3">
          <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-chip ${w.status === "done" ? "bg-good-soft text-good" : late ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>
            {w.status === "done" ? <I.CheckCircle size={19} /> : <I.Repeat size={19} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[15px] font-bold text-ink">{s ? t(s.name) : w.subjectId}</span>
              {w.status === "done" ? (
                <span className="chip bg-good-soft text-good">{t({ ru: "Сдана", uz: "Topshirilgan" })}{w.doneAt ? ` · ${fmtDay(lang, w.doneAt, true)}` : ""}</span>
              ) : late ? (
                <span className="chip bg-bad-soft text-bad">{t({ ru: `Просрочена на ${-d} ${plural(-d, "день", "дня", "дней")}`, uz: `${-d} kun kechikdi` })}</span>
              ) : (
                <span className={`chip ${d <= 1 ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2"}`}>
                  {t({ ru: "Срок", uz: "Muddat" })}: {d >= 0 && d <= 2 ? relDays(lang, d).toLowerCase() : fmtDayWd(lang, w.due, true)}
                </span>
              )}
            </div>
            <p className="mt-1 text-[15px] text-ink-2">{t(w.task)}</p>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
              {dayHref ? (
                <Link href={`${dayHref}${w.date}`} className="font-semibold hover:text-ink hover:underline">
                  {w.reason === "absent" ? t({ ru: "Пропуск", uz: "Qoldirilgan dars" }) : t({ ru: "Контрольная на «2»", uz: "Nazorat ishi «2»" })}: {fmtDayWd(lang, w.date, true)}, {periodLabel(lang, w.period).toLowerCase()}
                </Link>
              ) : (
                <span>
                  {w.reason === "absent" ? t({ ru: "Пропуск", uz: "Qoldirilgan dars" }) : t({ ru: "Контрольная на «2»", uz: "Nazorat ishi «2»" })}: {fmtDayWd(lang, w.date, true)}, {periodLabel(lang, w.period).toLowerCase()}
                </span>
              )}
              {teachers[w.teacherId] && <span>{teachers[w.teacherId]}</span>}
              {mode === "full" && w.status === "open" && <span>{t({ ru: "Срок", uz: "Muddat" })}: {fmtDayWd(lang, w.due)}</span>}
            </div>
            {mode === "full" && w.status === "open" && mailHref && (
              <Link href={`${mailHref}${w.teacherId}`} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-bold text-pri-text hover:underline">
                <I.Mail size={15} />
                {t({ ru: "Написать учителю", uz: "O'qituvchiga yozish" })}
              </Link>
            )}
          </div>
        </div>
      </li>
    );
  };

  if (mode === "compact") {
    return (
      <section className="card card-pad">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
            <span className="text-muted"><I.Repeat size={17} /></span>
            {t({ ru: "Отработки", uz: "Qayta topshirishlar" })}
            {open.length > 0 && <span className={`chip ${overdue ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>{open.length}</span>}
          </h2>
          {allHref && (
            <Link href={allHref} className="flex items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
              {t({ ru: "Все", uz: "Barchasi" })}
              <I.ChevronRight size={15} />
            </Link>
          )}
        </div>
        {open.length ? (
          <ul className="flex flex-col divide-y divide-line">{open.slice(0, 4).map(card)}</ul>
        ) : (
          <p className="flex items-center gap-2 py-2 text-[14px] text-muted">
            <I.CheckCircle size={18} />
            {t({ ru: "Открытых отработок нет", uz: "Ochiq qayta topshirishlar yo'q" })}
          </p>
        )}
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-2 flex items-baseline gap-2 px-1 text-[16px] font-bold text-ink">
          {t({ ru: "Нужно сдать", uz: "Topshirish kerak" })}
          <span className="text-[13px] font-semibold text-muted">{open.length}</span>
          {overdue > 0 && <span className="ml-auto text-[13px] font-bold text-bad">{t({ ru: `просрочено: ${overdue}`, uz: `muddati o'tgan: ${overdue}` })}</span>}
        </h2>
        {open.length ? (
          <ul className="flex flex-col gap-3">{open.map(card)}</ul>
        ) : (
          <div className="card card-pad flex items-center gap-2 text-[15px] text-muted">
            <I.CheckCircle size={20} />
            {t({ ru: "Открытых отработок нет — всё сдано", uz: "Ochiq qayta topshirishlar yo'q — hammasi topshirilgan" })}
          </div>
        )}
      </section>
      {done.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-baseline gap-2 px-1 text-[16px] font-bold text-ink">
            {t({ ru: "Выполненные", uz: "Bajarilganlar" })}
            <span className="text-[13px] font-semibold text-muted">{done.length}</span>
          </h2>
          <ul className="flex flex-col gap-3">{done.map(card)}</ul>
        </section>
      )}
    </div>
  );
}
