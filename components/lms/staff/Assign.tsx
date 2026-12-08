"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { lessonsOf, makeDueDates } from "@/lib/lms/progress";
import type { Broadcast } from "@/lib/lms/types";
import { docDate } from "../labels";
import { useLms } from "../LmsProvider";
import { useRoom, type RoomData } from "./room";

// «Назначить классу»: дата начала, шаг между уроками, сроки по каждому уроку (можно поправить).
// «Отправить обновление»: сообщение ученикам курса (видно во вкладке «Обновления»).

const EVERY = [2, 3, 5, 7, 14];

export function AssignPanel({ data }: { data: RoomData }) {
  const t = useT();
  const { lang } = useSchool();
  const { lms, assigned, courseId } = useRoom(data);
  const lessons = lessonsOf(data.outline);
  const ids = lessons.map((l) => l.id);
  const [classId, setClassId] = useState(data.classes.find((c) => !assigned.some((x) => x.cls.id === c.id))?.id ?? data.classes[0]?.id ?? "");
  const [start, setStart] = useState(lms.seed.today);
  const [every, setEvery] = useState(7);
  const auto = useMemo(() => makeDueDates(ids, start, every), [ids.join(","), start, every]); // eslint-disable-line react-hooks/exhaustive-deps
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");
  const due = { ...auto, ...edits };
  const exists = assigned.find((x) => x.cls.id === classId);
  const bad = ids.some((id) => !due[id] || due[id] < start);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || bad) return;
    for (const old of lms.assignments.filter((a) => a.courseId === courseId && a.classId === classId)) lms.removeAssignment(old.id);
    lms.addAssignment({ id: `as-${courseId}-${classId}-${Date.now().toString(36)}`, courseId, classId, start, due, by: lms.seed.teacherId, at: new Date().toISOString() });
    setSaved(classId);
    setEdits({});
  };
  const clsName = (id: string) => t(data.classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <section className="card card-pad">
        <h2 className="mb-3 text-[16px] font-extrabold text-ink">{t({ ru: "Назначено классам", uz: "Sinflarga biriktirilgan" })}</h2>
        {assigned.length ? (
          <ul className="flex flex-col gap-3">
            {assigned.map(({ cls, a }) => {
              const dates = ids.map((id) => a.due[id]).filter(Boolean).sort();
              return (
                <li key={a.id} className="rounded-field border border-line px-3.5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[15.5px] font-bold text-ink">{t(cls.name)}</div>
                      <div className="text-[13px] text-muted">
                        {t({ ru: `с ${fmtDay(lang, a.start)} по ${fmtDay(lang, dates.at(-1) ?? a.start)}`, uz: `${fmtDay(lang, a.start)} dan ${fmtDay(lang, dates.at(-1) ?? a.start)} gacha` })} · {t({ ru: `${cls.students.length} учеников`, uz: `${cls.students.length} o'quvchi` })}
                      </div>
                    </div>
                    <button type="button" className="btn btn-ghost min-h-10 text-bad" onClick={() => lms.removeAssignment(a.id)}>
                      <I.Trash size={16} />
                      {t({ ru: "Снять", uz: "Bekor qilish" })}
                    </button>
                  </div>
                  <details className="mt-2 text-[13.5px]">
                    <summary className="cursor-pointer font-semibold text-pri-text">{t({ ru: "Сроки по урокам", uz: "Darslar bo'yicha muddatlar" })}</summary>
                    <ol className="mt-2 flex flex-col gap-1">
                      {lessons.map((l, i) => (
                        <li key={l.id} className="flex justify-between gap-3">
                          <span className="min-w-0 truncate text-ink-2">
                            {i + 1}. {t(l.title)}
                          </span>
                          <span className="flex-none tabular-nums text-ink">{a.due[l.id] ? fmtDay(lang, a.due[l.id], true) : "—"}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[14.5px] text-muted">{t({ ru: "Пока ни одному классу.", uz: "Hali hech bir sinfga." })}</p>
        )}
      </section>

      <form onSubmit={submit} className="card card-pad">
        <h2 className="mb-3 text-[16px] font-extrabold text-ink">{t({ ru: "Назначить классу", uz: "Sinfga biriktirish" })}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
            {t({ ru: "Класс", uz: "Sinf" })}
            <select className="field text-[15px]" value={classId} onChange={(e) => { setClassId(e.target.value); setSaved(""); }}>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
            {t({ ru: "Начало", uz: "Boshlanishi" })}
            <input type="date" className="field text-[15px]" value={start} onChange={(e) => { if (e.target.value) { setStart(e.target.value); setEdits({}); } }} />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
            {t({ ru: "Урок раз в", uz: "Dars har" })}
            <select className="field text-[15px]" value={every} onChange={(e) => { setEvery(Number(e.target.value)); setEdits({}); }}>
              {EVERY.map((n) => (
                <option key={n} value={n}>
                  {t({ ru: `${n} дн.`, uz: `${n} kunda` })}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 text-[13px] font-bold text-ink-2">{t({ ru: "Срок сдачи каждого урока", uz: "Har bir darsni topshirish muddati" })}</div>
        <ol className="mt-1.5 flex flex-col gap-1.5">
          {lessons.map((l, i) => (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <label htmlFor={`due-${l.id}`} className="min-w-0 truncate text-[14px] text-ink">
                <span className="text-muted">{i + 1}.</span> {t(l.title)}
              </label>
              <input
                id={`due-${l.id}`}
                type="date"
                className="field w-[158px] py-1.5 text-[14px]"
                value={due[l.id] ?? ""}
                min={start}
                onChange={(e) => setEdits((x) => ({ ...x, [l.id]: e.target.value }))}
                aria-invalid={!due[l.id] || due[l.id] < start || undefined}
              />
            </li>
          ))}
        </ol>
        {bad && <p className="mt-2 text-[13px] font-semibold text-bad">{t({ ru: "У каждого урока должен быть срок не раньше начала.", uz: "Har bir darsning muddati boshlanish sanasidan oldin bo'lmasligi kerak." })}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="btn btn-pri" disabled={!classId || bad}>
            <I.Calendar size={17} />
            {exists ? t({ ru: "Обновить сроки", uz: "Muddatlarni yangilash" }) : t({ ru: "Назначить", uz: "Biriktirish" })}
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-good" role="status">
              <I.CheckCircle size={16} />
              {t({ ru: `Назначено: ${clsName(saved)}. Ученики увидят сроки в курсе.`, uz: `Biriktirildi: ${clsName(saved)}. O'quvchilar muddatlarni kursda ko'radi.` })}
            </span>
          )}
        </div>
        <p className="mt-3 text-[12.5px] text-muted">{t({ ru: `Воскресенья пропускаются. Последний урок — ${docDate(lang, due[ids.at(-1) ?? ""] ?? start)}`, uz: `Yakshanbalar o'tkazib yuboriladi. Oxirgi dars — ${docDate(lang, due[ids.at(-1) ?? ""] ?? start)}.` })}</p>
      </form>
    </div>
  );
}

export function UpdatesSender({ data }: { data: RoomData }) {
  const t = useT();
  const { lang } = useSchool();
  const lms = useLms();
  const courseId = data.card.id;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const list = lms.broadcasts.filter((b) => b.courseId === courseId).sort((a, b) => b.at.localeCompare(a.at));
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().length < 3) return;
    const b: Broadcast = { id: `bc-${courseId}-${Date.now().toString(36)}`, courseId, title: { ru: title.trim(), uz: title.trim() }, body: { ru: body.trim(), uz: body.trim() }, at: new Date().toISOString(), by: data.teacherName };
    lms.addBroadcast(b);
    setTitle("");
    setBody("");
    setSent(true);
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <form onSubmit={send} className="card card-pad">
        <h2 className="mb-1 text-[16px] font-extrabold text-ink">{t({ ru: "Отправить обновление", uz: "Yangilanish yuborish" })}</h2>
        <p className="mb-3 text-[13.5px] text-muted">{t({ ru: "Сообщение увидят все ученики курса во вкладке «Обновления».", uz: "Xabarni kursning barcha o'quvchilari «Yangilanishlar» bo'limida ko'radi." })}</p>
        <label htmlFor="bc-title" className="mb-1 block text-[13px] font-bold text-ink-2">{t({ ru: "Заголовок", uz: "Sarlavha" })}</label>
        <input id="bc-title" className="field text-[15px]" value={title} onChange={(e) => { setTitle(e.target.value.slice(0, 120)); setSent(false); }} placeholder={t({ ru: "Например: перенос срока", uz: "Masalan: muddat ko'chirildi" })} />
        <label htmlFor="bc-body" className="mb-1 mt-3 block text-[13px] font-bold text-ink-2">{t({ ru: "Текст", uz: "Matn" })}</label>
        <textarea id="bc-body" className="field min-h-32 text-[15px]" value={body} onChange={(e) => { setBody(e.target.value.slice(0, 2000)); setSent(false); }} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className="btn btn-pri" disabled={title.trim().length < 3 || body.trim().length < 3}>
            <I.Send size={17} />
            {t({ ru: "Отправить", uz: "Yuborish" })}
          </button>
          {sent && (
            <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-good" role="status">
              <I.CheckCircle size={16} />
              {t({ ru: "Отправлено", uz: "Yuborildi" })}
            </span>
          )}
        </div>
      </form>
      <section className="card card-pad">
        <h2 className="mb-3 text-[16px] font-extrabold text-ink">{t({ ru: "История", uz: "Tarix" })}</h2>
        {list.length ? (
          <ol className="flex flex-col gap-3">
            {list.map((b) => (
              <li key={b.id} className="flex gap-3">
                <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${b.version ? "bg-surface-2 text-muted" : "bg-pri-soft text-pri-text"}`}>
                  {b.version ? <I.History size={16} /> : <I.Megaphone size={16} />}
                </span>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-bold text-ink">{t(b.title)}</div>
                  <p className="whitespace-pre-line text-[14px] text-ink-2">{t(b.body)}</p>
                  <div className="text-[12.5px] text-muted">
                    {fmtDay(lang, b.at.slice(0, 10))} · {b.by}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[14.5px] text-muted">{t({ ru: "Сообщений пока не было.", uz: "Hozircha xabarlar bo'lmagan." })}</p>
        )}
      </section>
    </div>
  );
}
