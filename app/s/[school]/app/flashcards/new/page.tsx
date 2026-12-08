import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Editor from "@/components/flashcards/Editor";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { flashSeed } from "@/lib/flashcards/ready";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Новая колода", uz: "Yangi to'plam" }) };
}

export default async function NewDeckPage({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("flashcards")) notFound();
  return <Editor seed={flashSeed(data, lang, school.slug)} deckId={null} />;
}
