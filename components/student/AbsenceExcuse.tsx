"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { Excuse } from "@/lib/data/helpers";
import { excuseFor } from "@/lib/student/excuses";
import { useMyExcuses } from "./demo";

/**
 * Статус справки на пропуск в посещаемости: «справка принята / на рассмотрении / отклонена»
 * или ссылка «Подать справку» с заполненными датой и уроками.
 */
export default function AbsenceExcuse({ studentId, seed, date, periods, href }: { studentId: string; seed: Excuse[]; date: string; periods: number[]; href: string }) {
  const t = useT();
  const { items } = useMyExcuses(studentId, seed);
  const e = excuseFor(items, date, periods);
  const newHref = `${href}?new=${date}${periods.length ? `&periods=${periods.join(",")}` : ""}`;
  if (e?.status === "approved")
    return (
      <span className="chip bg-good-soft text-good">
        <I.Check size={13} />
        {t({ ru: "Справка принята", uz: "Ariza qabul qilindi" })}
      </span>
    );
  if (e?.status === "pending")
    return (
      <Link href={href} className="chip bg-warn-soft text-warn hover:underline">
        <I.Clock size={13} />
        {t({ ru: "Справка на рассмотрении", uz: "Ariza ko'rib chiqilmoqda" })}
      </Link>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {e?.status === "rejected" && <span className="chip bg-bad-soft text-bad">{t({ ru: "Справка отклонена", uz: "Ariza rad etildi" })}</span>}
      <Link href={newHref} className="inline-flex min-h-9 items-center gap-1 text-[13px] font-bold text-pri-text hover:underline">
        <I.FileText size={14} />
        {t({ ru: "Подать справку", uz: "Ariza berish" })}
      </Link>
    </span>
  );
}
