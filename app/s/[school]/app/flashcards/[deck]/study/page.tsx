import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StudyDeck from "@/components/flashcards/Study";
import { getLang, schoolCtx } from "@/lib/ctx";
import { flashSeed } from "@/lib/flashcards/ready";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Учить карточки", uz: "Kartochkalarni o'rganish" }) };
}

// Занятие по колоде: ?mode=practice — дополнительная практика без изменения расписания.
export default async function StudyPage({ params, searchParams }: { params: Promise<{ school: string; deck: string }>; searchParams: Promise<{ mode?: string }> }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("flashcards")) notFound();
  const [{ deck }, sp] = await Promise.all([params, searchParams]);
  return <StudyDeck seed={flashSeed(data, lang, school.slug)} deckId={decodeURIComponent(deck)} practice={sp.mode === "practice"} />;
}
