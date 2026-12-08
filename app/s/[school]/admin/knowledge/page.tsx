import type { Metadata } from "next";
import KnowledgeBase from "@/components/admin/KnowledgeBase";
import { PageTitle } from "@/components/ui";
import { one, type SearchParams } from "@/lib/admin/format";
import { knowledgeSeed } from "@/lib/admin/seed";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "База знаний ИИ", uz: "AI bilimlar bazasi" }) };
}

export default async function AdminKnowledge({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, school } = await schoolCtx(params);
  const sp = await searchParams;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "База знаний ИИ", uz: "AI bilimlar bazasi" })}</PageTitle>
      <KnowledgeBase key={JSON.stringify(sp)} seed={knowledgeSeed(school, data)} today={data.today} initial={{ q: one(sp.q) ?? "", aud: one(sp.aud) ?? "", tag: one(sp.tag) ?? "" }} />
    </>
  );
}
