import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { CsvImport } from "@/components/library/desk/CsvImport";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Импорт фонда из CSV", uz: "Fondni CSV dan import qilish" }) };
}

export default async function ImportPage({ params }: { params: SchoolParams }) {
  const { lang, base } = await schoolCtx(params);
  return (
    <>
      <Link href={`${base}/library/books`} className="mb-4 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {tr(lang, { ru: "Фонд", uz: "Fond" })}
      </Link>
      <PageTitle>{tr(lang, { ru: "Импорт из CSV", uz: "CSV dan import" })}</PageTitle>
      <CsvImport />
    </>
  );
}
