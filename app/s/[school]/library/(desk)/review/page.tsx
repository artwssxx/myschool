import type { Metadata } from "next";
import { Review, type ReviewTab } from "@/components/library/desk/Review";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Проверка материалов", uz: "Materiallarni tekshirish" }) };
}

export default async function ReviewPage({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang } = await schoolCtx(params);
  const sp = await searchParams;
  const tab: ReviewTab = sp.tab === "decided" ? "decided" : "pending";
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Проверка материалов", uz: "Materiallarni tekshirish" })}</PageTitle>
      <Review tab={tab} />
    </>
  );
}
