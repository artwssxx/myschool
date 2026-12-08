"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolTheme } from "@/lib/schools/types";
import { BrowserFrame, Mark } from "./kit";
import { CabinetMock } from "./mocks";
import type { PreviewSchool } from "./preview-data";

// Живая смена дизайна: выбор демо-школы мгновенно перекрашивает макет кабинета —
// тот же код, другие 10 полей темы.

const STYLE_NOTE: Record<string, L> = {
  classic: { ru: "Классика: синий с золотом, засечки", uz: "Klassika: ko'k va oltin, serifli shrift" },
  modern: { ru: "Модерн: тёмная тема и неоновый лайм", uz: "Zamonaviy: qorong'i mavzu va neon laym" },
  playful: { ru: "Игривый: коралл и мягкие формы", uz: "O'ynoqi: marjon rang va yumshoq shakllar" },
};

export default function ThemeSwitcher({ lang, schools, rootDomain }: { lang: Lang; schools: PreviewSchool[]; rootDomain: string }) {
  const t = (s: L) => tr(lang, s);
  const [slug, setSlug] = useState(schools[0]?.slug);
  const [scheme, setScheme] = useState<"light" | "dark" | null>(null);
  const cur = schools.find((s) => s.slug === slug) ?? schools[0];
  if (!cur) return null;
  const sch = scheme ?? cur.theme.scheme;

  const pick = (s: string) => {
    setSlug(s);
    setScheme(null);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-8 lg:gap-y-4">
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-2.5" role="group" aria-label={t({ ru: "Демо-школы", uz: "Demo maktablar" })}>
          {schools.map((s) => {
            const on = s.slug === cur.slug;
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => pick(s.slug)}
                aria-pressed={on}
                className={`flex min-h-[56px] min-w-0 flex-col items-center gap-1.5 rounded-card border px-2 py-2.5 text-center transition-colors lg:flex-row lg:items-start lg:gap-3 lg:p-3.5 lg:text-left ${
                  on
                    ? "border-ink bg-surface shadow-[0_10px_30px_-18px_color-mix(in_srgb,var(--text)_60%,transparent)]"
                    : "border-line-2 bg-surface/70 hover:border-ink/40 hover:bg-surface"
                }`}
              >
                <Mark theme={s.theme} size={36} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-extrabold lg:text-[15px]">{s.shortName}</span>
                  <span className="mt-0.5 hidden text-[13px] leading-snug text-muted lg:block">{t(STYLE_NOTE[s.theme.style])}</span>
                </span>
                {on && (
                  <span className="ml-auto hidden flex-none text-pri-text lg:block">
                    <I.CheckCircle size={18} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[14px] leading-snug text-ink-2 lg:hidden">{t(STYLE_NOTE[cur.theme.style])}</p>
      </div>

      <div className="min-w-0 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <BrowserFrame
          url={
            <>
              <b className="font-bold text-ink-2">{cur.slug}</b>.{rootDomain}/app
            </>
          }
          right={
            <div className="flex flex-none rounded-btn border border-line-2 p-0.5 text-[11.5px] font-bold" role="group" aria-label={t({ ru: "Тема", uz: "Mavzu" })}>
              {(["light", "dark"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setScheme(v)}
                  aria-pressed={sch === v}
                  aria-label={v === "light" ? t({ ru: "Светлая тема", uz: "Yorug' mavzu" }) : t({ ru: "Тёмная тема", uz: "Qorong'i mavzu" })}
                  className={`flex h-7 items-center gap-1 rounded-btn px-2 ${sch === v ? "bg-ink text-surface" : "text-muted hover:text-ink"}`}
                >
                  {v === "light" ? <I.Sun size={13} /> : <I.Moon size={13} />}
                  <span className="hidden sm:inline">{v === "light" ? t({ ru: "Светлая", uz: "Yorug'" }) : t({ ru: "Тёмная", uz: "Qorong'i" })}</span>
                </button>
              ))}
            </div>
          }
        >
          <div aria-live="polite" className="sr-only">
            {cur.name}
          </div>
          <CabinetMock p={cur} lang={lang} scheme={sch} />
        </BrowserFrame>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 lg:col-start-1 lg:row-start-2 lg:grid-cols-1">
        <Link href={`/s/${cur.slug}/app`} className="btn btn-pri min-w-0">
          {t({ ru: "Открыть кабинет", uz: "Kabinetni ochish" })}
          <I.ArrowRight size={17} />
        </Link>
        <Link href={`/s/${cur.slug}`} className="btn btn-sec min-w-0">
          <I.Globe size={17} />
          {t({ ru: "Сайт школы", uz: "Maktab sayti" })}
        </Link>
      </div>

      <div className="min-w-0 lg:col-start-1 lg:row-start-3 lg:self-end">
        <ConfigCard theme={cur.theme} slug={cur.slug} lang={lang} />
      </div>
    </div>
  );
}

/** Тема школы как есть в коде: 10 полей. */
function ConfigCard({ theme, slug, lang }: { theme: SchoolTheme; slug: string; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const rows: [string, string, string?][] = [
    ["primary", `"${theme.primary}"`, theme.primary],
    ["accent", `"${theme.accent}"`, theme.accent],
    ["neutral", `"${theme.neutral}"`],
    ["scheme", `"${theme.scheme}"`],
    ["headingFont", `"${theme.headingFont}"`],
    ["bodyFont", `"${theme.bodyFont}"`],
    ["radius", `"${theme.radius}"`],
    ["style", `"${theme.style}"`],
    ["pattern", `"${theme.pattern}"`],
  ];
  const key = (k: string) => (
    <>
      {"  "}
      <span className="text-acc">{k}</span>
      <span className="text-bg/50">: </span>
    </>
  );
  return (
    <div className="overflow-hidden rounded-card bg-ink text-bg">
      <div className="flex items-center justify-between gap-3 border-b border-bg/10 px-4 py-2.5 text-[12px] text-bg/60">
        <span className="truncate font-mono">schools/{slug}.ts</span>
        <span className="flex-none">{t({ ru: "10 полей", uz: "10 ta maydon" })}</span>
      </div>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[12px] leading-[1.65]">
        <code>
          <span className="text-bg/60">theme</span>: {"{"}
          {"\n"}
          {rows.map(([k, v, swatch]) => (
            <span key={k}>
              {key(k)}
              {v},{swatch && <span className="ml-2 inline-block h-3 w-3 translate-y-[1px] rounded-[3px] ring-1 ring-bg/30" style={{ background: swatch }} aria-hidden="true" />}
              {"\n"}
            </span>
          ))}
          {key("logo")}
          {`{\n    mark: "${theme.logo.mark}", initials: "${theme.logo.initials}"\n  },\n}`}
        </code>
      </pre>
    </div>
  );
}
