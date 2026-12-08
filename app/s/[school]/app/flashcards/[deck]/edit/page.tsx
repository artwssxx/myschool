import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Editor from "@/components/flashcards/Editor";
import { getLang, schoolCtx } from "@/lib/ctx";
import { flashSeed } from "@/lib/flashcards/ready";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Редактировать карточки", uz: "Kartochkalarni tahrirlash" }) };
}

export default async function EditDeckPage({ params }: { params: Promise<{ school: string; deck: string }> }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("flashcards")) notFound();
  const { deck } = await params;
  return <Editor seed={flashSeed(data, lang, school.slug)} deckId={decodeURIComponent(deck)} />;
}
