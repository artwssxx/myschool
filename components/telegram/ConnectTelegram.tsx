"use client";

import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Role } from "@/components/app/nav";
import { telegramStartLink } from "@/lib/brand";

// ЗАГОТОВКА (делает раздел «Telegram-бот»): карточка «Подключить Telegram» для настроек и главной.
// Публичный интерфейс менять нельзя: им пользуются кабинеты всех ролей.
export default function ConnectTelegram({ role, compact = false }: { role: Role; compact?: boolean }) {
  const { school } = useSchool();
  const t = useT();
  const href = telegramStartLink(`s_${school.slug}_${role}`);
  return (
    <div className={`card ${compact ? "p-4" : "card-pad"} flex flex-wrap items-center gap-3`}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-pri-soft text-pri-text"><I.Telegram size={20} /></span>
      <div className="min-w-0 flex-1 text-[14px] text-ink-2">{t({ ru: "Уведомления и расписание в Telegram", uz: "Telegramda bildirishnomalar va jadval" })}</div>
      {href && <a className="btn btn-pri" href={href}>{t({ ru: "Подключить", uz: "Ulash" })}</a>}
    </div>
  );
}
