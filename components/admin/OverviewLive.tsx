"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { shortName, withQuery } from "@/lib/admin/format";
import { CHANGE_LABEL, roomLabel } from "@/lib/admin/labels";
import { applyTimetableEdits, lessonsOnDate, type SchoolLesson, type TimetableEdits } from "@/lib/admin/timetable";
import type { Bell, Excuse, Feedback, LessonChange } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ADMIN_KEYS } from "./keys";
import { useInactive } from "./store";
import { Badge, EmptyRow, Tile } from "./ui";

// Живые части обзора: то, что зависит от демо-правок (замены, деактивированные учителя,
// справки и обратная связь из общего хранилища).

export interface OverviewLiveProps {
  root: string;
  focusDay: string;
  focusLabel: L;
  weekDays: number;
  bells: Bell[];
  template: SchoolLesson[];
  changesSeed: LessonChange[];
  excusesSeed: Excuse[];
  feedbackSeed: Feedback[];
  dir: Dir;
  missing: { lessons: number; classes: number };
}

const NO_EDITS: TimetableEdits = {};

function useFocus(p: OverviewLiveProps) {
  const { items: changes } = useDemoCollection<LessonChange>(DEMO_KEYS.lessonChanges, p.changesSeed);
  const inactive = useInactive();
  const [edits] = useDemoState<TimetableEdits>(ADMIN_KEYS.timetable, NO_EDITS);
  return useMemo(
    () => lessonsOnDate(applyTimetableEdits(p.template, edits, p.bells), p.focusDay, { weekDays: p.weekDays, bells: p.bells, changes, inactive }),
    [p.template, edits, p.focusDay, p.weekDays, p.bells, changes, inactive],
  );
}

export function LiveTiles(p: OverviewLiveProps) {
  const t = useT();
  const lessons = useFocus(p);
  const { items: excuses } = useDemoCollection<Excuse>(DEMO_KEYS.excuses, p.excusesSeed);
  const { items: feedback } = useDemoCollection<Feedback>(DEMO_KEYS.feedback, p.feedbackSeed);
  const running = lessons.filter((l) => !l.cancelled);
  const classes = new Set(running.map((l) => l.classId)).size;
  const noTeacher = lessons.filter((l) => l.needsTeacher).length;
  const changed = lessons.filter((l) => l.change).length;
  const pending = excuses.filter((e) => e.status === "pending").length;
  const fresh = feedback.filter((f) => f.status === "new").length;
  const day = `date=${p.focusDay}`;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Tile icon={I.Calendar} tone="pri" value={running.length} label={t({ ru: `Уроков ${p.focusLabel.ru}`, uz: `Darslar: ${p.focusLabel.uz}` })} hint={t({ ru: `в ${classes} классах`, uz: `${classes} ta sinfda` })} href={`${p.root}/timetable`} />
      <Tile icon={I.User} tone={noTeacher ? "bad" : "good"} value={noTeacher} label={t({ ru: "Без учителя", uz: "O'qituvchisiz" })} hint={noTeacher ? t({ ru: "нужна замена", uz: "almashtirish kerak" }) : t({ ru: "все уроки закрыты", uz: "barcha darslar yopilgan" })} href={`${p.root}/changes?${day}&only=need`} />
      <Tile icon={I.Swap} tone={changed ? "acc" : "muted"} value={changed} label={t({ ru: "Замены и отмены", uz: "Almashtirish va bekor" })} hint={t(p.focusLabel)} href={`${p.root}/changes?${day}`} />
      <Tile icon={I.Alert} tone={p.missing.lessons ? "warn" : "good"} value={p.missing.lessons} label={t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })} hint={t({ ru: `уроков за неделю, ${p.missing.classes} кл.`, uz: `haftalik darslar, ${p.missing.classes} sinf` })} href={`${p.root}/reports?tab=missing`} />
      <Tile icon={I.FileText} tone={pending ? "warn" : "muted"} value={pending} label={t({ ru: "Справки на рассмотрении", uz: "Ko'rib chiqilayotgan arizalar" })} href={`${p.root}/excuses?status=pending`} />
      <Tile icon={I.Inbox} tone={fresh ? "acc" : "muted"} value={fresh} label={t({ ru: "Обратная связь без ответа", uz: "Javobsiz murojaatlar" })} href={`${p.root}/feedback?status=new`} />
    </div>
  );
}

/** Уроки ближайшего учебного дня, которые требуют внимания: без учителя, с заменой или отменой. */
export function FocusDayCard(p: OverviewLiveProps) {
  const t = useT();
  const lessons = useFocus(p);
  const list = lessons.filter((l) => l.needsTeacher || l.change).slice(0, 12);
  const cls = (id: string) => (p.dir.classes[id] ? t(p.dir.classes[id].name) : id);
  return (
    <section className="card card-pad min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[14px] font-bold text-ink-2">
          <span className="text-muted">
            <I.Swap size={17} />
          </span>
          {t({ ru: `Требует внимания ${p.focusLabel.ru}`, uz: `E'tibor talab qiladi: ${p.focusLabel.uz}` })}
        </div>
        <Link href={`${p.root}/changes?date=${p.focusDay}`} className="flex items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
          {t({ ru: "Замены", uz: "Almashtirishlar" })}
          <I.ChevronRight size={15} />
        </Link>
      </div>
      {list.length ? (
        <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
          {list.map((l) => {
            const s = p.dir.subjects[l.subjectId];
            return (
              <li key={`${l.classId}:${l.period}:${l.extra ? "x" : ""}`} className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-field px-2 py-2 hover:bg-surface-2">
                <span className="text-center text-[15px] font-extrabold tabular-nums text-ink">{l.period}</span>
                <span className="min-w-0">
                  <span className="flex min-w-0 items-center gap-2 text-[14px]">
                    <span className="font-bold text-ink">{cls(l.classId)}</span>
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s?.color }} aria-hidden="true" />
                    <span className="truncate">{s ? t(s.name) : l.subjectId}</span>
                  </span>
                  <span className="block truncate text-[12.5px] text-muted">
                    {l.teacherId ? p.dir.staff[l.teacherId] : t({ ru: "Учитель не назначен", uz: "O'qituvchi tayinlanmagan" })}
                    {l.plannedTeacherId ? ` · ${t({ ru: "вместо", uz: "o'rniga" })} ${shortName(p.dir.staff[l.plannedTeacherId] ?? "")}` : ""}
                  </span>
                </span>
                {l.needsTeacher ? (
                  <Link href={withQuery(`${p.root}/changes`, { date: p.focusDay, class: l.classId, period: l.period })} className="chip bg-bad-soft text-bad hover:underline">
                    {t({ ru: "Нужна замена", uz: "Almashtirish kerak" })}
                  </Link>
                ) : l.change ? (
                  <Badge tone={l.cancelled ? "muted" : "acc"}>
                    {t(CHANGE_LABEL[l.change.kind])}
                    {l.change.kind === "room" && l.room ? ` · ${t(roomLabel(l.room))}` : ""}
                  </Badge>
                ) : (
                  <span />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyRow>{t({ ru: "Все уроки с учителями, замен и отмен нет.", uz: "Barcha darslar o'qituvchili, almashtirish va bekor qilishlar yo'q." })}</EmptyRow>
      )}
    </section>
  );
}
