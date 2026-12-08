"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { NEWS_TAGS, NEWS_TAGS_PLURAL, NewsCard } from "@/components/student/NewsCard";
import { Card, Empty, LinkTabs } from "@/components/ui";
import type { NewsItem } from "@/lib/data/helpers";
import { useSchoolNews } from "./demo";

const TAG_ORDER = Object.keys(NEWS_TAGS) as NewsItem["tag"][];

/** Лента новостей: данные школы + опубликованные администрацией в демо (DEMO_KEYS.news). */
export default function NewsFeed({ seed, tag, path, today, admissionHref }: { seed: NewsItem[]; tag: string | null; path: string; today: string; admissionHref?: string }) {
  const t = useT();
  const { lang } = useSchool();
  const { items } = useSchoolNews(seed);
  // Закреплённые — сверху, остальные — от новых к старым.
  const all = useMemo(
    () => [...items].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    [items],
  );
  const present = TAG_ORDER.filter((x) => all.some((n) => n.tag === x));
  const on = TAG_ORDER.find((x) => x === tag) ?? null;
  const list = on ? all.filter((n) => n.tag === on) : all;

  return (
    <>
      <LinkTabs
        items={[
          { href: path, label: t({ ru: "Все", uz: "Barchasi" }), on: !on },
          ...present.map((x) => ({ href: `${path}?tag=${x}`, label: t(NEWS_TAGS_PLURAL[x]), on: on === x })),
        ]}
      />
      {list.length ? (
        <div className="flex flex-col gap-4">
          {list.map((n) => (
            <NewsCard key={n.id} lang={lang} item={n} today={today} admissionHref={n.tag === "admission" ? admissionHref : undefined} />
          ))}
        </div>
      ) : (
        <Card>
          <Empty icon={I.News}>
            <div>{t({ ru: "Новостей с такой меткой пока нет.", uz: "Bu belgili yangiliklar hozircha yo'q." })}</div>
            <Link href={path} className="mt-2 inline-flex min-h-10 items-center font-semibold text-pri-text hover:underline">
              {t({ ru: "Показать все новости", uz: "Barcha yangiliklarni ko'rsatish" })}
            </Link>
          </Empty>
        </Card>
      )}
    </>
  );
}
