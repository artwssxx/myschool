import type { Metadata } from "next";
import { FundTable, type FundInit, type FundStatus } from "@/components/library/desk/Fund";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import type { BookLang, BookType } from "@/lib/library/types";

type Search = Promise<Record<string, string | string[] | undefined>>;
const TYPES: BookType[] = ["textbook", "fiction", "reference", "manual", "electronic"];
const LANGS: BookLang[] = ["uz", "uz_cyrl", "ru", "en"];
const STATUSES: FundStatus[] = ["all", "free", "none", "queue", "lost", "hidden", "online"];

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Фонд", uz: "Fond" }) };
}

// Фонд библиотеки: поиск и фильтры в адресе (?q=&type=&lang=&subject=&status=&sort=).
export default async function BooksPage({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang } = await schoolCtx(params);
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const init: FundInit = {
    q: one("q").slice(0, 80),
    type: (TYPES as string[]).includes(one("type")) ? (one("type") as BookType) : "",
    lang: (LANGS as string[]).includes(one("lang")) ? (one("lang") as BookLang) : "",
    subject: one("subject").slice(0, 40),
    status: (STATUSES as string[]).includes(one("status")) ? (one("status") as FundStatus) : "all",
    sort: one("sort") === "new" || one("sort") === "busy" ? (one("sort") as FundInit["sort"]) : "title",
  };
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Фонд", uz: "Fond" })}</PageTitle>
      <FundTable key={JSON.stringify(init)} init={init} />
    </>
  );
}
