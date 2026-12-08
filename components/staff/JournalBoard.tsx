"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Empty, MarkBadge } from "@/components/ui";
import { addDays, fmtAvg } from "@/lib/data/helpers";
import type { AttendanceStatus, Excuse } from "@/lib/data/helpers";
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
  setStatus,
  withEdits,
  withExcuses,
  type CellEdit,
  type Journal,
  type JournalCell,
  type MarkValue,
} from "@/lib/journal";
import { markTaken } from "@/lib/staff/attendance";
import { EXCUSE_TYPE_LABEL } from "@/lib/staff/excuses";
import { downloadText } from "@/lib/staff/format";
import { lessonHref } from "@/lib/staff/view";
import { Pill } from "./bits";
import { MarkPanel } from "./LessonRoster";
import { useAttendance, useExcuses, useJournalEdits } from "./store";

// Журнал учителя: ученики × уроки (сетка) или карточка на ученика (телефон). Клик по клетке —
// оценка с комментарием, «н», опоздание. Правки — в демо-хранилище, общие с листом урока.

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
/** Посещаемость правится 7 дней после урока; оценки — всю четверть. */
const WINDOW = 7;

type Pop = { kind: "cell"; row: number; col: number; top: number; left: number; up: boolean } | { kind: "col"; col: number; top: number; left: number; up: boolean };
const POP_W = 260;

export type JournalView = "auto" | "grid" | "cards";

export default function JournalBoard({
  journal,
  subjectName,
  className,
  fileName,
  excusesSeed,
  today,
  mine,
  view: viewMode,
  viewHrefs,
}: {
  journal: Journal;
  subjectName: string;
  className: string;
  fileName: string;
  excusesSeed: Excuse[];
  today: string;
  /** Мой предмет: можно ставить оценки и отмечать посещаемость; колонки ведут на страницу урока. */
  mine: boolean;
  view: JournalView;
  viewHrefs: Record<"grid" | "cards", string>;
}) {
  const { base, lang } = useSchool();
  const t = useT();
  const classId = journal.classId ?? "";
  const { edits, update } = useJournalEdits(classId);
  const att = useAttendance();
  const excuses = useExcuses(excusesSeed);
  const view = useMemo(() => withExcuses(withEdits(journal, edits), excuses.items), [journal, edits, excuses.items]);
  const sum = useMemo(() => journalSummary(view), [view]);
  const todayIso = today;
  const ro = !mine;
  const [pop, setPop] = useState<Pop | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [comment, setComment] = useState("");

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
    window.addEventListener("resize", onMove);
    const scroller = document.getElementById("journal-scroll");
    scroller?.addEventListener("scroll", onMove);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onMove);
      scroller?.removeEventListener("scroll", onMove);
    };
  }, [pop, close]);

  const place = (el: HTMLElement, h: number) => {
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - POP_W / 2), window.innerWidth - POP_W - 8);
    const up = r.bottom + 6 + h > window.innerHeight - 8;
    return { left, top: up ? r.top - 6 : r.bottom + 6, up };
  };
  const openCell = (row: number, col: number, el: HTMLButtonElement) => {
    if (ro) return;
    if (pop?.kind === "cell" && pop.row === row && pop.col === col) return close();
    opener.current = el;
    setComment(view.rows[row].cells[col].comment ?? "");
    setPop({ kind: "cell", row, col, ...place(el, 250) });
  };
  const openCol = (col: number, el: HTMLButtonElement) => {
    if (ro) return;
    if (pop?.kind === "col" && pop.col === col) return close();
    opener.current = el;
    setPop({ kind: "col", col, ...place(el, 150) });
  };

  const inWindow = (date: string) => date >= addDays(todayIso, -WINDOW) && date <= todayIso;
  const applyCell = (row: number, col: number, edit: CellEdit, withComment?: string) => {
    const key = cellKey(view.columns[col].key, view.rows[row].student.id);
    update((e) => editCell(e, key, edit, typeof edit === "number" ? withComment : undefined));
  };
  const setCellStatus = (row: number, col: number, st: AttendanceStatus) => update((e) => setStatus(e, cellKey(view.columns[col].key, view.rows[row].student.id), st));
  const allPresent = (col: number) => {
    const c = view.columns[col];
    update((e) => markAllPresent(e, c.key, view.rows.map((r) => r.student.id)));
    if (c.lessonKey) att.update((s) => markTaken(s, c.lessonKey!));
  };

  const exportCsv = () => downloadText(fileName, journalCsv(view, lang), "text/csv;charset=utf-8");
  const resetThis = () =>
    update((e) => ({
      marks: Object.fromEntries(Object.entries(e.marks).filter(([k]) => !journalKeys.has(k))),
      att: Object.fromEntries(Object.entries(e.att).filter(([k]) => !journalKeys.has(k))),
      comments: Object.fromEntries(Object.entries(e.comments ?? {}).filter(([k]) => !journalKeys.has(k))),
    }));

  const dayLabel = (iso: string) => fmtDay(lang, iso, true);
  const wd = (iso: string) => WEEKDAYS_SHORT[lang][weekdayIndex(iso)];
  const name = (i: number) => `${view.rows[i].student.lastName} ${view.rows[i].student.firstName}`;
  const absentMark = t(ABSENT_MARK);
  const colTaken = (i: number) => {
    const c = view.columns[i];
    if (ro || !c.lessonKey) return true;
    return Boolean(att.store.taken[c.lessonKey]) || (c.date < todayIso && !c.untaken);
  };

  const cellText = (c: JournalCell) => {
    if (c.mark) return `${c.mark.value} (${t(KIND[c.mark.kind])})${c.comment ? `: ${c.comment}` : ""}`;
    if (c.status) return `${t(STATUS[c.status])}${c.excuse ? ` · ${t({ ru: "справка", uz: "ariza" })}` : ""}`;
    return t({ ru: "пусто", uz: "bo'sh" });
  };

  const stats: { value: string; label: string; tone?: string }[] = [
    { value: String(sum.lessons), label: t({ ru: "уроков в четверти", uz: "chorakdagi darslar" }) },
    { value: fmtAvg(sum.avg), label: t({ ru: "средний балл", uz: "o'rtacha baho" }), tone: "text-pri-text" },
    { value: String(sum.absences), label: t({ ru: "пропусков", uz: "qoldirilgan" }), tone: sum.absences ? "text-warn" : undefined },
    { value: String(sum.atRisk), label: t({ ru: "выходят на «2»", uz: "«2» ga chiqmoqda" }), tone: sum.atRisk ? "text-bad" : "text-good" },
  ];

  const lastCol = view.columns.length - 1;
  const [cardCol, setCardCol] = useState(lastCol);
  const cc = Math.min(Math.max(0, cardCol), lastCol);
  const gridCls = viewMode === "grid" ? "block" : viewMode === "cards" ? "hidden" : "hidden sm:block";
  const cardsCls = viewMode === "cards" ? "block" : viewMode === "grid" ? "hidden" : "sm:hidden";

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
        <nav className="inline-grid grid-cols-2 gap-0.5 rounded-btn border border-line p-0.5" aria-label={t({ ru: "Вид журнала", uz: "Jurnal ko'rinishi" })}>
          {(["grid", "cards"] as const).map((v) => {
            const on = viewMode === v;
            return (
              <Link
                key={v}
                href={viewHrefs[v]}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded-btn px-3 text-[13.5px] font-bold ${on ? "bg-ink text-surface" : "text-muted hover:bg-surface-2 hover:text-ink"} ${viewMode === "auto" ? (v === "grid" ? "sm:bg-ink sm:text-surface" : "max-sm:bg-ink max-sm:text-surface") : ""}`}
              >
                {v === "grid" ? <I.Table size={16} /> : <I.Users size={16} />}
                {v === "grid" ? t({ ru: "Сетка", uz: "Jadval" }) : t({ ru: "Карточки", uz: "Kartochkalar" })}
              </Link>
            );
          })}
        </nav>
        <button type="button" className="btn btn-sec disabled:opacity-50" onClick={exportCsv} disabled={!view.columns.length}>
          <I.Download size={18} />
          CSV
        </button>
        {anyEdits && (
          <button type="button" className="btn btn-ghost" onClick={resetThis}>
            {t({ ru: "Сбросить мои правки", uz: "O'zgarishlarni bekor qilish" })}
          </button>
        )}
      </div>

      {!view.columns.length ? (
        <div className="card card-pad">
          <Empty icon={I.Calendar}>{t({ ru: "В этой четверти уроков по предмету ещё не было.", uz: "Bu chorakda fandan hali darslar bo'lmagan." })}</Empty>
        </div>
      ) : (
        <>
          {/* Сетка */}
          <div className={`card overflow-hidden ${gridCls}`}>
            <div id="journal-scroll" className="max-h-[72dvh] overflow-auto overscroll-x-contain">
              <table className="border-separate border-spacing-0 text-[13px]">
                <caption className="sr-only">
                  {subjectName}, {className}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="sticky left-0 top-0 z-30 h-14 border-b border-r border-line bg-surface px-2 text-left text-[12px] font-bold uppercase tracking-wider text-muted sm:px-3">
                      {t({ ru: "Ученик", uz: "O'quvchi" })}
                    </th>
                    {view.columns.map((c, i) => {
                      const missing = !colTaken(i);
                      return (
                        <th key={c.key} scope="col" className={`sticky top-0 z-20 h-14 min-w-10 border-b border-line p-0 text-center font-semibold ${c.today ? "bg-pri-soft text-pri-text" : c.control ? "bg-acc-soft text-acc-text" : "bg-surface text-ink-2"}`}>
                          <button
                            type="button"
                            onClick={(e) => openCol(i, e.currentTarget)}
                            aria-haspopup="dialog"
                            title={c.control ? t({ ru: "Контрольная работа", uz: "Nazorat ishi" }) : undefined}
                            className="relative flex h-14 w-full flex-col items-center justify-center px-0.5 hover:bg-surface-2"
                          >
                            <span className="text-[10.5px] font-bold uppercase leading-tight opacity-75">{wd(c.date)}</span>
                            <span className="whitespace-nowrap text-[12px] font-bold leading-tight">{dayLabel(c.date)}</span>
                            {missing && <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-bad" aria-label={t({ ru: "посещаемость не отмечена", uz: "davomat belgilanmagan" })} />}
                          </button>
                        </th>
                      );
                    })}
                    <th scope="col" className="sticky top-0 z-20 h-14 border-b border-l border-line bg-surface px-3 text-center text-[11.5px] font-bold uppercase tracking-wide text-muted">
                      {t({ ru: "Сред.", uz: "O'rt." })}
                    </th>
                    <th scope="col" className="sticky top-0 z-20 h-14 border-b border-line bg-surface px-3 text-center text-[11.5px] font-bold uppercase tracking-wide text-muted" title={t({ ru: "Прогноз четвертной", uz: "Chorak bahosi prognozi" })}>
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
                          const on = pop?.kind === "cell" && pop.row === ri && pop.col === ci;
                          return (
                            <td key={col.key} className={`border-b border-line p-0 text-center ${col.today ? "bg-pri-soft/50" : ""} group-hover:bg-surface-2`}>
                              <button
                                type="button"
                                onClick={(e) => openCell(ri, ci, e.currentTarget)}
                                aria-haspopup="dialog"
                                aria-expanded={on}
                                aria-label={`${name(ri)}, ${fmtDay(lang, col.date)}: ${cellText(c)}`}
                                title={c.mark?.topic || c.comment || c.excuse ? [c.mark?.topic ? t(c.mark.topic) : "", c.comment ?? "", c.excuse ? `${t({ ru: "Справка", uz: "Ariza" })}: ${t(EXCUSE_TYPE_LABEL[c.excuse.type])}` : ""].filter(Boolean).join(" · ") : undefined}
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
                                {c.excuse && (
                                  <span className="absolute bottom-0 right-0 text-warn" aria-hidden="true">
                                    <I.FileText size={11} />
                                  </span>
                                )}
                                {c.comment && <span className="absolute bottom-0.5 left-0.5 h-1.5 w-1.5 rounded-full bg-pri" aria-hidden="true" />}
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

          {/* Карточка на ученика (телефон) */}
          <div className={`${cardsCls} grid gap-3`}>
            <div className="card card-pad grid gap-2">
              <label className="grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">
                {t({ ru: "Урок", uz: "Dars" })}
                <select className="field text-[15px] font-semibold normal-case tracking-normal text-ink" value={cc} onChange={(e) => setCardCol(Number(e.target.value))}>
                  {view.columns
                    .map((c, i) => ({ c, i }))
                    .reverse()
                    .map(({ c, i }) => (
                      <option key={c.key} value={i}>
                        {wd(c.date)}, {fmtDay(lang, c.date)} · {t({ ru: `${c.period} урок`, uz: `${c.period}-dars` })}
                        {c.control ? ` · ${t({ ru: "контрольная", uz: "nazorat" })}` : ""}
                      </option>
                    ))}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {!ro && inWindow(view.columns[cc].date) && (
                  <button type="button" className="btn btn-pri" onClick={() => allPresent(cc)}>
                    <I.CheckCircle size={18} />
                    {t({ ru: "Все на месте", uz: "Hammasi joyida" })}
                  </button>
                )}
                {mine && (
                  <Link href={lessonHref(base, { date: view.columns[cc].date, period: view.columns[cc].period, classId })} className="btn btn-sec">
                    {t({ ru: "Открыть урок", uz: "Darsni ochish" })}
                    <I.ChevronRight size={17} />
                  </Link>
                )}
                {!colTaken(cc) && <Pill tone="bad" icon={I.Alert}>{t({ ru: "Посещаемость не отмечена", uz: "Davomat belgilanmagan" })}</Pill>}
              </div>
            </div>
            <ul className="grid gap-2">
              {view.rows.map((r, ri) => (
                <StudentCard key={r.student.id} index={ri} row={r} col={cc} ro={ro} canAtt={inWindow(view.columns[cc].date)} onStatus={(st) => setCellStatus(ri, cc, st)} onMark={(v, cm) => applyCell(ri, cc, v, cm)} onClearMark={() => update((e) => ({ ...e, marks: { ...e.marks, [cellKey(view.columns[cc].key, r.student.id)]: null } }))} absentMark={absentMark} />
              ))}
            </ul>
          </div>
        </>
      )}

      <Legend absentMark={absentMark} />

      {pop?.kind === "cell" && (
        <div ref={popRef} role="dialog" aria-label={`${name(pop.row)}, ${fmtDay(lang, view.columns[pop.col].date)}`} className="card fixed z-50 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.22)]" style={{ width: POP_W, left: pop.left, top: pop.top, transform: pop.up ? "translateY(-100%)" : undefined }}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0 text-[12.5px] leading-tight">
              <div className="truncate font-bold">{name(pop.row)}</div>
              <div className="text-muted">
                {wd(view.columns[pop.col].date)}, {fmtDay(lang, view.columns[pop.col].date)}
              </div>
            </div>
            <button type="button" className="flex h-8 w-8 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2" onClick={() => close()} aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
              <I.Close size={16} />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([5, 4, 3, 2] as MarkValue[]).map((v) => {
              const cur = view.rows[pop.row].cells[pop.col].mark?.value === v;
              return (
                <button key={v} type="button" onClick={() => { applyCell(pop.row, pop.col, v, comment); close(); }} aria-pressed={cur} className={`h-10 rounded-chip text-[16px] font-extrabold tabular-nums ${TONE[v]} ${cur ? "ring-2 ring-current" : ""}`}>
                  {v}
                </button>
              );
            })}
          </div>
          <input className="field mt-1.5 min-h-10 py-2 text-[13px]" value={comment} maxLength={300} onChange={(e) => setComment(e.target.value)} placeholder={t({ ru: "Комментарий к оценке", uz: "Bahoga izoh" })} aria-label={t({ ru: "Комментарий к оценке", uz: "Bahoga izoh" })} />
          {view.rows[pop.row].cells[pop.col].mark && comment !== (view.rows[pop.row].cells[pop.col].comment ?? "") && (
            <button type="button" className="mt-1.5 h-10 w-full rounded-chip bg-pri text-[13.5px] font-bold text-pri-ink" onClick={() => { applyCell(pop.row, pop.col, view.rows[pop.row].cells[pop.col].mark!.value as MarkValue, comment); close(); }}>
              {t({ ru: "Сохранить комментарий", uz: "Izohni saqlash" })}
            </button>
          )}
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            <button type="button" disabled={!inWindow(view.columns[pop.col].date)} onClick={() => { applyCell(pop.row, pop.col, "absent"); close(); }} className="h-10 rounded-chip bg-bad-soft text-[13px] font-extrabold text-bad disabled:opacity-40">
              {absentMark}
            </button>
            <button type="button" disabled={!inWindow(view.columns[pop.col].date)} onClick={() => { setCellStatus(pop.row, pop.col, "late"); close(); }} className="h-10 rounded-chip bg-acc-soft text-[12.5px] font-bold text-acc-text disabled:opacity-40">
              {t({ ru: "Опоздал", uz: "Kechikdi" })}
            </button>
            <button type="button" onClick={() => { applyCell(pop.row, pop.col, "clear"); close(); }} className="h-10 rounded-chip border border-line-2 text-[12.5px] font-bold text-ink-2 hover:bg-surface-2">
              {t({ ru: "Очистить", uz: "Tozalash" })}
            </button>
          </div>
          {!inWindow(view.columns[pop.col].date) && <p className="mt-1.5 text-[11.5px] leading-snug text-muted">{t({ ru: "Посещаемость правится 7 дней после урока.", uz: "Davomat darsdan keyin 7 kun ichida o'zgartiriladi." })}</p>}
        </div>
      )}

      {pop?.kind === "col" && (
        <div ref={popRef} role="dialog" aria-label={fmtDay(lang, view.columns[pop.col].date)} className="card fixed z-50 grid gap-1.5 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.22)]" style={{ width: POP_W, left: pop.left, top: pop.top, transform: pop.up ? "translateY(-100%)" : undefined }}>
          <div className="text-[12.5px] leading-tight">
            <div className="font-bold">
              {wd(view.columns[pop.col].date)}, {fmtDay(lang, view.columns[pop.col].date)} · {t({ ru: `${view.columns[pop.col].period} урок`, uz: `${view.columns[pop.col].period}-dars` })}
            </div>
            <div className="text-muted">{colTaken(pop.col) ? t({ ru: "Посещаемость отмечена", uz: "Davomat belgilangan" }) : t({ ru: "Посещаемость не отмечена", uz: "Davomat belgilanmagan" })}</div>
          </div>
          {inWindow(view.columns[pop.col].date) && (
            <button type="button" className="btn btn-pri" onClick={() => { allPresent(pop.col); close(); }}>
              <I.CheckCircle size={17} />
              {t({ ru: "Все на месте", uz: "Hammasi joyida" })}
            </button>
          )}
          {mine && (
            <Link href={lessonHref(base, { date: view.columns[pop.col].date, period: view.columns[pop.col].period, classId })} className="btn btn-sec">
              {t({ ru: "Открыть урок", uz: "Darsni ochish" })}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function StudentCard({
  index,
  row,
  col,
  ro,
  canAtt,
  onStatus,
  onMark,
  onClearMark,
  absentMark,
}: {
  index: number;
  row: Journal["rows"][number];
  col: number;
  ro: boolean;
  canAtt: boolean;
  onStatus: (s: AttendanceStatus) => void;
  onMark: (v: MarkValue, comment: string) => void;
  onClearMark: () => void;
  absentMark: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const s = rowSummary(row);
  const c = row.cells[col];
  const st = c.status ?? "present";
  const recent = row.cells
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => x.mark || x.status === "absent" || x.status === "excused")
    .slice(-10);
  return (
    <li className="card overflow-hidden">
      <div className="flex items-start gap-3 p-3">
        <span className="mt-0.5 w-5 flex-none text-right text-[12px] tabular-nums text-muted">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold">
            {row.student.lastName} {row.student.firstName}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {recent.length ? (
              recent.map(({ x, i }) =>
                x.mark ? (
                  <span key={i} className={i === col ? "rounded-chip ring-2 ring-pri" : ""}>
                    <MarkBadge value={x.mark.value} size="sm" control={x.mark.kind === "control"} />
                  </span>
                ) : (
                  <span key={i} className={`inline-flex h-7 min-w-7 items-center justify-center rounded-chip text-[13px] font-extrabold ${x.status === "absent" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>
                    {absentMark}
                  </span>
                ),
              )
            ) : (
              <span className="text-[13px] text-muted">{t({ ru: "Оценок пока нет", uz: "Hali baholar yo'q" })}</span>
            )}
          </div>
        </div>
        <div className="flex-none text-right">
          <div className="text-[15px] font-extrabold tabular-nums">{fmtAvg(s.avg)}</div>
          <div className="text-[11.5px] text-muted">{s.grade ? t({ ru: `четв. ${s.grade}`, uz: `chorak ${s.grade}` }) : "—"}</div>
        </div>
      </div>
      {ro ? (
        <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-[13.5px]">
          <span className="text-muted">{t({ ru: "На этом уроке", uz: "Shu darsda" })}</span>
          <span className="flex items-center gap-2 font-semibold">
            {c.mark && <MarkBadge value={c.mark.value} size="sm" control={c.mark.kind === "control"} />}
            {t(STATUS[st])}
          </span>
        </div>
      ) : (
      <div className="flex items-center gap-2 border-t border-line px-3 py-2">
        <div role="radiogroup" aria-label={`${row.student.lastName} ${row.student.firstName}`} className="grid flex-1 grid-cols-3 gap-0.5 rounded-btn border border-line p-0.5">
          {(
            [
              ["present", { ru: "Есть", uz: "Bor" }, "bg-good-soft text-good"],
              ["late", { ru: "Опоздал", uz: "Kechikdi" }, "bg-acc-soft text-acc-text"],
              ["absent", { ru: "Нет", uz: "Yo'q" }, "bg-bad-soft text-bad"],
            ] as [AttendanceStatus, L, string][]
          ).map(([k, label, on]) => {
            const active = k === "absent" ? st === "absent" || st === "excused" : st === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={active} disabled={!canAtt} onClick={() => onStatus(k)} className={`min-h-10 rounded-btn px-1 text-[13px] font-bold disabled:opacity-50 ${active ? on : "text-muted"}`}>
                {t(label)}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t({ ru: "Оценка за урок", uz: "Dars uchun baho" })} className="flex h-11 w-11 flex-none items-center justify-center rounded-btn border border-line">
          {c.mark ? <MarkBadge value={c.mark.value} size="sm" control={c.mark.kind === "control"} /> : <I.Plus size={17} />}
        </button>
      </div>
      )}
      {c.excuse && (
        <div className="px-3 pb-2">
          <Pill tone="warn" icon={I.FileText}>
            {t({ ru: "Справка", uz: "Ariza" })}: {t(EXCUSE_TYPE_LABEL[c.excuse.type]).toLowerCase()}
          </Pill>
        </div>
      )}
      {open && (
        <div className="pt-1">
          <MarkPanel current={c.mark ? { value: c.mark.value, comment: c.comment } : null} absent={st === "absent" || st === "excused"} onSave={(v, cm) => { onMark(v, cm); setOpen(false); }} onClear={() => { onClearMark(); setOpen(false); }} onClose={() => setOpen(false)} />
        </div>
      )}
    </li>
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
      <span className="inline-flex items-center gap-1.5 text-warn">
        <I.FileText size={13} />
        <span className="text-muted">{t({ ru: "по справке", uz: "ariza bo'yicha" })}</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <I.Clock size={14} />
        {t({ ru: "опоздал", uz: "kechikdi" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-pri" />
        {t({ ru: "есть комментарий", uz: "izoh bor" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-acc" />
        {t({ ru: "изменено вами", uz: "siz o'zgartirgansiz" })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-bad" />
        {t({ ru: "посещаемость не отмечена", uz: "davomat belgilanmagan" })}
      </span>
    </div>
  );
}
