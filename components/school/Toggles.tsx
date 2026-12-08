"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

/** Переключатель языка ru/uz: cookie + обновление серверных компонентов. */
export function LangSwitch({ lang, className = "" }: { lang: Lang; className?: string }) {
  const router = useRouter();
  const set = (l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    router.refresh();
  };
  return (
    <div className={`inline-flex rounded-btn border border-line-2 p-0.5 text-[12px] font-extrabold ${className}`} role="group" aria-label="Язык / Til">
      {(["ru", "uz"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={lang === l}
          className={`min-h-8 rounded-btn px-2.5 uppercase ${lang === l ? "bg-ink text-surface" : "text-muted hover:text-ink"}`}
        >
          {l === "ru" ? "Рус" : "O'zb"}
        </button>
      ))}
    </div>
  );
}

/** Светлая/тёмная тема школы. */
export function SchemeToggle({ slug, className = "" }: { slug: string; className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);
  const scope = () => document.querySelector<HTMLElement>(`[data-school="${slug}"]`);
  useEffect(() => setDark(scope()?.dataset.scheme === "dark"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => {
    const el = scope();
    if (!el) return;
    const next = el.dataset.scheme === "dark" ? "light" : "dark";
    el.dataset.scheme = next;
    try {
      localStorage.setItem(`ms-scheme:${slug}`, next);
    } catch {}
    setDark(next === "dark");
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2 ${className}`}
      aria-label={dark ? "Светлая тема" : "Тёмная тема"}
    >
      {dark ? <I.Sun size={17} /> : <I.Moon size={17} />}
    </button>
  );
}
