"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { ISODate, LessonChange } from "@/lib/data/helpers";
import { fmtDay, tr, WEEKDAYS, WEEKDAYS_SHORT, type L } from "@/lib/i18n";
import { roomLabel } from "@/lib/staff/format";
import { homeworkAt } from "@/lib/staff/homework";
import { isTaken, type StaffHomework } from "@/lib/staff/records";
import { applyChanges, isActive, type TeacherLesson } from "@/lib/staff/schedule";
import { lessonHref, type StaffDict } from "@/lib/staff/view";
import { PeriodDot, Pill, StatePills, SubjectName } from "./bits";
import { useAttendance, useHomework, useLessonChanges } from "./store";

type Props = {
  dict: StaffDict;
  now: string;
  days: ISODate[];
  lessons: TeacherLesson[][];
  offs: (L | null)[];
  day: ISODate;
  dayHrefs: string[];
  untaken: string[];
  changesSeed: LessonChange[];
  hwMain: StaffHomework[];
  hwOther: StaffHomework[];
};

export default function TimetableView(p: Props) {
  const { base, lang } = useSchool();
  const t = useT();
  const { dict } = p;
  const today = dict.today;
  const { store } = useAttendance();
  const changes = useLessonChanges(p.changesSeed);
  const hw = useHomework(p.hwMain, p.hwOther, dict.mainClass);
  const untaken = useMemo(() => new Set(p.untaken), [p.untaken]);
  const week = p.days.map((d, i) => applyChanges(p.lessons[i], changes.items, { date: d, teacherId: dict.me, bells: dict.bells }));
  const started = (l: TeacherLesson) => l.date < today || (l.date === today && l.start <= p.now);
  const missing = (l: TeacherLesson) => isActive(l) && started(l) && !isTaken(l, store.taken, untaken, today);
  const di = Math.max(0, p.days.indexOf(p.day));
  const cls = (id: string) => tr(lang, dict.classes[id] ?? { ru: id, uz: id });

  return (
    <>
      {/* Компьютер: неделя сеткой */}
      <div className="card hidden overflow-x-auto lg:block">
        <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">{t({ ru: "Расписание на неделю", uz: "Haftalik dars jadvali" })}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[86px] border-b border-line p-2 text-left text-[11.5px] font-bold uppercase tracking-wider text-muted">
                {t({ ru: "Урок", uz: "Dars" })}
              </th>
              {p.days.map((d, i) => (
                <th key={d} scope="col" className={`border-b border-l border-line p-2 text-left ${d === today ? "bg-pri-soft text-pri-text" : ""}`}>
                  <div className="text-[13px] font-bold">{WEEKDAYS[lang][i]}</div>
                  <div className="text-[12px] font-semibold text-muted">{fmtDay(lang, d)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dict.bells.map((b, bi) => (
              <tr key={b.period}>
                <th scope="row" className="border-b border-line p-2 text-left align-top">
                  <div className="text-[15px] font-extrabold">{b.period}</div>
                  <div className="text-[11.5px] font-semibold tabular-nums text-muted">
                    {b.start}
                    <br />
                    {b.end}
                  </div>
                </th>
                {p.days.map((d, i) => {
                  const off = p.offs[i];
                  if (off) {
                    if (bi > 0) return null;
                    return (
                      <td key={d} rowSpan={dict.bells.length} className="border-b border-l border-line bg-surface-2 p-3 align-top">
                        <div className="flex items-center gap-1.5 text-[13px] font-bold text-muted">
                          <I.Calendar size={15} />
                          {t(off)}
                        </div>
                        <div className="mt-1 text-[12px] text-muted">{t({ ru: "Уроков нет", uz: "Darslar yo'q" })}</div>
                      </td>
                    );
                  }
                  const l = week[i].find((x) => x.period === b.period);
                  if (!l) return <td key={d} className="border-b border-l border-line" />;
                  const s = dict.subjects[l.subjectId];
                  const h = homeworkAt(hw.items, l);
                  return (
                    <td key={d} className="border-b border-l border-line p-1 align-top">
                      <Link
                        href={lessonHref(base, l)}
                        className={`block h-full min-h-[64px] rounded-btn border-l-4 bg-surface-2 px-2 py-1.5 hover:bg-pri-soft ${isActive(l) ? "" : "opacity-60"}`}
                        style={{ borderLeftColor: s?.color }}
                      >
                        <div className={`truncate text-[13px] font-bold ${isActive(l) ? "" : "line-through"}`}>{tr(lang, s?.short ?? { ru: "", uz: "" })} · {cls(l.classId)}</div>
                        <div className="truncate text-[11.5px] text-muted">{t(roomLabel(l.room))}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {l.state !== "normal" || l.roomChanged ? <StatePills l={l} dict={dict} lang={lang} /> : null}
                          {missing(l) && (
                            <span className="inline-flex h-5 items-center gap-1 rounded-chip bg-bad-soft px-1.5 text-[10.5px] font-bold text-bad" title={t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })}>
                              <I.Alert size={11} />
                              {t({ ru: "Посещ.", uz: "Davomat" })}
                            </span>
                          )}
                          {h && isActive(l) && (
                            <span className="inline-flex h-5 items-center rounded-chip bg-pri-soft px-1.5 text-pri-text" title={t({ ru: "Задано домашнее задание", uz: "Uy vazifasi berilgan" })}>
                              <I.Pencil size={11} />
                            </span>
                          )}
                        </div>
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Телефон: выбор дня и список уроков */}
      <div className="lg:hidden">
        <nav className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label={t({ ru: "День недели", uz: "Hafta kuni" })}>
          {p.days.map((d, i) => {
            const on = i === di;
            return (
              <Link
                key={d}
                href={p.dayHrefs[i]}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-[56px] min-w-[52px] flex-1 flex-col items-center justify-center rounded-btn border text-center ${on ? "border-ink bg-ink text-surface" : d === today ? "border-pri bg-pri-soft text-pri-text" : "border-line bg-surface text-ink-2"}`}
              >
                <span className="text-[11.5px] font-bold uppercase">{WEEKDAYS_SHORT[lang][i]}</span>
                <span className="text-[16px] font-extrabold tabular-nums">{Number(d.slice(8))}</span>
                {p.offs[i] ? <span className="h-1 w-1 rounded-full bg-current opacity-40" /> : week[i].some(missing) ? <span className="h-1.5 w-1.5 rounded-full bg-bad" /> : <span className="h-1 w-1" />}
              </Link>
            );
          })}
        </nav>
        <section className="card card-pad">
          <h2 className="mb-2 text-[15px] font-bold first-letter:uppercase">
            {WEEKDAYS[lang][di]}, {fmtDay(lang, p.days[di])}
          </h2>
          {p.offs[di] ? (
            <div className="flex items-center gap-2 py-2 text-[14px] text-muted">
              <I.Calendar size={18} />
              {t(p.offs[di]!)} · {t({ ru: "уроков нет", uz: "darslar yo'q" })}
            </div>
          ) : week[di].length ? (
            <ul className="-mx-2 flex flex-col">
              {week[di].map((l) => {
                const h = homeworkAt(hw.items, l);
                return (
                  <li key={l.key}>
                    <Link href={lessonHref(base, l)} className="flex items-start gap-3 rounded-btn px-2 py-2.5 hover:bg-surface-2">
                      <PeriodDot n={l.period} off={!isActive(l)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <SubjectName s={dict.subjects[l.subjectId]} lang={lang} className="text-[15px] font-bold" />
                          <span className="chip bg-surface-2 text-ink-2">{cls(l.classId)}</span>
                        </div>
                        <div className="mt-0.5 text-[13px] text-muted">
                          {l.start}–{l.end} · {t(roomLabel(l.room))}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <StatePills l={l} dict={dict} lang={lang} />
                          {missing(l) && <Pill tone="bad" icon={I.Alert}>{t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })}</Pill>}
                          {h && isActive(l) && <Pill tone="pri" icon={I.Pencil}>{t({ ru: "Д/з задано", uz: "Vazifa berilgan" })}</Pill>}
                        </div>
                      </div>
                      <span className="mt-2 flex-none text-muted">
                        <I.ChevronRight size={17} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-2 text-[14px] text-muted">{t({ ru: "У вас в этот день уроков нет.", uz: "Bu kunda sizda darslar yo'q." })}</p>
          )}
        </section>
      </div>
    </>
  );
}
