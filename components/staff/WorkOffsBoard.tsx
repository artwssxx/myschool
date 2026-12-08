"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { WorkOff } from "@/lib/data/helpers";
import { tr } from "@/lib/i18n";
import { fmtDayWd } from "@/lib/staff/format";
import { splitWorkOffs } from "@/lib/staff/workoffs";
import { lessonHref, type StaffDict } from "@/lib/staff/view";
import { DemoNote, EmptyNote, Pill, SubjectName } from "./bits";
import { EditWorkOff } from "./LessonRoster";
import { useWorkOffs } from "./store";

// Отработки учителя (общая коллекция DEMO_KEYS.workOffs — ученик видит задание и срок у себя).

export default function WorkOffsBoard({
  dict,
  seed,
  students,
  classes,
  tab,
  classFilter,
}: {
  dict: StaffDict;
  seed: WorkOff[];
  students: Record<string, { name: string; classId: string }>;
  classes: string[];
  tab: "open" | "done";
  classFilter: string | null;
}) {
  const { base, lang } = useSchool();
  const t = useT();
  const wo = useWorkOffs(seed);
  const mine = wo.items.filter((w) => w.teacherId === dict.me && students[w.studentId] && (!classFilter || students[w.studentId].classId === classFilter));
  const { open, overdue, done } = splitWorkOffs(mine, dict.today);
  const list = tab === "open" ? open : done;

  const href = (o: { tab?: "open" | "done"; cls?: string | null }) => {
    const q = new URLSearchParams();
    const tb = o.tab ?? tab;
    const c = o.cls === undefined ? classFilter : o.cls;
    if (tb !== "open") q.set("tab", tb);
    if (c) q.set("class", c);
    const s = q.toString();
    return `${base}/staff/workoffs${s ? `?${s}` : ""}`;
  };
  const className = (id: string) => tr(lang, dict.classes[id] ?? { ru: id, uz: id });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="tabs-row" aria-label={t({ ru: "Отработки", uz: "Qayta topshirish" })}>
          <Link href={href({ tab: "open" })} aria-current={tab === "open" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Открытые", uz: "Ochiq" })} <span className="ml-1 tabular-nums opacity-70">{open.length}</span>
          </Link>
          <Link href={href({ tab: "done" })} aria-current={tab === "done" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Выполненные", uz: "Bajarilgan" })} <span className="ml-1 tabular-nums opacity-70">{done.length}</span>
          </Link>
        </nav>
        <Link href={`${base}/staff/settings#templates`} className="btn btn-ghost">
          <I.Settings size={17} />
          {t({ ru: "Шаблоны заданий", uz: "Topshiriq shablonlari" })}
        </Link>
      </div>

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label={t({ ru: "Класс", uz: "Sinf" })}>
        {[null, ...classes].map((id) => {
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

      {tab === "open" && overdue > 0 && (
        <p className="flex items-center gap-2 rounded-btn bg-bad-soft px-3 py-2 text-[14px] font-semibold text-bad">
          <I.Alert size={17} />
          {t({ ru: `Срок прошёл: ${overdue}. Проверьте, сдали ли ученики, или продлите срок.`, uz: `Muddati o'tgan: ${overdue}. O'quvchilar topshirganini tekshiring yoki muddatni uzaytiring.` })}
        </p>
      )}

      {!wo.ready ? (
        <div className="card card-pad text-muted">{t({ ru: "Загрузка…", uz: "Yuklanmoqda…" })}</div>
      ) : list.length === 0 ? (
        <div className="card card-pad">
          <EmptyNote title={tab === "open" ? t({ ru: "Открытых отработок нет", uz: "Ochiq qayta topshirishlar yo'q" }) : t({ ru: "Выполненных пока нет", uz: "Hali bajarilganlar yo'q" })}>
            {t({ ru: "Отработку назначают на странице урока — для отсутствовавших учеников.", uz: "Qayta topshirish dars sahifasida — kelmagan o'quvchilar uchun beriladi." })}
          </EmptyNote>
        </div>
      ) : (
        <ul className="grid gap-2">
          {list.map((w) => (
            <Row key={w.id} w={w} dict={dict} student={students[w.studentId]} lessonLink={lessonHref(base, { date: w.date, period: w.period, classId: students[w.studentId].classId })} onPatch={(p) => wo.update(w.id, p)} onRemove={() => wo.remove(w.id)} />
          ))}
        </ul>
      )}
      <DemoNote lang={lang}>{t({ ru: "Демо: отработки сохраняются в этом браузере; ученик и родитель видят их в своих кабинетах.", uz: "Demo: qayta topshirishlar shu brauzerda saqlanadi; o'quvchi va ota-ona ularni o'z kabinetlarida ko'radi." })}</DemoNote>
    </div>
  );
}

function Row({ w, dict, student, lessonLink, onPatch, onRemove }: { w: WorkOff; dict: StaffDict; student: { name: string; classId: string }; lessonLink: string; onPatch: (p: Partial<WorkOff>) => void; onRemove: () => void }) {
  const { lang } = useSchool();
  const t = useT();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const late = w.status === "open" && w.due < dict.today;
  return (
    <li className="card p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[15px] font-bold">
            {student.name} <span className="font-semibold text-muted">· {tr(lang, dict.classes[student.classId] ?? { ru: "", uz: "" })}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
            <SubjectName s={dict.subjects[w.subjectId]} lang={lang} />
            <Link href={lessonLink} className="inline-flex min-h-8 items-center font-semibold hover:text-ink hover:underline">
              {w.reason === "absent" ? t({ ru: "пропуск", uz: "qoldirilgan" }) : t({ ru: "низкая оценка", uz: "past baho" })} {fmtDayWd(lang, w.date, true)}, {t({ ru: `${w.period} урок`, uz: `${w.period}-dars` })}
            </Link>
          </div>
        </div>
        {w.status === "open" ? (
          <Pill tone={late ? "bad" : "muted"} icon={I.Calendar}>
            {t({ ru: "до", uz: "muddat" })} {fmtDayWd(lang, w.due, true)}
          </Pill>
        ) : (
          <Pill tone="good" icon={I.CheckCircle}>
            {t({ ru: "выполнено", uz: "bajarildi" })} {w.doneAt ? fmtDayWd(lang, w.doneAt, true) : ""}
          </Pill>
        )}
      </div>
      {edit ? (
        <EditWorkOff
          w={w}
          lang={lang}
          onSave={(p) => {
            onPatch(p);
            setEdit(false);
          }}
          onCancel={() => setEdit(false)}
        />
      ) : (
        <>
          <p className="mt-2 text-[14px] text-ink-2 [overflow-wrap:anywhere]">{tr(lang, w.task)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {w.status === "open" ? (
              <button type="button" className="btn btn-pri" onClick={() => onPatch({ status: "done", doneAt: dict.today })}>
                <I.Check size={17} />
                {t({ ru: "Выполнено", uz: "Bajarildi" })}
              </button>
            ) : (
              <button type="button" className="btn btn-sec" onClick={() => onPatch({ status: "open", doneAt: undefined })}>
                <I.Repeat size={17} />
                {t({ ru: "Вернуть в работу", uz: "Qayta ochish" })}
              </button>
            )}
            {w.status === "open" && (
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(true)}>
                <I.Pencil size={16} />
                {t({ ru: "Изменить", uz: "O'zgartirish" })}
              </button>
            )}
            {confirm ? (
              <span className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn btn-ghost text-bad" onClick={onRemove}>
                  <I.Trash size={16} />
                  {t({ ru: "Да, удалить", uz: "Ha, o'chirish" })}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
                  {t({ ru: "Отмена", uz: "Bekor qilish" })}
                </button>
              </span>
            ) : (
              <button type="button" className="btn btn-ghost text-muted" onClick={() => setConfirm(true)} aria-label={t({ ru: "Удалить отработку", uz: "Qayta topshirishni o'chirish" })}>
                <I.Trash size={16} />
                <span className="max-sm:sr-only">{t({ ru: "Удалить", uz: "O'chirish" })}</span>
              </button>
            )}
          </div>
        </>
      )}
    </li>
  );
}
