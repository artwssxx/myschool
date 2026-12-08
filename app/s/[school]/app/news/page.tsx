import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { NEWS_TAGS, NEWS_TAGS_PLURAL, NewsCard } from "@/components/student/NewsCard";
import { Card, Empty, LinkTabs, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import type { NewsItem } from "@/lib/data/types";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Новости", uz: "Yangiliklar" }) };
}

const TAG_ORDER = Object.keys(NEWS_TAGS) as NewsItem["tag"][];

export default async function NewsPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ tag?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("news")) notFound();
  const sp = await searchParams;
  const tag = TAG_ORDER.find((t) => t === sp.tag) ?? null;

  // Закреплённые — сверху, остальные — от новых к старым.
  const all = [...data.news].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date));
  const list = tag ? all.filter((n) => n.tag === tag) : all;
  const present = TAG_ORDER.filter((t) => all.some((n) => n.tag === t));
  const admissionOn = school.modules.includes("admission");
  const path = `${base}/app/news`;

  return (
    <div className="max-w-[780px]">
      <PageTitle>{tr(lang, { ru: "Новости", uz: "Yangiliklar" })}</PageTitle>
      <LinkTabs
        items={[
          { href: path, label: tr(lang, { ru: "Все", uz: "Barchasi" }), on: !tag },
          ...present.map((t) => ({ href: `${path}?tag=${t}`, label: tr(lang, NEWS_TAGS_PLURAL[t]), on: tag === t })),
        ]}
      />
      {list.length ? (
        <div className="flex flex-col gap-4">
          {list.map((n) => (
            <NewsCard
              key={n.id}
              lang={lang}
              item={n}
              today={data.today}
              admissionHref={n.tag === "admission" && admissionOn ? `${base}/app/admission` : undefined}
            />
          ))}
        </div>
      ) : (
        <Card>
          <Empty icon={I.News}>
            <div>{tr(lang, { ru: "Новостей с такой меткой пока нет.", uz: "Bu belgili yangiliklar hozircha yo'q." })}</div>
            <Link href={path} className="mt-2 inline-flex font-semibold text-pri-text hover:underline">
              {tr(lang, { ru: "Показать все новости", uz: "Barcha yangiliklarni ko'rsatish" })}
            </Link>
          </Empty>
        </Card>
      )}
    </div>
  );
}
