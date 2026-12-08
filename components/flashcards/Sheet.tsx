"use client";

import { useEffect, useId, useRef } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";

/**
 * Диалог: на телефоне — шторка снизу, на компьютере — окно по центру.
 * Закрывается по Esc, по фону и крестиком; фокус уходит внутрь и возвращается обратно.
 * Используется в карточках, конспектах и кружках.
 */
export default function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const t = useT();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = box.current?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])");
    (first ?? box.current)?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={id}>
      <button type="button" className="absolute inset-0 bg-black/45" aria-label={t({ ru: "Закрыть", uz: "Yopish" })} onClick={onClose} tabIndex={-1} />
      <div
        ref={box}
        tabIndex={-1}
        className={`card relative flex max-h-[92dvh] w-full flex-col overflow-hidden !rounded-b-none sm:!rounded-card ${wide ? "sm:max-w-[720px]" : "sm:max-w-[520px]"}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 id={id} className="min-w-0 truncate text-[17px] font-bold text-ink">
            {title}
          </h2>
          <button type="button" data-close className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2 hover:text-ink" onClick={onClose} aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
            <I.Close size={19} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}
