import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { EditionDesk } from "@/components/library/desk/EditionDesk";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getLibrary } from "@/lib/library/catalog";

type Params = Promise<{ school: string; id: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { school, lang, data } = await schoolCtx(params as unknown as SchoolParams);
  const id = decodeURIComponent((await params).id);
  const e = getLibrary(school, data).editions.find((x) => x.id === id);
  return { title: e ? e.title : tr(lang, { ru: "Издание", uz: "Nashr" }) };
}

// Карточка издания. Издания, добавленные в этом браузере, находятся на клиенте по id.
export default async function EditionPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { lang, base } = await schoolCtx(params as unknown as SchoolParams);
  const id = decodeURIComponent((await params).id);
  const sp = await searchParams;
  return (
    <>
      <Link href={`${base}/library/books`} className="mb-4 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {tr(lang, { ru: "Фонд", uz: "Fond" })}
      </Link>
      <EditionDesk id={id} created={sp.created === "1"} />
    </>
  );
}
