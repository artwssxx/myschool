import type { Metadata } from "next";
import { Debtors } from "@/components/library/desk/Debtors";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Должники", uz: "Qarzdorlar" }) };
}

// Должники по классам: ?class= — класс, ?min= — от скольких дней просрочки.
export default async function OverduePage({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const cls = typeof sp.class === "string" && data.classes.some((c) => c.id === sp.class) ? sp.class : "";
  const min = [7, 30].includes(Number(sp.min)) ? Number(sp.min) : 1;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Должники", uz: "Qarzdorlar" })}</PageTitle>
      <Debtors key={`${cls}|${min}`} initClass={cls} initMin={min} />
    </>
  );
}
