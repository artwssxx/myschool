"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId } from "@/lib/demo-store";
import { addDays, weekdayOf } from "@/lib/data/helpers";
import { fmtDay, tr, WEEKDAYS_SHORT, type L } from "@/lib/i18n";
import { EXAM_KIND_LABEL, EXAM_KINDS, examErrors, makeExam, sameDayConflicts, type ExamError, type ExamInput, type StaffExam } from "@/lib/staff/exams";
import { roomLabel } from "@/lib/staff/format";
import { lessonHref, type StaffDict } from "@/lib/staff/view";
import { DemoNote, EmptyNote, Pill, SubjectName } from "./bits";
import { useExams } from "./store";

// Контрольные учителя: список по датам, добавление, правка, отмена (и возврат отменённой).
// Ключ «staff.exams» — коллекция поверх examsSeed; раздел ученика читает записи своего класса.

type Cls = { id: string; subjectIds: string[] };
type Slot = { weekday: number; period: number; classId: string; subjectId: string; room: string };

const ERR: Record<ExamError, L> = {
  class: { ru: "Выберите класс", uz: "Sinfni tanlang" },
  subject: { ru: "Выберите предмет", uz: "Fanni tanlang" },
  date: { ru: "Укажите дату", uz: "Sanani kiriting" },
  past: { ru: "Дата уже прошла", uz: "Sana o'tib ketgan" },
  title: { ru: "Напишите тему", uz: "Mavzuni yozing" },
};

export default function ExamsBoard({ dict, seed, classes, slots, classFilter, tab }: { dict: StaffDict; seed: StaffExam[]; classes: Cls[]; slots: Slot[]; classFilter: string | null; tab: "upcoming" | "past" }) {
  const { base, lang } = useSchool();
  const t = useT();
  const ex = useExams(seed);
  const [form, setForm] = useState<StaffExam | "new" | null>(null);
  const myClassIds = new Set(classes.map((c) => c.id));
  const visible = ex.items.filter((e) => myClassIds.has(e.classId) && (!classFilter || e.classId === classFilter));
  const list = (tab === "upcoming" ? visible.filter((e) => e.date >= dict.today) : visible.filter((e) => e.date < dict.today).reverse()).sort((a, b) =>
    tab === "upcoming" ? a.date.localeCompare(b.date) || (a.period ?? 0) - (b.period ?? 0) : b.date.localeCompare(a.date),
  );
  const upcomingCount = visible.filter((e) => e.date >= dict.today && e.status !== "cancelled").length;

  const href = (o: { tab?: "upcoming" | "past"; cls?: string | null }) => {
    const q = new URLSearchParams();
    const tb = o.tab ?? tab;
    const c = o.cls === undefined ? classFilter : o.cls;
    if (tb !== "upcoming") q.set("tab", tb);
    if (c) q.set("class", c);
    const s = q.toString();
    return `${base}/staff/exams${s ? `?${s}` : ""}`;
  };
  const className = (id: string) => tr(lang, dict.classes[id] ?? { ru: id, uz: id });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="tabs-row" aria-label={t({ ru: "Период", uz: "Davr" })}>
          <Link href={href({ tab: "upcoming" })} aria-current={tab === "upcoming" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Предстоящие", uz: "Kelgusi" })} <span className="ml-1 tabular-nums opacity-70">{upcomingCount}</span>
          </Link>
          <Link href={href({ tab: "past" })} aria-current={tab === "past" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Прошедшие", uz: "O'tgan" })}
          </Link>
        </nav>
        {form === null && (
          <button type="button" className="btn btn-pri" onClick={() => setForm("new")}>
            <I.Plus size={18} />
            {t({ ru: "Добавить контрольную", uz: "Nazorat ishini qo'shish" })}
          </button>
        )}
      </div>

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label={t({ ru: "Класс", uz: "Sinf" })}>
        {[null, ...classes.map((c) => c.id)].map((id) => {
          const on = classFilter === id;
          return (
            <Link
              key={id ?? "all"}
              href={href({ cls: id })}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-10 flex-none items-center rounded-full border px-4 text-[14px] font-bold ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
            >
              {id ? className(id) : t({ ru: "Все классы", uz: "Barcha sinflar" })}
            </Link>
          );
        })}
      </nav>

      {form === "new" && (
        <ExamForm
          dict={dict}
          classes={classes}
          slots={slots}
          all={ex.items}
          initial={null}
          defaultClass={classFilter ?? classes[0]?.id ?? ""}
          onSave={(x) => {
            ex.add(makeExam(x, demoId("ex"), dict.me));
            setForm(null);
          }}
          onCancel={() => setForm(null)}
        />
      )}

      {!ex.ready ? (
        <div className="card card-pad text-muted">{t({ ru: "Загрузка…", uz: "Yuklanmoqda…" })}</div>
      ) : list.length === 0 ? (
        <div className="card card-pad">
          <EmptyNote icon={I.Target} title={tab === "upcoming" ? t({ ru: "Контрольных не запланировано", uz: "Nazorat ishlari rejalashtirilmagan" }) : t({ ru: "Прошедших контрольных нет", uz: "O'tgan nazorat ishlari yo'q" })}>
            {tab === "upcoming" ? t({ ru: "Добавьте контрольную — ученики увидят её в расписании и в разделе «Контрольные».", uz: "Nazorat ishini qo'shing — o'quvchilar uni jadvalda va «Nazorat ishlari» bo'limida ko'radi." }) : null}
          </EmptyNote>
        </div>
      ) : (
        <ul className="grid gap-2">
          {list.map((e) => {
            const mine = e.teacherId === dict.me;
            const cancelled = e.status === "cancelled";
            if (form !== null && form !== "new" && form.id === e.id)
              return (
                <li key={e.id}>
                  <ExamForm
                    dict={dict}
                    classes={classes}
                    slots={slots}
                    all={ex.items}
                    initial={e}
                    defaultClass={e.classId}
                    onSave={(x) => {
                      const m = makeExam(x, e.id, e.teacherId);
                      ex.update(e.id, { ...m, status: e.status });
                      setForm(null);
                    }}
                    onCancel={() => setForm(null)}
                  />
                </li>
              );
            return (
              <li key={e.id} className={`card flex gap-3 p-3.5 sm:gap-4 sm:p-4 ${cancelled ? "opacity-70" : ""}`}>
                <div className={`flex w-14 flex-none flex-col items-center justify-center rounded-btn py-2 ${e.date === dict.today ? "bg-pri text-pri-ink" : "bg-surface-2"}`}>
                  <span className="text-[11px] font-bold uppercase">{WEEKDAYS_SHORT[lang][weekdayOf(e.date)]}</span>
                  <span className="h-display text-[20px] tabular-nums leading-none">{Number(e.date.slice(8))}</span>
                  <span className="text-[11px] font-semibold">{fmtDay(lang, e.date, true).replace(/^\d+\s*/, "")}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                    <span className="font-bold text-ink-2">{t(EXAM_KIND_LABEL[e.kind])}</span>
                    <SubjectName s={dict.subjects[e.subjectId]} lang={lang} />
                    <span>· {className(e.classId)}</span>
                    {cancelled && <Pill tone="bad" icon={I.Close}>{t({ ru: "Отменена", uz: "Bekor qilindi" })}</Pill>}
                    {!mine && <Pill tone="muted">{dict.teachers[e.teacherId] ?? t({ ru: "другой учитель", uz: "boshqa o'qituvchi" })}</Pill>}
                  </div>
                  <div className={`mt-1 text-[15.5px] font-bold [overflow-wrap:anywhere] ${cancelled ? "line-through" : ""}`}>{tr(lang, e.title)}</div>
                  <div className="mt-0.5 text-[13px] text-muted">
                    {e.period ? t({ ru: `${e.period} урок`, uz: `${e.period}-dars` }) : t({ ru: "вне расписания", uz: "jadvaldan tashqari" })}
                    {e.room ? ` · ${tr(lang, roomLabel(e.room))}` : ""}
                  </div>
                  {e.note && <p className="mt-1.5 text-[14px] text-ink-2 [overflow-wrap:anywhere]">{e.note}</p>}
                  {mine && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {e.period && !cancelled && (
                        <Link href={lessonHref(base, { date: e.date, period: e.period, classId: e.classId })} className="btn btn-sec">
                          <I.Notebook size={16} />
                          {t({ ru: "Урок", uz: "Dars" })}
                        </Link>
                      )}
                      {!cancelled && e.date >= dict.today && (
                        <button type="button" className="btn btn-ghost" onClick={() => setForm(e)}>
                          <I.Pencil size={16} />
                          {t({ ru: "Изменить", uz: "O'zgartirish" })}
                        </button>
                      )}
                      {e.date >= dict.today &&
                        (cancelled ? (
                          <button type="button" className="btn btn-ghost" onClick={() => ex.update(e.id, { status: "planned" })}>
                            <I.Repeat size={16} />
                            {t({ ru: "Вернуть", uz: "Qaytarish" })}
                          </button>
                        ) : (
                          <button type="button" className="btn btn-ghost text-bad" onClick={() => ex.update(e.id, { status: "cancelled" })}>
                            <I.Close size={16} />
                            {t({ ru: "Отменить", uz: "Bekor qilish" })}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <DemoNote lang={lang}>{t({ ru: "Демо: контрольные сохраняются в этом браузере; ученики класса видят их у себя.", uz: "Demo: nazorat ishlari shu brauzerda saqlanadi; sinf o'quvchilari ularni o'zida ko'radi." })}</DemoNote>
    </div>
  );
}

function ExamForm({
  dict,
  classes,
  slots,
  all,
  initial,
  defaultClass,
  onSave,
  onCancel,
}: {
  dict: StaffDict;
  classes: Cls[];
  slots: Slot[];
  all: StaffExam[];
  initial: StaffExam | null;
  defaultClass: string;
  onSave: (x: ExamInput) => void;
  onCancel: () => void;
}) {
  const { lang } = useSchool();
  const t = useT();
  const firstSubject = (cid: string) => classes.find((c) => c.id === cid)?.subjectIds[0] ?? "";
  const [x, setX] = useState<ExamInput>(() =>
    initial
      ? { classId: initial.classId, subjectId: initial.subjectId, kind: initial.kind, date: initial.date, period: initial.period, room: initial.room, title: tr(lang, initial.title), note: initial.note }
      : suggest({ classId: defaultClass, subjectId: firstSubject(defaultClass), kind: "control", date: "", period: null, room: "", title: "", note: "" }, slots, dict.today),
  );
  const [tried, setTried] = useState(false);
  const errors = examErrors(x, dict.today);
  const conflicts = x.date ? sameDayConflicts(all, { id: initial?.id, classId: x.classId, date: x.date }) : [];
  const subjects = classes.find((c) => c.id === x.classId)?.subjectIds ?? [];
  const set = (p: Partial<ExamInput>) => setX((cur) => ({ ...cur, ...p }));
  const lessonThatDay = (date: string, classId: string, subjectId: string) => (date ? slots.find((s) => s.classId === classId && s.subjectId === subjectId && s.weekday === weekdayOf(date)) : undefined);

  const label = "grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted";
  const field = "field text-[15px] font-semibold normal-case tracking-normal text-ink";
  return (
    <form
      className="card card-pad grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!errors.length) onSave(x);
      }}
    >
      <h2 className="text-[16px] font-bold">{initial ? t({ ru: "Изменить контрольную", uz: "Nazorat ishini o'zgartirish" }) : t({ ru: "Новая контрольная", uz: "Yangi nazorat ishi" })}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>
          {t({ ru: "Класс", uz: "Sinf" })}
          <select className={field} value={x.classId} onChange={(e) => setX((cur) => suggest({ ...cur, classId: e.target.value, subjectId: firstSubject(e.target.value) }, slots, dict.today, cur.date))}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {tr(lang, dict.classes[c.id] ?? { ru: c.id, uz: c.id })}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "Предмет", uz: "Fan" })}
          <select className={field} value={x.subjectId} onChange={(e) => setX((cur) => suggest({ ...cur, subjectId: e.target.value }, slots, dict.today, cur.date))}>
            {subjects.map((id) => (
              <option key={id} value={id}>
                {dict.subjects[id] ? tr(lang, dict.subjects[id].name) : id}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "Вид", uz: "Turi" })}
          <select className={field} value={x.kind} onChange={(e) => set({ kind: e.target.value as ExamInput["kind"] })}>
            {EXAM_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(EXAM_KIND_LABEL[k])}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "Дата", uz: "Sana" })}
          <input
            type="date"
            className={field}
            min={dict.today}
            value={x.date}
            onChange={(e) => {
              const date = e.target.value;
              const l = lessonThatDay(date, x.classId, x.subjectId);
              set({ date, period: l?.period ?? x.period, room: l?.room ?? x.room });
            }}
          />
        </label>
        <label className={label}>
          {t({ ru: "Урок", uz: "Dars" })}
          <select className={field} value={x.period ?? ""} onChange={(e) => set({ period: e.target.value ? Number(e.target.value) : null })}>
            <option value="">{t({ ru: "вне расписания", uz: "jadvaldan tashqari" })}</option>
            {dict.bells.map((b) => (
              <option key={b.period} value={b.period}>
                {t({ ru: `${b.period} урок`, uz: `${b.period}-dars` })}, {b.start}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "Кабинет", uz: "Xona" })}
          <input className={field} value={x.room} maxLength={40} onChange={(e) => set({ room: e.target.value })} />
        </label>
      </div>
      <label className={label}>
        {t({ ru: "Тема", uz: "Mavzu" })}
        <input className={field} value={x.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} placeholder={t({ ru: "Например: Квадратные уравнения", uz: "Masalan: Kvadrat tenglamalar" })} />
      </label>
      <label className={label}>
        {t({ ru: "Заметка для учеников", uz: "O'quvchilar uchun eslatma" })}
        <textarea className={`${field} min-h-[72px] font-normal`} value={x.note} maxLength={1000} onChange={(e) => set({ note: e.target.value })} placeholder={t({ ru: "Что повторить, что взять с собой", uz: "Nimani takrorlash, nima olib kelish kerak" })} />
      </label>
      {tried && errors.length > 0 && (
        <p role="alert" className="text-[13.5px] font-semibold text-bad">
          {errors.map((e) => t(ERR[e])).join(". ")}
        </p>
      )}
      {conflicts.length > 0 && (
        <p className="flex items-start gap-2 rounded-btn bg-warn-soft px-3 py-2 text-[13.5px] font-semibold text-warn">
          <span className="mt-px flex-none">
            <I.Alert size={16} />
          </span>
          {t({ ru: "В этот день у класса уже есть контрольная", uz: "Bu kunda sinfda allaqachon nazorat ishi bor" })}: {conflicts.map((c) => `${dict.subjects[c.subjectId] ? tr(lang, dict.subjects[c.subjectId].name) : ""}`).join(", ")}.{" "}
          {t({ ru: "Лучше не больше одной в день.", uz: "Kuniga bittadan oshmagani ma'qul." })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-pri">
          <I.Check size={17} />
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </form>
  );
}

/** Подставить ближайший урок предмета в классе (дата, номер урока, кабинет). */
function suggest(x: ExamInput, slots: Slot[], today: string, keepDate?: string): ExamInput {
  const mine = slots.filter((s) => s.classId === x.classId && s.subjectId === x.subjectId);
  if (keepDate) {
    const l = mine.find((s) => s.weekday === weekdayOf(keepDate));
    return { ...x, date: keepDate, period: l?.period ?? x.period, room: l?.room ?? x.room };
  }
  for (let i = 1; i < 21; i++) {
    const d = addDays(today, i);
    const l = mine.find((s) => s.weekday === weekdayOf(d));
    if (l) return { ...x, date: d, period: l.period, room: l.room };
  }
  return x;
}
