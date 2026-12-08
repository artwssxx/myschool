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

type Icon = (p: { size?: number }) => React.ReactNode;
type NavItem = { key: string; href: string; label: L; icon: Icon; external?: boolean };
type NavGroup = { title?: L; items: NavItem[] };

const STUDENT_NAV: { title?: L; items: { key: ModuleKey; path: string; label: L; icon: Icon }[] }[] = [
  { items: [{ key: "today", path: "", label: { ru: "Главная", uz: "Bosh sahifa" }, icon: I.Home }] },
  {
    title: { ru: "Учёба", uz: "O'qish" },
    items: [
      { key: "timetable", path: "/timetable", label: { ru: "Расписание", uz: "Dars jadvali" }, icon: I.Calendar },
      { key: "marks", path: "/marks", label: { ru: "Оценки", uz: "Baholar" }, icon: I.Chart },
      { key: "homework", path: "/homework", label: { ru: "Домашние задания", uz: "Uy vazifalari" }, icon: I.Pencil },
      { key: "attendance", path: "/attendance", label: { ru: "Посещаемость", uz: "Davomat" }, icon: I.CheckCircle },
    ],
  },
  {
    title: { ru: "Инструменты", uz: "Vositalar" },
    items: [
      { key: "assistant", path: "/assistant", label: { ru: "ИИ-помощник", uz: "AI yordamchi" }, icon: I.Sparkles },
      { key: "library", path: "/library", label: { ru: "Библиотека", uz: "Kutubxona" }, icon: I.Library },
    ],
  },
  {
    title: { ru: "Школа", uz: "Maktab" },
    items: [
      { key: "news", path: "/news", label: { ru: "Новости", uz: "Yangiliklar" }, icon: I.News },
      { key: "admission", path: "/admission", label: { ru: "Поступление в вуз", uz: "Oliygohga kirish" }, icon: I.Cap },
    ],
  },
];

const TEACHER_NAV: NavGroup[] = [
  {
    items: [
      { key: "journal", href: "/staff", label: { ru: "Журнал", uz: "Jurnal" }, icon: I.Table },
      { key: "staff-attendance", href: "/staff/attendance", label: { ru: "Посещаемость", uz: "Davomat" }, icon: I.CheckCircle },
    ],
  },
];

/** Пункты для нижней панели телефона. */
const TAB_KEYS = ["today", "timetable", "marks", "homework"];

export default function Shell({ role, person, children }: { role: "student" | "teacher"; person: { name: string; sub: L }; children: React.ReactNode }) {
  const { school, lang, base } = useSchool();
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const groups: NavGroup[] =
    role === "student"
      ? STUDENT_NAV.map((g) => ({
          title: g.title,
          items: g.items.filter((i) => school.modules.includes(i.key)).map((i) => ({ key: i.key, href: `${base}/app${i.path}`, label: i.label, icon: i.icon })),
        })).filter((g) => g.items.length)
      : TEACHER_NAV.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, href: `${base}${i.href}` })) }));

  const all = groups.flatMap((g) => g.items);
  const home = role === "student" ? `${base}/app` : `${base}/staff`;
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
          {role === "student" ? t({ ru: "Кабинет ученика", uz: "O'quvchi kabineti" }) : t({ ru: "Кабинет учителя", uz: "O'qituvchi kabineti" })}
        </div>
      </div>
    </Link>
  );

  const personCard = (
    <div className="flex items-center gap-3 rounded-btn px-2 py-2" style={{ color: "var(--side-text)" }}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri text-[14px] font-extrabold text-pri-ink">
        {person.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
      </span>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-bold">{person.name}</div>
        <div className="truncate text-[12px]" style={{ color: "var(--side-muted)" }}>{t(person.sub)}</div>
      </div>
    </div>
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
            {personCard}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 lg:hidden" onClick={() => setOpen(true)} aria-label={t({ ru: "Открыть меню", uz: "Menyuni ochish" })}>
              <I.Menu size={19} />
            </button>
            <Link href={`${base}/`} className="flex items-center gap-2 lg:hidden">
              <Logo school={school} size={28} />
            </Link>
            <div className="truncate text-[15px] font-bold text-ink-2">{current ? t(current.label) : school.appName}</div>
          </div>
          <div className="flex flex-none items-center gap-2">
            <LangSwitch lang={lang} />
            <SchemeToggle slug={school.slug} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-6 sm:px-8 lg:pb-12">{children}</main>
      </div>

      {/* Нижняя панель на телефоне */}
      {role === "student" && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label={t({ ru: "Основные разделы", uz: "Asosiy bo'limlar" })}>
          {all
            .filter((i) => TAB_KEYS.includes(i.key))
            .map((i) => {
              const on = isOn(i.href);
              return (
                <Link key={i.key} href={i.href} aria-current={on ? "page" : undefined} className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${on ? "text-pri-text" : "text-muted"}`}>
                  <i.icon size={20} />
                  <span className="max-w-full truncate px-1">{t(i.label).split(" ")[0]}</span>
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
