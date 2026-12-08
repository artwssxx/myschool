import { logoSvg } from "@/lib/theme/logo";
import { themeStyle } from "@/lib/theme/engine";
import type { SchoolTheme } from "@/lib/schools/types";
import { tr, type L, type Lang } from "@/lib/i18n";

// Строительные блоки лендинга «школа в клетку». Цвета и шрифты лендинга — переменные
// из landing.css (.ms-land); внутри макетов кабинета — токены темы демо-школы.

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Расписание звонков — метки разделов                                  */
/* ------------------------------------------------------------------ */

/** Звонки обычной школы: 1–7 урок, большая перемена после третьего. */
const BELLS = ["08:00–08:45", "08:55–09:40", "09:50–10:35", "10:55–11:40", "11:50–12:35", "12:45–13:30", "13:40–14:25"];

export type Bell = { lesson: number } | { kind: "break" } | { kind: "after" };

function bellParts(lang: Lang, bell: Bell): { name: string; time: string } {
  if ("lesson" in bell) return { name: tr(lang, { ru: `${bell.lesson} урок`, uz: `${bell.lesson}-dars` }), time: BELLS[bell.lesson - 1] };
  if (bell.kind === "break") return { name: tr(lang, { ru: "Большая перемена", uz: "Katta tanaffus" }), time: "10:35–10:55" };
  return { name: tr(lang, { ru: "После уроков", uz: "Darslardan keyin" }), time: tr(lang, { ru: "с 14:25", uz: "14:25 dan" }) };
}

/**
 * Раздел-урок: слева на полях — номер урока и время по звонкам (на компьютере),
 * сверху строкой — на телефоне. Красное поле и линейка раздела — как в журнале.
 */
export function Lesson({
  id,
  lang,
  bell,
  topic,
  children,
  className = "",
  tone = "paper",
}: {
  id: string;
  lang: Lang;
  bell: Bell;
  topic: L;
  children: React.ReactNode;
  className?: string;
  tone?: "paper" | "desk";
}) {
  const b = bellParts(lang, bell);
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`relative scroll-mt-16 ${tone === "desk" ? "bg-[var(--paper-2)]" : ""} ${className}`}>
      <Container className="relative">
        <div className="ms-margin hidden lg:block" aria-hidden="true" />
        <div className="relative border-t border-[var(--rule-2)] py-16 sm:py-20 lg:grid lg:grid-cols-[148px_minmax(0,1fr)] lg:gap-x-10 lg:py-24">
          <div className="ms-mono mb-6 flex flex-wrap items-baseline gap-x-2 text-[12.5px] leading-5 text-[var(--ink-3)] lg:mb-0 lg:block lg:pt-2">
            <span className="font-semibold text-[var(--ink)] lg:block lg:text-[13.5px]">{b.name}</span>
            <span aria-hidden="true" className="lg:hidden">
              ·
            </span>
            <span className="tabular-nums lg:block">{b.time}</span>
            <span aria-hidden="true" className="lg:hidden">
              ·
            </span>
            <span className="lg:mt-3 lg:block lg:font-sans lg:text-[13.5px] lg:leading-snug lg:text-[var(--ink-2)]">{tr(lang, topic)}</span>
          </div>
          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </section>
  );
}

export function H2({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <h2 id={id} className={`ms-h2 ${className}`}>
      {children}
    </h2>
  );
}

export function Lead({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`ms-lead ${className}`}>{children}</p>;
}

/** Мелкая «машинная» подпись моноширинным. */
export function Mono({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`ms-mono text-[12.5px] leading-5 text-[var(--ink-3)] ${className}`}>{children}</span>;
}

/* ------------------------------------------------------------------ */
/* Темы демо-школ                                                       */
/* ------------------------------------------------------------------ */

/** Знак школы, нарисованный из темы. */
export function Mark({ theme, size = 32, className = "" }: { theme: SchoolTheme; size?: number; className?: string }) {
  return (
    <span className={`inline-flex flex-none ${className}`} style={{ width: size, height: size }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: logoSvg(theme, size) }} />
  );
}

/** Область в теме демо-школы: все токены внутри берут её цвета, шрифты и скругления. */
export function Themed({ theme, scheme, className = "", children }: { theme: SchoolTheme; scheme?: "light" | "dark"; className?: string; children: React.ReactNode }) {
  const s = scheme ?? theme.scheme;
  return (
    <div style={{ ...themeStyle(theme, s), colorScheme: s }} className={`bg-bg font-body text-ink ${className}`}>
      {children}
    </div>
  );
}

/** Рамка настоящего экрана: тонкая линия и адрес моноширинным — без «окна браузера». */
export function ScreenFrame({ url, children, right, className = "" }: { url: React.ReactNode; children: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <figure className={`min-w-0 border border-[var(--rule-2)] bg-[var(--sheet)] ${className}`}>
      <figcaption className="flex min-h-10 items-center justify-between gap-3 border-b border-[var(--rule-2)] px-3">
        <span className="ms-mono min-w-0 truncate text-[12px] text-[var(--ink-3)]">{url}</span>
        {right}
      </figcaption>
      {children}
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Знак my.school: модуль панджары в бирюзе                             */
/* ------------------------------------------------------------------ */

/** Проёмы бетонного блока: ступенчатый рисунок, тот же, что в полосе панджары. */
export const LOGO_HOLES = "M2 2h8v2H2zM2 5h2v5H2zM5 8h5v2H5zM8 5h2v2H8zM5 5h2v2H5z";

export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className="flex-none">
      <rect width="12" height="12" fill="var(--tile)" />
      <path d={LOGO_HOLES} fill="var(--paper)" />
    </svg>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="ms-serif text-[21px] leading-none tracking-[-0.01em] text-[var(--ink)]">my.school</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Панджара: полоса бетонной решётки                                    */
/* ------------------------------------------------------------------ */

export function Panjara({ className = "" }: { className?: string }) {
  return <div className={`ms-panjara h-[56px] sm:h-[72px] ${className}`} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Пометки красной ручкой учителя (рисуются от руки, слегка неровно)    */
/* ------------------------------------------------------------------ */

type PenProps = { className?: string; draw?: boolean; late?: boolean; style?: React.CSSProperties };
const penCls = (p: PenProps) => `ms-pen pointer-events-none ${p.draw ? "ms-pen-draw" : ""} ${p.late ? "ms-pen-late" : ""} ${p.className ?? ""}`;
/**
 * Нерисуемые пометки тянутся под размер текста (preserveAspectRatio="none") с ровной толщиной линии.
 * Рисуемые «от руки» масштабируются пропорционально: тогда pathLength и штрих-анимация точны.
 */
const lineProps = (p: PenProps, width: number) => ({
  pathLength: 1,
  strokeWidth: width,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...(p.draw ? {} : { vectorEffect: "non-scaling-stroke" as const }),
});
const fit = (p: PenProps) => (p.draw ? undefined : "none");

/** Подчёркивание с хвостиком на конце. */
export function PenUnderline(p: PenProps) {
  return (
    <svg viewBox="0 0 300 20" preserveAspectRatio={fit(p)} aria-hidden="true" className={penCls(p)} style={p.style}>
      <path {...lineProps(p, p.draw ? 2.2 : 2.6)} d="M3 11.5c38-3.2 84-4.6 131-4.1 47 .5 98 2.4 152 1.3 5-.1 8.4-1.4 9.7-3.4-6.6 3.4-15 8.2-24.5 12.6" />
    </svg>
  );
}

/** Неровный круг-обводка, как вокруг оценки. */
export function PenCircle(p: PenProps) {
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio={fit(p)} aria-hidden="true" className={penCls(p)} style={p.style}>
      <path {...lineProps(p, p.draw ? 4.6 : 2.2)} d="M62 9C40 3 13 13 8 35c-5 22 17 38 43 38 27 0 44-14 43-33C93 21 76 9 52 8 40 7 30 10 23 15" />
    </svg>
  );
}

/** Галочка на полях. */
export function PenCheck(p: PenProps) {
  return (
    <svg viewBox="0 0 30 24" aria-hidden="true" className={penCls(p)} style={p.style}>
      <path {...lineProps(p, 2.6)} d="M3 13.5c2.6 1.6 5 4.2 7 7.3 3.7-7.4 9.4-13.6 17-18.3" />
    </svg>
  );
}

/** Зачёркивание одной линией с лёгкой волной. */
export function PenStrike(p: PenProps) {
  return (
    <svg viewBox="0 0 200 12" preserveAspectRatio={fit(p)} aria-hidden="true" className={penCls(p)} style={p.style}>
      <path {...lineProps(p, 2.4)} d="M2 7.5C30 5 58 8.5 92 6.3c33-2.1 70-1.2 106-2.6" />
    </svg>
  );
}
