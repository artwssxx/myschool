import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClubsFeed from "@/components/clubs/ClubsFeed";
import { CATEGORIES, FEED_TABS } from "@/lib/clubs/clubs";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Кружки и события", uz: "To'garaklar va tadbirlar" }) };
}

// Кружки и мероприятия школы: лента с направлениями и поиском (?tab=, ?cat=, ?q=), «Мои», «Предложить кружок».
export default async function ClubsPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ tab?: string; cat?: string; q?: string }> }) {
  const { school, data } = await schoolCtx(params);
  if (!school.modules.includes("clubs")) notFound();
  const sp = await searchParams;
  const leaders = Object.fromEntries(data.staff.map((s) => [s.id, s.name]));
  return (
    <ClubsFeed
      clubs={data.clubs}
      events={data.events}
      leaders={leaders}
      feedback={data.feedback}
      me={`${data.me.firstName} ${data.me.lastName}`}
      today={data.today}
      initial={{ tab: FEED_TABS.find((x) => x === sp.tab) ?? "all", cat: CATEGORIES.find((x) => x === sp.cat) ?? null, q: (sp.q ?? "").slice(0, 80) }}
    />
  );
}
