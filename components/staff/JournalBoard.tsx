"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Empty, MarkBadge } from "@/components/ui";
import { fmtAvg } from "@/lib/data/helpers";
import type { AttendanceStatus } from "@/lib/data/types";
import { fmtDay, WEEKDAYS_SHORT, weekdayIndex, type L } from "@/lib/i18n";
import {
  ABSENT_MARK,
  cellKey,
  editCell,
  hasEdits,
  journalCsv,
  journalSummary,
  markAllPresent,
  rowSummary,
  withEdits,
  type CellEdit,
  type Journal,
  type JournalCell,
  type MarkValue,
} from "@/lib/journal";
import { useJournalEdits } from "./useJournalEdits";

// Журнал учителя: ученики × уроки, клик по клетке — оценка или «н». Правки — локальные (демо).

const TONE: Record<MarkValue, string> = { 5: "bg-good-soft text-good", 4: "bg-pri-soft text-pri-text", 3: "bg-warn-soft text-warn", 2: "bg-bad-soft text-bad" };
const KIND: Record<string, L> = {
  lesson: { ru: "работа на уроке", uz: "darsdagi ish" },
  homework: { ru: "домашнее задание", uz: "uy vazifasi" },
  test: { ru: "самостоятельная", uz: "mustaqil ish" },
  control: { ru: "контрольная работа", uz: "nazorat ishi" },
};
const STATUS: Record<AttendanceStatus, L> = {
  present: { ru: "присутствовал", uz: "keldi" },
  absent: { ru: "отсутствовал", uz: "kelmadi" },
  excused: { ru: "уважительная причина", uz: "sababli" },
  late: { ru: "опоздал", uz: "kechikdi" },
};

type Pop = { row: number; col: number; top: number; left: number; up: boolean };
const POP_W = 236;
const POP_H = 150;

export default function JournalBoard({ journal, subjectName, className, fileName }: { journal: Journal; subjectName: string; className: string; fileName: string }) {
  const { school, lang } = useSchool();
  const t = useT();
  const { edits, update, reset } = useJournalEdits(school.slug);
  const view = useMemo(() => withEdits(journal, edits), [journal, edits]);
  const sum = useMemo(() => journalSummary(view), [view]);
  const todayCol = view.columns.findIndex((c) => c.today);
  const [pop, setPop] = useState<Pop | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  // Правки только этого журнала (для кнопки «Сбросить»).
  const journalKeys = useMemo(() => new Set(view.columns.flatMap((c) => view.rows.map((r) => cellKey(c.key, r.student.id)))), [view]);
  const anyEdits = hasEdits(edits) && [...Object.keys(edits.marks), ...Object.keys(edits.att)].some((k) => journalKeys.has(k));

  const close = useCallback((refocus = true) => {
    setPop(null);
    if (refocus) opener.current?.focus();
  }, []);

  useEffect(() => {
    if (!pop) return;
    popRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node) && e.target !== opener.current) close(false);
    };
    const onMove = () => close(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [pop, close]);

  const open = (row: number, col: number, el: HTMLButtonElement) => {
    if (pop && pop.row === row && pop.col === col) return close();
    opener.current = el;
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - POP_W / 2), window.innerWidth - POP_W - 8);
    const up = r.bottom + 6 + POP_H > window.innerHeight - 8;
    setPop({ row, col, left, top: up ? r.top - 6 : r.bottom + 6, up });
  };

  const apply = (edit: CellEdit) => {
    if (!pop) return;
    const key = cellKey(view.columns[pop.col].key, view.rows[pop.row].student.id);
    update((e) => editCell(e, key, edit));
    close();
  };

  const exportCsv = () => {
    const blob = new Blob([journalCsv(view, lang)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const resetThis = () => {
    update((e) => ({
      marks: Object.fromEntries(Object.entries(e.marks).filter(([k]) => !journalKeys.has(k))),
      att: Object.fromEntries(Object.entries(e.att).filter(([k]) => !journalKeys.has(k))),
    }));
  };

  const dayLabel = (iso: string) => fmtDay(lang, iso, true);
  const wd = (iso: string) => WEEKDAYS_SHORT[lang][weekdayIndex(iso)];
  const name = (i: number) => `${view.rows[i].student.lastName} ${view.rows[i].student.firstName}`;
  const absentMark = t(ABSENT_MARK);

  const cellText = (c: JournalCell) => {
    if (c.mark) return `${c.mark.value} (${t(KIND[c.mark.kind])})`;
    if (c.status) return t(STATUS[c.status]);
    return t({ ru: "пусто", uz: "bo'sh" });
  };

  const stats: { value: string; label: string; tone?: string }[] = [
    { value: String(sum.lessons), label: t({ ru: "уроков в четверти", uz: "chorakdagi darslar" }) },
    { value: fmtAvg(sum.avg), label: t({ ru: "средний балл класса", uz: "sinfning o'rtacha bahosi" }), tone: "text-pri-text" },
    { value: String(sum.absences), label: t({ ru: "пропусков", uz: "qoldirilgan darslar" }), tone: sum.absences ? "text-warn" : undefined },
    { value: String(sum.atRisk), label: t({ ru: "выходят на «2»", uz: "«2» ga chiqmoqda" }), tone: sum.atRisk ? "text-bad" : "text-good" },
  ];

  const todayDisabled = todayCol < 0;

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {stats.map((s) => (
          <div key={s.label} className="card px-2.5 py-2.5 sm:px-4 sm:py-3">
            <div className={`h-display text-[20px] tabular-nums sm:text-[26px] ${s.tone ?? "text-ink"}`}>{s.value}</div>
            <div className="text-[11px] font-semibold leading-tight text-muted sm:text-[12.5px]">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-sec disabled:opacity-50"
          disabled={todayDisabled}
          aria-describedby={todayDisabled ? "no-lesson-today" : undefined}
          onClick={() =>
            update((e) =>
              markAllPresent(
                e,
                view.columns[todayCol].key,
                view.rows.map((r) => r.student.id),
              ),
            )
          }
        >
          <I.CheckCircle size={18} />
          <span className="hidden sm:inline">{t({ ru: "Отметить всех присутствующими", uz: "Hammasi keldi deb belgilash" })}</span>
          <span className="sm:hidden">{t({ ru: "Все на месте", uz: "Hammasi keldi" })}</span>
        </button>
        <button type="button" className="btn btn-sec disabled:opacity-50" onClick={exportCsv} disabled={!view.columns.length}>
          <I.Download size={18} />
          {t({ ru: "Экспорт CSV", uz: "CSV eksport" })}
        </button>
        {anyEdits && (
          <button type="button" className="btn btn-ghost" onClick={resetThis}>
            {t({ ru: "Сбросить мои правки", uz: "O'zgarishlarni bekor qilish" })}
          </button>
        )}
        {todayDisabled && (
          <span id="no-lesson-today" className="text-[13px] text-muted">
            {t({ ru: "Сегодня урока по предмету нет", uz: "Bugun bu fandan dars yo'q" })}
          </span>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-btn bg-acc-soft px-3 py-2 text-[13px] font-semibold text-acc-text">
        <span className="mt-px flex-none">
          <I.Info size={16} />
        </span>
        {t({ ru: "Демо: изменения сохраняются только в этом браузере", uz: "Demo: o'zgarishlar faqat shu brauzerda saqlanadi" })}
      </p>

      {!view.columns.length ? (
        <div className="card card-pad">
          <Empty icon={I.Calendar}>{t({ ru: "В этой четверти уроков по предмету ещё не было.", uz: "Bu chorakda fandan hali darslar bo'lmagan." })}</Empty>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="max-h-[72dvh] overflow-auto overscroll-x-contain">
            <table className="border-separate border-spacing-0 text-[13px]">
              <caption className="sr-only">
                {subjectName}, {className}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 top-0 z-30 h-12 border-b border-r border-line bg-surface px-2 text-left sm:px-3 text-[12px] font-bold uppercase tracking-wider text-muted">
                    {t({ ru: "Ученик", uz: "O'quvchi" })}
                  </th>
                  {view.columns.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      title={c.control ? t({ ru: "Контрольная работа", uz: "Nazorat ishi" }) : undefined}
                      className={`sticky top-0 z-20 h-12 min-w-10 border-b border-line px-0.5 text-center font-semibold ${c.today ? "bg-pri-soft text-pri-text" : c.control ? "bg-acc-soft text-acc-text" : "bg-surface text-ink-2"}`}
                    >
                      <div className="text-[10.5px] font-bold uppercase leading-tight opacity-75">{wd(c.date)}</div>
                      <div className="whitespace-nowrap text-[12px] font-bold leading-tight">{dayLabel(c.date)}</div>
                    </th>
                  ))}
                  <th scope="col" className="sticky top-0 z-20 h-12 border-b border-l border-line bg-surface px-3 text-center text-[11.5px] font-bold uppercase tracking-wide text-muted">
                    {t({ ru: "Сред.", uz: "O'rt." })}
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 h-12 border-b border-line bg-surface px-3 text-center text-[11.5px] font-bold uppercase tracking-wide text-muted"
                    title={t({ ru: "Прогноз четвертной", uz: "Chorak bahosi prognozi" })}
                  >
                    {t({ ru: "Четв.", uz: "Chorak" })}
                  </th>
                </tr>
              </thead>
              <tbody>
                {view.rows.map((r, ri) => {
                  const s = rowSummary(r);
                  return (
                    <tr key={r.student.id} className="group">
                      <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-surface px-2 text-left font-semibold group-hover:bg-surface-2 sm:px-3">
                        <div className="flex max-w-[132px] items-center gap-1.5 sm:max-w-[240px] sm:gap-2">
                          <span className="w-5 flex-none text-right text-[12px] tabular-nums text-muted">{ri + 1}</span>
                          <span className="truncate sm:hidden">
                            {r.student.lastName} {r.student.firstName[0]}.
                          </span>
                          <span className="hidden truncate sm:inline">
                            {r.student.lastName} {r.student.firstName}
                          </span>
                        </div>
                      </th>
                      {r.cells.map((c, ci) => {
                        const col = view.columns[ci];
                        const on = pop?.row === ri && pop?.col === ci;
                        return (
                          <td key={col.key} className={`border-b border-line p-0 text-center ${col.today ? "bg-pri-soft/50" : ""} group-hover:bg-surface-2`}>
                            <button
                              type="button"
                              onClick={(e) => open(ri, ci, e.currentTarget)}
                              aria-haspopup="dialog"
                              aria-expanded={on}
                              aria-label={`${name(ri)}, ${fmtDay(lang, col.date)}: ${cellText(c)}`}
                              title={c.mark?.topic ? `${t(c.mark.topic)} · ${t(KIND[c.mark.kind])}` : undefined}
                              className={`group/cell relative inline-flex h-10 w-10 items-center justify-center rounded-chip ${on ? "bg-pri-soft-2" : "hover:bg-pri-soft"}`}
                            >
                              {c.mark ? (
                                <MarkBadge value={c.mark.value} size="sm" control={c.mark.kind === "control"} />
                              ) : c.status === "absent" || c.status === "excused" ? (
                                <span className={`text-[14px] font-extrabold ${c.status === "absent" ? "text-bad" : "text-warn"}`}>{absentMark}</span>
                              ) : c.status === "late" ? (
                                <span className="text-muted">
                                  <I.Clock size={14} />
                                </span>
                              ) : (
                                <span className="text-muted opacity-0 group-hover/cell:opacity-60">
                                  <I.Plus size={14} />
                                </span>
                              )}
                              {c.edited && <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-acc" aria-hidden="true" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="border-b border-l border-line px-3 text-center font-bold tabular-nums group-hover:bg-surface-2">{fmtAvg(s.avg)}</td>
                      <td className="border-b border-line px-3 text-center group-hover:bg-surface-2">{s.grade ? <MarkBadge value={s.grade} size="sm" /> : <span className="text-muted">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Legend absentMark={absentMark} />

      {pop && (
        <div
          ref={popRef}
          role="dialog"
          aria-label={`${name(pop.row)}, ${fmtDay(lang, view.columns[pop.col].date)}`}
          className="card fixed z-50 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.22)]"
          style={{ width: POP_W, left: pop.left, top: pop.top, transform: pop.up ? "translateY(-100%)" : undefined }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0 text-[12.5px] leading-tight">
              <div className="truncate font-bold">{name(pop.row)}</div>
              <div className="text-muted">
                {wd(view.columns[pop.col].date)}, {fmtDay(lang, view.columns[pop.col].date)}
              </div>
            </div>
            <button
              type="button"
              className="flex h-8 w-8 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2"
              onClick={() => close()}
              aria-label={t({ ru: "Закрыть", uz: "Yopish" })}
            >
              <I.Close size={16} />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([5, 4, 3, 2] as MarkValue[]).map((v) => {
              const cur = view.rows[pop.row].cells[pop.col].mark?.value === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => apply(v)}
                  aria-pressed={cur}
                  className={`h-10 rounded-chip text-[16px] font-extrabold tabular-nums ${TONE[v]} ${cur ? "ring-2 ring-current" : ""}`}
                >
                  {v}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => apply("absent")} className="h-10 rounded-chip bg-bad-soft text-[13.5px] font-extrabold text-bad">
              {absentMark} · {t({ ru: "не был", uz: "yo'q" })}
            </button>
            <button type="button" onClick={() => apply("clear")} className="h-10 rounded-chip border border-line-2 text-[13.5px] font-bold text-ink-2 hover:bg-surface-2">
              {t({ ru: "Очистить", uz: "Tozalash" })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Legend({ absentMark }: { absentMark: string }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
      <span className="inline-flex items-center gap-1.5">
        <MarkBadge value={4} size="sm" control />
        {t({ ru: "контрольная (вес ×2)", uz: "nazorat ishi (vazni ×2)" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="font-extrabold text-bad">{absentMark}</span>
        {t({ ru: "пропуск без причины", uz: "sababsiz qoldirilgan" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="font-extrabold text-warn">{absentMark}</span>
        {t({ ru: "по уважительной причине", uz: "sababli" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <I.Clock size={14} />
        {t({ ru: "опоздал", uz: "kechikdi" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-acc" />
        {t({ ru: "изменено вами", uz: "siz o'zgartirgansiz" })}
      </span>
    </div>
  );
}
