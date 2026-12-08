"use client";

import Link from "next/link";
import { I, Svg, type P } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Club, SchoolEvent } from "@/lib/data/helpers";
import { CATEGORY_LABEL, placesLeft, type ClubCategory } from "@/lib/clubs/clubs";
import { plural, WEEKDAYS_SHORT, weekdayIndex } from "@/lib/i18n";

// Карточки ленты кружков и мероприятий и мелкие общие части.

/** Свои иконки раздела: колба (наука) и код (IT). */
export const ClubIcons = {
  Flask: (p: P) => (
    <Svg {...p}>
      <path d="M9 3h6M10 3v6L4.5 18.5A1.8 1.8 0 0 0 6 21h12a1.8 1.8 0 0 0 1.5-2.5L14 9V3" />
      <path d="M7 15h10" />
    </Svg>
  ),
  Code: (p: P) => (
    <Svg {...p}>
      <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />
    </Svg>
  ),
};

export const CATEGORY_ICON: Record<ClubCategory, (p: P) => React.ReactNode> = {
  science: ClubIcons.Flask,
  it: ClubIcons.Code,
  art: I.Palette,
  sport: I.Trophy,
  language: I.Globe,
  social: I.Users,
};

const WARM: ClubCategory[] = ["art", "sport", "social"];

export function CategoryBadge({ cat, size = 44 }: { cat: ClubCategory; size?: number }) {
  const Icon = CATEGORY_ICON[cat];
  return (
    <span className={`flex flex-none items-center justify-center rounded-chip ${WARM.includes(cat) ? "bg-acc-soft text-acc-text" : "bg-pri-soft text-pri-text"}`} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.5)} />
    </span>
  );
}

/** Дата мероприятия плашкой: число, месяц, день недели. */
export function DateBlock({ date, big = false }: { date: string; big?: boolean }) {
  const { lang } = useSchool();
  const [, m, d] = date.split("-").map(Number);
  const months = lang === "ru" ? ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"] : ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
  return (
    <span className={`flex flex-none flex-col items-center justify-center rounded-chip bg-surface-2 text-ink ${big ? "h-[72px] w-[64px]" : "h-[58px] w-[52px]"}`}>
      <span className={`font-head font-extrabold leading-none tabular-nums ${big ? "text-[26px]" : "text-[21px]"}`}>{d}</span>
      <span className="mt-0.5 text-[11.5px] font-bold uppercase leading-none text-muted">
        {months[m - 1]}, {WEEKDAYS_SHORT[lang][weekdayIndex(date)]}
      </span>
    </span>
  );
}

export function membersLabel(lang: "ru" | "uz", n: number): string {
  return lang === "ru" ? `${n} ${plural(n, "участник", "участника", "участников")}` : `${n} ta a'zo`;
}

export function placesLabel(lang: "ru" | "uz", n: number): string {
  if (n === 0) return lang === "ru" ? "Мест нет" : "Joy qolmadi";
  return lang === "ru" ? `Осталось ${n} ${plural(n, "место", "места", "мест")}` : `${n} ta joy qoldi`;
}

/** Полоса заполненности. */
export function FillBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
      <span className={`block h-full rounded-full ${pct >= 100 ? "bg-bad" : pct >= 85 ? "bg-warn" : "bg-pri"}`} style={{ width: `${pct}%` }} />
    </span>
  );
}

export function StatusChip({ tone, children }: { tone: "good" | "warn" | "muted" | "pri"; children: React.ReactNode }) {
  const cls = { good: "bg-good-soft text-good", warn: "bg-warn-soft text-warn", muted: "bg-surface-2 text-muted", pri: "bg-pri-soft text-pri-text" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-[12px] font-bold ${cls}`}>{children}</span>;
}

export function ClubCard({ club, leader, pending, href }: { club: Club; leader?: string; pending?: boolean; href: string }) {
  const t = useT();
  const { lang } = useSchool();
  return (
    <Link href={href} className="card flex h-full flex-col gap-3 p-4 transition-colors hover:bg-surface-2">
      <div className="flex items-start gap-3">
        <CategoryBadge cat={club.category} />
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-bold leading-snug text-ink">{t(club.name)}</div>
          <div className="mt-0.5 text-[13px] text-muted">
            {t(CATEGORY_LABEL[club.category])}
            {leader && ` · ${leader}`}
          </div>
        </div>
      </div>
      <p className="line-clamp-2 text-[14px] text-ink-2">{t(club.about)}</p>
      <div className="mt-auto flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
          <span className="inline-flex items-center gap-1">
            <I.Clock size={15} className="text-muted" />
            {t(club.schedule)}
          </span>
          <span className="inline-flex items-center gap-1">
            <I.Pin size={15} className="text-muted" />
            {club.room}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <FillBar value={club.members} max={club.capacity} />
          <span className="flex-none text-[12.5px] tabular-nums text-muted">
            {club.members}/{club.capacity}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {club.joined ? (
            <StatusChip tone="good">
              <I.Check size={13} />
              {t({ ru: "Вы участник", uz: "Siz a'zosiz" })}
            </StatusChip>
          ) : pending ? (
            <StatusChip tone="warn">
              <I.Clock size={13} />
              {t({ ru: "Заявка отправлена", uz: "Ariza yuborildi" })}
            </StatusChip>
          ) : placesLeft(club) === 0 ? (
            <StatusChip tone="muted">{t({ ru: "Мест нет", uz: "Joy yo'q" })}</StatusChip>
          ) : club.joinMode === "request" ? (
            <StatusChip tone="muted">{t({ ru: "Вступление по заявке", uz: "Ariza orqali a'zolik" })}</StatusChip>
          ) : (
            <StatusChip tone="muted">{t({ ru: "Свободный вход", uz: "Erkin a'zolik" })}</StatusChip>
          )}
          <span className="sr-only">{membersLabel(lang, club.members)}</span>
        </div>
      </div>
    </Link>
  );
}

export function EventCard({ ev, waiting, href, clubName }: { ev: SchoolEvent; waiting?: number; href: string; clubName?: string }) {
  const t = useT();
  const { lang } = useSchool();
  const left = placesLeft(ev);
  return (
    <Link href={href} className="card flex h-full gap-3 p-4 transition-colors hover:bg-surface-2">
      <DateBlock date={ev.date} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="text-[15.5px] font-bold leading-snug text-ink">{t(ev.title)}</div>
        <div className="text-[13px] text-ink-2">
          {ev.time} · {t(ev.place)}
        </div>
        <div className="text-[12.5px] text-muted">
          {t(ev.audience)}
          {clubName && ` · ${clubName}`}
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {ev.going ? (
            <StatusChip tone="good">
              <I.Check size={13} />
              {t({ ru: "Вы записаны", uz: "Siz yozildingiz" })}
            </StatusChip>
          ) : waiting ? (
            <StatusChip tone="warn">{t({ ru: `Лист ожидания: ${waiting}-й`, uz: `Kutish ro'yxati: ${waiting}-o'rin` })}</StatusChip>
          ) : (
            <StatusChip tone={left > 0 && left <= 10 ? "warn" : "muted"}>{placesLabel(lang, left)}</StatusChip>
          )}
        </div>
      </div>
    </Link>
  );
}
