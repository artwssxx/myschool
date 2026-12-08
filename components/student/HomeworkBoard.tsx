"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MarkBadge, SubjectIcon } from "@/components/ui";
import { addDays, type Homework, type Subject, type Submission, type WorkOff } from "@/lib/data/helpers";
import { demoId, useDemoState } from "@/lib/demo-store";
import { fmtDay, plural, WEEKDAYS_SHORT, weekdayIndex, type L } from "@/lib/i18n";
import { homeworkBuckets, homeworkBySubject, HW_TABS, isDone, isOverdueWorkOff, weekDots, type HwTab } from "@/lib/student/homework";
import { useClassHomework, useHomeworkDone, useMySubmissions, useMyWorkOffs, STUDENT_KEYS, type MySubmission } from "./demo";
import { daysBetween, fmtDayWd, periodLabel, relDays } from "./format";
import HomeworkToggle from "./HomeworkToggle";


export interface HomeworkBoardProps {
  homework: Homework[];
  workOffs: WorkOff[];
  submissions: Submission[];
  subjects: Subject[];
  teachers: Record<string, string>;
  studentId: string;
  classId: string;
  today: string;
  tab: HwTab;
  /** Выбранный день на полосе недели. */
  day: string;
  /** Дни полосы недели (учебные дни недели выбранного дня). */
  week: string[];
  path: string;
  workoffsHref?: string;
}

const NOTES_EMPTY: Record<string, string> = {};

// Домашние задания ученика: вкладки (ближайшие, по датам, позже, сделано, по предметам),
// отработки в начале «Ближайших», сдача работы, личная заметка. Всё, что делает ученик, —
// в демо-хранилище: DEMO_KEYS.submissions (видит учитель), DEMO_KEYS.homeworkDone, свои заметки.
export default function HomeworkBoard(p: HomeworkBoardProps) {
  const t = useT();
  const { lang } = useSchool();
  const hw = useClassHomework(p.classId, p.homework);
  const wo = useMyWorkOffs(p.studentId, p.workOffs);
  const subs = useMySubmissions(p.studentId, p.submissions);
  const [doneMap] = useHomeworkDone();
  const order = useMemo(() => p.subjects.map((s) => s.id), [p.subjects]);
  const subjectOf = (id: string) => p.subjects.find((s) => s.id === id);

  const b = homeworkBuckets({ homework: hw.items, workOffs: wo.items, today: p.today, done: doneMap, subjectOrder: order });
  const dots = weekDots(p.week, hw.items, wo.items, p.today, doneMap);
  const subOf = (h: Homework) => subs.items.filter((s) => s.homeworkId === h.id).sort((a, c) => c.submittedAt.localeCompare(a.submittedAt))[0];

  const tabHref = (tab: HwTab, day?: string) => {
    const q = new URLSearchParams();
    if (tab !== "upcoming") q.set("tab", tab);
    if (day) q.set("day", day);
    const s = q.toString();
    return s ? `${p.path}?${s}` : p.path;
  };
  const counts: Record<HwTab, number | null> = {
    upcoming: b.overdue.length + b.workOffs.length + b.upcoming.length,
    dates: null,
    later: b.later.length,
    done: b.done.length,
    subjects: null,
  };
  const labels: Record<HwTab, L> = {
    upcoming: { ru: "Ближайшие", uz: "Yaqin" },
    dates: { ru: "По датам", uz: "Sanalar bo'yicha" },
    later: { ru: "Позже", uz: "Keyinroq" },
    done: { ru: "Сделано", uz: "Bajarilgan" },
    subjects: { ru: "По предметам", uz: "Fanlar bo'yicha" },
  };

  const item = (h: Homework) => <HwCard key={h.id} h={h} subject={subjectOf(h.subjectId)} teacher={p.teachers[subjectOf(h.subjectId)?.teacherId ?? ""]} today={p.today} done={isDone(h, doneMap)} sub={subOf(h)} studentId={p.studentId} subs={subs} />;
  const woItem = (w: WorkOff) => <WorkOffCard key={w.id} w={w} subject={subjectOf(w.subjectId)} teacher={p.teachers[w.teacherId]} today={p.today} href={p.workoffsHref} />;

  const group = (title: string, items: React.ReactNode[], tone?: "bad" | "warn", extra?: React.ReactNode) =>
    items.length > 0 && (
      <section>
        <h2 className={`mb-2 flex flex-wrap items-baseline gap-x-2 px-1 text-[16px] font-bold ${tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-ink"}`}>
          {title}
          {extra}
          <span className="ml-auto text-[13px] font-semibold text-muted">{items.length}</span>
        </h2>
        <ul className="flex flex-col gap-3">{items}</ul>
      </section>
    );

  const byDue = (list: Homework[]) => {
    const m = new Map<string, Homework[]>();
    for (const h of list) {
      const g = m.get(h.due);
      if (g) g.push(h);
      else m.set(h.due, [h]);
    }
    return [...m];
  };
  const dueTitle = (d: string) => {
    const n = daysBetween(p.today, d);
    return n === 0 || n === 1 ? `${relDays(lang, n)}, ${fmtDayWd(lang, d)}` : fmtDayWd(lang, d);
  };

  let body: React.ReactNode;
  if (p.tab === "upcoming") {
    const empty = !b.overdue.length && !b.workOffs.length && !b.upcoming.length;
    body = empty ? (
      <EmptyCard text={t({ ru: "На ближайшую неделю заданий нет — можно отдохнуть", uz: "Yaqin haftaga vazifalar yo'q — dam olsangiz bo'ladi" })} />
    ) : (
      <div className="flex flex-col gap-6">
        {group(t({ ru: "Просрочено — ещё можно сдать", uz: "Muddati o'tgan — hali topshirsa bo'ladi" }), b.overdue.map(item), "bad")}
        {group(t({ ru: "Отработки", uz: "Qayta topshirishlar" }), b.workOffs.map(woItem), "warn")}
        {byDue(b.upcoming).map(([d, list]) => (
          <div key={d}>{group(dueTitle(d), list.map(item))}</div>
        ))}
      </div>
    );
  } else if (p.tab === "dates") {
    const list = hw.items.filter((h) => h.assigned <= p.today && h.due === p.day).sort((a, c) => order.indexOf(a.subjectId) - order.indexOf(c.subjectId));
    const wos = wo.items.filter((w) => w.status === "open" && w.due === p.day);
    const prev = addDays(p.week[0], -7);
    const next = addDays(p.week[0], 7);
    body = (
      <>
        <div className="mb-4 flex items-center gap-1.5">
          <Link href={tabHref("dates", prev)} scroll={false} className="btn btn-sec w-[42px] flex-none px-0" aria-label={t({ ru: "Предыдущая неделя", uz: "Oldingi hafta" })}>
            <I.ChevronLeft size={18} />
          </Link>
          <nav className="grid min-w-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${p.week.length}, minmax(0, 1fr))` }} aria-label={t({ ru: "Дни недели", uz: "Hafta kunlari" })}>
            {p.week.map((d) => {
              const c = dots.get(d)!;
              const n = c.total + c.workOffs;
              return (
                <Link key={d} href={tabHref("dates", d)} scroll={false} aria-current={d === p.day ? "page" : undefined} className="tab flex min-h-[60px] flex-col items-center justify-center gap-1 px-0.5 py-1.5 leading-none">
                  <span className="text-[11px] font-bold uppercase">{WEEKDAYS_SHORT[lang][weekdayIndex(d)]}</span>
                  <span className="text-[17px] font-extrabold tabular-nums">{Number(d.slice(8))}</span>
                  <span className="flex h-1.5 items-center gap-0.5" aria-label={t({ ru: `${n} ${plural(n, "задание", "задания", "заданий")}`, uz: `${n} ta vazifa` })}>
                    {Array.from({ length: Math.min(4, c.total) }, (_, i) => (
                      <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < c.done ? "bg-good" : "bg-current opacity-60"}`} />
                    ))}
                    {c.workOffs > 0 && <span className="h-1.5 w-1.5 rounded-full bg-warn" />}
                  </span>
                </Link>
              );
            })}
          </nav>
          <Link href={tabHref("dates", next)} scroll={false} className="btn btn-sec w-[42px] flex-none px-0" aria-label={t({ ru: "Следующая неделя", uz: "Keyingi hafta" })}>
            <I.ChevronRight size={18} />
          </Link>
        </div>
        <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{t({ ru: "Сдать: ", uz: "Topshirish: " })}{dueTitle(p.day)}</h2>
        {list.length || wos.length ? (
          <ul className="flex flex-col gap-3">
            {wos.map(woItem)}
            {list.map(item)}
          </ul>
        ) : (
          <EmptyCard text={p.day < p.today ? t({ ru: "На этот день заданий не было", uz: "Bu kunga vazifa berilmagan" }) : t({ ru: "На этот день пока ничего не задано", uz: "Bu kunga hozircha hech narsa berilmagan" })} />
        )}
      </>
    );
  } else if (p.tab === "later") {
    body = b.later.length ? (
      <div className="flex flex-col gap-6">
        {byDue(b.later).map(([d, list]) => (
          <div key={d}>{group(dueTitle(d), list.map(item))}</div>
        ))}
      </div>
    ) : (
      <EmptyCard text={t({ ru: "Заданий на дальние сроки нет", uz: "Uzoq muddatli vazifalar yo'q" })} />
    );
  } else if (p.tab === "done") {
    body = b.done.length ? <ul className="flex flex-col gap-3">{b.done.slice(0, 40).map(item)}</ul> : <EmptyCard text={t({ ru: "Сделанных заданий пока нет", uz: "Bajarilgan vazifalar hozircha yo'q" })} />;
  } else {
    const groups = homeworkBySubject(hw.items, p.today, doneMap, order);
    body = groups.length ? (
      <div className="flex flex-col gap-6">
        {groups.map((g) => {
          const s = subjectOf(g.subjectId);
          return (
            <section key={g.subjectId}>
              <h2 className="mb-2 flex items-center gap-2 px-1 text-[16px] font-bold text-ink">
                {s && <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} aria-hidden="true" />}
                {s ? t(s.name) : g.subjectId}
                <span className="ml-auto text-[13px] font-semibold text-muted">
                  {t({ ru: `${g.open.length} не сделано · ${g.done.length} сделано`, uz: `${g.open.length} bajarilmagan · ${g.done.length} bajarilgan` })}
                </span>
              </h2>
              {g.open.length ? <ul className="flex flex-col gap-3">{g.open.map(item)}</ul> : <p className="px-1 text-[14px] text-muted">{t({ ru: "Всё сделано", uz: "Hammasi bajarilgan" })}</p>}
            </section>
          );
        })}
      </div>
    ) : (
      <EmptyCard text={t({ ru: "Заданий пока нет", uz: "Hozircha vazifalar yo'q" })} />
    );
  }

  return (
    <>
      <nav className="tabs-row mb-5" aria-label={t({ ru: "Вкладки заданий", uz: "Vazifalar bo'limlari" })}>
        {HW_TABS.map((k) => (
          <Link key={k} href={tabHref(k, k === "dates" && p.tab === "dates" ? p.day : undefined)} scroll={false} aria-current={p.tab === k ? "page" : undefined} className="tab">
            {t(labels[k])}
            {counts[k] != null && <span className="ml-1.5 tabular-nums opacity-70">{counts[k]}</span>}
          </Link>
        ))}
      </nav>
      {p.tab !== "upcoming" && b.overdue.length > 0 && (
        <Link href={tabHref("upcoming")} className="mb-5 flex min-h-11 items-center gap-3 rounded-card bg-bad-soft px-4 py-3 text-[14px] font-semibold text-bad">
          <I.Alert size={18} />
          <span className="min-w-0 flex-1">{t({ ru: `${b.overdue.length} ${plural(b.overdue.length, "задание просрочено", "задания просрочены", "заданий просрочено")} — их ещё можно сдать`, uz: `${b.overdue.length} ta vazifaning muddati o'tgan — ularni hali topshirsa bo'ladi` })}</span>
          <I.ChevronRight size={18} />
        </Link>
      )}
      {body}
      <p className="mt-6 flex items-start gap-2 px-1 text-[13px] text-muted">
        <span className="mt-0.5 flex-none"><I.Info size={15} /></span>
        {t({ ru: "Демо: отметки, заметки и сданные работы сохраняются в этом браузере; учитель видит сданные работы в своём кабинете.", uz: "Demo: belgilar, qaydlar va topshirilgan ishlar shu brauzerda saqlanadi; o'qituvchi topshirilgan ishlarni o'z kabinetida ko'radi." })}
      </p>
    </>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <section className="card card-pad">
      <div className="flex flex-col items-start gap-2 py-1 text-[15px] text-muted">
        <I.CheckCircle size={22} />
        {text}
      </div>
    </section>
  );
}

type SubsApi = ReturnType<typeof useMySubmissions>;

function HwCard({ h, subject, teacher, today, done, sub, studentId, subs }: { h: Homework; subject?: Subject; teacher?: string; today: string; done: boolean; sub?: MySubmission; studentId: string; subs: SubsApi }) {
  const t = useT();
  const { lang } = useSchool();
  const [mode, setMode] = useState<"none" | "submit" | "note">("none");
  const [notes, setNotes] = useDemoState<Record<string, string>>(STUDENT_KEYS.hwNotes, NOTES_EMPTY);
  const note = notes[h.id] ?? "";
  const overdue = !done && h.due < today;
  const d = daysBetween(today, h.due);

  const status = sub
    ? sub.status === "graded"
      ? { tone: "bg-good-soft text-good", label: t({ ru: "Проверено", uz: "Tekshirildi" }) }
      : sub.status === "returned"
        ? { tone: "bg-warn-soft text-warn", label: t({ ru: "Вернули на доработку", uz: "Qayta ishlashga qaytarildi" }) }
        : { tone: "bg-pri-soft text-pri-text", label: sub.late ? t({ ru: "Сдано с опозданием", uz: "Kechikib topshirildi" }) : t({ ru: "Сдано, ждёт проверки", uz: "Topshirildi, tekshiruv kutilmoqda" }) }
    : null;

  return (
    <li className={`card overflow-hidden ${overdue ? "ring-1 ring-bad/40" : ""}`}>
      <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] gap-x-3 px-4 pt-4 sm:px-5">
        {subject ? <SubjectIcon subject={subject} size={40} /> : <span />}
        <div className="min-w-0">
          <div className="text-[15px] font-bold text-ink">{subject ? t(subject.name) : h.subjectId}</div>
          {teacher && <div className="truncate text-[13px] text-muted">{teacher}</div>}
        </div>
        <HomeworkToggle id={h.id} done={h.done} overdue={h.due < today} compact />
      </div>
      <div className="px-4 pb-4 pt-2 sm:px-5 sm:pl-[72px]">
        <p className={`text-[15px] text-ink-2 [overflow-wrap:anywhere] ${done ? "opacity-70" : ""}`}>{t(h.text)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
          <span>{t({ ru: "Задано", uz: "Berilgan" })}: {fmtDayWd(lang, h.assigned, true)}</span>
          <span className={overdue ? "font-bold text-bad" : d >= 0 && d <= 1 && !done ? "font-bold text-warn" : ""}>
            {t({ ru: "Срок", uz: "Muddat" })}: {d >= 0 && d <= 1 ? relDays(lang, d).toLowerCase() : fmtDayWd(lang, h.due, true)}
          </span>
          {status && <span className={`chip ${status.tone}`}>{status.label}</span>}
          {sub?.status === "graded" && sub.grade && <MarkBadge value={sub.grade} size="sm" />}
        </div>

        {sub && (sub.status === "returned" || sub.comment) && (
          <div className={`mt-3 rounded-field px-3.5 py-2.5 text-[14px] ${sub.status === "returned" ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2"}`}>
            <span className="font-bold">{teacher ?? t({ ru: "Учитель", uz: "O'qituvchi" })}: </span>
            {sub.comment ?? t({ ru: "Работа возвращена на доработку", uz: "Ish qayta ishlashga qaytarildi" })}
          </div>
        )}

        {sub && mode !== "submit" && (
          <div className="mt-3 rounded-field bg-surface-2 px-3.5 py-2.5 text-[14px] text-ink-2">
            <div className="text-[12px] font-bold uppercase tracking-wide text-muted">
              {t({ ru: "Моя работа", uz: "Mening ishim" })} · {fmtDay(lang, sub.submittedAt)}
            </div>
            {sub.text && <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{sub.text}</p>}
            {sub.studentComment && <p className="mt-1 text-[13px] text-muted">{t({ ru: "Комментарий", uz: "Izoh" })}: {sub.studentComment}</p>}
            {sub.files.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sub.files.map((f) => (
                  <span key={f} className="chip max-w-full bg-surface text-ink-2"><I.FileText size={13} /><span className="truncate">{f}</span></span>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === "submit" && (
          <SubmitForm
            initial={sub && sub.status === "submitted" ? sub : undefined}
            late={today > h.due}
            onCancel={() => setMode("none")}
            onSubmit={(v) => {
              if (sub && sub.status === "submitted") subs.update(sub.id, { ...v, submittedAt: today, late: today > h.due });
              else {
                if (sub) subs.remove(sub.id);
                subs.add({ id: demoId("sub"), homeworkId: h.id, studentId, submittedAt: today, late: today > h.due, status: "submitted", ...v });
              }
              setMode("none");
            }}
          />
        )}

        {mode === "note" && <NoteEditor value={note} onSave={(v) => setNotes((m) => { const next = { ...m }; if (v.trim()) next[h.id] = v; else delete next[h.id]; return next; })} onClose={() => setMode("none")} />}
        {mode !== "note" && note && (
          <button type="button" onClick={() => setMode("note")} className="mt-3 flex w-full items-start gap-2 rounded-field border border-dashed border-line-2 px-3.5 py-2.5 text-left text-[14px] text-ink-2 hover:bg-surface-2">
            <span className="mt-0.5 flex-none text-muted"><I.Notebook size={15} /></span>
            <span className="min-w-0 flex-1 whitespace-pre-line [overflow-wrap:anywhere]">{note}</span>
          </button>
        )}

        {mode === "none" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {!sub && (
              <button type="button" className="btn btn-sec min-h-10 px-3.5" onClick={() => setMode("submit")}>
                <I.Upload size={16} />
                {t({ ru: "Сдать работу", uz: "Ishni topshirish" })}
              </button>
            )}
            {sub?.status === "submitted" && (
              <>
                <button type="button" className="btn btn-sec min-h-10 px-3.5" onClick={() => setMode("submit")}>
                  <I.Pencil size={16} />
                  {t({ ru: "Заменить", uz: "Almashtirish" })}
                </button>
                <button type="button" className="btn btn-ghost min-h-10 px-3.5 text-bad" onClick={() => subs.remove(sub.id)}>
                  <I.Close size={16} />
                  {t({ ru: "Отозвать", uz: "Qaytarib olish" })}
                </button>
              </>
            )}
            {sub?.status === "returned" && (
              <button type="button" className="btn btn-pri min-h-10 px-3.5" onClick={() => setMode("submit")}>
                <I.Repeat size={16} />
                {t({ ru: "Сдать заново", uz: "Qayta topshirish" })}
              </button>
            )}
            {!note && (
              <button type="button" className="btn btn-ghost min-h-10 px-3.5" onClick={() => setMode("note")}>
                <I.Notebook size={16} />
                {t({ ru: "Заметка", uz: "Qayd" })}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

function SubmitForm({ initial, late, onCancel, onSubmit }: { initial?: MySubmission; late: boolean; onCancel: () => void; onSubmit: (v: { text: string; files: string[]; studentComment?: string }) => void }) {
  const t = useT();
  const [text, setText] = useState(initial?.text ?? "");
  const [files, setFiles] = useState<string[]>(initial?.files ?? []);
  const [comment, setComment] = useState(initial?.studentComment ?? "");
  const ok = text.trim() || files.length;
  return (
    <form
      className="mt-3 flex flex-col gap-3 rounded-field border border-line-2 p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        onSubmit({ text: text.trim(), files, studentComment: comment.trim() || undefined });
      }}
    >
      {late && (
        <div className="flex items-center gap-2 rounded-field bg-warn-soft px-3 py-2 text-[13px] font-semibold text-warn">
          <I.Clock size={15} />
          {t({ ru: "Срок прошёл — работа будет отмечена «сдано с опозданием»", uz: "Muddat o'tgan — ish «kechikib topshirildi» deb belgilanadi" })}
        </div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Ответ", uz: "Javob" })}</span>
        <textarea className="field min-h-[96px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={t({ ru: "Решение, ответы или ссылка на работу", uz: "Yechim, javoblar yoki ishga havola" })} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-sec min-h-10 cursor-pointer px-3">
          <I.Upload size={16} />
          {t({ ru: "Добавить файлы", uz: "Fayl qo'shish" })}
          <input type="file" multiple className="sr-only" onChange={(e) => { const names = [...(e.target.files ?? [])].map((f) => f.name); setFiles([...files, ...names.filter((n) => !files.includes(n))]); e.target.value = ""; }} />
        </label>
        {files.map((f) => (
          <span key={f} className="chip max-w-full bg-surface-2 text-ink-2">
            <I.FileText size={13} />
            <span className="truncate">{f}</span>
            <button type="button" className="-mr-1 flex h-6 w-6 items-center justify-center rounded-full hover:bg-surface" onClick={() => setFiles(files.filter((x) => x !== f))} aria-label={t({ ru: `Убрать ${f}`, uz: `${f} ni olib tashlash` })}>
              <I.Close size={12} />
            </button>
          </span>
        ))}
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Комментарий учителю", uz: "O'qituvchiga izoh" })} <span className="font-semibold text-muted">{t({ ru: "(необязательно)", uz: "(ixtiyoriy)" })}</span></span>
        <input className="field" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={300} />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn btn-ghost min-h-10" onClick={onCancel}>{t({ ru: "Отмена", uz: "Bekor qilish" })}</button>
        <button type="submit" className="btn btn-pri min-h-10" disabled={!ok}>
          <I.Send size={16} />
          {initial ? t({ ru: "Сохранить", uz: "Saqlash" }) : t({ ru: "Сдать", uz: "Topshirish" })}
        </button>
      </div>
    </form>
  );
}

/** Личная заметка к заданию: сохраняется сама через полсекунды после ввода. */
function NoteEditor({ value, onSave, onClose }: { value: string; onSave: (v: string) => void; onClose: () => void }) {
  const t = useT();
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useRef(onSave);
  save.current = onSave;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-field border border-line-2 p-3.5">
      <label className="flex flex-col gap-1.5">
        <span className="flex items-center justify-between gap-2 text-[13px] font-bold text-ink-2">
          {t({ ru: "Личная заметка", uz: "Shaxsiy qayd" })}
          <span className={`text-[12px] font-semibold ${saved ? "text-good" : "text-muted"}`} role="status">
            {saved ? t({ ru: "Сохранено", uz: "Saqlandi" }) : t({ ru: "Сохраняю…", uz: "Saqlanmoqda…" })}
          </span>
        </span>
        <textarea
          autoFocus
          className="field min-h-[80px]"
          value={text}
          placeholder={t({ ru: "Видна только вам: что уточнить, где взять материал…", uz: "Faqat sizga ko'rinadi: nimani aniqlash, material qayerda…" })}
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            setSaved(false);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => {
              save.current(v);
              setSaved(true);
            }, 500);
          }}
        />
      </label>
      <div className="flex justify-end">
        <button
          type="button"
          className="btn btn-sec min-h-10"
          onClick={() => {
            if (timer.current) clearTimeout(timer.current);
            onSave(text);
            onClose();
          }}
        >
          <I.Check size={16} />
          {t({ ru: "Готово", uz: "Tayyor" })}
        </button>
      </div>
    </div>
  );
}

function WorkOffCard({ w, subject, teacher, today, href }: { w: WorkOff; subject?: Subject; teacher?: string; today: string; href?: string }) {
  const t = useT();
  const { lang } = useSchool();
  const overdue = isOverdueWorkOff(w, today);
  const d = daysBetween(today, w.due);
  return (
    <li className={`card card-pad ${overdue ? "ring-1 ring-bad/40" : "ring-1 ring-warn/40"}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-warn-soft text-warn"><I.Repeat size={19} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-warn-soft text-warn">{t({ ru: "Отработка", uz: "Qayta topshirish" })}</span>
            {overdue && <span className="chip bg-bad-soft text-bad">{t({ ru: "Просрочена", uz: "Muddati o'tgan" })}</span>}
          </div>
          <div className="mt-1.5 text-[15px] font-bold text-ink">{subject ? t(subject.name) : w.subjectId}</div>
          <p className="mt-0.5 text-[15px] text-ink-2">{t(w.task)}</p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
            <span>
              {w.reason === "absent" ? t({ ru: "Пропуск", uz: "Qoldirilgan dars" }) : t({ ru: "Контрольная на «2»", uz: "Nazorat ishi «2»" })}: {fmtDayWd(lang, w.date, true)}, {periodLabel(lang, w.period).toLowerCase()}
            </span>
            {teacher && <span>{teacher}</span>}
            <span className={overdue ? "font-bold text-bad" : d <= 1 ? "font-bold text-warn" : ""}>
              {t({ ru: "Срок", uz: "Muddat" })}: {d >= 0 && d <= 1 ? relDays(lang, d).toLowerCase() : fmtDayWd(lang, w.due, true)}
            </span>
          </div>
          {href && (
            <Link href={href} className="mt-2 inline-flex min-h-9 items-center gap-1 text-[13px] font-bold text-pri-text hover:underline">
              {t({ ru: "Все отработки", uz: "Barcha qayta topshirishlar" })}
              <I.ChevronRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
