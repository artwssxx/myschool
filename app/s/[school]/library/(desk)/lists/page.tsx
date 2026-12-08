import type { Metadata } from "next";
import { ListsAdmin } from "@/components/library/desk/ListsAdmin";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Списки чтения", uz: "O'qish ro'yxatlari" }) };
}

export default async function ListsAdminPage({ params }: { params: SchoolParams }) {
  const { lang } = await schoolCtx(params);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Списки чтения", uz: "O'qish ro'yxatlari" })}</PageTitle>
      <ListsAdmin />
    </>
  );
}
