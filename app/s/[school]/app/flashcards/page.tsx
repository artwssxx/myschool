import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FlashHome from "@/components/flashcards/FlashHome";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { flashSeed } from "@/lib/flashcards/ready";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Карточки", uz: "Kartochkalar" }) };
}

// Карточки для запоминания: готовые колоды по темам уроков и свои, интервальное повторение.
export default async function FlashcardsPage({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("flashcards")) notFound();
  return <FlashHome seed={flashSeed(data, lang, school.slug)} />;
}
