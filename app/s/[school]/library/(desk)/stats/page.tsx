import type { Metadata } from "next";
import { Stats } from "@/components/library/desk/Stats";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Статистика библиотеки", uz: "Kutubxona statistikasi" }) };
}

export default async function StatsPage({ params }: { params: SchoolParams }) {
  const { lang } = await schoolCtx(params);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Статистика", uz: "Statistika" })}</PageTitle>
      <Stats />
    </>
  );
}
