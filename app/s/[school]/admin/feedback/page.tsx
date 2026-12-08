import type { Metadata } from "next";
import FeedbackAdmin from "@/components/admin/FeedbackAdmin";
import { PageTitle } from "@/components/ui";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Обратная связь", uz: "Fikr-mulohazalar" }) };
}

export default async function AdminFeedback({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Обратная связь", uz: "Fikr-mulohazalar" })}</PageTitle>
      <FeedbackAdmin key={JSON.stringify(sp)} seed={data.feedback} initial={{ status: one(sp.status) ?? "" }} />
    </>
  );
}
