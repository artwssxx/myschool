import Link from "next/link";
import { I } from "@/components/icons";
import { MarkBadge, SubjectIcon } from "@/components/ui";
import { addDays, dayOffReason, HOLIDAYS, lessonsOn, marksOf, subjectById, teacherName, weekdayOf, type Lesson, type SchoolData, type WorkOff } from "@/lib/data/helpers";
import { fmtDay, plural, tr, WEEKDAYS, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";
import { attendanceSummary, rateOf } from "./attendance";
import { AttChip, Chip, DayOff, phaseOf, WEEKEND } from "./bits";
import { fmtPct, periodLabel, roomLabel } from "./format";
import { ChangeWrap, ExtraLessons } from "./LessonChanges";

// Виды расписания «день» и «месяц» (серверные). Неделя — на странице расписания.

/** Уроки дня подробно: тема, домашка к уроку, контрольная, оценки и посещаемость. */
export function DayView({ data, lang, date, now, lessonHref }: { data: SchoolData; lang: Lang; date: string; now: string; lessonHref: (d: string, l: Lesson) => string }) {
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const lessons = lessonsOn(data, date);
  if (!lessons.length)
    return (
      <>
        <DayOff reason={dayOffReason(date) ?? WEEKEND} lang={lang} />
        <ExtraLessons date={date} bells={data.bells} />
      </>
    );
  const mine = marksOf(data);
  return (
    <>
      <ol className="flex flex-col gap-2">
        {lessons.map((l) => {
          const s = subjectById(data, l.subjectId);
          const phase = phaseOf(date, l, today, now);
          const started = phase !== "later";
          const control = data.controls.find((c) => c.date === date && c.subjectId === l.subjectId);
          const due = data.homework.filter((h) => h.due === date && h.subjectId === l.subjectId && h.assigned <= today);
          const given = date <= today ? data.homework.filter((h) => h.assigned === date && h.subjectId === l.subjectId) : [];
          const topic = started ? data.marks.find((m) => m.date === date && m.subjectId === l.subjectId && m.topic)?.topic : undefined;
          const marks = started ? mine.filter((m) => m.date === date && m.subjectId === l.subjectId) : [];
          const att = started ? data.attendance.find((a) => a.studentId === data.me.id && a.date === date && a.period === l.period) : undefined;
          return (
            <li key={l.period}>
              <ChangeWrap date={date} period={l.period} className="rounded-field bg-surface-2">
                <Link href={lessonHref(date, l)} scroll={false} className={`flex gap-3 rounded-field p-3 hover:bg-surface-2 ${phase === "now" ? "bg-pri-soft ring-2 ring-pri" : ""}`}>
                  <div className={`w-11 flex-none pt-0.5 text-right leading-tight tabular-nums ${phase === "past" ? "opacity-60" : ""}`}>
                    <div className="text-[14px] font-bold text-ink">{l.start}</div>
                    <div className="text-[12px] text-muted">{l.end}</div>
                  </div>
                  <SubjectIcon subject={s} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[15px] font-bold text-ink">{t(s.name)}</span>
                      {phase === "now" && <Chip tone="pri">{t({ ru: "Идёт", uz: "Hozir" })}</Chip>}
                      {control && (
                        <Chip tone="warn">
                          <I.Target size={13} />
                          {t({ ru: "Контрольная", uz: "Nazorat ishi" })}
                        </Chip>
                      )}
                    </div>
                    <div className="truncate text-[13px] text-muted">
                      {periodLabel(lang, l.period)} · {t(roomLabel(l.room))} · {teacherName(data, l.teacherId)}
                    </div>
                    {topic && (
                      <div className="mt-1.5 text-[14px] text-ink-2">
                        <span className="font-semibold text-muted">{t({ ru: "Тема: ", uz: "Mavzu: " })}</span>
                        {t(topic)}
                      </div>
                    )}
                    {due.map((h) => (
                      <div key={h.id} className="mt-1.5 flex items-start gap-1.5 text-[14px] text-ink-2">
                        <span className="mt-0.5 flex-none text-acc-text"><I.Pencil size={14} /></span>
                        <span>
                          <span className="font-semibold text-muted">{t({ ru: "К уроку: ", uz: "Darsga: " })}</span>
                          {t(h.text)}
                        </span>
                      </div>
                    ))}
                    {given.map((h) => (
                      <div key={h.id} className="mt-1.5 flex items-start gap-1.5 text-[14px] text-ink-2">
                        <span className="mt-0.5 flex-none text-muted"><I.Book size={14} /></span>
                        <span>
                          <span className="font-semibold text-muted">{t({ ru: "Задано: ", uz: "Berildi: " })}</span>
                          {t(h.text)}
                        </span>
                      </div>
                    ))}
                    {(marks.length > 0 || (att && att.status !== "present")) && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {marks.map((m) => (
                          <MarkBadge key={m.id} value={m.value} size="sm" control={m.kind === "control"} />
                        ))}
                        {att && att.status !== "present" && <AttChip status={att.status} lang={lang} />}
                      </div>
                    )}
                  </div>
                </Link>
              </ChangeWrap>
            </li>
          );
        })}
      </ol>
      <ExtraLessons date={date} bells={data.bells} />
    </>
  );
}

type Kind = "ok" | "absent" | "excused" | "late" | "holiday" | "future" | "off" | "today";
const CELL: Record<Kind, string> = {
  ok: "bg-good-soft text-good",
  absent: "bg-bad-soft text-bad",
  excused: "bg-surface-2 text-ink ring-1 ring-inset ring-line-2",
  late: "bg-warn-soft text-warn",
  holiday: "text-acc-text ring-1 ring-inset ring-acc",
  future: "text-ink-2 ring-1 ring-inset ring-line",
  today: "bg-pri text-pri-ink",
  off: "text-muted opacity-50",
};

/** Месяц: календарь пропусков, контрольных и сроков отработок; посещаемость по предметам. */
export function MonthView({ data, lang, month, now, weekDays, workOffs, dayHref, side }: { data: SchoolData; lang: Lang; month: string; now: string; weekDays: number; workOffs: WorkOff[]; dayHref: (d: string) => string; side?: React.ReactNode }) {
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const first = `${month}-01`;
  const days: string[] = [];
  for (let d = first; d.slice(0, 7) === month; d = addDays(d, 1)) days.push(d);
  const last = days[days.length - 1];
  const to = last < today ? last : today;
  const sum = first <= today ? attendanceSummary(data, first, to, now) : null;
  const lead = weekdayOf(first);
  const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...days];
  while (cells.length % 7) cells.push(null);

  const kindOf = (d: string): Kind => {
    if (HOLIDAYS[d] && weekdayOf(d) < weekDays) return "holiday";
    if (!lessonsOn(data, d).length) return "off";
    if (d === today) return "today";
    if (d > today) return "future";
    const c = sum?.byDate.get(d);
    if (!c) return "ok";
    if (c.absent) return "absent";
    if (c.excused) return "excused";
    if (c.late) return "late";
    return "ok";
  };
  const controlOn = new Set(data.controls.map((c) => c.date));
  const woDue = new Map<string, number>();
  for (const w of workOffs) if (w.status === "open") woDue.set(w.due, (woDue.get(w.due) ?? 0) + 1);
  const pastControls = new Set(data.marks.filter((m) => m.kind === "control").map((m) => m.date));

  const subjects = sum ? data.subjects.filter((s) => sum.bySubject.get(s.id)?.held) : [];
  const legend: { cls: string; label: L }[] = [
    { cls: CELL.ok, label: { ru: "Без пропусков", uz: "Qoldirilmagan" } },
    { cls: CELL.absent, label: { ru: "Пропуск без причины", uz: "Sababsiz" } },
    { cls: CELL.excused, label: { ru: "Уважительная причина", uz: "Sababli" } },
    { cls: CELL.late, label: { ru: "Опоздание", uz: "Kechikish" } },
    { cls: CELL.holiday, label: { ru: "Праздник", uz: "Bayram" } },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="card card-pad min-w-0">
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5" role="grid" aria-label={t({ ru: "Календарь месяца", uz: "Oy taqvimi" })}>
          {WEEKDAYS_SHORT[lang].map((w) => (
            <div key={w} className="pb-1 text-center text-[11.5px] font-bold uppercase text-muted" role="columnheader">{w}</div>
          ))}
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const k = kindOf(d);
            const wo = woDue.get(d) ?? 0;
            const ctl = controlOn.has(d) || (d <= today && pastControls.has(d));
            const reason = HOLIDAYS[d] ? t(HOLIDAYS[d]) : null;
            const body = (
              <>
                <span className="text-[15px] font-extrabold tabular-nums sm:text-[17px]">{Number(d.slice(8))}</span>
                <span className="flex h-3 items-center gap-0.5">
                  {ctl && <span className="text-warn" title={t({ ru: "Контрольная", uz: "Nazorat ishi" })}><I.Target size={11} /></span>}
                  {wo > 0 && <span className="text-bad" title={t({ ru: "Срок отработки", uz: "Qayta topshirish muddati" })}><I.Repeat size={11} /></span>}
                </span>
              </>
            );
            const cls = `flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-field sm:min-h-[64px] ${CELL[k]}`;
            const label = `${fmtDay(lang, d)}${reason ? `, ${reason}` : ""}`;
            return k === "off" || k === "holiday" ? (
              <div key={d} className={cls} title={label} role="gridcell" aria-label={label}>{body}</div>
            ) : (
              <Link key={d} href={dayHref(d)} className={`${cls} hover:ring-2 hover:ring-line-2`} role="gridcell" aria-label={label}>
                {body}
              </Link>
            );
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-2">
          {legend.map((x) => (
            <li key={x.label.ru} className="flex items-center gap-1.5">
              <span className={`h-3.5 w-3.5 rounded-[4px] ${x.cls}`} aria-hidden="true" />
              {t(x.label)}
            </li>
          ))}
          <li className="flex items-center gap-1.5"><span className="text-warn"><I.Target size={13} /></span>{t({ ru: "Контрольная", uz: "Nazorat ishi" })}</li>
          <li className="flex items-center gap-1.5"><span className="text-bad"><I.Repeat size={13} /></span>{t({ ru: "Срок отработки", uz: "Qayta topshirish muddati" })}</li>
        </ul>
      </section>

      <div className="flex min-w-0 flex-col gap-4">
        <section className="card card-pad">
          <h2 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-2">
            <span className="text-muted"><I.CheckCircle size={17} /></span>
            {t({ ru: "Посещаемость за месяц", uz: "Oylik davomat" })}
          </h2>
          {sum && sum.held ? (
            <>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <span className={`h-display text-[30px] tabular-nums ${sum.rate != null && sum.rate >= 0.95 ? "text-good" : sum.rate != null && sum.rate >= 0.85 ? "text-warn" : "text-bad"}`}>{fmtPct(sum.rate)}</span>
                <span className="text-[13px] text-muted">{t({ ru: `${sum.held} ${plural(sum.held, "урок", "урока", "уроков")}, пропущено ${sum.absent + sum.excused}`, uz: `${sum.held} ta dars, ${sum.absent + sum.excused} ta qoldirilgan` })}</span>
              </div>
              <ul className="flex flex-col divide-y divide-line text-[14px]">
                {subjects.map((s) => {
                  const c = sum.bySubject.get(s.id)!;
                  const missed = c.absent + c.excused;
                  return (
                    <li key={s.id} className="flex items-center gap-2 py-1.5">
                      <span className="h-2 w-2 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-ink">{t(s.name)}</span>
                      {missed > 0 ? <span className={`font-bold tabular-nums ${c.absent ? "text-bad" : "text-ink-2"}`}>−{missed}</span> : null}
                      <span className="w-14 text-right font-semibold tabular-nums text-muted">{fmtPct(rateOf(c))}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Уроков в этом месяце ещё не было", uz: "Bu oyda hali darslar bo'lmagan" })}</p>
          )}
        </section>
        {side}
      </div>
    </div>
  );
}

/** Заголовок дня: «Среда 9 декабря». */
export function DayTitle({ lang, date, today, count }: { lang: Lang; date: string; today: string; count: number }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h2 className="text-[17px] font-bold text-ink">
        {WEEKDAYS[lang][weekdayOf(date)]}
        <span className="ml-2 text-[15px] font-semibold text-muted">{fmtDay(lang, date)}</span>
      </h2>
      {date === today ? (
        <span className="chip bg-pri text-pri-ink">{tr(lang, { ru: "Сегодня", uz: "Bugun" })}</span>
      ) : count > 0 ? (
        <span className="text-[13px] text-muted">{tr(lang, { ru: `${count} ${plural(count, "урок", "урока", "уроков")}`, uz: `${count} ta dars` })}</span>
      ) : null}
    </div>
  );
}
