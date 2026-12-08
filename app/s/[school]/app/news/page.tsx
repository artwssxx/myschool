import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NewsFeed from "@/components/student/NewsFeed";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Новости", uz: "Yangiliklar" }) };
}

export default async function NewsPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ tag?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("news")) notFound();
  const sp = await searchParams;
  return (
    <div className="max-w-[780px]">
      <PageTitle>{tr(lang, { ru: "Новости", uz: "Yangiliklar" })}</PageTitle>
      <NewsFeed
        seed={data.news}
        tag={sp.tag ?? null}
        path={`${base}/app/news`}
        today={data.today}
        admissionHref={school.modules.includes("admission") ? `${base}/app/admission` : undefined}
      />
    </div>
  );
}
