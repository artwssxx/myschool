import Link from "next/link";
import { I } from "@/components/icons";
import { initials } from "@/lib/admin/format";

// Строительные блоки страниц администрации (серверные). Цвета — только токены темы школы.

type Icon = (p: { size?: number }) => React.ReactNode;
export type Tone = "good" | "warn" | "bad" | "pri" | "acc" | "muted";

export const TONE: Record<Tone, string> = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  pri: "bg-pri-soft text-pri-text",
  acc: "bg-acc-soft text-acc-text",
  muted: "bg-surface-2 text-muted",
};

export function Badge({ tone = "muted", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`chip ${TONE[tone]} ${className}`}>{children}</span>;
}

/** Плитка-показатель: число, подпись, подсказка; ссылка — на подробности. */
export function Tile({ icon: Ic, value, label, hint, tone = "muted", href }: { icon: Icon; value: React.ReactNode; label: string; hint?: React.ReactNode; tone?: Tone; href?: string }) {
  const body = (
    <>
      <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-chip ${TONE[tone]}`}>
        <Ic size={19} />
      </span>
      <div className="min-w-0">
        <div className="h-display text-[26px] tabular-nums leading-none text-ink">{value}</div>
        <div className="mt-1 text-[13px] font-semibold leading-snug text-ink-2">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] leading-snug text-muted">{hint}</div>}
      </div>
    </>
  );
  const cls = "card flex items-start gap-3 p-4";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:bg-surface-2`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Таблица с горизонтальной прокруткой на узком экране. */
export function TableWrap({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full border-collapse text-[14px]">{children}</table>
    </div>
  );
}

export const TH = "border-b border-line px-3 py-2.5 text-left text-[12px] font-bold uppercase tracking-wide text-muted whitespace-nowrap";
export const TD = "border-b border-line px-3 py-2.5 align-middle";
export const TDN = `${TD} text-right tabular-nums whitespace-nowrap`;

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="inline-flex flex-none items-center justify-center rounded-full bg-pri-soft font-extrabold text-pri-text" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/** Горизонтальная полоса (0–100). */
export function Meter({ value, tone = "pri", label }: { value: number; tone?: "pri" | "good" | "warn" | "bad" | "acc"; label?: string }) {
  const color = { pri: "bg-pri", good: "bg-good", warn: "bg-warn", bad: "bg-bad", acc: "bg-acc" }[tone];
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-surface-2" role="img" aria-label={label}>
      <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

/** Столбики по дням/категориям (SVG). Значения — одной шкалы; подписи снизу. */
export function Columns({
  items,
  max,
  min = 0,
  height = 150,
  format = (v: number) => String(v),
  label,
}: {
  items: { key: string; label: string; value: number | null; tone?: "pri" | "acc" | "warn" | "bad" | "muted"; sub?: string }[];
  max?: number;
  min?: number;
  height?: number;
  format?: (v: number) => string;
  label: string;
}) {
  const vals = items.map((i) => i.value ?? 0);
  const hi = max ?? Math.max(1, ...vals);
  const span = Math.max(0.0001, hi - min);
  const fill = { pri: "var(--pri)", acc: "var(--acc)", warn: "var(--warn)", bad: "var(--bad)", muted: "var(--line-2)" };
  return (
    <figure className="m-0" aria-label={label}>
      <div className="flex items-end gap-1.5 sm:gap-2.5" style={{ height }}>
        {items.map((i) => {
          const v = i.value;
          const h = v == null ? 0 : Math.max(3, ((v - min) / span) * (height - 26));
          return (
            <div key={i.key} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${i.label}: ${v == null ? "—" : format(v)}`}>
              <span className="truncate text-[11.5px] font-bold tabular-nums text-ink-2">{v == null ? "—" : format(v)}</span>
              <span className="block w-full max-w-[46px] rounded-t-[4px]" style={{ height: h, background: fill[i.tone ?? "pri"] }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t border-line pt-1.5 sm:gap-2.5">
        {items.map((i) => (
          <div key={i.key} className="min-w-0 flex-1 text-center leading-tight">
            <div className="truncate text-[11.5px] font-semibold text-muted">{i.label}</div>
            {i.sub && <div className="truncate text-[10.5px] text-muted">{i.sub}</div>}
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Горизонтальные полосы с подписью слева и значением справа. */
export function Bars({ items, max, format = (v: number) => String(v), label }: { items: { key: string; label: React.ReactNode; value: number | null; tone?: "pri" | "good" | "warn" | "bad" | "acc" }[]; max?: number; format?: (v: number) => string; label: string }) {
  const hi = max ?? Math.max(1, ...items.map((i) => i.value ?? 0));
  return (
    <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0" aria-label={label}>
      {items.map((i) => (
        <li key={i.key} className="grid grid-cols-[minmax(0,9.5rem)_1fr_3.6rem] items-center gap-2.5 text-[13.5px] sm:grid-cols-[minmax(0,12rem)_1fr_4rem]">
          <span className="min-w-0 truncate font-semibold text-ink-2">{i.label}</span>
          <Meter value={i.value == null ? 0 : (i.value / hi) * 100} tone={i.tone ?? "pri"} />
          <span className="text-right font-bold tabular-nums text-ink">{i.value == null ? "—" : format(i.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Сгруппированные столбики: по каждой категории два значения (например, прошлая и текущая четверть). */
export function PairColumns({
  groups,
  names,
  min = 0,
  max,
  height = 160,
  format = (v: number) => String(v),
  label,
}: {
  groups: { key: string; label: string; a: number | null; b: number | null }[];
  names: [string, string];
  min?: number;
  max?: number;
  height?: number;
  format?: (v: number) => string;
  label: string;
}) {
  const hi = max ?? Math.max(1, ...groups.flatMap((g) => [g.a ?? 0, g.b ?? 0]));
  const span = Math.max(0.0001, hi - min);
  const bar = (v: number | null, fill: string, name: string, g: string) => (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${g}, ${name}: ${v == null ? "—" : format(v)}`}>
      <span className="truncate text-[11px] font-bold tabular-nums text-ink-2">{v == null ? "—" : format(v)}</span>
      <span className="block w-full max-w-[30px] rounded-t-[4px]" style={{ height: v == null ? 0 : Math.max(3, ((v - min) / span) * (height - 26)), background: fill }} />
    </div>
  );
  return (
    <figure className="m-0" aria-label={label}>
      <div className="flex items-end gap-3 sm:gap-5" style={{ height }}>
        {groups.map((g) => (
          <div key={g.key} className="flex h-full min-w-0 flex-1 items-end gap-[2px]">
            {bar(g.a, "var(--line-2)", names[0], g.label)}
            {bar(g.b, "var(--pri)", names[1], g.label)}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-3 border-t border-line pt-1.5 sm:gap-5">
        {groups.map((g) => (
          <div key={g.key} className="min-w-0 flex-1 truncate text-center text-[11.5px] font-semibold text-muted">
            {g.label}
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: "var(--line-2)" }} aria-hidden="true" />
          {names[0]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-pri" aria-hidden="true" />
          {names[1]}
        </span>
      </figcaption>
    </figure>
  );
}

/** Пустое состояние в карточке. */
export function EmptyRow({ icon: Ic = I.CheckCircle, children }: { icon?: Icon; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-field bg-surface-2 px-4 py-3.5 text-[14px] text-muted">
      <Ic size={20} />
      <div>{children}</div>
    </div>
  );
}

/** Подзаголовок раздела внутри страницы. */
export function SectionTitle({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex flex-wrap items-end justify-between gap-2 first:mt-0">
      <h2 className="h-display text-[20px]">{children}</h2>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Подпись «Демо» у действий, которые в демо только имитируются. */
export function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-snug text-muted">
      <span className="mt-0.5 flex-none">
        <I.Info size={15} />
      </span>
      <span>{children}</span>
    </p>
  );
}
