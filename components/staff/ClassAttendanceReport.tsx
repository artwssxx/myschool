"use client";

import { Fragment, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { AttendanceRecord, Excuse, Student } from "@/lib/data/helpers";
import { tr, type L } from "@/lib/i18n";
import { attKey, classAttendance, reportByDay, reportByStudent, reportBySubject, reportCsv, setExcused, type AttRecord, type ReportBy, type ReportLesson, type ReportRow } from "@/lib/staff/attendance";
import { downloadText, fmtDayWd, fullName } from "@/lib/staff/format";
import type { StaffDict } from "@/lib/staff/view";
import { DemoNote, EmptyNote, Pill } from "./bits";
import { useAttendance, useExcuses } from "./store";

// Отчёт о пропусках класса за период. Правки посещаемости учителей и одобренные справки
// применяются в браузере; классный руководитель может отметить пропуск уважительным с комментарием.

export default function ClassAttendanceReport({
  dict,
  students,
  base,
  lessons,
  excusesSeed,
  from,
  to,
  by,
  fileName,
}: {
  dict: StaffDict;
  students: Student[];
  base: AttendanceRecord[];
  lessons: ReportLesson[];
  excusesSeed: Excuse[];
  from: string;
  to: string;
  by: ReportBy;
  fileName: string;
}) {
  const { lang } = useSchool();
  const t = useT();
  const att = useAttendance();
  const ex = useExcuses(excusesSeed);
  const [open, setOpen] = useState<string | null>(null);
  const recs = useMemo(() => classAttendance(base, lessons, students, att.store, ex.items, from, to), [base, lessons, students, att.store, ex.items, from, to]);
  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const rows: ReportRow[] = useMemo(() => {
    if (by === "subject") return reportBySubject(recs, lessons, students.length);
    if (by === "day") return reportByDay(recs, lessons, students.length).filter((r) => r.lessons > 0);
    return reportByStudent(recs, students, lessons).sort((a, b) => b.absent + b.excused - (a.absent + a.excused) || b.late - a.late || fullName(byId.get(a.id)!).localeCompare(fullName(byId.get(b.id)!)));
  }, [by, recs, lessons, students, byId]);

  const names = {
    student: (id: string) => (byId.get(id) ? fullName(byId.get(id)!) : id),
    subject: (id: string) => (dict.subjects[id] ? tr(lang, dict.subjects[id].name) : id),
    day: (id: string) => fmtDayWd(lang, id),
  };
  const totals = {
    absent: recs.filter((r) => r.status === "absent").length,
    excused: recs.filter((r) => r.status === "excused").length,
    late: recs.filter((r) => r.status === "late").length,
  };
  const all = lessons.length * students.length;
  const rate = all ? Math.round(((totals.absent + totals.excused) / all) * 1000) / 10 : 0;
  const expandable = by !== "subject";
  const detailOf = (id: string) => recs.filter((r) => (by === "student" ? r.studentId === id : r.date === id)).sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);

  const tiles: [string, L, string][] = [
    [String(totals.absent), { ru: "без причины", uz: "sababsiz" }, totals.absent ? "text-bad" : "text-ink"],
    [String(totals.excused), { ru: "по уважительной", uz: "sababli" }, "text-warn"],
    [String(totals.late), { ru: "опозданий", uz: "kechikish" }, "text-ink"],
    [`${String(rate).replace(".", ",")}%`, { ru: "уроков пропущено", uz: "darslar qoldirilgan" }, "text-ink"],
  ];

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {tiles.map(([v, l, tone]) => (
          <div key={l.ru} className="card px-3 py-2.5 sm:px-4 sm:py-3">
            <div className={`h-display text-[22px] tabular-nums sm:text-[26px] ${tone}`}>{v}</div>
            <div className="text-[12px] font-semibold text-muted sm:text-[12.5px]">{t(l)}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] text-muted">{expandable ? t({ ru: "Нажмите на строку, чтобы увидеть уроки и отметить пропуск уважительным.", uz: "Darslarni ko'rish va qoldirishni sababli deb belgilash uchun qatorni bosing." }) : t({ ru: "Сначала — предметы с наибольшим числом пропусков.", uz: "Avval — eng ko'p qoldirilgan fanlar." })}</p>
        <button type="button" className="btn btn-sec" onClick={() => downloadText(fileName, reportCsv(by, rows, lang, names), "text/csv;charset=utf-8")} disabled={!rows.length}>
          <I.Download size={18} />
          CSV
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="card card-pad">
          <EmptyNote icon={I.Calendar} title={t({ ru: "В этом периоде уроков не было", uz: "Bu davrda darslar bo'lmagan" })} />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-[14px]">
              <thead>
                <tr className="text-[11.5px] font-bold uppercase tracking-wide text-muted">
                  <th scope="col" className="border-b border-line px-3 py-2.5 text-left sm:px-4">
                    {by === "student" ? t({ ru: "Ученик", uz: "O'quvchi" }) : by === "subject" ? t({ ru: "Предмет", uz: "Fan" }) : t({ ru: "Дата", uz: "Sana" })}
                  </th>
                  <th scope="col" className="border-b border-line px-1.5 py-2.5 text-center" title={t({ ru: "Без причины", uz: "Sababsiz" })}>
                    {t({ ru: "Нет", uz: "Yo'q" })}
                  </th>
                  <th scope="col" className="border-b border-line px-1.5 py-2.5 text-center" title={t({ ru: "По уважительной", uz: "Sababli" })}>
                    {t({ ru: "Уваж.", uz: "Sabab." })}
                  </th>
                  <th scope="col" className="border-b border-line px-1.5 py-2.5 text-center" title={t({ ru: "Опоздания", uz: "Kechikishlar" })}>
                    {t({ ru: "Опозд.", uz: "Kech." })}
                  </th>
                  <th scope="col" className="border-b border-line px-3 py-2.5 text-right sm:px-4">%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const on = open === r.id;
                  const name = by === "subject" ? (dict.subjects[r.id] ? tr(lang, dict.subjects[r.id].name) : r.id) : names[by](r.id);
                  return (
                    <Fragment key={r.id}>
                      <tr className={on ? "bg-pri-soft" : "hover:bg-surface-2"}>
                        <th scope="row" className="border-b border-line p-0 text-left font-semibold">
                          {expandable ? (
                            <button type="button" onClick={() => setOpen(on ? null : r.id)} aria-expanded={on} className="flex min-h-11 w-full items-center gap-1.5 px-3 text-left sm:px-4">
                              <span className={`flex-none text-muted transition-transform ${on ? "rotate-90" : ""}`}>
                                <I.ChevronRight size={15} />
                              </span>
                              <span className="max-w-[34vw] truncate sm:max-w-none">{name}</span>
                            </button>
                          ) : (
                            <span className="flex min-h-11 items-center gap-2 px-3 sm:px-4">
                              {dict.subjects[r.id] && <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: dict.subjects[r.id].color }} aria-hidden="true" />}
                              <span className="truncate">{name}</span>
                            </span>
                          )}
                        </th>
                        <td className={`border-b border-line px-1.5 text-center tabular-nums ${r.absent ? "font-bold text-bad" : "text-muted"}`}>{r.absent}</td>
                        <td className={`border-b border-line px-1.5 text-center tabular-nums ${r.excused ? "font-bold text-warn" : "text-muted"}`}>{r.excused}</td>
                        <td className="border-b border-line px-1.5 text-center tabular-nums text-muted">{r.late}</td>
                        <td className="border-b border-line px-3 text-right tabular-nums sm:px-4">{String(r.rate).replace(".", ",")}</td>
                      </tr>
                      {on && (
                        <tr>
                          <td colSpan={5} className="border-b border-line bg-surface-2 p-3 sm:px-4">
                            <Details recs={detailOf(r.id)} by={by} dict={dict} names={names} onExcuse={(rec, note) => att.update((s) => setExcused(s, attKey(rec.date, rec.period, rec.studentId), note))} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <DemoNote lang={lang}>{t({ ru: "Демо: отметки «уважительная» сохраняются в этом браузере и видны в журнале и у учителей-предметников.", uz: "Demo: «sababli» belgilari shu brauzerda saqlanadi va jurnalda hamda fan o'qituvchilarida ko'rinadi." })}</DemoNote>
    </div>
  );
}

function Details({ recs, by, dict, names, onExcuse }: { recs: AttRecord[]; by: ReportBy; dict: StaffDict; names: Record<ReportBy, (id: string) => string>; onExcuse: (r: AttRecord, note: string | null) => void }) {
  const { lang } = useSchool();
  const t = useT();
  const [edit, setEdit] = useState<string | null>(null);
  const [note, setNote] = useState("");
  if (!recs.length) return <p className="text-[13.5px] text-muted">{t({ ru: "Пропусков и опозданий нет.", uz: "Qoldirish va kechikishlar yo'q." })}</p>;
  return (
    <ul className="grid gap-1.5">
      {recs.map((r) => {
        const k = `${r.date}:${r.period}:${r.studentId}`;
        const subj = dict.subjects[r.subjectId];
        return (
          <li key={k} className="rounded-btn bg-surface p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 text-[13.5px]">
                <span className="font-semibold">{by === "student" ? fmtDayWd(lang, r.date, true) : names.student(r.studentId)}</span>
                <span className="text-muted">
                  {" "}
                  · {t({ ru: `${r.period} урок`, uz: `${r.period}-dars` })} · {subj ? tr(lang, subj.name) : r.subjectId}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {r.status === "absent" && <Pill tone="bad">{t({ ru: "без причины", uz: "sababsiz" })}</Pill>}
                {r.status === "excused" && <Pill tone="warn" icon={r.excuseId ? I.FileText : undefined}>{r.excuseId ? t({ ru: "по справке", uz: "ariza bo'yicha" }) : t({ ru: "уважительная", uz: "sababli" })}</Pill>}
                {r.status === "late" && <Pill tone="muted" icon={I.Clock}>{t({ ru: "опоздал", uz: "kechikdi" })}</Pill>}
                {r.status === "absent" && edit !== k && (
                  <button
                    type="button"
                    className="btn btn-ghost min-h-10 px-3 text-[13px]"
                    onClick={() => {
                      setEdit(k);
                      setNote("");
                    }}
                  >
                    {t({ ru: "Уважительная", uz: "Sababli" })}
                  </button>
                )}
                {r.status === "excused" && !r.excuseId && (
                  <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px]" onClick={() => onExcuse(r, null)}>
                    {t({ ru: "Снять", uz: "Bekor qilish" })}
                  </button>
                )}
              </div>
            </div>
            {r.note && <p className="mt-1 text-[13px] text-ink-2">«{r.note}»</p>}
            {edit === k && (
              <form
                className="mt-2 flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  onExcuse(r, note);
                  setEdit(null);
                }}
              >
                <input className="field min-h-10 min-w-0 flex-1 py-2 text-[14px]" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={t({ ru: "Комментарий: причина, кто сообщил", uz: "Izoh: sabab, kim xabar berdi" })} aria-label={t({ ru: "Комментарий", uz: "Izoh" })} autoFocus />
                <button type="submit" className="btn btn-pri">
                  {t({ ru: "Сохранить", uz: "Saqlash" })}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>
                  {t({ ru: "Отмена", uz: "Bekor qilish" })}
                </button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
