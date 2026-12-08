import { I } from "@/components/icons";
import { fmtDay, tr, type Lang } from "@/lib/i18n";
import type { DueStatus } from "@/lib/lms/progress";
import type { BlockKind, CourseCard } from "@/lib/lms/types";
import { LI } from "./icons";

// Мелкие строительные блоки раздела «Курсы»: работают и на сервере, и в клиентских компонентах.

export function KindIcon({ kind, size = 18 }: { kind: BlockKind; size?: number }) {
  const Icon = { text: I.FileText, video: LI.Video, quiz: LI.Quiz, open: LI.Open, cards: I.Cards, code: LI.Code }[kind];
  return <Icon size={size} />;
}

/** Полоска прогресса. */
export function Bar({ pct, tone = "pri", className = "", label }: { pct: number; tone?: "pri" | "good" | "warn"; className?: string; label?: string }) {
  const fill = { pri: "bg-pri", good: "bg-good", warn: "bg-warn" }[tone];
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-surface-2 ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
      <div className={`h-full rounded-full ${fill} transition-[width] duration-500`} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Кольцо прогресса с процентом в центре. */
export function Ring({ pct, size = 64, label }: { pct: number; size?: number; label?: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className="relative flex-none" style={{ width: size, height: size }} role="img" aria-label={label ?? `${v}%`}>
      <svg viewBox="0 0 64 64" width={size} height={size} className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-surface-2" />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-pri" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[14px] font-extrabold tabular-nums text-ink">{v}%</span>
    </div>
  );
}

/** Обложка курса: цвет предмета, узор школы, иконка предмета. */
export function CourseCover({ card, className = "", size = "md" }: { card: Pick<CourseCard, "subject" | "id">; className?: string; size?: "sm" | "md" | "lg" }) {
  const color = card.subject?.color ?? "var(--pri)";
  const Icon = card.subject ? I[card.subject.icon as keyof typeof I] ?? I.Book : I.Book;
  const iconSize = size === "lg" ? 52 : size === "sm" ? 22 : 36;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${color} 26%, var(--surface)), color-mix(in srgb, ${color} 10%, var(--surface)))` }}
      aria-hidden="true"
    >
      <div className="pat-dots absolute inset-0 opacity-60" />
      <div
        className="absolute -right-6 -top-6 rounded-full"
        style={{ width: size === "sm" ? 60 : 140, height: size === "sm" ? 60 : 140, background: `color-mix(in srgb, ${color} 22%, transparent)` }}
      />
      <div className="absolute inset-0 flex items-center justify-center" style={{ color }}>
        <Icon size={iconSize} />
      </div>
    </div>
  );
}

/** Подпись срока урока. */
export function DueChip({ lang, status, due, compact = false }: { lang: Lang; status: DueStatus; due?: string; compact?: boolean }) {
  if (status === "none" || !due) return null;
  const t = (ru: string, uz: string) => tr(lang, { ru, uz });
  const day = fmtDay(lang, due, true);
  const map: Record<Exclude<DueStatus, "none">, { cls: string; text: string; icon: React.ReactNode }> = {
    done: { cls: "bg-good-soft text-good", text: compact ? day : t(`срок ${day}`, `muddat ${day}`), icon: <I.Check size={13} /> },
    overdue: { cls: "bg-bad-soft text-bad", text: t(`просрочено · ${day}`, `muddati o'tgan · ${day}`), icon: <I.Alert size={13} /> },
    today: { cls: "bg-warn-soft text-warn", text: t("срок сегодня", "muddat bugun"), icon: <I.Clock size={13} /> },
    soon: { cls: "bg-warn-soft text-warn", text: t(`до ${day}`, `${day} gacha`), icon: <I.Clock size={13} /> },
    upcoming: { cls: "bg-surface-2 text-ink-2", text: t(`до ${day}`, `${day} gacha`), icon: <I.Calendar size={13} /> },
  };
  const m = map[status];
  return (
    <span className={`chip ${m.cls}`}>
      {m.icon}
      {m.text}
    </span>
  );
}

/** Значок статуса урока в программе. */
export function LessonMark({ complete, started, overdue }: { complete: boolean; started: boolean; overdue?: boolean }) {
  if (complete)
    return (
      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-good text-surface">
        <I.Check size={16} />
      </span>
    );
  if (overdue)
    return (
      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-bad-soft text-bad">
        <I.Alert size={15} />
      </span>
    );
  return <span className={`h-7 w-7 flex-none rounded-full border-2 ${started ? "border-pri bg-pri-soft" : "border-line-2"}`} />;
}
