"use client";

import { useId, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import { LI } from "../icons";
import Markdown from "../Markdown";

// Поля редактора курса: текст на двух языках, кнопки «вверх/вниз/удалить».

export function LangInput({ label, value, onChange, max = 200, required, stack }: { label: string; value: L | undefined; onChange: (v: L) => void; max?: number; required?: boolean; stack?: boolean }) {
  const id = useId();
  const v = value ?? { ru: "", uz: "" };
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-[13px] font-bold text-ink-2">{label}</legend>
      <div className={`grid gap-1.5 ${stack ? "" : "sm:grid-cols-2"}`}>
        {(["ru", "uz"] as const).map((l) => (
          <div key={l} className="relative">
            <label htmlFor={`${id}-${l}`} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-extrabold uppercase text-muted">
              {l}
            </label>
            <input
              id={`${id}-${l}`}
              className="field pl-10 text-[14.5px]"
              value={v[l]}
              onChange={(e) => onChange({ ...v, [l]: e.target.value.slice(0, max) })}
              aria-invalid={(required && !v[l].trim()) || undefined}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

/** Длинный текст (markdown) на двух языках: вкладки RU / UZ / «Как увидит ученик». */
export function LangArea({ label, value, onChange, rows = 10 }: { label: string; value: L; onChange: (v: L) => void; rows?: number }) {
  const t = useT();
  const id = useId();
  const [tab, setTab] = useState<"ru" | "uz" | "view">("ru");
  return (
    <div className="min-w-0">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-bold text-ink-2" id={`${id}-l`}>
          {label}
        </span>
        <div className="flex gap-0.5 rounded-btn border border-line p-0.5" role="tablist" aria-labelledby={`${id}-l`}>
          {(["ru", "uz", "view"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-8 rounded-[calc(var(--r-btn)-2px)] px-2.5 text-[12.5px] font-bold ${tab === k ? "bg-pri text-pri-ink" : "text-ink-2 hover:bg-surface-2"}`}>
              {k === "view" ? t({ ru: "Просмотр", uz: "Ko'rinish" }) : k.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {tab === "view" ? (
        <div className="rounded-field border border-line bg-surface px-4 py-3">
          <Markdown text={value.ru || value.uz} />
        </div>
      ) : (
        <textarea className="field font-mono text-[13.5px] leading-relaxed" rows={rows} value={value[tab]} onChange={(e) => onChange({ ...value, [tab]: e.target.value.slice(0, 20000) })} aria-label={`${label} (${tab.toUpperCase()})`} />
      )}
      {tab !== "view" && <p className="mt-1 text-[12px] text-muted">{t({ ru: "# заголовок, - список, **жирный**, `код`, $формула$, ``` блок кода ```", uz: "# sarlavha, - ro'yxat, **qalin**, `kod`, $formula$, ``` kod bloki ```" })}</p>}
    </div>
  );
}

export function MoveButtons({ index, count, onMove, onDelete, label }: { index: number; count: number; onMove: (d: -1 | 1) => void; onDelete?: () => void; label: string }) {
  const t = useT();
  const cls = "flex h-10 w-10 flex-none items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2 disabled:opacity-30";
  return (
    <span className="flex flex-none items-center">
      <button type="button" className={cls} disabled={index === 0} onClick={() => onMove(-1)} aria-label={t({ ru: `Выше: ${label}`, uz: `Yuqoriga: ${label}` })}>
        <LI.ChevronUp size={17} />
      </button>
      <button type="button" className={cls} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={t({ ru: `Ниже: ${label}`, uz: `Pastga: ${label}` })}>
        <I.ChevronDown size={17} />
      </button>
      {onDelete && (
        <button
          type="button"
          className={`${cls} hover:text-bad`}
          onClick={() => {
            if (window.confirm(t({ ru: `Удалить «${label}»?`, uz: `«${label}» o'chirilsinmi?` }))) onDelete();
          }}
          aria-label={t({ ru: `Удалить: ${label}`, uz: `O'chirish: ${label}` })}
        >
          <I.Trash size={16} />
        </button>
      )}
    </span>
  );
}

export function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
