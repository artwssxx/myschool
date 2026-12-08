"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Chip, type Tone } from "@/components/student/bits";
import { useHomeworkDone, useMyExcuses, useMySubmissions, useMyWorkOffs } from "@/components/student/demo";
import type { Excuse, Homework, Subject, Submission, WorkOff } from "@/lib/data/helpers";
import { fmtDay, type L } from "@/lib/i18n";
import { homeworkState, type HomeworkState } from "@/lib/parent/summary";

// Живые части кабинета родителя: читают демо-правки ученика и классного руководителя
// (отметки домашки, сданные работы, справки, отработки) поверх данных с сервера.

export const HW_STATE: Record<HomeworkState, { label: L; tone: Tone }> = {
  graded: { label: { ru: "Проверено", uz: "Tekshirildi" }, tone: "good" },
  returned: { label: { ru: "На доработку", uz: "Qayta ishlashga" }, tone: "warn" },
  submitted: { label: { ru: "Сдано на проверку", uz: "Tekshirishga topshirildi" }, tone: "pri" },
  done: { label: { ru: "Отмечено: сделано", uz: "Belgilangan: bajarildi" }, tone: "good" },
  overdue: { label: { ru: "Просрочено", uz: "Muddati o'tgan" }, tone: "bad" },
  todo: { label: { ru: "Не отмечено", uz: "Belgilanmagan" }, tone: "muted" },
};

/** Статус домашнего задания глазами родителя (только просмотр). */
export function HomeworkStatus({ hw, studentId, submissions, today }: { hw: Homework; studentId: string; submissions: Submission[]; today: string }) {
  const t = useT();
  const [done] = useHomeworkDone();
  const { items } = useMySubmissions(studentId, submissions);
  const sub = items.find((s) => s.homeworkId === hw.id);
  const state = homeworkState(hw, today, sub, done[hw.id]);
  const s = HW_STATE[state];
  return (
    <Chip tone={s.tone} className="flex-none">
      {state === "graded" && sub?.grade ? `${t(s.label)}: ${sub.grade}` : t(s.label)}
    </Chip>
  );
}

const EXCUSE_STATUS: Record<Excuse["status"], { label: L; tone: Tone }> = {
  pending: { label: { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" }, tone: "warn" },
  approved: { label: { ru: "Принята", uz: "Qabul qilindi" }, tone: "good" },
  rejected: { label: { ru: "Отклонена", uz: "Rad etildi" }, tone: "bad" },
  cancelled: { label: { ru: "Отменена", uz: "Bekor qilindi" }, tone: "muted" },
};

export const EXCUSE_TYPE: Record<Excuse["type"], L> = {
  illness: { ru: "Болезнь", uz: "Kasallik" },
  family: { ru: "Семейные обстоятельства", uz: "Oilaviy sabablar" },
  olympiad: { ru: "Олимпиада", uz: "Olimpiada" },
  sport: { ru: "Соревнования", uz: "Musobaqa" },
  other: { ru: "Другое", uz: "Boshqa" },
};

/** Справки ребёнка на обзоре: на рассмотрении и недавние. */
export function ExcusesMini({ studentId, seed, today, href }: { studentId: string; seed: Excuse[]; today: string; href: string }) {
  const t = useT();
  const { lang } = useSchool();
  const { items } = useMyExcuses(studentId, seed);
  const list = useMemo(
    () =>
      items
        .filter((e) => e.status !== "cancelled" && (e.status === "pending" || e.to >= today || e.createdAt >= today.slice(0, 8) + "01"))
        .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3),
    [items, today],
  );
  if (!list.length)
    return (
      <p className="text-[14px] text-muted">
        {t({ ru: "Справок нет. Если ребёнок заболел — подайте справку, пропуски станут уважительными.", uz: "Arizalar yo'q. Farzandingiz kasal bo'lsa — ariza bering, qoldirilgan darslar sababli bo'ladi." })}
      </p>
    );
  return (
    <ul className="flex flex-col gap-2">
      {list.map((e) => {
        const st = EXCUSE_STATUS[e.status];
        return (
          <li key={e.id}>
            <Link href={href} className="flex items-start gap-3 rounded-field bg-surface-2 px-3 py-2.5 hover:bg-pri-soft">
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-ink">{t(EXCUSE_TYPE[e.type])}</div>
                <div className="text-[12.5px] text-muted">
                  {e.from === e.to ? fmtDay(lang, e.from) : `${fmtDay(lang, e.from)} – ${fmtDay(lang, e.to)}`}
                  {e.periods?.length ? ` · ${t({ ru: "уроки", uz: "darslar" })} ${e.periods.join(", ")}` : ""}
                </div>
              </div>
              <Chip tone={st.tone} className="flex-none">
                {t(st.label)}
              </Chip>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Открытые отработки ребёнка: учитель закрывает их на том же ключе. */
export function WorkOffsMini({ studentId, seed, subjects, today }: { studentId: string; seed: WorkOff[]; subjects: Subject[]; today: string }) {
  const t = useT();
  const { lang } = useSchool();
  const { items } = useMyWorkOffs(studentId, seed);
  const open = items.filter((w) => w.status === "open").sort((a, b) => a.due.localeCompare(b.due));
  if (!open.length) return <p className="text-[14px] text-muted">{t({ ru: "Долгов нет.", uz: "Qarzlar yo'q." })}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {open.slice(0, 4).map((w) => {
        const s = subjects.find((x) => x.id === w.subjectId);
        const late = w.due < today;
        return (
          <li key={w.id} className="flex items-start gap-3 rounded-field bg-surface-2 px-3 py-2.5">
            <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full" style={{ background: s?.color }} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold text-ink">{s ? t(s.name) : ""}</div>
              <div className="text-[13px] text-ink-2">{t(w.task)}</div>
            </div>
            <Chip tone={late ? "bad" : "warn"} className="flex-none">
              {late ? t({ ru: "Срок прошёл", uz: "Muddat o'tdi" }) : t({ ru: `до ${fmtDay(lang, w.due, true)}`, uz: `${fmtDay(lang, w.due, true)} gacha` })}
            </Chip>
          </li>
        );
      })}
      {open.length > 4 && <li className="px-1 text-[13px] text-muted">{t({ ru: `и ещё ${open.length - 4}`, uz: `va yana ${open.length - 4} ta` })}</li>}
    </ul>
  );
}

