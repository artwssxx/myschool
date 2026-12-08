"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { LANG_SHORT, TYPE_LABEL } from "@/lib/library/labels";
import type { Edition } from "@/lib/library/types";
import { AvailLine, SubjectChip } from "../bits";
import { Cover } from "../Cover";

// Карточки изданий в каталоге и на полках.

export function bookHref(base: string, id: string) {
  return `${base}/app/library/book/${encodeURIComponent(id)}`;
}

export function BookTile({ e, width }: { e: Edition; width?: string }) {
  const { base } = useSchool();
  return (
    <Link href={bookHref(base, e.id)} className={`group flex min-w-0 flex-col ${width ?? ""}`}>
      <Cover book={e} className="transition-transform group-hover:-translate-y-0.5" />
      <div className="mt-2.5 line-clamp-2 text-[14.5px] font-bold leading-snug group-hover:underline">{e.title}</div>
      <div className="truncate text-[12.5px] text-muted">{e.authors.join(", ")}</div>
      <div className="mt-1.5">
        <AvailLine e={e} compact />
      </div>
    </Link>
  );
}

export function BookRow({ e, extra }: { e: Edition; extra?: React.ReactNode }) {
  const { base } = useSchool();
  const t = useT();
  return (
    <div className="flex gap-3.5 border-t border-line py-3.5 first:border-0">
      <Link href={bookHref(base, e.id)} className="flex-none" tabIndex={-1} aria-hidden="true">
        <Cover book={e} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={bookHref(base, e.id)} className="line-clamp-2 text-[15px] font-bold leading-snug hover:underline">
          {e.title}
        </Link>
        <div className="truncate text-[13px] text-muted">
          {e.authors.join(", ")}
          {e.year ? `, ${e.year}` : ""}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <AvailLine e={e} compact />
          {e.textId && e.inv && (
            <span className="chip bg-pri-soft text-pri-text">
              <I.BookOpen size={13} />
              {t({ ru: "и онлайн", uz: "va onlayn" })}
            </span>
          )}
          <span className="text-[12.5px] text-muted">
            {t(TYPE_LABEL[e.type])} · {LANG_SHORT[e.lang]}
          </span>
          {e.subjectIds.slice(0, 2).map((s) => (
            <SubjectChip key={s} id={s} />
          ))}
        </div>
        {extra}
      </div>
    </div>
  );
}

/** Горизонтальная полка с прокруткой. */
export function ShelfRow({ title, href, more, items, sub }: { title: string; href?: string; more?: string; items: Edition[]; sub?: string }) {
  if (!items.length) return null;
  return (
    <section className="mb-9">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="h-display text-[20px] sm:text-[22px]">{title}</h2>
          {sub && <div className="mt-0.5 truncate text-[13px] text-muted">{sub}</div>}
        </div>
        {href && (
          <Link href={href} className="flex flex-none items-center gap-0.5 text-[13.5px] font-semibold text-muted hover:text-ink">
            {more}
            <I.ChevronRight size={15} />
          </Link>
        )}
      </div>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-1 sm:px-1 [scrollbar-width:thin]">
        {items.map((e) => (
          <li key={e.id} className="w-[128px] flex-none snap-start sm:w-[148px]">
            <BookTile e={e} />
          </li>
        ))}
      </ul>
    </section>
  );
}
