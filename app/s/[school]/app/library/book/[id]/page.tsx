import type { Metadata } from "next";
import { BookView } from "@/components/library/student/BookView";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getLibrary } from "@/lib/library/catalog";
import { getText } from "@/lib/library/texts";

type Params = Promise<{ school: string; id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { school, lang, data } = await schoolCtx(params as unknown as SchoolParams);
  const { id } = await params;
  const e = getLibrary(school, data).editions.find((x) => x.id === decodeURIComponent(id));
  return { title: e ? e.title : tr(lang, { ru: "Библиотека", uz: "Kutubxona" }) };
}

// Страница издания. Издания, добавленные библиотекарем в этом браузере, находятся на клиенте.
export default async function BookPage({ params }: { params: Params }) {
  const { school, data } = await schoolCtx(params as unknown as SchoolParams);
  const id = decodeURIComponent((await params).id);
  const e = getLibrary(school, data).editions.find((x) => x.id === id);
  const text = e?.textId ? getText(e.textId) : null;
  const toc = text ? text.chapters.map((c) => ({ id: c.id, title: c.title })) : [];
  return <BookView id={id} toc={toc} />;
}
