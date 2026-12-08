import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DeckOverview from "@/components/flashcards/DeckOverview";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { flashSeed } from "@/lib/flashcards/ready";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Колода", uz: "To'plam" }) };
}

export default async function DeckPage({ params }: { params: Promise<{ school: string; deck: string }> }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("flashcards")) notFound();
  const { deck } = await params;
  return <DeckOverview seed={flashSeed(data, lang, school.slug)} deckId={decodeURIComponent(deck)} />;
}
