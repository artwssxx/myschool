"use client";

import { createContext, useContext, useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Bell, Lesson, LessonChange } from "@/lib/data/helpers";
import { fmtDay, tr, WEEKDAYS_SHORT, weekdayIndex, type L } from "@/lib/i18n";
import { applyLessonChanges } from "@/lib/student/changes";
import { buildIcs, type IcsEvent } from "@/lib/student/ics";
import { useLessonChanges } from "./demo";
import { roomLabel } from "./format";

// Замены и отмены уроков (DEMO_KEYS.lessonChanges) поверх серверного расписания: обёртка урока,
// сводка изменений на период и скачивание календаря .ics с учётом замен.

interface Ctx {
  classId: string;
  changes: LessonChange[];
  teachers: Record<string, string>;
  subjects: Record<string, L>;
}
const ChangesCtx = createContext<Ctx | null>(null);

/** Даёт вложенным ChangeWrap и ChangesBanner изменения класса и имена учителей/предметов. */
export function ChangesProvider({ classId, teachers, subjects, seed, children }: { classId: string; teachers: Record<string, string>; subjects: Record<string, L>; seed?: LessonChange[]; children: React.ReactNode }) {
  const { changes } = useLessonChanges(classId, seed);
  const value = useMemo(() => ({ classId, changes, teachers, subjects }), [classId, changes, teachers, subjects]);
  return <ChangesCtx.Provider value={value}>{children}</ChangesCtx.Provider>;
}

function useChanges(): Ctx {
  return useContext(ChangesCtx) ?? { classId: "", changes: [], teachers: {}, subjects: {} };
}

/** Подпись изменения: «Урок отменён», «Замена: R. Aliyev», «Кабинет 205». */
export function changeText(c: LessonChange, lang: "ru" | "uz", teachers: Record<string, string>, subjects: Record<string, L>): string {
  const t = (s: L) => tr(lang, s);
  const parts: string[] = [];
  if (c.kind === "cancel") parts.push(t({ ru: "Урок отменён", uz: "Dars bekor qilindi" }));
  else if (c.kind === "extra") parts.push(t({ ru: "Дополнительный урок", uz: "Qo'shimcha dars" }) + (c.subjectId && subjects[c.subjectId] ? `: ${t(subjects[c.subjectId])}` : ""));
  else if (c.kind === "substitute") {
    if (c.subjectId && subjects[c.subjectId]) parts.push(`${t({ ru: "Вместо урока", uz: "Dars o'rniga" })}: ${t(subjects[c.subjectId])}`);
    if (c.teacherId) parts.push(`${t({ ru: "Замена", uz: "Almashtirish" })}: ${teachers[c.teacherId] ?? c.teacherId}`);
    if (!c.subjectId && !c.teacherId) parts.push(t({ ru: "Замена урока", uz: "Dars almashtirildi" }));
  }
  if (c.room && c.kind !== "cancel") parts.push(tr(lang, roomLabel(c.room)).replace(/^./, (x) => x.toUpperCase()));
  if (c.kind === "room" && !c.room) parts.push(t({ ru: "Другой кабинет", uz: "Boshqa xona" }));
  if (c.note) parts.push(c.note);
  return parts.join(" · ");
}

/** Урок с учётом изменений: отменённый — зачёркнут, у заменённого — подпись. */
export function ChangeWrap({ date, period, children, className = "" }: { date: string; period: number; children: React.ReactNode; className?: string }) {
  const { lang } = useSchool();
  const { classId, changes, teachers, subjects } = useChanges();
  const c = [...changes].reverse().find((x) => x.classId === classId && x.date === date && x.period === period);
  if (!c) return <>{children}</>;
  const cancelled = c.kind === "cancel";
  return (
    <div className={className}>
      <div className={cancelled ? "opacity-55 [&_*]:line-through" : ""}>{children}</div>
      <div className={`mx-2 mb-1 mt-0.5 flex items-start gap-1.5 rounded-chip px-2 py-1 text-[12.5px] font-bold ${cancelled ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>
        <span className="mt-px flex-none"><I.Swap size={13} /></span>
        <span className="min-w-0">{changeText(c, lang, teachers, subjects)}</span>
      </div>
    </div>
  );
}

/** Сводка изменений расписания на даты from…to (ничего не рисует, если изменений нет). */
export function ChangesBanner({ from, to, className = "" }: { from: string; to: string; className?: string }) {
  const t = useT();
  const { lang } = useSchool();
  const { classId, changes, teachers, subjects } = useChanges();
  const list = changes.filter((c) => c.classId === classId && c.date >= from && c.date <= to).sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);
  if (!list.length) return null;
  return (
    <section className={`card card-pad ring-1 ring-warn/40 ${className}`} aria-live="polite">
      <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-warn">
        <I.Swap size={17} />
        {t({ ru: "Изменения в расписании", uz: "Jadvaldagi o'zgarishlar" })}
      </div>
      <ul className="flex flex-col gap-1.5 text-[14px] text-ink-2">
        {list.map((c) => (
          <li key={c.id} className="flex flex-wrap gap-x-2">
            <span className="font-bold text-ink">
              {WEEKDAYS_SHORT[lang][weekdayIndex(c.date)]}, {fmtDay(lang, c.date, true)} · {t({ ru: `${c.period}-й урок`, uz: `${c.period}-dars` })}
            </span>
            <span>{changeText(c, lang, teachers, subjects)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Дополнительные уроки дня (их нет в обычном расписании). */
export function ExtraLessons({ date, bells }: { date: string; bells: Bell[] }) {
  const t = useT();
  const { lang } = useSchool();
  const { classId, changes, teachers, subjects } = useChanges();
  const extras = applyLessonChanges(date, [], changes, classId, bells).filter((l) => l.extra);
  if (!extras.length) return null;
  return (
    <ul className="mt-2 flex flex-col gap-1.5">
      {extras.map((l) => (
        <li key={l.period} className="flex items-center gap-3 rounded-field bg-warn-soft px-3 py-2 text-[14px] text-warn">
          <span className="w-11 flex-none text-right font-bold tabular-nums">{l.start}</span>
          <span className="min-w-0 flex-1 font-semibold">
            {subjects[l.subjectId] ? t(subjects[l.subjectId]) : t({ ru: "Дополнительный урок", uz: "Qo'shimcha dars" })}
            <span className="block text-[12.5px] font-normal">{l.change ? changeText(l.change, lang, teachers, subjects) : ""}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface IcsLesson {
  date: string;
  lessons: Lesson[];
}

/** Кнопка «Скачать календарь (.ics)»: уроки на две недели с учётом замен. */
export function IcsDownload({ days, bells, calName, fileName, compact = false }: { days: IcsLesson[]; bells: Bell[]; calName: string; fileName: string; compact?: boolean }) {
  const t = useT();
  const { lang } = useSchool();
  const { classId, changes, teachers, subjects } = useChanges();
  const download = () => {
    const events: IcsEvent[] = [];
    for (const d of days) {
      for (const l of applyLessonChanges(d.date, d.lessons, changes, classId, bells)) {
        const subj = subjects[l.subjectId];
        const teacher = teachers[l.teacherId];
        events.push({
          uid: `${classId}-${d.date}-${l.period}`,
          date: d.date,
          start: l.start,
          end: l.end,
          summary: `${l.period}. ${subj ? tr(lang, subj) : l.subjectId}${l.cancelled ? ` (${tr(lang, { ru: "отменён", uz: "bekor qilingan" })})` : ""}`,
          location: l.room ? tr(lang, roomLabel(l.room)) : undefined,
          description: [teacher, l.change ? changeText(l.change, lang, teachers, subjects) : ""].filter(Boolean).join("\n"),
          cancelled: l.cancelled,
        });
      }
    }
    const blob = new Blob([buildIcs(events, { name: calName })], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const label = t({ ru: "Скачать календарь (.ics)", uz: "Taqvimni yuklab olish (.ics)" });
  return (
    <button type="button" onClick={download} className={`btn btn-sec ${compact ? "w-[42px] px-0" : ""}`} aria-label={compact ? label : undefined} title={label}>
      <I.Download size={17} />
      {!compact && <span>{t({ ru: "В календарь", uz: "Taqvimga" })}</span>}
    </button>
  );
}
