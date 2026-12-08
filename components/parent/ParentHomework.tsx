"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Chip } from "@/components/student/bits";
import { useClassHomework, useHomeworkDone, useMySubmissions, useMyWorkOffs } from "@/components/student/demo";
import { Empty } from "@/components/ui";
import type { Homework, Subject, Submission, WorkOff } from "@/lib/data/helpers";
import { fmtDay, plural, WEEKDAYS_SHORT, weekdayIndex, type L } from "@/lib/i18n";
import { homeworkState, type HomeworkState } from "@/lib/parent/summary";
import { HW_STATE } from "./live";

export type ParentHwTab = "upcoming" | "past";

/** Домашние задания ребёнка для родителя — только просмотр: что задано, к какому дню, сделано ли и сдано ли. */
export default function ParentHomework({ homework, submissions, workOffs, subjects, teachers, studentId, classId, today, tab: initialTab }: { homework: Homework[]; submissions: Submission[]; workOffs: WorkOff[]; subjects: Subject[]; teachers: Record<string, string>; studentId: string; classId: string; today: string; tab: ParentHwTab }) {
  const t = useT();
  const { lang } = useSchool();
  const [tab, setTab] = useState<ParentHwTab>(initialTab);
  const hw = useClassHomework(classId, homework);
  const [done] = useHomeworkDone();
  const subs = useMySubmissions(studentId, submissions);
  const wo = useMyWorkOffs(studentId, workOffs);

  const rows = useMemo(
    () =>
      hw.items
        .filter((h) => h.assigned <= today && (tab === "upcoming" ? h.due >= today : h.due < today && h.due >= addDaysIso(today, -28)))
        .map((h) => {
          const sub = subs.items.find((s) => s.homeworkId === h.id);
          return { h, sub, state: homeworkState(h, today, sub, done[h.id]) };
        })
        .sort((a, b) => (tab === "upcoming" ? a.h.due.localeCompare(b.h.due) : b.h.due.localeCompare(a.h.due)) || a.h.subjectId.localeCompare(b.h.subjectId)),
    [hw.items, subs.items, done, today, tab],
  );
  const groups = useMemo(() => {
    const m = new Map<string, typeof rows>();
    for (const r of rows) m.set(r.h.due, [...(m.get(r.h.due) ?? []), r]);
    return [...m];
  }, [rows]);
  const count = (s: HomeworkState[]) => rows.filter((r) => s.includes(r.state)).length;
  const openWo = wo.items.filter((w) => w.status === "open").sort((a, b) => a.due.localeCompare(b.due));

  const go = (next: ParentHwTab) => {
    setTab(next);
    const u = new URL(window.location.href);
    if (next === "upcoming") u.searchParams.delete("tab");
    else u.searchParams.set("tab", next);
    window.history.replaceState(null, "", u.toString());
  };
  const subj = (id: string) => subjects.find((s) => s.id === id);
  const dayTitle = (d: string) => {
    const wd = WEEKDAYS_SHORT[lang][weekdayIndex(d)];
    const rel = d === today ? t({ ru: "Сегодня", uz: "Bugun" }) : d === addDaysIso(today, 1) ? t({ ru: "Завтра", uz: "Ertaga" }) : null;
    return `${rel ? `${rel}, ` : ""}${wd}, ${fmtDay(lang, d)}`;
  };
  const TABS: { id: ParentHwTab; label: L }[] = [
    { id: "upcoming", label: { ru: "Ближайшие", uz: "Yaqin" } },
    { id: "past", label: { ru: "Прошедшие", uz: "O'tganlar" } },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="tabs-row" role="tablist">
          {TABS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} className="tab min-h-10" onClick={() => go(x.id)}>
              {t(x.label)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[13px]">
          <Chip tone="good">{t({ ru: `Сделано и сдано: ${count(["done", "submitted", "graded"])}`, uz: `Bajarilgan va topshirilgan: ${count(["done", "submitted", "graded"])}` })}</Chip>
          {tab === "past" ? (
            count(["overdue", "returned"]) > 0 && <Chip tone="bad">{t({ ru: `Не сдано: ${count(["overdue", "returned"])}`, uz: `Topshirilmagan: ${count(["overdue", "returned"])}` })}</Chip>
          ) : (
            <Chip tone="muted">{t({ ru: `Не отмечено: ${count(["todo", "returned"])}`, uz: `Belgilanmagan: ${count(["todo", "returned"])}` })}</Chip>
          )}
        </div>
      </div>

      {openWo.length > 0 && tab === "upcoming" && (
        <section className="card p-4">
          <h2 className="mb-2 flex items-center gap-2 text-[15px] font-bold text-ink">
            <I.Repeat size={17} />
            {t({ ru: "Отработки", uz: "Qayta topshirishlar" })}
            <span className="font-semibold text-muted">{openWo.length}</span>
          </h2>
          <ul className="flex flex-col gap-2">
            {openWo.map((w) => {
              const s = subj(w.subjectId);
              const late = w.due < today;
              return (
                <li key={w.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-field bg-surface-2 px-3 py-2.5">
                  <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full" style={{ background: s?.color }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold text-ink">
                      {s ? t(s.name) : ""} <span className="font-normal text-muted">· {w.reason === "absent" ? t({ ru: `пропуск ${fmtDay(lang, w.date)}`, uz: `${fmtDay(lang, w.date)} qoldirilgan` }) : t({ ru: "низкая оценка", uz: "past baho" })}</span>
                    </div>
                    <div className="text-[14px] text-ink-2">{t(w.task)}</div>
                    <div className="text-[12.5px] text-muted">{teachers[w.teacherId]}</div>
                  </div>
                  <Chip tone={late ? "bad" : "warn"} className="flex-none">
                    {late ? t({ ru: "Срок прошёл", uz: "Muddat o'tdi" }) : t({ ru: `до ${fmtDay(lang, w.due, true)}`, uz: `${fmtDay(lang, w.due, true)} gacha` })}
                  </Chip>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {groups.length ? (
        groups.map(([due, list]) => (
          <section key={due} className="card p-4">
            <h2 className="mb-2 flex items-baseline justify-between gap-2 text-[15px] font-bold text-ink">
              {dayTitle(due)}
              <span className="text-[12.5px] font-semibold text-muted">{lang === "ru" ? `${list.length} ${plural(list.length, "задание", "задания", "заданий")}` : `${list.length} ta vazifa`}</span>
            </h2>
            <ul className="flex flex-col divide-y divide-line">
              {list.map(({ h, sub, state }) => {
                const s = subj(h.subjectId);
                const st = HW_STATE[state];
                return (
                  <li key={h.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 py-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full" style={{ background: s?.color }} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-bold text-ink">{s ? t(s.name) : ""}</div>
                      <div className="text-[14px] text-ink-2">{t(h.text)}</div>
                      <div className="text-[12.5px] text-muted">
                        {t({ ru: `задано ${fmtDay(lang, h.assigned, true)}`, uz: `${fmtDay(lang, h.assigned, true)} berilgan` })}
                        {sub && ` · ${t({ ru: `сдано ${fmtDay(lang, sub.submittedAt, true)}`, uz: `${fmtDay(lang, sub.submittedAt, true)} topshirilgan` })}${sub.late ? t({ ru: " с опозданием", uz: " kechikib" }) : ""}`}
                      </div>
                      {sub?.comment && (
                        <p className="mt-1 rounded-field bg-surface-2 px-2.5 py-1.5 text-[13px] text-ink-2">
                          <span className="font-semibold">{t({ ru: "Учитель: ", uz: "O'qituvchi: " })}</span>
                          {sub.comment}
                        </p>
                      )}
                    </div>
                    <Chip tone={st.tone} className="flex-none">
                      {state === "graded" && sub?.grade ? `${t(st.label)}: ${sub.grade}` : t(st.label)}
                    </Chip>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      ) : (
        <div className="card card-pad">
          <Empty icon={I.Pencil}>{tab === "upcoming" ? t({ ru: "Новых заданий нет.", uz: "Yangi vazifalar yo'q." }) : t({ ru: "За последние четыре недели заданий не было.", uz: "So'nggi to'rt haftada vazifalar bo'lmagan." })}</Empty>
        </div>
      )}
      <p className="text-[13px] text-muted">
        {t({ ru: "«Сделано» отмечает сам ученик, «сдано» и оценку — учитель. Родитель видит статус, но не меняет его.", uz: "«Bajarildi»ni o'quvchining o'zi belgilaydi, «topshirildi» va bahoni — o'qituvchi. Ota-ona holatni ko'radi, lekin o'zgartirmaydi." })}
      </p>
    </div>
  );
}

function addDaysIso(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
