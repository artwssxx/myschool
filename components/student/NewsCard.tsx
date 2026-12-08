import Link from "next/link";
import { I } from "@/components/icons";
import type { NewsItem } from "@/lib/data/types";
import { fmtDay, tr, type L, type Lang } from "@/lib/i18n";

// Карточка новости школы и метки тегов.

type Icon = (p: { size?: number }) => React.ReactNode;

export const NEWS_TAGS: Record<NewsItem["tag"], { label: L; icon: Icon; tone: string }> = {
  announcement: { label: { ru: "Объявление", uz: "E'lon" }, icon: I.Megaphone, tone: "bg-acc-soft text-acc-text" },
  event: { label: { ru: "Событие", uz: "Tadbir" }, icon: I.Calendar, tone: "bg-pri-soft text-pri-text" },
  achievement: { label: { ru: "Достижение", uz: "Yutuq" }, icon: I.Trophy, tone: "bg-good-soft text-good" },
  admission: { label: { ru: "Поступление", uz: "Oliygohga kirish" }, icon: I.Cap, tone: "bg-warn-soft text-warn" },
};

/** Множественное число тегов для фильтра. */
export const NEWS_TAGS_PLURAL: Record<NewsItem["tag"], L> = {
  announcement: { ru: "Объявления", uz: "E'lonlar" },
  event: { ru: "События", uz: "Tadbirlar" },
  achievement: { ru: "Достижения", uz: "Yutuqlar" },
  admission: { ru: "Поступление", uz: "Oliygohga kirish" },
};

export function NewsCard({ lang, item, today, admissionHref }: { lang: Lang; item: NewsItem; today: string; admissionHref?: string }) {
  const tag = NEWS_TAGS[item.tag];
  const year = item.date.slice(0, 4) !== today.slice(0, 4) ? ` ${item.date.slice(0, 4)}` : "";
  return (
    <article className={`card card-pad ${item.pinned ? "ring-2 ring-pri/25" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`chip ${tag.tone}`}>
          <tag.icon size={13} />
          {tr(lang, tag.label)}
        </span>
        {item.pinned && (
          <span className="chip bg-pri text-pri-ink">
            <I.Pin size={13} />
            {tr(lang, { ru: "Закреплено", uz: "Mahkamlangan" })}
          </span>
        )}
        <time dateTime={item.date} className="ml-auto text-[13px] font-semibold text-muted">
          {fmtDay(lang, item.date)}
          {year}
        </time>
      </div>
      <h2 className="h-display mt-3 text-[20px] sm:text-[22px]">{tr(lang, item.title)}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{tr(lang, item.body)}</p>
      {admissionHref && (
        <Link href={admissionHref} className="btn btn-pri mt-4">
          {tr(lang, { ru: "Открыть раздел «Поступление»", uz: "«Oliygohga kirish» bo'limini ochish" })}
          <I.ArrowRight size={17} />
        </Link>
      )}
    </article>
  );
}
