"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolTheme } from "@/lib/schools/types";
import { FONT_FAMILIES, FONT_VARS } from "@/lib/theme/fonts";
import { Mark, ScreenFrame } from "./kit";
import { CabinetMock } from "./mocks";
import type { PreviewSchool } from "./preview-data";

// Пробный оттиск: выбор демо-школы перекрашивает настоящий макет кабинета —
// тот же код, другие 10 полей темы. Рядом — паспорт образца: шрифты, цвета, конфиг.

const STYLE_NOTE: Record<SchoolTheme["style"], L> = {
  classic: { ru: "меню в цвете школы, рамки, засечки", uz: "menyu maktab rangida, ramkalar, serifli shrift" },
  modern: { ru: "монохром, контраст, тёмная тема", uz: "monoxrom, kontrast, qorong'i mavzu" },
  playful: { ru: "без рамок, мягкие тени и формы", uz: "ramkasiz, yumshoq soyalar va shakllar" },
};
const RADIUS_NOTE: Record<SchoolTheme["radius"], L> = {
  sharp: { ru: "строгие", uz: "qat'iy" },
  soft: { ru: "умеренные", uz: "o'rtacha" },
  round: { ru: "мягкие", uz: "yumshoq" },
};

export default function ThemeSwitcher({ lang, schools, rootDomain }: { lang: Lang; schools: PreviewSchool[]; rootDomain: string }) {
  const t = (s: L) => tr(lang, s);
  const [slug, setSlug] = useState(schools[0]?.slug);
  const [scheme, setScheme] = useState<"light" | "dark" | null>(null);
  const cur = schools.find((s) => s.slug === slug) ?? schools[0];
  if (!cur) return null;
  const sch = scheme ?? cur.theme.scheme;
  const th = cur.theme;

  const pick = (s: string) => {
    setSlug(s);
    setScheme(null);
  };

  const rows: { k: L; v: React.ReactNode }[] = [
    {
      k: { ru: "Шрифт заголовков", uz: "Sarlavha shrifti" },
      v: (
        <span className="text-[17px] text-[var(--ink)]" style={{ fontFamily: `var(${FONT_VARS[th.headingFont]})`, fontWeight: 700 }}>
          {FONT_FAMILIES[th.headingFont]}
        </span>
      ),
    },
    {
      k: { ru: "Шрифт текста", uz: "Matn shrifti" },
      v: (
        <span className="text-[16px] text-[var(--ink)]" style={{ fontFamily: `var(${FONT_VARS[th.bodyFont]})` }}>
          {FONT_FAMILIES[th.bodyFont]}
        </span>
      ),
    },
    {
      k: { ru: "Цвета", uz: "Ranglar" },
      v: (
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {[th.primary, th.accent].map((c) => (
            <span key={c} className="ms-mono inline-flex items-center gap-1.5 text-[13px] text-[var(--ink)]">
              <span className="h-4 w-4 flex-none border border-[var(--rule-2)]" style={{ background: c }} aria-hidden="true" />
              {c.toUpperCase()}
            </span>
          ))}
        </span>
      ),
    },
    { k: { ru: "Скругления", uz: "Burchaklar" }, v: <span className="text-[15px]">{`${th.radius} — ${t(RADIUS_NOTE[th.radius])}`}</span> },
    { k: { ru: "Характер", uz: "Xarakter" }, v: <span className="text-[15px]">{`${th.style} — ${t(STYLE_NOTE[th.style])}`}</span> },
  ];

  return (
    <div>
      {/* Образцы: три демо-школы. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-3 border-b border-[var(--rule-2)] sm:flex" role="group" aria-label={t({ ru: "Демо-школы", uz: "Demo maktablar" })}>
          {schools.map((s) => {
            const on = s.slug === cur.slug;
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => pick(s.slug)}
                aria-pressed={on}
                className={`-mb-px flex min-h-12 min-w-0 items-center justify-center gap-1.5 border-b-2 px-1.5 py-2 sm:flex-none sm:gap-2 transition-colors sm:justify-start sm:px-4 ${
                  on ? "border-[var(--ink)] text-[var(--ink)]" : "border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]"
                }`}
              >
                <Mark theme={s.theme} size={20} />
                <span className="truncate text-[15px] min-[400px]:text-[17px] sm:text-[20px]" style={{ fontFamily: `var(${FONT_VARS[s.theme.headingFont]})`, fontWeight: 700 }}>
                  {s.shortName}
                </span>
              </button>
            );
          })}
        </div>
        <div className="ms-mono flex self-start border border-[var(--rule-2)] p-0.5 text-[12.5px] sm:self-auto" role="group" aria-label={t({ ru: "Тема", uz: "Mavzu" })}>
          {(["light", "dark"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setScheme(v)}
              aria-pressed={sch === v}
              className={`flex min-h-11 items-center gap-1.5 px-3 ${sch === v ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--ink-3)] hover:text-[var(--ink)]"}`}
            >
              {v === "light" ? <I.Sun size={14} /> : <I.Moon size={14} />}
              {v === "light" ? t({ ru: "светлая", uz: "yorug'" }) : t({ ru: "тёмная", uz: "qorong'i" })}
            </button>
          ))}
        </div>
      </div>

      {/* Пробный оттиск: метки обреза по углам и цветовая шкала снизу. */}
      <div className="relative mt-8 sm:mt-12">
        <span className="ms-crop ms-crop-tl hidden lg:block" aria-hidden="true" />
        <span className="ms-crop ms-crop-tr hidden lg:block" aria-hidden="true" />
        <span className="ms-crop ms-crop-bl hidden lg:block" aria-hidden="true" />
        <span className="ms-crop ms-crop-br hidden lg:block" aria-hidden="true" />
        <ScreenFrame
          url={
            <>
              <b className="font-semibold text-[var(--ink)]">{cur.slug}</b>.{rootDomain}/app
            </>
          }
          right={<span className="ms-mono hidden text-[12px] text-[var(--ink-3)] sm:inline">{t({ ru: "пробный оттиск", uz: "sinov nusxasi" })}</span>}
        >
          <div aria-live="polite" className="sr-only">
            {cur.name}
          </div>
          <CabinetMock p={cur} lang={lang} scheme={sch} />
        </ScreenFrame>
      </div>

      {/* Паспорт образца и кусок конфига. */}
      <div className="mt-10 grid gap-8 sm:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12">
        <div className="min-w-0">
          <dl className="border-t border-[var(--rule-2)]">
            {rows.map((r) => (
              <div key={r.k.ru} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] items-baseline gap-4 border-b border-[var(--rule)] py-2.5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <dt className="ms-mono text-[12.5px] text-[var(--ink-3)]">{t(r.k)}</dt>
                <dd className="min-w-0 text-[var(--ink-2)]">{r.v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={`/s/${cur.slug}/app`} className="btn btn-pri min-h-12 px-5">
              {t({ ru: `Открыть кабинет ${cur.shortName}`, uz: `${cur.shortName} kabinetini ochish` })}
              <I.ArrowRight size={17} />
            </Link>
            <Link href={`/s/${cur.slug}`} className="btn btn-sec min-h-12 px-5">
              {t({ ru: "Сайт школы", uz: "Maktab sayti" })}
            </Link>
          </div>
        </div>
        <ConfigSheet theme={th} slug={cur.slug} lang={lang} />
      </div>
    </div>
  );
}

/** Тема школы как есть в коде: 10 полей. */
function ConfigSheet({ theme, slug, lang }: { theme: SchoolTheme; slug: string; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const rows: [string, string][] = [
    ["primary", `"${theme.primary}"`],
    ["accent", `"${theme.accent}"`],
    ["neutral", `"${theme.neutral}"`],
    ["scheme", `"${theme.scheme}"`],
    ["headingFont", `"${theme.headingFont}"`],
    ["bodyFont", `"${theme.bodyFont}"`],
    ["radius", `"${theme.radius}"`],
    ["style", `"${theme.style}"`],
    ["pattern", `"${theme.pattern}"`],
  ];
  return (
    <div className="min-w-0 border border-[var(--rule-2)] bg-[var(--sheet)]">
      <div className="ms-mono flex items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-2 text-[12px] text-[var(--ink-3)]">
        <span className="truncate">schools/{slug}.ts</span>
        <span className="flex-none">{t({ ru: "10 полей", uz: "10 ta maydon" })}</span>
      </div>
      <pre className="ms-mono overflow-x-auto px-4 py-3 text-[12.5px] leading-[1.7] text-[var(--ink-2)]">
        <code>
          {"theme: {\n"}
          {rows.map(([k, v]) => (
            <span key={k}>
              {"  "}
              <span className="text-[var(--ink)]">{k}</span>: <span className="text-[var(--pen)]">{v}</span>,{"\n"}
            </span>
          ))}
          {"  "}
          <span className="text-[var(--ink)]">logo</span>: {"{ "}mark: <span className="text-[var(--pen)]">&quot;{theme.logo.mark}&quot;</span>, initials:{" "}
          <span className="text-[var(--pen)]">&quot;{theme.logo.initials}&quot;</span>
          {" },\n}"}
        </code>
      </pre>
    </div>
  );
}
