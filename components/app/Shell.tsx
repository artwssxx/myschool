"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import Logo from "@/components/school/Logo";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { LangSwitch, SchemeToggle } from "@/components/school/Toggles";
import type { L } from "@/lib/i18n";
import type { ModuleKey } from "@/lib/schools/types";
import { DEMO_KEYS, useDemoState } from "@/lib/demo-store";
import { NAV, ROLE_LABEL, ROLE_ROOT, type Role } from "./nav";

export type { Role } from "./nav";

/**
 * Оболочка кабинета любой роли: боковое меню (на телефоне — шторка), шапка, нижняя панель.
 * Меню — из components/app/nav.ts. headerExtra — место в шапке (например, колокольчик уведомлений).
 */
export default function Shell({ role, person, headerExtra, children }: { role: Role; person: { name: string; sub: L }; headerExtra?: React.ReactNode; children: React.ReactNode }) {
  const { school, lang, base } = useSchool();
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const root = `${base}${ROLE_ROOT[role]}`;
  const groups = NAV[role].groups
    .map((g) => ({
      title: g.title,
      items: g.items
        .filter((i) => !i.module || school.modules.includes(i.module as ModuleKey))
        .map((i) => ({ ...i, href: i.fromSchool ? `${base}${i.path}` : `${root}${i.path}` })),
    }))
    .filter((g) => g.items.length);
  const all = groups.flatMap((g) => g.items);
  // Нижняя панель: 4 раздела, которые пользователь выбрал в настройках (settings.<роль>.tabs), иначе — по умолчанию.
  const [userSettings] = useDemoState<{ tabs?: string[] }>(`${DEMO_KEYS.settings}.${role}`, {});
  const chosen = (userSettings.tabs ?? []).filter((k) => all.some((i) => i.key === k)).slice(0, 4);
  const tabKeys = chosen.length ? chosen : NAV[role].tabs;
  const home = root;
  const isOn = (href: string) => (href === home ? path === href || path === `${href}/` : path === href || path.startsWith(`${href}/`));
  const current = all.find((i) => isOn(i.href));

  const nav = (
    <nav className="flex flex-col gap-0.5" aria-label={t({ ru: "Разделы", uz: "Bo'limlar" })}>
      {groups.map((g, gi) => (
        <div key={gi} className={gi ? "mt-3" : ""}>
          {g.title && <div className="px-3 pb-1 text-[11.5px] font-bold uppercase tracking-wider text-side-muted">{t(g.title)}</div>}
          {g.items.map((i) => {
            const on = isOn(i.href);
            return (
              <Link
                key={i.key}
                href={i.href}
                aria-current={on ? "page" : undefined}
                className="flex min-h-[42px] items-center gap-3 rounded-btn px-3 text-[15px] font-semibold transition-colors"
                style={on ? { background: "var(--side-active-bg)", color: "var(--side-active-text)" } : { color: "var(--side-text)" }}
              >
                <i.icon size={19} />
                <span className="truncate">{t(i.label)}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href={`${base}/`} className="flex min-w-0 items-center gap-2.5 px-2" style={{ color: "var(--side-text)" }}>
      <Logo school={school} size={34} />
      <div className="min-w-0">
        <div className="truncate text-[16px] font-extrabold leading-tight">{school.appName}</div>
        <div className="truncate text-[12px]" style={{ color: "var(--side-muted)" }}>
          {t(ROLE_LABEL[role])}
        </div>
      </div>
    </Link>
  );

  const personCard = (
    <Link href={`${base}/login`} title={t({ ru: "Сменить роль", uz: "Rolni almashtirish" })} className="flex items-center gap-3 rounded-btn px-2 py-2 transition-colors hover:bg-[color-mix(in_srgb,var(--side-text)_8%,transparent)]" style={{ color: "var(--side-text)" }}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri text-[14px] font-extrabold text-pri-ink">
        {person.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
      </span>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-bold">{person.name}</div>
        <div className="truncate text-[12px]" style={{ color: "var(--side-muted)" }}>{t(person.sub)}</div>
      </div>
      <span className="ml-auto flex-none" style={{ color: "var(--side-muted)" }}><I.Swap size={17} /></span>
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      {/* Боковое меню на компьютере */}
      <aside
        className="sticky top-0 hidden h-dvh w-[264px] flex-none flex-col gap-5 overflow-y-auto px-3 py-5 lg:flex"
        style={{ background: "var(--side-bg)", borderRight: "var(--side-border)" }}
      >
        {brand}
        <div className="flex-1">{nav}</div>
        {school.demo && (
          <div className="rounded-btn px-3 py-2 text-[12px] leading-snug" style={{ background: "color-mix(in srgb, var(--side-text) 8%, transparent)", color: "var(--side-muted)" }}>
            {t({ ru: "Демо: школа и данные вымышленные", uz: "Demo: maktab va ma'lumotlar o'ylab topilgan" })}
          </div>
        )}
        {personCard}
      </aside>

      {/* Меню на телефоне */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-black/40" aria-label={t({ ru: "Закрыть меню", uz: "Menyuni yopish" })} onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[290px] max-w-[85vw] flex-col gap-5 overflow-y-auto px-3 py-5" style={{ background: "var(--side-bg)" }}>
            <div className="flex items-start justify-between gap-2">
              {brand}
              <button className="flex h-10 w-10 flex-none items-center justify-center rounded-btn" style={{ color: "var(--side-text)" }} onClick={() => setOpen(false)} aria-label={t({ ru: "Закрыть меню", uz: "Menyuni yopish" })}>
                <I.Close size={20} />
              </button>
            </div>
            <div className="flex-1">{nav}</div>
            <div className="flex items-center gap-2 px-2 sm:hidden">
              <LangSwitch lang={lang} />
              <SchemeToggle slug={school.slug} />
            </div>
            {personCard}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur-sm sm:px-8" style={{ paddingTop: "var(--tg-safe-top, 0px)" }}>
          <div className="flex min-w-0 items-center gap-3">
            <button className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 lg:hidden" onClick={() => setOpen(true)} aria-label={t({ ru: "Открыть меню", uz: "Menyuni ochish" })}>
              <I.Menu size={19} />
            </button>
            <Link href={`${base}/`} className="hidden items-center gap-2 sm:flex lg:hidden">
              <Logo school={school} size={28} />
            </Link>
            <div className="truncate text-[15px] font-bold text-ink-2">{current ? t(current.label) : school.appName}</div>
          </div>
          <div className="flex flex-none items-center gap-2">
            {headerExtra}
            <span className="hidden sm:contents">
              <LangSwitch lang={lang} />
              <SchemeToggle slug={school.slug} />
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-6 sm:px-8 lg:pb-12">{children}</main>
      </div>

      {/* Нижняя панель на телефоне */}
      {(
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface px-1 pb-[max(env(safe-area-inset-bottom),var(--tg-safe-bottom,0px))] lg:hidden" aria-label={t({ ru: "Основные разделы", uz: "Asosiy bo'limlar" })}>
          {all
            .filter((i) => tabKeys.includes(i.key))
            .sort((a, b) => tabKeys.indexOf(a.key) - tabKeys.indexOf(b.key))
            .map((i) => {
              const on = isOn(i.href);
              return (
                <Link key={i.key} href={i.href} aria-current={on ? "page" : undefined} className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${on ? "text-pri-text" : "text-muted"}`}>
                  <i.icon size={20} />
                  <span className="max-w-full truncate px-1">{t(i.tab ?? i.label).split(" ")[0]}</span>
                </Link>
              );
            })}
          <button className="flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-muted" onClick={() => setOpen(true)}>
            <I.Menu size={20} />
            {t({ ru: "Ещё", uz: "Yana" })}
          </button>
        </nav>
      )}
    </div>
  );
}
