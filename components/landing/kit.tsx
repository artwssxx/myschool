import { logoSvg } from "@/lib/theme/logo";
import { themeStyle } from "@/lib/theme/engine";
import type { SchoolTheme } from "@/lib/schools/types";
import { I } from "@/components/icons";

// Строительные блоки лендинга. Цвета — только токены темы (тема продукта или демо-школы).

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

/** Надзаголовок секции с «плиткой» шафранового цвета. */
export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.14em] text-ink-2 ${className}`}>
      <span className="h-2 w-2 flex-none rotate-45 bg-acc" aria-hidden="true" />
      {children}
    </div>
  );
}

export function H2({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <h2 id={id} className={`h-display text-balance text-[28px] leading-[1.1] sm:text-[38px] lg:text-[44px] ${className}`}>
      {children}
    </h2>
  );
}

export function Lead({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-pretty text-[16.5px] leading-relaxed text-ink-2 sm:text-[18px] ${className}`}>{children}</p>;
}

/** Знак школы (или продукта), нарисованный из темы. */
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

/** Окно браузера с адресной строкой — рамка для макетов. */
export function BrowserFrame({ url, children, right, className = "" }: { url: React.ReactNode; children: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-card border border-line-2 bg-surface shadow-[0_40px_80px_-40px_color-mix(in_srgb,var(--text)_45%,transparent)] ${className}`}>
      <div className="flex h-11 items-center gap-3 border-b border-line bg-surface-2 px-3.5">
        <div className="hidden gap-1.5 sm:flex" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-line-2" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-2" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-2" />
        </div>
        <div className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-chip bg-bg px-2.5 text-[12.5px] text-muted sm:max-w-[360px]">
          <I.Lock size={12} className="flex-none" />
          <span className="truncate">{url}</span>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}
