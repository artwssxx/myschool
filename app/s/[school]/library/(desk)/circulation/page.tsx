import type { Metadata } from "next";
import { Circulation } from "@/components/library/desk/Circulation";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Выдача и возврат", uz: "Berish va qaytarish" }) };
}

// Выдача и возврат. ?reader= — открытый читатель, ?q= — поиск читателя (из обзора).
export default async function CirculationPage({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang } = await schoolCtx(params);
  const sp = await searchParams;
  const reader = typeof sp.reader === "string" ? sp.reader : undefined;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Выдача и возврат", uz: "Berish va qaytarish" })}</PageTitle>
      <Circulation key={`${reader ?? ""}|${q ?? ""}`} initReader={reader} initQuery={q} />
    </>
  );
}
