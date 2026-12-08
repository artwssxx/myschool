"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { toCsv } from "@/lib/admin/csv";
import type { AuditEntry } from "@/lib/admin/seed";
import { demoId, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ADMIN_KEYS } from "./keys";

// Клиентские помощники администрации: диалог, подтверждение, выгрузка CSV, состояние фильтров
// в адресе, запись в журнал действий.

/** Окно поверх страницы: на телефоне — снизу во всю ширину, на компьютере — по центру. */
export function Dialog({ open, onClose, title, children, footer, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const t = useT();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={id}>
      <button className="absolute inset-0 bg-black/45" aria-label={t({ ru: "Закрыть", uz: "Yopish" })} onClick={onClose} data-close />
      <div ref={box} className={`card relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-b-none sm:rounded-b-[var(--r-card)] ${wide ? "sm:max-w-[760px]" : "sm:max-w-[520px]"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 id={id} className="h-display min-w-0 text-[19px]">
            {title}
          </h2>
          <button className="btn btn-ghost h-10 w-10 flex-none px-0" onClick={onClose} aria-label={t({ ru: "Закрыть", uz: "Yopish" })} data-close>
            <I.Close size={19} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

/** Кнопка с подтверждением действия. */
export function ConfirmButton({
  children,
  title,
  text,
  confirm,
  onConfirm,
  className = "btn btn-sec",
  danger = false,
  disabled = false,
  ariaLabel,
}: {
  children: React.ReactNode;
  title: string;
  text?: React.ReactNode;
  confirm: string;
  onConfirm: () => void;
  className?: string;
  danger?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} disabled={disabled} aria-label={ariaLabel}>
        {children}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              className={danger ? "btn bg-bad text-surface" : "btn btn-pri"}
              onClick={() => {
                onConfirm();
                setOpen(false);
              }}
            >
              {confirm}
            </button>
          </>
        }
      >
        <div className="text-[15px] leading-relaxed text-ink-2">{text}</div>
      </Dialog>
    </>
  );
}

/** Скачать строки как CSV (с BOM, чтобы Excel понял кириллицу). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  downloadText(filename, toCsv(rows));
}

/** Скачать готовый текст CSV. */
export function downloadText(filename: string, text: string) {
  const blob = new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CsvButton({ filename, rows, label, className = "btn btn-sec" }: { filename: string; rows: (string | number | null | undefined)[][] | (() => (string | number | null | undefined)[][]); label?: string; className?: string }) {
  const t = useT();
  return (
    <button type="button" className={className} onClick={() => downloadCsv(filename, typeof rows === "function" ? rows() : rows)}>
      <I.Download size={17} />
      {label ?? t({ ru: "CSV", uz: "CSV" })}
    </button>
  );
}

/** Состояние фильтров в адресе без перезагрузки страницы (history.replaceState). */
export function useUrlState<T extends Record<string, string>>(initial: T): [T, (patch: Partial<T>) => void] {
  const [state, setState] = useState<T>(initial);
  const set = useCallback((patch: Partial<T>) => {
    setState((prev) => {
      const next = { ...prev, ...patch } as T;
      const url = new URL(window.location.href);
      for (const [k, v] of Object.entries(next)) {
        if (v) url.searchParams.set(k, v);
        else url.searchParams.delete(k);
      }
      window.history.replaceState(null, "", url.pathname + url.search);
      return next;
    });
  }, []);
  return [state, set];
}

/** Форма фильтров: при изменении поля — переход по адресу с новыми параметрами (данные считает сервер). */
export function FilterForm({ children, className = "", keep = [] }: { children: React.ReactNode; className?: string; keep?: [string, string][] }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const go = () => {
    const f = ref.current;
    if (!f) return;
    const q = new URLSearchParams();
    for (const [k, v] of keep) q.set(k, v);
    new FormData(f).forEach((v, k) => {
      if (typeof v === "string" && v) q.set(k, v);
    });
    const s = q.toString();
    router.push(`${window.location.pathname}${s ? `?${s}` : ""}`, { scroll: false });
  };
  return (
    <form
      ref={ref}
      className={className}
      onChange={go}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      {children}
    </form>
  );
}

/** Запись собственных действий администрации в журнал (демо). */
export function useAudit() {
  const { school } = useSchool();
  const [log, setLog] = useDemoState<AuditEntry[]>(ADMIN_KEYS.audit, []);
  const write = useCallback(
    (area: AuditEntry["area"], text: L, actor = "") => {
      const now = new Date(Date.now() + 5 * 3600 * 1000).toISOString();
      setLog((prev) => [{ id: demoId("au"), at: `${now.slice(0, 10)}T${now.slice(11, 16)}`, actor: actor || school.shortName, role: "deputy" as const, area, text }, ...prev].slice(0, 300));
    },
    [setLog, school.shortName],
  );
  return { log, write };
}

/** Короткое сообщение «Сохранено» на пару секунд. */
export function useFlash(): [string | null, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  return [msg, show];
}

export function Flash({ msg }: { msg: string | null }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
      {msg && (
        <div className="card pointer-events-auto flex items-center gap-2 px-4 py-3 text-[14px] font-semibold text-ink shadow-lg">
          <span className="text-good">
            <I.CheckCircle size={18} />
          </span>
          {msg}
        </div>
      )}
    </div>
  );
}

/** Кнопка «Скопировать». */
export function CopyButton({ text, label, className = "btn btn-sec" }: { text: string; label?: string; className?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
    >
      {done ? <I.Check size={17} /> : <I.Copy size={17} />}
      {done ? t({ ru: "Скопировано", uz: "Nusxa olindi" }) : (label ?? t({ ru: "Скопировать", uz: "Nusxa olish" }))}
    </button>
  );
}

/** Поле формы с подписью. */
export function Field({ label, children, hint, className = "" }: { label: string; children: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <label className={`grid content-start gap-1.5 ${className}`}>
      <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{label}</span>
      {children}
      {hint && <span className="text-[12.5px] leading-snug text-muted">{hint}</span>}
    </label>
  );
}

/** Выпадающий список с иконкой. */
export function Select({ value, onChange, children, ariaLabel, className = "", name }: { value: string; onChange?: (v: string) => void; children: React.ReactNode; ariaLabel?: string; className?: string; name?: string }) {
  // Без onChange — неуправляемый список (в FilterForm значение берётся из формы).
  const v = onChange ? { value, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onChange(e.target.value) } : { defaultValue: value };
  return (
    <span className={`relative block ${className}`}>
      <select name={name} className="field appearance-none pr-10 text-[15px]" {...v} aria-label={ariaLabel}>
        {children}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
        <I.ChevronDown size={18} />
      </span>
    </span>
  );
}
