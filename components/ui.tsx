import Link from "next/link";
import { I } from "@/components/icons";
import type { Subject } from "@/lib/data/types";

// Общие строительные блоки страниц. Все цвета — токены темы школы.

export function PageTitle({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <h1 className="h-display text-[28px] sm:text-[34px]">{children}</h1>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", as: Tag = "section" }: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" | "li" }) {
  return <Tag className={`card card-pad ${className}`}>{children}</Tag>;
}

/** Заголовок карточки с иконкой и ссылкой «Все». */
export function CardHead({ icon: Icon, title, href, more }: { icon?: (p: { size?: number }) => React.ReactNode; title: string; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
        {Icon && <span className="text-muted"><Icon size={17} /></span>}
        {title}
      </div>
      {href && (
        <Link href={href} className="flex items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
          {more}
          <I.ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}

export function Empty({ icon: Icon = I.CheckCircle, children }: { icon?: (p: { size?: number }) => React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 py-2 text-[15px] text-muted">
      <Icon size={22} />
      <div>{children}</div>
    </div>
  );
}

/** Оценка 2–5 в кружке/плашке с цветом по значению. */
export function MarkBadge({ value, size = "md", control = false }: { value: number; size?: "sm" | "md" | "lg"; control?: boolean }) {
  const tone = value >= 5 ? "bg-good-soft text-good" : value === 4 ? "bg-pri-soft text-pri-text" : value === 3 ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad";
  const dim = size === "sm" ? "h-7 min-w-7 text-[13px]" : size === "lg" ? "h-12 min-w-12 text-xl" : "h-9 min-w-9 text-[15px]";
  return (
    <span className={`inline-flex items-center justify-center rounded-chip px-1.5 font-extrabold tabular-nums ${dim} ${tone} ${control ? "ring-2 ring-current/40" : ""}`}>
      {value}
    </span>
  );
}

/** Метка предмета: цветная точка + название. */
export function SubjectDot({ subject, label }: { subject: Subject; label: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: subject.color }} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}

/** Иконка предмета в цветном квадрате. */
export function SubjectIcon({ subject, size = 36 }: { subject: Subject; size?: number }) {
  const Icon = I[subject.icon];
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-chip"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${subject.color} 16%, transparent)`, color: subject.color }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.52)} />
    </span>
  );
}

export function Stat({ value, label, tone = "ink" }: { value: React.ReactNode; label: string; tone?: "ink" | "pri" | "good" | "warn" | "bad" }) {
  const color = { ink: "text-ink", pri: "text-pri-text", good: "text-good", warn: "text-warn", bad: "text-bad" }[tone];
  return (
    <div>
      <div className={`h-display text-[34px] tabular-nums ${color}`}>{value}</div>
      <div className="text-[13px] font-semibold text-muted">{label}</div>
    </div>
  );
}

/** Вкладки-ссылки (состояние в адресе). */
export function LinkTabs({ items }: { items: { href: string; label: string; on: boolean }[] }) {
  return (
    <nav className="tabs-row mb-5">
      {items.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} className="tab">
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
