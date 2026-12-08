"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Notification } from "@/lib/data/helpers";

// ЗАГОТОВКА (делает раздел ученика): колокольчик в шапке со счётчиком непрочитанных и всплывающим списком.
// href — страница уведомлений роли (с префиксом школы).
export default function NotificationBell({ items, href }: { items: Notification[]; href: string }) {
  const t = useT();
  useSchool();
  const unread = items.filter((n) => !n.read).length;
  return (
    <Link href={href} className="relative flex h-10 w-10 items-center justify-center rounded-btn border border-line-2" aria-label={t({ ru: "Уведомления", uz: "Bildirishnomalar" })}>
      <I.Bell size={19} />
      {unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-bad px-1 text-center text-[11px] font-extrabold leading-5 text-surface">{unread}</span>}
    </Link>
  );
}
