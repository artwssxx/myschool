"use client";

import { useEffect, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, plural, type L } from "@/lib/i18n";
import { daysUntil, loanState } from "@/lib/library/logic";
import type { Edition, Loan } from "@/lib/library/types";
import { useLib } from "./LibraryProvider";

// Мелкие общие части библиотеки (клиент).

/** «осталось 3 дня» / «просрочено на 2 дня». */
export function dueWords(days: number): L {
  if (days < 0) return { ru: `просрочено на ${-days} ${plural(-days, "день", "дня", "дней")}`, uz: `${-days} kun kechikdi` };
  if (days === 0) return { ru: "сегодня последний день", uz: "bugun oxirgi kun" };
  if (days === 1) return { ru: "остался 1 день", uz: "1 kun qoldi" };
  return { ru: `осталось ${days} ${plural(days, "день", "дня", "дней")}`, uz: `${days} kun qoldi` };
}

export function DueChip({ loan }: { loan: Loan }) {
  const t = useT();
  const { today } = useLib();
  const st = loanState(loan, today);
  const days = daysUntil(today, loan.due);
  const tone = st === "overdue" ? "bg-bad-soft text-bad" : st === "dueSoon" ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2";
  return (
    <span className={`chip ${tone}`}>
      {(st === "overdue" || st === "dueSoon") && <I.Clock size={13} />}
      {t(dueWords(days))}
    </span>
  );
}

/** Наличие: «В библиотеке 2 из 5 · полка B-12». */
export function AvailLine({ e, compact = false }: { e: Edition; compact?: boolean }) {
  const t = useT();
  const { avail } = useLib();
  const a = avail(e.id);
  if (!a.total && !e.inv && (e.textId || e.fileName || e.type === "electronic"))
    return (
      <span className="chip bg-pri-soft text-pri-text">
        <I.BookOpen size={13} />
        {compact ? t({ ru: "Онлайн", uz: "Onlayn" }) : t({ ru: "Электронная версия", uz: "Elektron variant" })}
      </span>
    );
  if (!a.total) return <span className="chip bg-surface-2 text-muted">{t({ ru: "Нет экземпляров", uz: "Nusxa yo'q" })}</span>;
  if (e.readingRoom)
    return (
      <span className="chip bg-surface-2 text-ink-2">
        {compact ? t({ ru: "Читальный зал", uz: "O'quv zali" }) : t({ ru: `Читальный зал · ${a.available} из ${a.total}`, uz: `O'quv zali · ${a.total} tadan ${a.available}` })}
      </span>
    );
  if (compact && a.available <= 0)
    return (
      <span className="chip bg-warn-soft text-warn">{a.waiting ? t({ ru: `Очередь: ${a.waiting}`, uz: `Navbat: ${a.waiting}` }) : t({ ru: "Нет на полке", uz: "Javonda yo'q" })}</span>
    );
  if (a.available > 0)
    return (
      <span className="chip bg-good-soft text-good">
        {compact
          ? t({ ru: `Есть ${a.available} из ${a.total}`, uz: `${a.total} tadan ${a.available} ta bor` })
          : t({ ru: `В библиотеке ${a.available} из ${a.total}`, uz: `Kutubxonada ${a.total} tadan ${a.available} ta` })}
      </span>
    );
  return (
    <span className="chip bg-warn-soft text-warn">
      {a.waiting
        ? t({ ru: `Все на руках · очередь ${a.waiting}`, uz: `Hammasi qo'lda · navbat ${a.waiting}` })
        : t({ ru: "Все экземпляры на руках", uz: "Barcha nusxalar qo'lda" })}
    </span>
  );
}

export function Bar({ value, tone = "pri", label }: { value: number; tone?: "pri" | "good" | "warn"; label?: string }) {
  const bg = tone === "good" ? "bg-good" : tone === "warn" ? "bg-warn" : "bg-pri";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full ${bg}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Модальное окно: на телефоне — шторка снизу, на компьютере — по центру. */
export function Sheet({ open, onClose, title, children, footer, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const first = ref.current?.querySelector<HTMLElement>("input, textarea, select, button[data-autofocus]");
    (first ?? ref.current)?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-black/45" aria-label={t({ ru: "Закрыть", uz: "Yopish" })} onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className={`relative flex max-h-[88dvh] w-full flex-col rounded-t-card bg-surface shadow-xl outline-none sm:rounded-card ${wide ? "sm:max-w-[760px]" : "sm:max-w-[520px]"}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-[17px] font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2" aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
            <I.Close size={19} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

/** Короткое сообщение после действия (исчезает само). */
export function useFlash(): [React.ReactNode, (msg: string, tone?: "good" | "bad" | "warn") => void] {
  const [msg, setMsg] = useState<{ text: string; tone: "good" | "bad" | "warn"; key: number } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 4200);
    return () => clearTimeout(id);
  }, [msg]);
  const node = (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex justify-center px-4 lg:bottom-6">
      {msg && (
        <div
          key={msg.key}
          className={`pointer-events-auto flex max-w-[520px] items-start gap-2 rounded-btn px-4 py-3 text-[14px] font-semibold shadow-lg ${msg.tone === "bad" ? "bg-bad-soft text-bad" : msg.tone === "warn" ? "bg-warn-soft text-warn" : "bg-good-soft text-good"}`}
        >
          <span className="mt-px flex-none">{msg.tone === "good" ? <I.CheckCircle size={17} /> : <I.Alert size={17} />}</span>
          {msg.text}
        </div>
      )}
    </div>
  );
  return [node, (text, tone = "good") => setMsg({ text, tone, key: Date.now() })];
}

/** Дата коротко: «8 дек». */
export function useDay() {
  const { lang } = useSchool();
  return (iso: string, short = false) => fmtDay(lang, iso, short);
}

/** Заменить параметры адреса без перезагрузки (фильтры, вкладки). */
export function replaceQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const u = new URL(window.location.href);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === false) u.searchParams.delete(k);
    else u.searchParams.set(k, String(v));
  }
  window.history.replaceState(window.history.state, "", `${u.pathname}${u.search}${u.hash}`);
}

/** Скачать текст файлом. */
export function downloadText(name: string, text: string, type = "text/plain") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Подпись чипа предмета. */
export function SubjectChip({ id }: { id: string }) {
  const { subject } = useLib();
  const t = useT();
  const s = subject(id);
  if (!s) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-2">
      <span className="h-2 w-2 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
      <span className="truncate">{t(s.name)}</span>
    </span>
  );
}

/** Сегментный переключатель. */
export function Segmented<T extends string>({ value, options, onChange, label, iconOnly = false }: { value: T; options: { value: T; label: string; icon?: React.ReactNode }[]; onChange: (v: T) => void; label: string; iconOnly?: boolean }) {
  return (
    <div className="inline-flex rounded-btn border border-line-2 bg-surface p-0.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex min-h-9 items-center gap-1.5 rounded-[calc(var(--r-btn)-2px)] px-3 text-[13.5px] font-bold ${value === o.value ? "bg-ink text-surface" : "text-muted hover:text-ink"}`}
        >
          {o.icon}
          <span className={iconOnly ? "sr-only" : ""}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
