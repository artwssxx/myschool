import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotebookList from "@/components/notebooks/NotebookList";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { autoNotebooks } from "@/lib/notebooks/sources";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Конспекты", uz: "Konspektlar" }) };
}

// Конспекты: тетради по предметам (из материалов уроков) и свои; чат по источникам и «Студия».
export default async function NotebooksPage({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("notebooks")) notFound();
  return <NotebookList auto={autoNotebooks(data, lang)} subjects={data.subjects} today={data.today} />;
}
