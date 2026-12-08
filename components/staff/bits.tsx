import Link from "next/link";
import { I } from "@/components/icons";
import type { Subject } from "@/lib/data/helpers";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { TeacherLesson } from "@/lib/staff/schedule";
import type { StaffDict } from "@/lib/staff/view";

// Мелкие блоки кабинета учителя (без состояния — подходят и серверу, и клиенту).

export type Tone = "good" | "warn" | "bad" | "pri" | "acc" | "muted";

const TONE: Record<Tone, string> = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  pri: "bg-pri-soft text-pri-text",
  acc: "bg-acc-soft text-acc-text",
  muted: "bg-surface-2 text-ink-2",
};

export function Pill({ tone = "muted", icon: Icon, children, title }: { tone?: Tone; icon?: (p: { size?: number }) => React.ReactNode; children: React.ReactNode; title?: string }) {
  return (
    <span className={`chip max-w-full ${TONE[tone]}`} title={title}>
      {Icon && <Icon size={13} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Отметки замены/отмены урока. */
export function StatePills({ l, dict, lang }: { l: TeacherLesson; dict: StaffDict; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <>
      {l.state === "cancelled" && <Pill tone="bad" icon={I.Close}>{t({ ru: "Отменён", uz: "Bekor qilindi" })}</Pill>}
      {l.state === "replaced" && (
        <Pill tone="warn" icon={I.Swap}>
          {t({ ru: "Замена", uz: "Almashtirish" })}
          {l.otherTeacherId ? `: ${dict.teachers[l.otherTeacherId] ?? ""}` : ""}
        </Pill>
      )}
      {l.state === "sub" && <Pill tone="acc" icon={I.Swap}>{t({ ru: "Вы заменяете", uz: "Siz almashtirasiz" })}</Pill>}
      {l.state === "extra" && <Pill tone="acc" icon={I.Plus}>{t({ ru: "Доп. урок", uz: "Qo'shimcha dars" })}</Pill>}
      {l.roomChanged && <Pill tone="warn" icon={I.Pin}>{t({ ru: `Кабинет ${l.room}`, uz: `${l.room}-xona` })}</Pill>}
    </>
  );
}

export function PeriodDot({ n, on = false, off = false }: { n: number; on?: boolean; off?: boolean }) {
  return (
    <span
      className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[14px] font-extrabold tabular-nums ${on ? "bg-pri text-pri-ink" : off ? "bg-surface-2 text-muted line-through" : "bg-surface-2 text-ink-2"}`}
    >
      {n}
    </span>
  );
}

export function SubjectName({ s, lang, className = "" }: { s: Subject | undefined; lang: Lang; className?: string }) {
  if (!s) return null;
  return (
    <span className={`inline-flex min-w-0 items-center gap-2 ${className}`}>
      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
      <span className="truncate">{tr(lang, s.name)}</span>
    </span>
  );
}

/** Ссылка «назад» над заголовком страницы. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mb-2 inline-flex min-h-10 items-center gap-1 text-[14px] font-bold text-muted hover:text-ink">
      <I.ChevronLeft size={17} />
      {children}
    </Link>
  );
}

/** Плашка «демо: правки в этом браузере». */
export function DemoNote({ lang, children }: { lang: Lang; children?: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-btn bg-acc-soft px-3 py-2 text-[13px] font-semibold text-acc-text">
      <span className="mt-px flex-none">
        <I.Info size={16} />
      </span>
      <span>{children ?? tr(lang, { ru: "Демо: изменения сохраняются только в этом браузере", uz: "Demo: o'zgarishlar faqat shu brauzerda saqlanadi" })}</span>
    </p>
  );
}

/** Пустое состояние в карточке. */
export function EmptyNote({ icon: Icon = I.CheckCircle, title, children }: { icon?: (p: { size?: number }) => React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-surface-2 text-muted">
        <Icon size={19} />
      </span>
      <div className="min-w-0 pt-0.5">
        <div className="text-[15px] font-bold">{title}</div>
        {children && <div className="mt-0.5 text-[14px] text-muted">{children}</div>}
      </div>
    </div>
  );
}

/** Выбор сегмента (вкладки-кнопки) без перехода по адресу. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-grid auto-cols-fr grid-flow-col gap-0.5 rounded-btn border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 rounded-btn px-3 text-[13.5px] font-bold ${value === o.value ? "bg-ink text-surface" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Переключатель (вкл/выкл) с подписью; используется в клиентских компонентах. */
export function Switch({ on, onChange, label, hint, disabled = false }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left disabled:opacity-50">
      <span className="min-w-0">
        <span className="block text-[14.5px] font-semibold">{label}</span>
        {hint && <span className="block text-[12.5px] text-muted">{hint}</span>}
      </span>
      <span className={`relative h-7 w-12 flex-none rounded-full transition-colors ${on ? "bg-pri" : "bg-line-2"}`} aria-hidden="true">
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow transition-all ${on ? "left-6" : "left-1"}`} />
      </span>
    </button>
  );
}
