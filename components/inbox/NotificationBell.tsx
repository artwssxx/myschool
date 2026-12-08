"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { todayTashkent, type Notification } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoState } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import { isRead, markRead, sortNotifications, unreadCount, type ReadMap } from "@/lib/student/notifications";
import { KIND_ICON, KIND_TONE, whenLabel } from "./kinds";

const EMPTY: ReadMap = {};

// Колокольчик в шапке кабинета любой роли: счётчик непрочитанных (с демо-отметками прочтения),
// на компьютере — всплывающий список последних 5, на телефоне — ссылка на страницу уведомлений.
// href — страница уведомлений роли (с префиксом школы); ссылки уведомлений — base + n.href.
export default function NotificationBell({ items, href }: { items: Notification[]; href: string }) {
  const t = useT();
  const { lang, base } = useSchool();
  const router = useRouter();
  const [read, setRead] = useDemoState<ReadMap>(DEMO_KEYS.notificationsRead, EMPTY);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = unreadCount(items, read);
  const latest = sortNotifications(items).slice(0, 5);
  const today = todayTashkent();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = unread
    ? t({ ru: `Уведомления: ${unread} непрочитанных`, uz: `Bildirishnomalar: ${unread} ta o'qilmagan` })
    : t({ ru: "Уведомления", uz: "Bildirishnomalar" });
  const badge = unread > 0 && (
    <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-bad px-1 text-center text-[11px] font-extrabold leading-5 text-surface tabular-nums" aria-hidden="true">
      {unread > 99 ? "99+" : unread}
    </span>
  );
  const btnCls = "relative flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2";

  const openItem = (n: Notification) => {
    setRead((r) => markRead(r, [n.id]));
    setOpen(false);
    router.push(n.href ? `${base}${n.href}` : href);
  };

  return (
    <div ref={box} className="relative flex-none">
      {/* Телефон: просто ссылка на страницу уведомлений */}
      <Link href={href} className={`${btnCls} sm:hidden`} aria-label={label}>
        <I.Bell size={19} />
        {badge}
      </Link>
      {/* Компьютер: всплывающий список */}
      <button type="button" className={`${btnCls} hidden sm:flex`} aria-label={label} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((v) => !v)}>
        <I.Bell size={19} />
        {badge}
      </button>
      {open && (
        <div role="dialog" aria-label={t({ ru: "Последние уведомления", uz: "So'nggi bildirishnomalar" })} className="card absolute right-0 top-12 z-40 hidden w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden sm:block">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="text-[15px] font-bold text-ink">{t({ ru: "Уведомления", uz: "Bildirishnomalar" })}</div>
            {unread > 0 && (
              <button type="button" className="inline-flex min-h-9 items-center gap-1.5 rounded-btn px-2 text-[13px] font-bold text-pri-text hover:bg-surface-2" onClick={() => setRead((r) => markRead(r, items.map((n) => n.id)))}>
                <I.Check size={15} />
                {t({ ru: "Прочитать все", uz: "Barchasini o'qish" })}
              </button>
            )}
          </div>
          {latest.length ? (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {latest.map((n) => {
                const Icon = KIND_ICON[n.kind];
                const unreadItem = !isRead(n, read);
                return (
                  <li key={n.id}>
                    <button type="button" onClick={() => openItem(n)} className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-2 ${unreadItem ? "" : "opacity-75"}`}>
                      <span className={`mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-chip ${KIND_TONE[n.kind]}`}>
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`line-clamp-2 text-[14px] leading-snug text-ink ${unreadItem ? "font-bold" : "font-semibold"}`}>{t(n.title)}</span>
                        <span className="mt-0.5 block truncate text-[13px] text-muted">{t(n.body)}</span>
                        <span className="mt-0.5 block text-[12px] text-muted">{whenLabel(lang, today, n.date, n.time, (d) => fmtDay(lang, d, true))}</span>
                      </span>
                      {unreadItem && <span className="mt-2 h-2.5 w-2.5 flex-none rounded-full bg-pri" aria-label={t({ ru: "Не прочитано", uz: "O'qilmagan" })} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-6 text-[14px] text-muted">{t({ ru: "Уведомлений пока нет", uz: "Hozircha bildirishnomalar yo'q" })}</div>
          )}
          <Link href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center gap-1 border-t border-line px-4 text-[14px] font-bold text-pri-text hover:bg-surface-2">
            {t({ ru: "Все уведомления", uz: "Barcha bildirishnomalar" })}
            <I.ChevronRight size={16} />
          </Link>
        </div>
      )}
    </div>
  );
}
