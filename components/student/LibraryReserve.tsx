"use client";

import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { libKey, parseReservations, reserveUntil } from "@/lib/library";

// Бронь книги (демо): хранится в localStorage браузера, библиотека её пока не получает.

function load(slug: string, today: string): Record<string, string> {
  try {
    return parseReservations(localStorage.getItem(libKey(slug)), today);
  } catch {
    return {};
  }
}

function save(slug: string, v: Record<string, string>) {
  try {
    localStorage.setItem(libKey(slug), JSON.stringify(v));
  } catch {}
}

export function LibraryReserve({ bookId, available, today, title }: { bookId: string; available: number; today: string; title: string }) {
  const { school, lang } = useSchool();
  const t = useT();
  const [until, setUntil] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUntil(load(school.slug, today)[bookId] ?? null);
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === libKey(school.slug)) setUntil(load(school.slug, today)[bookId] ?? null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [school.slug, today, bookId]);

  const reserve = () => {
    const all = load(school.slug, today);
    const u = reserveUntil(today);
    all[bookId] = u;
    save(school.slug, all);
    setUntil(u);
  };
  const cancel = () => {
    const all = load(school.slug, today);
    delete all[bookId];
    save(school.slug, all);
    setUntil(null);
  };

  if (until)
    return (
      <div className="flex flex-col gap-1.5" aria-live="polite">
        <div className="flex gap-1.5 rounded-btn bg-good-soft px-2.5 py-2 text-[12.5px] font-semibold leading-snug text-good">
          <span className="mt-px flex-none">
            <I.CheckCircle size={15} />
          </span>
          <span>
            {t({
              ru: `Забронировано — заберите в библиотеке до ${fmtDay(lang, until)}`,
              uz: `Band qilindi — ${fmtDay(lang, until)}gacha kutubxonadan olib keting`,
            })}
          </span>
        </div>
        <button
          type="button"
          onClick={cancel}
          className="btn btn-ghost !min-h-10 !px-2 text-[13px]"
          aria-label={t({ ru: `Отменить бронь: ${title}`, uz: `Bronni bekor qilish: ${title}` })}
        >
          {t({ ru: "Отменить бронь", uz: "Bronni bekor qilish" })}
        </button>
      </div>
    );

  const disabled = !ready || available <= 0;
  return (
    <button
      type="button"
      onClick={reserve}
      disabled={disabled}
      className={`btn btn-sec w-full !min-h-10 text-[14px] ${disabled ? "opacity-50" : ""}`}
      aria-label={t({ ru: `Забронировать: ${title}`, uz: `Band qilish: ${title}` })}
    >
      <I.Book size={16} />
      {t({ ru: "Забронировать", uz: "Band qilish" })}
    </button>
  );
}
