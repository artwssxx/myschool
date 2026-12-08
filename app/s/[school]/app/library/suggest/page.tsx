import type { Metadata } from "next";
import { SuggestBook } from "@/components/library/student/Suggest";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Предложить книгу", uz: "Kitob taklif qilish" }) };
}

// Предложить книгу библиотеке; ?title= приходит из пустого поиска в каталоге.
export default async function SuggestPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const title = typeof sp.title === "string" ? sp.title.slice(0, 160) : "";
  return <SuggestBook key={title} initialTitle={title} />;
}
