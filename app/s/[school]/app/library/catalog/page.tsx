import type { Metadata } from "next";
import { Catalog, type CatalogInit } from "@/components/library/student/Catalog";
import { getLang } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { BOOK_LANGS, BOOK_TYPES } from "@/lib/library/labels";
import { CATALOG_SORTS, type CatalogSort } from "@/lib/library/search";
import type { BookLang, BookType } from "@/lib/library/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Каталог библиотеки", uz: "Kutubxona katalogi" }) };
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const grade = Number(one(sp.grade));
  const lang = one(sp.lang);
  const type = one(sp.type);
  const sort = one(sp.sort);
  const init: CatalogInit = {
    q: (one(sp.q) ?? "").trim().slice(0, 80),
    subject: one(sp.subject)?.slice(0, 40),
    grade: Number.isInteger(grade) && grade >= 1 && grade <= 11 ? grade : undefined,
    lang: BOOK_LANGS.includes(lang as BookLang) ? (lang as BookLang) : undefined,
    type: BOOK_TYPES.includes(type as BookType) ? (type as BookType) : undefined,
    available: one(sp.avail) === "1",
    electronic: one(sp.e) === "1",
    col: one(sp.col)?.slice(0, 40),
    sort: CATALOG_SORTS.includes(sort as CatalogSort) ? (sort as CatalogSort) : "relevance",
    view: one(sp.view) === "list" ? "list" : "grid",
  };
  return <Catalog key={JSON.stringify(init)} init={init} />;
}
