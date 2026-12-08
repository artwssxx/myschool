import type { Metadata } from "next";
import NewsAdmin from "@/components/admin/NewsAdmin";
import { PageTitle } from "@/components/ui";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Новости", uz: "Yangiliklar" }) };
}

export default async function AdminNews({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, base } = await schoolCtx(params);
  const sp = await searchParams;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Новости", uz: "Yangiliklar" })}</PageTitle>
      <NewsAdmin key={JSON.stringify(sp)} seed={data.news} today={data.today} studentNews={`${base}/app/news`} initial={{ tag: one(sp.tag) ?? "" }} />
    </>
  );
}
