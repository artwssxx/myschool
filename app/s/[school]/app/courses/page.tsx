import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import Catalog from "@/components/lms/Catalog";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { normText } from "@/lib/lms/check";
import { lmsSeed } from "@/lib/lms/server";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Курсы", uz: "Kurslar" }) };
}

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function CoursesPage({ params, searchParams }: { params: SchoolParams; searchParams: SP }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 80);
  const all = lmsSeed(school, data).cards;
  const nq = normText(q);
  const cards = nq
    ? all.filter((c) => [c.title.ru, c.title.uz, c.summary.ru, c.summary.uz, c.subject?.name.ru ?? "", c.subject?.name.uz ?? "", ...c.authors.map((a) => a.name)].some((s) => normText(s).includes(nq)))
    : all;

  return (
    <>
      <PageTitle>{t({ ru: "Курсы", uz: "Kurslar" })}</PageTitle>
      <form action={`${base}/app/courses`} method="get" role="search" className="mb-6 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Поиск курсов", uz: "Kurslarni qidirish" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input name="q" defaultValue={q} className="field pl-10" placeholder={t({ ru: "Поиск по курсам", uz: "Kurslar bo'yicha qidiruv" })} />
        </label>
        <button className="btn btn-sec flex-none">{t({ ru: "Найти", uz: "Topish" })}</button>
        {q && (
          <Link href={`${base}/app/courses`} className="btn btn-ghost flex-none" aria-label={t({ ru: "Сбросить поиск", uz: "Qidiruvni tozalash" })}>
            <I.Close size={18} />
          </Link>
        )}
      </form>
      <Catalog cards={cards} allCards={all} base={base} q={q} />
    </>
  );
}
